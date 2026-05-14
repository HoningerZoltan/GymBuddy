import { ApplicationConfig, isDevMode } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';
import { provideAuth, getAuth } from '@angular/fire/auth';
import { provideServiceWorker } from '@angular/service-worker';

const firebaseConfig = {
  apiKey: 'AIzaSyDyOenaewMM8zd6vg6sf1QMjo_0z554OFE',
  authDomain: 'gymbuddy-d73ab.firebaseapp.com',
  projectId: 'gymbuddy-d73ab',
  storageBucket: 'gymbuddy-d73ab.firebasestorage.app',
  messagingSenderId: '569388576142',
  appId: '1:569388576142:web:44f99bbf1f215c8be3c8df',
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),

    provideFirebaseApp(() => initializeApp(firebaseConfig)),
    provideFirestore(() => getFirestore()),
    provideAuth(() => getAuth()),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
