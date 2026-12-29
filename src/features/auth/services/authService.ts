import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  User,
} from 'firebase/auth';
import { auth } from './firebase';
import {
  clearStoredSession,
  saveStoredSession,
} from './secureSession';
import { deleteUserData } from './userDataService';

const DELETE_DATA_TIMEOUT_MS = 30000;

export class DeleteAccountTimeoutError extends Error {
  constructor() {
    super('Deleting account data timed out.');
    this.name = 'DeleteAccountTimeoutError';
  }
}

export async function signUpWithEmail(
  email: string,
  password: string
): Promise<User> {
  const result = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );

  await saveStoredSession({
    uid: result.user.uid,
    email: result.user.email,
  });

  return result.user;
}

export async function logInWithEmail(
  email: string,
  password: string
): Promise<User> {
  const result = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );

  await saveStoredSession({
    uid: result.user.uid,
    email: result.user.email,
  });

  return result.user;
}

export async function logOut(): Promise<void> {
  await signOut(auth);
  await clearStoredSession();
}

export async function sendResetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function deleteAccount(password: string): Promise<void> {
  const user = auth.currentUser;

  if (!user?.email) {
    throw new Error('No signed-in account to delete.');
  }

  await reauthenticateWithCredential(
    user,
    EmailAuthProvider.credential(user.email, password)
  );

  await withTimeout(deleteUserData(user.uid), DELETE_DATA_TIMEOUT_MS);

  // The login goes last, so a failure above can be retried.
  await deleteUser(user);
  await clearStoredSession().catch(() => {});
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new DeleteAccountTimeoutError()), ms);
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
