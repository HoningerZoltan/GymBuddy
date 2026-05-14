import { Component, inject, input } from '@angular/core';
import { Workout } from '../workout.model';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonModule } from '@angular/material/button';
import { DatabaseService } from '../../Services/database.service';
import { NewWorkoutDialog } from '../new-workout-dialog/new-workout-dialog';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'app-workout-item',
  imports: [CommonModule, MatCardModule, MatButtonModule, MatChipsModule],
  templateUrl: './workout-item.html',
  styleUrl: './workout-item.scss',
})
export class WorkoutItem {
  workout = input.required<Workout>();
  dbService = inject(DatabaseService);
  dialog = inject(MatDialog);

  onDelete() {
    this.dbService.deleteWorkout(this.workout());
  }

  onUpdate() {
    this.dialog.open(NewWorkoutDialog, {
      width: '1000px',
      maxWidth: '90vw',
      minWidth: '300px',
      height: 'auto',
      maxHeight: '90vh',
      hasBackdrop: true,
      data: { workout: this.workout() },
    });
  }
}
