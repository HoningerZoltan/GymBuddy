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
import { ExerciseService } from './exercise.service';
import { LogService } from './log.service';
import { DbInstanceService } from './db-instance.service';
import { WorkoutService } from './workout.service';

@Injectable({ providedIn: 'root' })
export class DatabaseService {
  private readonly dbName = 'GymBuddyDB';
  private router: Router = inject(Router);

  private dbInstance = inject(DbInstanceService);
  private authService = inject(AuthService);
  private exerciseService = inject(ExerciseService);
  private logService = inject(LogService);
  private workoutService = inject(WorkoutService);
  private cloudeDatabaseService = inject(CloudDatabaseService);

  public readonly workouts = signal<Workout[]>([]);
  private exercisesSubject = new BehaviorSubject<Exercise[]>([]);
  private logsSubject = new BehaviorSubject<Log[]>([]);

  public exercises$ = this.exercisesSubject.asObservable();
  public logs$ = this.logsSubject.asObservable();

  constructor() {
    this.initDB();
    fromEvent(window, 'online').subscribe(() => {
      this.workoutService.syncPendingWorkouts();
    });

    effect(() => {
      const user = this.authService.currentUser();
      if (user && this.dbInstance.dbReady()) {
        this.exerciseService.loadExercises();
        this.workoutService.loadWorkouts();
        this.logService.loadLogs();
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
      this.dbInstance.db = event.target.result;
      this.dbInstance.dbReady.set(true);
      if (this.authService.getCurrentUserId()) {
        this.exerciseService.loadExercises();
        this.workoutService.loadWorkouts();
        this.logService.loadLogs();
      }
    };
  }
}
