// Google's Firebase library, with only what Outworded uses.
import { browserPopupRedirectResolver } from 'firebase/auth';
export {
  browserLocalPersistence, createUserWithEmailAndPassword, deleteUser, getAdditionalUserInfo, GoogleAuthProvider,
  indexedDBLocalPersistence, initializeAuth, inMemoryPersistence, linkWithPopup, onAuthStateChanged, reauthenticateWithPopup, reload, sendEmailVerification, sendPasswordResetEmail,
  signInWithCredential, signInWithEmailAndPassword, signInWithPopup, signOut, unlink, updatePassword, verifyBeforeUpdateEmail,
} from 'firebase/auth';
export { initializeApp } from 'firebase/app';
export { collection, deleteDoc, doc, getDoc, getDocs, initializeFirestore, setDoc } from 'firebase/firestore/lite';

/** Opens Google's page. Phones only let a page open another one straight after a tap, so getGoogleReady() loads what it needs first. */
let only = null;
export class googleWindow extends browserPopupRedirectResolver {
  constructor() {
    if (only) return only;
    super();
    only = this;
  }
}
export const getGoogleReady = auth => new googleWindow()._initialize(auth);
