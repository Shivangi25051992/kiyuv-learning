import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
// @ts-expect-error getReactNativePersistence exists in the React Native build but not in the web types.
import { getReactNativePersistence, initializeAuth, type Persistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';

// The same public identifiers the website uses. Access is controlled by the server rules.
const app = initializeApp({
  apiKey: 'AIzaSyBS8PdHxWs5MkiZGco0Z6njbeq-C98GUOo',
  authDomain: 'kiyuv-learning.firebaseapp.com',
  projectId: 'kiyuv-learning',
  appId: '1:312015583553:android:fd2ad6bea3457af2b409c0',
});

const persistence = (getReactNativePersistence as (storage: typeof AsyncStorage) => Persistence)(
  AsyncStorage,
);

export const auth = initializeAuth(app, { persistence });
export const db = getFirestore(app);
export const functions = getFunctions(app, 'asia-south1');
