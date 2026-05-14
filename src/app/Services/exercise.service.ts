import { Injectable } from '@angular/core';
import { Exercise } from '../exercises/exercise.model';

@Injectable({
  providedIn: 'root',
})
export class ExerciseService {
  private _exercises: Exercise[] = [];

  get exercises() {
    return [...this._exercises];
  }

  getExerciseById(id: string) {
    return { ...this._exercises.find((exercise) => exercise.id === id) };
  }

  addExercise(exercise: Exercise) {
    this._exercises.push(exercise);
  }

  updateExercise(id: string, updatedExercise: Exercise) {
    const index = this._exercises.findIndex((exercise) => exercise.id === id);
    if (index !== -1) {
      this._exercises[index] = updatedExercise;
    } else {
      console.error(`Exercise with id ${id} not found.`);
    }
  }

  deleteExercise(id: string) {
    this._exercises = this._exercises.filter((exercise) => exercise.id !== id);
  }
}
