"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signInAnonymously, type User } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

// The one place the Firebase SDK is set up. Components never import firebase/* directly
// (CLAUDE.md > Services); they use the services in lib/services/client.ts.
// Config comes from NEXT_PUBLIC_FIREBASE_* in .env.local. These web keys are not secret:
// Firestore security rules are what protect the data.

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** False when .env.local has no Firebase config: callers fall back to the mock services. */
export const isFirebaseConfigured = Boolean(config.apiKey && config.projectId && config.appId);

function app(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(config);
}

export function db(): Firestore {
  return getFirestore(app());
}

let userPromise: Promise<User> | null = null;

/**
 * The current Firebase user, signing in anonymously if nobody is signed in yet.
 * Gives each device a stable uid so security rules can keep scans private.
 * TODO: link to email/Google/Apple accounts once real Auth replaces the mock.
 */
export function currentUser(): Promise<User> {
  userPromise ??= new Promise<User>((resolve, reject) => {
    const auth = getAuth(app());
    const stop = onAuthStateChanged(
      auth,
      (user) => {
        if (user) {
          stop();
          resolve(user);
        } else {
          signInAnonymously(auth).catch((error: unknown) => {
            stop();
            userPromise = null; // let the next call retry
            reject(error);
          });
        }
      },
      reject,
    );
  });
  return userPromise;
}
