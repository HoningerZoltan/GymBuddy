import { CommonModule } from '@angular/common';
import { Component, HostListener, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatOption } from '@angular/material/autocomplete';
import { MatButton, MatButtonModule } from '@angular/material/button';
import { MatOptionModule } from '@angular/material/core';
import { MatFormField, MatFormFieldModule, MatLabel } from '@angular/material/form-field';
import { MatIcon, MatIconModule } from '@angular/material/icon';
import { MatInput, MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ExerciseService } from '../Services/exercise.service';
import { ExerciseItem } from './exercise-item/exercise-item';
import { DatabaseService } from '../Services/database.service';

@Component({
  selector: 'app-exercises',
  imports: [
    ReactiveFormsModule,
    CommonModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatIconModule,
    ExerciseItem,
  ],
  templateUrl: './exercises.html',
  styleUrl: './exercises.scss',
})
export class ExercisesComponent {
  exerciseService = inject(ExerciseService);
  formBuilder = inject(FormBuilder);
  exercises$ = this.exerciseService.exercises$;

  isOffline: boolean = !navigator.onLine;

  @HostListener('window:offline')
  setOffline() {
    this.isOffline = true;
  }

  @HostListener('window:online')
  setOnline() {
    this.isOffline = false;
  }

  exerciseForm!: FormGroup;
  ngOnInit(): void {
    this.exerciseForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', [Validators.required, Validators.minLength(5)]],
      calories: ['', [Validators.required, Validators.min(0)]],
      repetitions: ['', [Validators.required, Validators.min(1)]],
      muscleGroup: ['', Validators.required],
    });
  }

  onSubmit() {
    if (this.exerciseForm.valid) {
      const newExercise = this.exerciseForm.value;
      this.exerciseService.addExercise(newExercise);
      this.exerciseForm.reset();
    }
  }
}
