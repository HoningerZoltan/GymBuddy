import { inject, Injectable, signal } from '@angular/core';
import { Workout } from '../workouts/workout.model';
import { DatabaseService } from './database.service';
import { AuthService } from './auth.service';
import { CloudDatabaseService } from './cloud-database.service';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { DbInstanceService } from './db-instance.service';

@Injectable({
  providedIn: 'root',
})
export class WorkoutService {
  private dbInstanceService = inject(DbInstanceService);
  private authService = inject(AuthService);
  private cloudDatabaseService = inject(CloudDatabaseService);
  private router = inject(Router);

  public readonly workouts = signal<Workout[]>([]);

  public async loadWorkouts(): Promise<void> {
    const userId = this.authService.getCurrentUserId();
    if (!userId) return;

    if (navigator.onLine) {
      try {
        const cloudWorkouts = await this.cloudDatabaseService.getWorkoutsFromCloud(userId);

        for (const cloudWorkout of cloudWorkouts) {
          await new Promise<void>((resolve) => {
            const store = this.dbInstanceService.db
              .transaction('workouts', 'readwrite')
              .objectStore('workouts');
            const getReq = store.index('id').get(cloudWorkout.id!);

            getReq.onsuccess = () => {
              const existing = getReq.result;
              if (existing) {
                store.put({ ...cloudWorkout, localId: existing.localId });
              } else {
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

    const workouts: Workout[] = [];
    const objectStore = this.dbInstanceService.db.transaction('workouts').objectStore('workouts');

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

    this.cloudDatabaseService.addWorkoutToColud(cloudData as Workout).subscribe({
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
    const objectStore = this.dbInstanceService.db
      .transaction('workouts', 'readwrite')
      .objectStore('workouts');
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

    this.cloudDatabaseService.deleteWorkoutFromCloud(workout.id).subscribe({
      next: () => {
        const store = this.dbInstanceService.db
          .transaction('workouts', 'readwrite')
          .objectStore('workouts');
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
    this.cloudDatabaseService.updateWorkoutInCloud(workout).subscribe({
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
    const objectStore = this.dbInstanceService.db
      .transaction('workouts', 'readwrite')
      .objectStore('workouts');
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
  public syncPendingWorkouts(): void {
    const userId = this.authService.getCurrentUserId();
    if (!userId) return;

    const objectStore = this.dbInstanceService.db
      .transaction('workouts', 'readonly')
      .objectStore('workouts');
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
            this.cloudDatabaseService.updateWorkoutInCloud(workout).subscribe({
              next: () => {
                workout.syncStatus = 'synced';
                const os = this.dbInstanceService.db
                  .transaction('workouts', 'readwrite')
                  .objectStore('workouts');
                os.put(workout);
              },
            });
          } else {
            this.cloudDatabaseService.addWorkoutToColud(workout).subscribe({
              next: (docRef) => {
                workout.id = docRef.id;
                workout.syncStatus = 'synced';
                const os = this.dbInstanceService.db
                  .transaction('workouts', 'readwrite')
                  .objectStore('workouts');
                os.put(workout);
              },
            });
          }
        });
        deletedWorkouts.forEach((workout) => {
          if (workout.id) {
            this.cloudDatabaseService.deleteWorkoutFromCloud(workout.id).subscribe({
              next: () => {
                const os = this.dbInstanceService.db
                  .transaction('workouts', 'readwrite')
                  .objectStore('workouts');
                os.delete(workout.localId!);
              },
            });
          } else {
            const os = this.dbInstanceService.db
              .transaction('workouts', 'readwrite')
              .objectStore('workouts');
            const keyToDelete = workout.id || workout.localId;
            if (keyToDelete) os.delete(keyToDelete);
          }
        });
      }
    };
  }
}
