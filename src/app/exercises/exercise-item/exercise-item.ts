import { Component, HostListener, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { Exercise } from '../exercise.model';
import { MatButtonModule } from '@angular/material/button';
import { DatabaseService } from '../../Services/database.service';
import { ExerciseService } from '../../Services/exercise.service';

@Component({
  selector: 'app-exercise-item',
  imports: [MatCardModule, MatButtonModule],
  templateUrl: './exercise-item.html',
  styleUrl: './exercise-item.scss',
})
export class ExerciseItem {
  isOffline: boolean = !navigator.onLine;

  @HostListener('window:offline')
  setOffline() {
    this.isOffline = true;
  }

  @HostListener('window:online')
  setOnline() {
    this.isOffline = false;
  }
  exercise = input.required<Exercise>();
  constructor(private exerciseService: ExerciseService) {}
  onDelete() {
    this.exerciseService.deleteExercise(this.exercise());
  }
}
