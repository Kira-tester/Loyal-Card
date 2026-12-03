import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { FIREBASE_CONFIG } from "./config.js";

export function firebaseIsConfigured() {
  return Object.values(FIREBASE_CONFIG).every((value) => typeof value === "string" && value.length > 0);
}

const app = firebaseIsConfigured() ? initializeApp(FIREBASE_CONFIG) : null;
export const auth = app ? getAuth(app) : null;
let confirmationResult = null;
let recaptchaVerifier = null;

export function setupRecaptcha(containerId) {
  if (!auth) throw new Error("Firebase is not configured.");
  if (recaptchaVerifier) return recaptchaVerifier;
  recaptchaVerifier = new RecaptchaVerifier(auth, containerId, { size: "invisible" });
  return recaptchaVerifier;
}

export async function sendOtp(phone, containerId) {
  if (!auth) throw new Error("Firebase is not configured.");
  setupRecaptcha(containerId);
  confirmationResult = await signInWithPhoneNumber(auth, phone, recaptchaVerifier);
  return true;
}

export async function verifyOtp(code) {
  if (!confirmationResult) throw new Error("Request an OTP before verifying the code.");
  return confirmationResult.confirm(code);
}

export function signOutCustomer() {
  return auth ? signOut(auth) : Promise.resolve();
}

export function subscribeToAuth(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}
