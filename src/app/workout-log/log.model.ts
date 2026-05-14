export interface Log {
  id?: string;
  localId?: string;
  syncStatus?: 'synced' | 'pending' | 'deleted';
  userId: string;
  date: string;
  workoutName: string;
  duration: number;
}
