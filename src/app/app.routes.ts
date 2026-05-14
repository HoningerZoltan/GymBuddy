import { Routes } from '@angular/router';
import { HomePageComponent } from './home-page/home-page';
import { ExercisesComponent } from './exercises/exercises';
import { WorkoutsComponent } from './workouts/workouts';
import { Login } from './login/login';
import { authGuard } from './auth.guard';
import { WorkoutLog } from './workout-log/workout-log';

export const routes: Routes = [
  { path: '', canActivate: [authGuard], component: HomePageComponent },
  { path: 'login', component: Login },
  { path: 'exercises', canActivate: [authGuard], component: ExercisesComponent },
  { path: 'workouts', canActivate: [authGuard], component: WorkoutsComponent },
  { path: 'workout-log', canActivate: [authGuard], component: WorkoutLog },
];
