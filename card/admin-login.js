const form = document.querySelector("#admin-login-form");
const message = document.querySelector("#admin-login-message");
const submitButton = form.querySelector('button[type="submit"]');

async function checkExistingSession() {
  try {
    const response = await fetch("/api/admin/session", {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (response.ok) {
      window.location.replace("admin.html");
    } else if (response.status !== 401) {
      message.textContent = "Admin sign-in is unavailable. Check the Vercel environment variables.";
    }
  } catch (error) {
    console.error("Could not check the admin session.", error);
    message.textContent = "Could not reach the sign-in service. Try again when online.";
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "";
  submitButton.disabled = true;

  let response;
  try {
    response = await fetch("/api/admin/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: form.elements.username.value,
        password: form.elements.password.value,
      }),
    });
  } catch (error) {
    console.error("Could not reach the admin sign-in service.", error);
    message.textContent = "Could not reach the sign-in service. Check your connection and try again.";
    submitButton.disabled = false;
    return;
  }

  if (response.ok) {
    window.location.replace("admin.html");
    return;
  }
  if (response.status === 401) {
    message.textContent = "Incorrect username or password.";
    form.elements.password.value = "";
  } else if (response.status === 503) {
    message.textContent = "Admin sign-in is not configured for this deployment.";
  } else {
    message.textContent = "Sign-in failed. Please try again.";
  }
  submitButton.disabled = false;
});

checkExistingSession();
