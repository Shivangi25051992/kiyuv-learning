import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  computeAgeBand,
  nextAvailableKidId,
  suggestTrack,
  type FavColor,
  type KidId,
  type VerifyPinResponse,
} from '@kiyuv/shared';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import {
  GoogleAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { parseCloudKid, type CloudKid } from './cloudKid';
import { auth, db, functions } from './firebase';
import { forgetFamilyNotes } from './storage';
import { badgesFor, EMPTY_PROGRESS, mergeProgress, toProgress, type Progress } from './progress';

const WEB_CLIENT_ID = '312015583553-vpg9pnj1q4vvgm0jjktanena2ob4glh1.apps.googleusercontent.com';
const IOS_CLIENT_ID = '312015583553-cl0s9skm5d4maqg905rslcifvk0nbkfn.apps.googleusercontent.com';

/** Google's native library is only in the installed app, not in Expo Go. */
function googleSignin() {
  try {
    // Loaded on demand so that Expo Go can still open the rest of the app.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const library = require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
    library.GoogleSignin.configure({ webClientId: WEB_CLIENT_ID, iosClientId: IOS_CLIENT_ID });
    return library.GoogleSignin;
  } catch {
    throw new Error('Sign-in needs the installed test app, not Expo Go.');
  }
}

async function call<T>(name: string, data: Record<string, unknown> = {}): Promise<T> {
  const fn = httpsCallable<Record<string, unknown>, T>(functions, name);
  return (await fn(data)).data;
}

export const currentUid = (): string | null => auth.currentUser?.uid ?? null;

export const watchParent = (onChange: (user: User | null) => void): (() => void) =>
  onAuthStateChanged(auth, onChange);

/** Required by Apple on iPhone and iPad, next to Google. */
export const appleSignInOffered = Platform.OS === 'ios';

export async function signInWithApple(): Promise<void> {
  const nonce = Array.from(Crypto.getRandomBytes(16), (b) => b.toString(16).padStart(2, '0')).join('');
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
  const result = await AppleAuthentication.signInAsync({
    requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
    nonce: hashed,
  });
  if (!result.identityToken) throw new Error('Apple did not return a sign-in token.');
  const credential = new OAuthProvider('apple.com').credential({
    idToken: result.identityToken,
    rawNonce: nonce,
  });
  await signInWithCredential(auth, credential);
}

export async function signInParent(): Promise<void> {
  const google = googleSignin();
  await google.hasPlayServices();
  const result = await google.signIn();
  if (result.type !== 'success') return;
  if (!result.data.idToken) throw new Error('Google did not return a sign-in token.');
  await signInWithCredential(auth, GoogleAuthProvider.credential(result.data.idToken));
}

/** Removes everything this family saved on the phone. */
async function wipeFamilyData(uid: string): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const mine = keys.filter((key) => key.startsWith('kiyuv') && key.includes(uid));
  await AsyncStorage.multiRemove(mine);
  forgetFamilyNotes(uid);
}

/** Signs out. Progress already on the phone stays under this family's own keys. */
export async function signOutParent(): Promise<void> {
  await signOut(auth);
  try {
    await googleSignin().signOut();
  } catch {
    // The Firebase session is already closed.
  }
}

/** Checks the PIN on the server, which also unlocks the family's data for this session. */
export async function unlockWithPin(pin: string): Promise<VerifyPinResponse> {
  const data = await call<VerifyPinResponse>('verifyPin', { pin });
  if (data.ok) await auth.currentUser?.getIdToken(true);
  return data;
}

/**
 * Chooses a new PIN. The server asks for a sign-in from the last few minutes, so an older
 * session signs in once more and tries again.
 */
export async function createPin(pin: string): Promise<void> {
  const save = () => call<{ ok: boolean }>('setPin', { pin });
  let data: { ok: boolean };
  try {
    data = await save();
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    if (!/failed-precondition|permission-denied/.test(code)) throw error;
    const usedApple = auth.currentUser?.providerData.some((p) => p.providerId === 'apple.com');
    await (usedApple ? signInWithApple() : signInParent());
    data = await save();
  }
  if (!data.ok) throw new Error('The PIN could not be saved. Please try another one.');
  await auth.currentUser?.getIdToken(true);
}

export async function hasPin(uid: string): Promise<boolean> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() && snap.data()['pinConfigured'] === true;
}

export async function loadChildren(uid: string): Promise<CloudKid[]> {
  const snap = await getDocs(collection(db, 'users', uid, 'kids'));
  return snap.docs
    .map((d) => parseCloudKid(uid, d.id, d.data()))
    .filter((kid): kid is CloudKid => kid !== null)
    .sort((a, b) => a.kidId.localeCompare(b.kidId));
}

/**
 * Saves progress only. Profile fields, the encrypted name and group sharing are never
 * written here, so playing cannot overwrite them.
 */
export async function pushProgress(uid: string, kidId: string, local: Progress): Promise<Progress> {
  const ref = doc(db, 'users', uid, 'kids', kidId);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return local;
    const remote = toProgress(snap.data());
    const merged = mergeProgress(local, remote);
    // A reset on another device wins: take it and write nothing.
    if (merged === remote) return remote;
    const saved: unknown = snap.data()['badges'];
    const badges = [...new Set([...(Array.isArray(saved) ? saved : []), ...badgesFor(merged)])];
    tx.update(ref, {
      stars: merged.stars,
      streak: merged.streak,
      bestStreak: merged.bestStreak,
      totalCorrect: merged.totalCorrect,
      totalWrong: merged.totalWrong,
      topics: merged.topics,
      badges: badges.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
    return merged;
  });
}

export interface ChildInput {
  nickname: string;
  age: number;
  avatar: string;
  favColor: FavColor;
  country: string;
  state: string;
  /** Optional. Stored encrypted. Undefined means "leave it as it is". */
  firstName?: string;
}

/** The server encrypts the name; the app never stores it. Needs a recent PIN. */
async function encryptName(kidId: KidId, name: string): Promise<string> {
  return (await call<{ nameEnc: string }>('encryptProfileName', { kidId, name: name.trim() })).nameEnc;
}

/** First names for the parent's screen only. Kept in memory, never saved on the phone. */
export async function loadFirstNames(kids: readonly CloudKid[]): Promise<Record<string, string>> {
  const items = kids.filter((k) => k.nameEnc).map((k) => ({ kidId: k.kidId, nameEnc: k.nameEnc }));
  if (items.length === 0) return {};
  return (await call<{ names: Record<string, string> }>('decryptProfileNames', { items })).names;
}

const profileFields = (input: ChildInput) => ({
  nickname: input.nickname.trim(),
  age: input.age,
  avatar: input.avatar,
  favColor: input.favColor,
  country: input.country,
  state: input.state,
  ageBand: computeAgeBand(input.age),
  track: suggestTrack(input.age),
});

export async function addChild(
  uid: string,
  existing: readonly CloudKid[],
  input: ChildInput,
): Promise<void> {
  const kidId = nextAvailableKidId(existing.map((k) => k.kidId));
  if (!kidId) throw new Error('A family can have up to six children.');
  const childId = Array.from(Crypto.getRandomBytes(16), (b) => b.toString(16).padStart(2, '0')).join('');
  const user = await getDoc(doc(db, 'users', uid));
  const { stars, streak, bestStreak, totalCorrect, totalWrong, topics } = EMPTY_PROGRESS;
  await setDoc(doc(db, 'users', uid, 'kids', kidId), {
    ...profileFields(input),
    nameEnc: input.firstName?.trim() ? await encryptName(kidId, input.firstName) : '',
    childId,
    stars,
    streak,
    bestStreak,
    totalCorrect,
    totalWrong,
    topics,
    badges: [],
    resetEpoch: toProgress(user.data()).resetEpoch,
    updatedAt: serverTimestamp(),
  });
}

export async function updateChild(uid: string, kidId: KidId, input: ChildInput): Promise<void> {
  const name =
    input.firstName === undefined
      ? {}
      : { nameEnc: input.firstName.trim() ? await encryptName(kidId, input.firstName) : '' };
  await updateDoc(doc(db, 'users', uid, 'kids', kidId), {
    ...profileFields(input),
    ...name,
    updatedAt: serverTimestamp(),
  });
}

export const setMaxTries = (uid: string, kidId: KidId, maxTries: number): Promise<void> =>
  updateDoc(doc(db, 'users', uid, 'kids', kidId), { maxTries, updatedAt: serverTimestamp() });

/**
 * Clears progress for one child, or for all of them. Every child moves to the next reset number, so an older
 * copy on any device can never bring the old stars back.
 */
export async function resetProgress(
  uid: string,
  kids: readonly CloudKid[],
  kidId?: KidId,
): Promise<void> {
  const resetEpoch = Math.max(0, ...kids.map((k) => k.progress.resetEpoch)) + 1;
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), {
    lastActiveDate: new Date().toISOString().slice(0, 10),
    locale: 'en',
    resetEpoch,
  });
  for (const kid of kids) {
    const { stars, streak, bestStreak, totalCorrect, totalWrong, topics } = EMPTY_PROGRESS;
    batch.update(doc(db, 'users', uid, 'kids', kid.kidId), {
      ...(kidId === undefined || kid.kidId === kidId
        ? { stars, streak, bestStreak, totalCorrect, totalWrong, topics, badges: [] }
        : {}),
      resetEpoch,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export const removeChild = (uid: string, kidId: KidId): Promise<void> =>
  deleteDoc(doc(db, 'users', uid, 'kids', kidId));

export const exportMyData = async (): Promise<string> =>
  JSON.stringify(await call<unknown>('exportMyData'), null, 2);

export async function deleteMyAccount(): Promise<void> {
  const uid = currentUid();
  await call('deleteAccount');
  if (uid) await wipeFamilyData(uid);
  await signOut(auth).catch(() => {});
  try {
    await googleSignin().signOut();
  } catch {
    // The account is already gone.
  }
}
