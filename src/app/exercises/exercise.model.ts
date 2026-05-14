export interface Exercise {
  id?: string;
  localId?: string;
  syncStatus?: 'synced' | 'pending' | 'deleted';
  userId: string;
  name: string;
  muscleGroup: 'chest' | 'back' | 'legs' | 'arms' | 'shoulders' | 'abs';
  description: string;
  calories: number;
  repetitions: number;
}
