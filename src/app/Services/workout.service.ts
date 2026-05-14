import { Injectable } from '@angular/core';
import { Workout } from '../workouts/workout.model';

@Injectable({
  providedIn: 'root',
})
export class WorkoutService {
  private _workouts: Workout[] = [];

  get workouts() {
    return [...this._workouts];
  }
}
