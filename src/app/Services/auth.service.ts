import { Injectable, inject, signal } from '@angular/core';
import {
  Auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  user,
  User,
} from '@angular/fire/auth';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private auth = inject(Auth);
  private router = inject(Router);

  public currentUser = signal<User | null>(null);

  public readonly user$: Observable<User | null> = user(this.auth);

  constructor() {
    this.user$.subscribe((user) => {
      this.currentUser.set(user);
    });
  }

  async register(email: string, pass: string) {
    try {
      await createUserWithEmailAndPassword(this.auth, email, pass);
    } catch (error) {
      console.error('Regisztrációs hiba:', error);
      throw error;
    }
  }

  async login(email: string, pass: string) {
    try {
      await signInWithEmailAndPassword(this.auth, email, pass);
    } catch (error) {
      console.error('Bejelentkezési hiba:', error);
      throw error;
    }
  }

  async logout() {
    this.router.navigate(['/login']);
    await signOut(this.auth);
  }

  getCurrentUserId(): string | null {
    return this.currentUser()?.uid || null;
  }
}
