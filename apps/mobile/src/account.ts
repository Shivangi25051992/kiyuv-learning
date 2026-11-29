import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signOut,
  type User,
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import type { VerifyPinResponse } from '@kiyuv/shared';
import { parseCloudKid, type CloudKid } from './cloudKid';
import { auth, db, functions } from './firebase';

const WEB_CLIENT_ID = '312015583553-vpg9pnj1q4vvgm0jjktanena2ob4glh1.apps.googleusercontent.com';

/** Google's native library is only in the installed app, not in Expo Go. */
function googleSignin() {
  try {
    // Loaded on demand so that Expo Go can still open the rest of the app.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const library = require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
    library.GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
    return library.GoogleSignin;
  } catch {
    throw new Error('Sign-in needs the installed test app, not Expo Go.');
  }
}

export const watchParent = (onChange: (user: User | null) => void): (() => void) =>
  onAuthStateChanged(auth, onChange);

export async function signInParent(): Promise<void> {
  const google = googleSignin();
  await google.hasPlayServices();
  const result = await google.signIn();
  if (result.type !== 'success') return;
  if (!result.data.idToken) throw new Error('Google did not return a sign-in token.');
  await signInWithCredential(auth, GoogleAuthProvider.credential(result.data.idToken));
}

export async function signOutParent(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (uid) {
    const keys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith(`kiyuv.progress.${uid}.`)));
  }
  await signOut(auth);
  try {
    await googleSignin().signOut();
  } catch {
    // The Firebase session is already closed.
  }
}

/** Checks the PIN on the server, which also unlocks the family's data for this session. */
export async function unlockWithPin(pin: string): Promise<VerifyPinResponse> {
  const call = httpsCallable<{ pin: string }, VerifyPinResponse>(functions, 'verifyPin');
  const { data } = await call({ pin });
  if (data.ok) await auth.currentUser?.getIdToken(true);
  return data;
}

export async function hasPin(uid: string): Promise<boolean> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() && snap.data()['pinConfigured'] === true;
}

export async function loadChildren(uid: string): Promise<CloudKid[]> {
  const snap = await getDocs(collection(db, 'users', uid, 'kids'));
  return snap.docs
    .map((d) => parseCloudKid(d.id, d.data()))
    .filter((kid): kid is CloudKid => kid !== null)
    .map((kid) => ({ ...kid, owner: `${uid}.${kid.kidId}` }))
    .sort((a, b) => a.kidId.localeCompare(b.kidId));
}
