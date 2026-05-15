import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class DbInstanceService {
  public db!: IDBDatabase;
  public dbReady = signal(false);
}
