import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './header/header';
import { DatabaseService } from './Services/database.service';

@Component({
  selector: 'app-root',
  imports: [HeaderComponent, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  dataservice = inject(DatabaseService);
  protected readonly title = signal('GymBuddy');
}

/*
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDyOenaewMM8zd6vg6sf1QMjo_0z554OFE",
  authDomain: "gymbuddy-d73ab.firebaseapp.com",
  projectId: "gymbuddy-d73ab",
  storageBucket: "gymbuddy-d73ab.firebasestorage.app",
  messagingSenderId: "569388576142",
  appId: "1:569388576142:web:44f99bbf1f215c8be3c8df"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
*/
