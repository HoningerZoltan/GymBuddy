import { inject, Injectable } from '@angular/core';
import { Exercise } from '../exercises/exercise.model';
import { DatabaseService } from './database.service';

import { AuthService } from './auth.service';
import { CloudDatabaseService } from './cloud-database.service';
import { Router } from '@angular/router';
import { BehaviorSubject, catchError, from, map, Observable, of, switchMap, tap } from 'rxjs';
import { DbInstanceService } from './db-instance.service';

@Injectable({
  providedIn: 'root',
})
export class ExerciseService {
  private dbInstanceService = inject(DbInstanceService);
  private authService = inject(AuthService);
  private cloudDatabaseService = inject(CloudDatabaseService);
  private router = inject(Router);

  private exerciseSubject = new BehaviorSubject<Exercise[]>([]);
  public exercises$ = this.exerciseSubject.asObservable();

  public loadExercises(): void {
    const userId = this.authService.getCurrentUserId();
    if (!userId) return;

    from(this.cloudDatabaseService.getExercisesFromCloud(userId))
      .pipe(
        switchMap((cloudExercises) => {
          const upserts = cloudExercises.map(
            (cloudExercise) =>
              new Promise<void>((resolve) => {
                const store = this.dbInstanceService.db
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
              const store = this.dbInstanceService.db
                .transaction('exercises')
                .objectStore('exercises');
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
        tap((exercises) => this.exerciseSubject.next(exercises)),
      )
      .subscribe();
  }

  public addExercise(exercise: Partial<Exercise>): void {
    const userId = this.authService.getCurrentUserId();
    if (!userId) return;

    const exerciseToSave = { ...exercise, userId };

    this.cloudDatabaseService
      .addExerciseToCloud(exerciseToSave as Exercise)
      .pipe(
        map((docRef) => ({ ...exerciseToSave, id: docRef.id }) as Exercise),
        tap((withId) => {
          const store = this.dbInstanceService.db
            .transaction('exercises', 'readwrite')
            .objectStore('exercises');
          store.add(withId);
          this.exerciseSubject.next([...this.exerciseSubject.value, withId]);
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

    this.cloudDatabaseService
      .deleteExerciseFromCloud(exercise.id)
      .pipe(
        tap(() => {
          const store = this.dbInstanceService.db
            .transaction('exercises', 'readwrite')
            .objectStore('exercises');
          store.delete(exercise.id!);
          this.exerciseSubject.next(this.exerciseSubject.value.filter((e) => e.id !== exercise.id));
        }),
        catchError((err) => {
          console.error('Error deleting exercise:', err);
          return of(null);
        }),
      )
      .subscribe();
  }

  public clear(): void {
    this.exerciseSubject.next([]);
  }
}
