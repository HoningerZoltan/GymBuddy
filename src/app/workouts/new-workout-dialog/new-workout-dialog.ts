import { CommonModule } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { Exercise } from '../../exercises/exercise.model';
import { ExerciseService } from '../../Services/exercise.service';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { DatabaseService } from '../../Services/database.service';
import { Workout } from '../workout.model';

@Component({
  selector: 'app-new-workout-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    ReactiveFormsModule,
    FormsModule,
  ],
  templateUrl: './new-workout-dialog.html',
  styleUrl: './new-workout-dialog.scss',
})
export class NewWorkoutDialog {
  selectedExercises: Exercise[] = [];

  dialogRef = inject(MatDialogRef<NewWorkoutDialog>);
  exerciseService = inject(ExerciseService);
  dbService = inject(DatabaseService);

  public editedWorkout = inject(MAT_DIALOG_DATA, { optional: true });

  formData = {
    name: this.editedWorkout?.name || '',
    duration: this.editedWorkout?.duration || null,
  };

  ngOnInit() {
    if (this.editedWorkout) {
      this.selectedExercises = this.editedWorkout.workout.exercises;
      this.formData.name = this.editedWorkout.workout.name;
      this.formData.duration = this.editedWorkout.workout.duration;
    }
  }

  save() {
    if (!this.formData.name || !this.formData.duration || this.selectedExercises.length === 0) {
      alert('Fill all inputs');
      return;
    }

    if (this.editedWorkout) {
      this.dbService.updateWorkout({
        id: this.editedWorkout.workout.id,
        userId: this.editedWorkout.workout.userId,
        name: this.formData.name,
        duration: Number(this.formData.duration),
        exercises: this.selectedExercises,
        caloriesBurned: this.selectedExercises.reduce(
          (sum, ex) => sum + (Number(ex.calories) || 0),
          0,
        ),
      });
    } else {
      this.dbService.addWorkout({
        name: this.formData.name,
        duration: Number(this.formData.duration),
        exercises: this.selectedExercises,
        caloriesBurned: this.selectedExercises.reduce(
          (sum, ex) => sum + (Number(ex.calories) || 0),
          0,
        ),
      });
    }

    this.dialogRef.close();
  }

  close() {
    this.dialogRef.close();
  }

  compareExercises(ex1: any, ex2: any): boolean {
    return ex1 && ex2 ? ex1.name === ex2.name : ex1 === ex2;
  }
}
