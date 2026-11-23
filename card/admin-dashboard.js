const dashboardMessage = document.querySelector("#admin-dashboard-message");
const logoutButton = document.querySelector("#admin-logout");

async function loadAdminDetails() {
  let response;
  try {
    response = await fetch("/api/admin/session", {
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch (error) {
    console.error("Could not load the admin dashboard.", error);
    dashboardMessage.textContent = "Could not reach the admin service. Try again when online.";
    return;
  }

  if (response.status === 401) {
    window.location.replace("admin-login.html");
    return;
  }
  if (!response.ok) {
    dashboardMessage.textContent = response.status === 503
      ? "Admin access is not configured for this deployment."
      : "Could not load account details. Please try again.";
    return;
  }

  try {
    const details = await response.json();
    document.querySelector("#admin-name").textContent = details.username;
    document.querySelector("#admin-username").textContent = details.username;
    const email = document.querySelector("#admin-email");
    email.textContent = details.email;
    email.href = `mailto:${details.email}`;
    const phone = document.querySelector("#admin-phone");
    phone.textContent = details.phone;
    phone.href = `tel:${details.phone.replace(/[^\d+]/g, "")}`;
  } catch (error) {
    console.error("The admin service returned invalid account details.", error);
    dashboardMessage.textContent = "Could not read account details. Please try again.";
  }
}

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  dashboardMessage.textContent = "";
  try {
    const response = await fetch("/api/admin/logout", {
      method: "POST",
      credentials: "same-origin",
    });
    if (!response.ok) {
      throw new Error(`Sign-out failed with status ${response.status}.`);
    }
    window.location.replace("admin-login.html");
  } catch (error) {
    console.error("Could not sign out from the admin dashboard.", error);
    dashboardMessage.textContent = "Could not sign out. Please try again.";
    logoutButton.disabled = false;
  }
});

loadAdminDetails();
