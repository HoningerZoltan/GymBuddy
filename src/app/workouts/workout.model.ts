import { Exercise } from '../exercises/exercise.model';

export interface Workout {
  id?: string;
  localId?: string;
  syncStatus?: 'synced' | 'pending' | 'deleted';
  userId: string;
  name: string;
  exercises: Exercise[];
  duration: number; // in minutes
  caloriesBurned: number;
}
