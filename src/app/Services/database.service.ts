import { inject, Injectable, signal, effect } from '@angular/core';
import { Exercise } from '../exercises/exercise.model';
import { Workout } from '../workouts/workout.model';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Log } from '../workout-log/log.model';
import { CloudDatabaseService } from './cloud-database.service';
import {
  BehaviorSubject,
  catchError,
  from,
  fromEvent,
  map,
  Observable,
  of,
  switchMap,
  tap,
} from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DatabaseService {
  private db!: IDBDatabase;
  private readonly dbName = 'GymBuddyDB';
  private router: Router = inject(Router);

  private authService = inject(AuthService);
  private cloudeDatabaseService = inject(CloudDatabaseService);

  public readonly workouts = signal<Workout[]>([]);
  private exercisesSubject = new BehaviorSubject<Exercise[]>([]);
  private logsSubject = new BehaviorSubject<Log[]>([]);

  public exercises$ = this.exercisesSubject.asObservable();
  public logs$ = this.logsSubject.asObservable();

  constructor() {
    this.initDB();
    fromEvent(window, 'online').subscribe(() => {
      this.syncPendingWorkouts();
    });

    effect(() => {
      const user = this.authService.currentUser();
      if (user && this.db) {
        this.loadExercises();
        this.loadWorkouts();
        this.loadLogs();
      } else if (!user) {
        this.exercisesSubject.next([]);
        this.workouts.set([]);
        this.logsSubject.next([]);
      }
    });
  }

  private initDB(): void {
    const request = indexedDB.open(this.dbName, 3);

    request.onerror = (event) => {
      console.error('Database error:', (event.target as IDBRequest).error);
    };

    request.onupgradeneeded = (event: any) => {
      const db: IDBDatabase = event.target.result;
      if (!db.objectStoreNames.contains('exercises')) {
        db.createObjectStore('exercises', { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('workouts')) {
        const workoutStore = db.createObjectStore('workouts', {
          keyPath: 'localId',
          autoIncrement: true,
        });
        workoutStore.createIndex('id', 'id', { unique: false });
        workoutStore.createIndex('userId', 'userId', { unique: false });
      }
      if (!db.objectStoreNames.contains('logs')) {
        db.createObjectStore('logs', { keyPath: 'id', autoIncrement: true });
      }
    };

    request.onsuccess = (event: any) => {
      this.db = event.target.result;
      if (this.authService.getCurrentUserId()) {
        this.loadExercises();
        this.loadWorkouts();
        this.loadLogs();
      }
    };
  }

  //----------------------------------------------------------------------------------------------
  //-------------------------------------Workouts------------------------------------------------
  //----------------------------------------------------------------------------------------------

  private async loadWorkouts(): Promise<void> {
    const userId = this.authService.getCurrentUserId();
    if (!userId) return;

    if (navigator.onLine) {
      try {
        const cloudWorkouts = await this.cloudeDatabaseService.getWorkoutsFromCloud(userId);

        for (const cloudWorkout of cloudWorkouts) {
          await new Promise<void>((resolve) => {
            const store = this.db.transaction('workouts', 'readwrite').objectStore('workouts');
            const getReq = store.index('id').get(cloudWorkout.id!);

            getReq.onsuccess = () => {
              const existing = getReq.result;
              if (existing) {
                // Már van lokálisan → frissítjük, localId megmarad!
                store.put({ ...cloudWorkout, localId: existing.localId });
              } else {
                // Új rekord → localId-t az autoIncrement adja
                const { localId, ...withoutLocalId } = cloudWorkout;
                store.add(withoutLocalId);
              }
              resolve();
            };
            getReq.onerror = () => resolve();
          });
        }
      } catch (err) {
        console.error('Error syncing workouts from cloud:', err);
      }
    }

    // Cursor olvasás marad ugyanúgy
    const workouts: Workout[] = [];
    const objectStore = this.db.transaction('workouts').objectStore('workouts');

    objectStore.openCursor().onsuccess = (event: any) => {
      const cursor: IDBCursorWithValue = event.target.result;
      if (cursor) {
        if (cursor.value.userId === userId && cursor.value.syncStatus !== 'deleted') {
          workouts.push(cursor.value);
        }
        cursor.continue();
      } else {
        this.workouts.set(workouts);
      }
    };
  }

  //ADD
  public addWorkout(workout: Partial<Workout>): void {
    const userId = this.authService.getCurrentUserId();
    if (!userId) {
      return;
    }

    const workoutToSave = { ...workout, userId, syncStatus: 'pending' } as Workout;

    const { id, localId, syncStatus, ...cloudData } = workoutToSave;

    if (!navigator.onLine) {
      this.saveWorkoutToIndexedDB(workoutToSave);
      return;
    }

    this.cloudeDatabaseService.addWorkoutToColud(cloudData as Workout).subscribe({
      next: (docRef) => {
        workoutToSave.id = docRef.id;
        workoutToSave.syncStatus = 'synced';
        this.saveWorkoutToIndexedDB(workoutToSave);
      },
      error: (error) => {
        workoutToSave.id = 'offline-' + Date.now();
        this.saveWorkoutToIndexedDB(workoutToSave);
      },
    });
  }

  private saveWorkoutToIndexedDB(workout: Workout): void {
    const objectStore = this.db.transaction('workouts', 'readwrite').objectStore('workouts');
    const request = objectStore.add(workout);

    request.onsuccess = (event: any) => {
      const newWorkout = {
        ...workout,
        localId: event.target.result,
      } as Workout;

      const workouts = this.workouts().concat(newWorkout);
      this.workouts.set(workouts);

      this.router.navigate(['/workouts']);
    };

    request.onerror = (event: any) => {
      console.error('Error adding workout:', event.target.error);
    };
  }

  //DELETE
  public deleteWorkout(workout: Workout): void {
    if (!workout.localId) return;

    if (!navigator.onLine) {
      workout.syncStatus = 'deleted';
      this.saveUpdatedWorkoutToIndexedDB(workout);
      this.workouts.set(this.workouts().filter((w) => w.localId !== workout.localId));
      return;
    }

    if (!workout.id) return;

    this.cloudeDatabaseService.deleteWorkoutFromCloud(workout.id).subscribe({
      next: () => {
        const store = this.db.transaction('workouts', 'readwrite').objectStore('workouts');
        store.delete(workout.localId!);
        this.workouts.set(this.workouts().filter((w) => w.localId !== workout.localId));
      },
      error: () => {
        workout.syncStatus = 'deleted';
        this.saveUpdatedWorkoutToIndexedDB(workout);
        this.workouts.set(this.workouts().filter((w) => w.localId !== workout.localId));
      },
    });
  }

  //UPDATE

  public updateWorkout(workout: Workout): void {
    const userId = this.authService.getCurrentUserId();
    if (!userId) return;
    if (!workout.localId) {
      const existing = this.workouts().find((w) => w.id === workout.id);
      if (existing) workout.localId = existing.localId;
    }

    if (!navigator.onLine) {
      workout.syncStatus = 'pending';
      this.saveUpdatedWorkoutToIndexedDB(workout);
      return;
    }

    if (!workout.id) {
      workout.syncStatus = 'pending';
      this.saveUpdatedWorkoutToIndexedDB(workout);
      return;
    }

    workout.syncStatus = 'pending';
    this.cloudeDatabaseService.updateWorkoutInCloud(workout).subscribe({
      next: () => {
        workout.syncStatus = 'synced';
        this.saveUpdatedWorkoutToIndexedDB(workout);
      },
      error: () => {
        this.saveUpdatedWorkoutToIndexedDB(workout);
      },
    });
  }

  private saveUpdatedWorkoutToIndexedDB(workoutToUpdate: Workout): void {
    debugger;
    const objectStore = this.db.transaction('workouts', 'readwrite').objectStore('workouts');
    const request = objectStore.put(workoutToUpdate);

    request.onsuccess = () => {
      const workouts = this.workouts().map((w) =>
        w.localId === workoutToUpdate.localId ? workoutToUpdate : w,
      );
      this.workouts.set(workouts);
    };

    request.onerror = (event: any) => {
      console.error('Error updating workout:', event.target.error);
    };
  }

  //SYNCING
  private syncPendingWorkouts(): void {
    const userId = this.authService.getCurrentUserId();
    if (!userId) return;

    const objectStore = this.db.transaction('workouts', 'readonly').objectStore('workouts');
    const pendingWorkouts: Workout[] = [];
    const deletedWorkouts: Workout[] = [];

    objectStore.openCursor().onsuccess = (event: any) => {
      const cursor: IDBCursorWithValue = event.target.result;

      if (cursor) {
        if (cursor.value.userId === userId) {
          if (cursor.value.syncStatus === 'pending') {
            pendingWorkouts.push(cursor.value);
          } else if (cursor.value.syncStatus === 'deleted') {
            deletedWorkouts.push(cursor.value);
          }
        }
        cursor.continue();
      } else {
        pendingWorkouts.forEach((workout) => {
          if (workout.id) {
            this.cloudeDatabaseService.updateWorkoutInCloud(workout).subscribe({
              next: () => {
                workout.syncStatus = 'synced';
                const os = this.db.transaction('workouts', 'readwrite').objectStore('workouts');
                os.put(workout);
              },
            });
          } else {
            this.cloudeDatabaseService.addWorkoutToColud(workout).subscribe({
              next: (docRef) => {
                workout.id = docRef.id;
                workout.syncStatus = 'synced';
                const os = this.db.transaction('workouts', 'readwrite').objectStore('workouts');
                os.put(workout);
              },
            });
          }
        });
        deletedWorkouts.forEach((workout) => {
          if (workout.id) {
            this.cloudeDatabaseService.deleteWorkoutFromCloud(workout.id).subscribe({
              next: () => {
                const os = this.db.transaction('workouts', 'readwrite').objectStore('workouts');
                os.delete(workout.localId!);
              },
            });
          } else {
            const os = this.db.transaction('workouts', 'readwrite').objectStore('workouts');
            const keyToDelete = workout.id || workout.localId;
            if (keyToDelete) os.delete(keyToDelete);
          }
        });
      }
    };
  }

  //----------------------------------------------------------------------------------------------
  //-------------------------------------Exercises------------------------------------------------
  //----------------------------------------------------------------------------------------------

  private loadExercises(): void {
    const userId = this.authService.getCurrentUserId();
    if (!userId) return;

    from(this.cloudeDatabaseService.getExercisesFromCloud(userId))
      .pipe(
        switchMap((cloudExercises) => {
          const upserts = cloudExercises.map(
            (cloudExercise) =>
              new Promise<void>((resolve) => {
                const store = this.db
                  .transaction('exercises', 'readwrite')
                  .objectStore('exercises');
                const getReq = store.get(cloudExercise.id!);
                getReq.onsuccess = () => {
                  getReq.result ? store.put(cloudExercise) : store.add(cloudExercise);
                  resolve();
                };
                getReq.onerror = () => resolve();
              }),
          );
          return from(Promise.all(upserts));
        }),
        catchError((err) => {
          console.error('Exercise sync error:', err);
          return of(null);
        }),
        switchMap(
          () =>
            new Observable<Exercise[]>((observer) => {
              const exercises: Exercise[] = [];
              const store = this.db.transaction('exercises').objectStore('exercises');
              store.openCursor().onsuccess = (event: any) => {
                const cursor: IDBCursorWithValue = event.target.result;
                if (cursor) {
                  if (cursor.value.userId === userId) exercises.push(cursor.value);
                  cursor.continue();
                } else {
                  observer.next(exercises);
                  observer.complete();
                }
              };
            }),
        ),
        tap((exercises) => this.exercisesSubject.next(exercises)),
      )
      .subscribe();
  }

  public addExercise(exercise: Partial<Exercise>): void {
    const userId = this.authService.getCurrentUserId();
    if (!userId) return;

    const exerciseToSave = { ...exercise, userId };

    this.cloudeDatabaseService
      .addExerciseToCloud(exerciseToSave as Exercise)
      .pipe(
        map((docRef) => ({ ...exerciseToSave, id: docRef.id }) as Exercise),
        tap((withId) => {
          const store = this.db.transaction('exercises', 'readwrite').objectStore('exercises');
          store.add(withId);
          this.exercisesSubject.next([...this.exercisesSubject.value, withId]);
          this.router.navigate(['/exercises']);
        }),
        catchError((err) => {
          console.error('Error adding exercise:', err);
          return of(null);
        }),
      )
      .subscribe();
  }

  public deleteExercise(exercise: Exercise): void {
    if (!exercise.id) return;

    this.cloudeDatabaseService
      .deleteExerciseFromCloud(exercise.id)
      .pipe(
        tap(() => {
          const store = this.db.transaction('exercises', 'readwrite').objectStore('exercises');
          store.delete(exercise.id!);
          this.exercisesSubject.next(
            this.exercisesSubject.value.filter((e) => e.id !== exercise.id),
          );
        }),
        catchError((err) => {
          console.error('Error deleting exercise:', err);
          return of(null);
        }),
      )
      .subscribe();
  }
  //-------------------------------------Logs------------------------------------------------

  private loadLogs(): void {
    const userId = this.authService.getCurrentUserId();
    if (!userId) return;

    from(this.cloudeDatabaseService.getLogsFromCloud(userId))
      .pipe(
        switchMap((cloudLogs) => {
          const upserts = cloudLogs.map(
            (cloudLog) =>
              new Promise<void>((resolve) => {
                const store = this.db.transaction('logs', 'readwrite').objectStore('logs');
                const getReq = store.get(cloudLog.id!);
                getReq.onsuccess = () => {
                  getReq.result ? store.put(cloudLog) : store.add(cloudLog);
                  resolve();
                };
                getReq.onerror = () => resolve();
              }),
          );
          return from(Promise.all(upserts));
        }),
        catchError((err) => {
          console.error('Log sync error:', err);
          return of(null);
        }),
        switchMap(
          () =>
            new Observable<Log[]>((observer) => {
              const logs: Log[] = [];
              const store = this.db.transaction('logs').objectStore('logs');
              store.openCursor().onsuccess = (event: any) => {
                const cursor: IDBCursorWithValue = event.target.result;
                if (cursor) {
                  if (cursor.value.userId === userId) logs.push(cursor.value);
                  cursor.continue();
                } else {
                  observer.next(logs);
                  observer.complete();
                }
              };
            }),
        ),
        tap((logs) => this.logsSubject.next(logs)),
      )
      .subscribe();
  }

  public addLog(log: Partial<Log>): void {
    const userId = this.authService.getCurrentUserId();
    if (!userId) return;

    const logToSave = { ...log, userId };

    this.cloudeDatabaseService
      .addLogToCloud(logToSave as Log)
      .pipe(
        map((docRef) => ({ ...logToSave, id: docRef.id }) as Log),
        tap((withId) => {
          const store = this.db.transaction('logs', 'readwrite').objectStore('logs');
          store.add(withId);
          this.logsSubject.next([...this.logsSubject.value, withId]);
        }),
        catchError((err) => {
          console.error('Error adding log:', err);
          return of(null);
        }),
      )
      .subscribe();
  }

  public deleteLog(log: Log): void {
    if (!log.id) return;

    this.cloudeDatabaseService
      .deleteLogFromCloud(log.id)
      .pipe(
        tap(() => {
          const store = this.db.transaction('logs', 'readwrite').objectStore('logs');
          store.delete(log.id!);
          this.logsSubject.next(this.logsSubject.value.filter((l) => l.id !== log.id));
        }),
        catchError((err) => {
          console.error('Error deleting log:', err);
          return of(null);
        }),
      )
      .subscribe();
  }
}
