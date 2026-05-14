import { Component, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { NewWorkoutDialog } from './new-workout-dialog/new-workout-dialog';
import { DatabaseService } from '../Services/database.service';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { WorkoutItem } from './workout-item/workout-item';

@Component({
  selector: 'app-workouts',
  imports: [CommonModule, MatButtonModule, MatIconModule, WorkoutItem],
  templateUrl: './workouts.html',
  styleUrl: './workouts.scss',
})
export class WorkoutsComponent {
  dialog = inject(MatDialog);

  constructor(protected dbService: DatabaseService) {}

  openNewWorkoutDialog() {
    this.dialog.open(NewWorkoutDialog, {
      width: '1000px',
      maxWidth: '90vw',
      minWidth: '300px',
      height: 'auto',
      maxHeight: '90vh',
      hasBackdrop: true,
    });
  }
}
