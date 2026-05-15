import { Component, HostListener, inject } from '@angular/core';
import { DatabaseService } from '../Services/database.service';
import { Log } from './log.model';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { map } from 'rxjs/operators';
import { LogService } from '../Services/log.service';

@Component({
  selector: 'app-workout-log',
  imports: [CommonModule, FormsModule],
  templateUrl: './workout-log.html',
  styleUrl: './workout-log.scss',
})
export class WorkoutLog {
  private logService = inject(LogService);
  isOffline: boolean = !navigator.onLine;

  @HostListener('window:offline')
  setOffline() {
    this.isOffline = true;
  }

  @HostListener('window:online')
  setOnline() {
    this.isOffline = false;
  }

  workoutName = '';
  date = '';
  duration = 0;
  today = new Date().toISOString().split('T')[0];

  sortedLogs$ = this.logService.logs$.pipe(
    map((logs) =>
      [...logs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    ),
  );

  submit() {
    if (!this.workoutName || !this.date || !this.duration) return;

    this.logService.addLog({
      date: this.date,
      workoutName: this.workoutName,
      duration: this.duration,
    });

    this.workoutName = '';
    this.duration = 0;
    this.date = new Date().toISOString().split('T')[0];
  }

  delete(log: Log) {
    this.logService.deleteLog(log);
  }
}
