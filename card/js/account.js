import { ensureProfile } from "./db.js";
import {
  firebaseIsConfigured,
  sendOtp,
  verifyOtp,
  signOutCustomer,
  subscribeToAuth,
} from "./auth.js";

const guest = document.querySelector("#account-guest");
const signedIn = document.querySelector("#account-signed-in");
const phoneForm = document.querySelector("#phone-login-form");
const otpForm = document.querySelector("#otp-form");
const message = document.querySelector("#account-message");

phoneForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!firebaseIsConfigured()) {
    message.textContent = "Phone sign-in is not configured yet.";
    return;
  }
  const phone = phoneForm.elements.phone.value.trim();
  const submit = phoneForm.querySelector("button");
  submit.disabled = true;
  try {
    await sendOtp(phone, "recaptcha-container");
    otpForm.hidden = false;
    message.textContent = "Enter the code sent to your phone.";
  } catch (error) {
    message.textContent = error.message || "Could not send the verification code.";
  } finally {
    submit.disabled = false;
  }
});

otpForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = otpForm.querySelector("button");
  submit.disabled = true;
  try {
    await verifyOtp(otpForm.elements.code.value.trim());
  } catch (error) {
    message.textContent = error.message || "The verification code is not valid.";
  } finally {
    submit.disabled = false;
  }
});

document.querySelector("#account-signout").addEventListener("click", async () => {
  await signOutCustomer();
});

subscribeToAuth(async (user) => {
  guest.hidden = Boolean(user);
  signedIn.hidden = !user;
  if (!user) {
    message.textContent = firebaseIsConfigured()
      ? ""
      : "Add the Firebase and Supabase public configuration to enable customer accounts.";
    return;
  }
  document.querySelector("#account-phone").textContent = user.phoneNumber || "Phone account";
  try {
    await ensureProfile(user);
  } catch (error) {
    message.textContent = "Signed in, but the profile could not be saved.";
  }
});
