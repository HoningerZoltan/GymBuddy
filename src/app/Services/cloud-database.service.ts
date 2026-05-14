import { inject, Injectable } from '@angular/core';
import {
  collection,
  Firestore,
  addDoc,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from '@angular/fire/firestore';
import { Workout } from '../workouts/workout.model';
import { from, Observable } from 'rxjs';
import { Exercise } from '../exercises/exercise.model';
import { Log } from '../workout-log/log.model';

@Injectable({ providedIn: 'root' })
export class CloudDatabaseService {
  private firestore = inject(Firestore);

  public addWorkoutToColud(workout: Workout): Observable<any> {
    const workoutsCollection = collection(this.firestore, 'workouts');
    return from(addDoc(workoutsCollection, workout));
  }

  public async getWorkoutsFromCloud(userId: string): Promise<Workout[]> {
    const workoutsRef = collection(this.firestore, 'workouts');
    const q = query(workoutsRef, where('userId', '==', userId));
    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
      syncStatus: 'synced',
    })) as Workout[];
  }

  public updateWorkoutInCloud(workout: Workout): Observable<any> {
    if (!workout.id) throw new Error('Id not found for workout to update');
    const docRef = doc(this.firestore, `workouts/${workout.id}`);
    const { id, localId, ...dataToUpdate } = workout;
    return from(updateDoc(docRef, dataToUpdate as any));
  }

  public deleteWorkoutFromCloud(firestoreId: string): Observable<any> {
    const docRef = doc(this.firestore, `workouts/${firestoreId}`);
    return from(deleteDoc(docRef));
  }

  public addExerciseToCloud(exercise: Exercise): Observable<any> {
    const exercisesCollection = collection(this.firestore, 'exercises');
    return from(addDoc(exercisesCollection, exercise));
  }

  public async getExercisesFromCloud(userId: string): Promise<Exercise[]> {
    const exercisesRef = collection(this.firestore, 'exercises');
    const q = query(exercisesRef, where('userId', '==', userId));
    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
      syncStatus: 'synced',
    })) as Exercise[];
  }

  public deleteExerciseFromCloud(firestoreId: string): Observable<any> {
    const docRef = doc(this.firestore, `exercises/${firestoreId}`);
    return from(deleteDoc(docRef));
  }

  public addLogToCloud(log: Log): Observable<any> {
    const logsRef = collection(this.firestore, 'logs');
    return from(addDoc(logsRef, log));
  }

  public async getLogsFromCloud(userId: string): Promise<Log[]> {
    const logsRef = collection(this.firestore, 'logs');
    const q = query(logsRef, where('userId', '==', userId));
    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
      syncStatus: 'synced',
    })) as Log[];
  }

  public deleteLogFromCloud(firestoreId: string): Observable<any> {
    const docRef = doc(this.firestore, `logs/${firestoreId}`);
    return from(deleteDoc(docRef));
  }
}
