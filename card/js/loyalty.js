import { subscribeToAuth } from "./auth.js";
import { getOwnCard } from "./db.js";

const grid = document.querySelector("#stamp-grid");
const number = document.querySelector("#stamp-number");
const message = document.querySelector("#loyalty-message");

function render(card) {
  const stamps = card?.stamps || 0;
  const required = card?.stamps_required || 10;
  number.textContent = `${stamps} / ${required} stamps`;
  grid.setAttribute("aria-label", `${stamps} of ${required} stamps collected`);
  grid.replaceChildren();
  for (let index = 0; index < required; index += 1) {
    const slot = document.createElement("span");
    slot.className = `stamp-slot${index < stamps ? " filled" : ""}`;
    slot.textContent = index < stamps ? "✳" : "·";
    grid.append(slot);
  }
  message.textContent = card?.completed
    ? "Your reward is ready."
    : `${required - stamps} stamps until your reward.`;
}

render(null);
subscribeToAuth(async (user) => {
  if (!user) {
    message.textContent = "Sign in to view your loyalty card.";
    return;
  }
  try {
    render(await getOwnCard());
  } catch (error) {
    message.textContent = "Your loyalty card could not be loaded.";
  }
});
