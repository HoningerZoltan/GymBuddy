import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, catchError, from, map, Observable, of, switchMap, tap } from 'rxjs';
import { Exercise } from '../exercises/exercise.model';
import { AuthService } from './auth.service';
import { CloudDatabaseService } from './cloud-database.service';
import { DatabaseService } from './database.service';
import { Log } from '../workout-log/log.model';
import { DbInstanceService } from './db-instance.service';

@Injectable({ providedIn: 'root' })
export class LogService {
  private dbInstanceService = inject(DbInstanceService);
  private authService = inject(AuthService);
  private cloudDatabaseService = inject(CloudDatabaseService);
  private router = inject(Router);

  private logSubject = new BehaviorSubject<Log[]>([]);
  public logs$ = this.logSubject.asObservable();

  public loadLogs(): void {
    const userId = this.authService.getCurrentUserId();
    if (!userId) return;

    from(this.cloudDatabaseService.getLogsFromCloud(userId))
      .pipe(
        switchMap((cloudLogs) => {
          const upserts = cloudLogs.map(
            (cloudLog) =>
              new Promise<void>((resolve) => {
                const store = this.dbInstanceService.db
                  .transaction('logs', 'readwrite')
                  .objectStore('logs');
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
              const store = this.dbInstanceService.db.transaction('logs').objectStore('logs');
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
        tap((logs) => this.logSubject.next(logs)),
      )
      .subscribe();
  }

  public addLog(log: Partial<Log>): void {
    const userId = this.authService.getCurrentUserId();
    if (!userId) return;

    const logToSave = { ...log, userId };

    this.cloudDatabaseService
      .addLogToCloud(logToSave as Log)
      .pipe(
        map((docRef) => ({ ...logToSave, id: docRef.id }) as Log),
        tap((withId) => {
          const store = this.dbInstanceService.db
            .transaction('logs', 'readwrite')
            .objectStore('logs');
          store.add(withId);
          this.logSubject.next([...this.logSubject.value, withId]);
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

    this.cloudDatabaseService
      .deleteLogFromCloud(log.id)
      .pipe(
        tap(() => {
          const store = this.dbInstanceService.db
            .transaction('logs', 'readwrite')
            .objectStore('logs');
          store.delete(log.id!);
          this.logSubject.next(this.logSubject.value.filter((l) => l.id !== log.id));
        }),
        catchError((err) => {
          console.error('Error deleting log:', err);
          return of(null);
        }),
      )
      .subscribe();
  }
}
