import { getApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig: FirebaseOptions = {
  apiKey: 'AIzaSyDWw0bHre6GCv-lnxlgmeKoAHfDHciYU70',
  authDomain: 'chainpulse-39dca.firebaseapp.com',
  projectId: 'chainpulse-39dca',
  storageBucket: 'chainpulse-39dca.firebasestorage.app',
  messagingSenderId: '994251179783',
  appId: '1:994251179783:web:7261a44d7025e614eca7a2',
  measurementId: 'G-Y2D1GS1HT0',
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});
