import { subscribeToAuth } from "./auth.js";
import { getOwnOrders } from "./db.js";

const list = document.querySelector("#history-list");

subscribeToAuth(async (user) => {
  if (!user) {
    list.innerHTML = '<p class="availability-note">Sign in to view your order history.</p>';
    return;
  }
  try {
    const orders = await getOwnOrders();
    list.replaceChildren();
    if (!orders.length) {
      list.innerHTML = '<p class="availability-note">You have no orders yet.</p>';
      return;
    }
    orders.forEach((order) => {
      const item = document.createElement("article");
      item.className = "history-item";
      const date = new Date(order.created_at).toLocaleDateString();
      item.innerHTML = `<h2>Order · ${date}</h2><p>₹${Number(order.total).toFixed(2)}</p><span class="order-status">${order.status}</span>`;
      list.append(item);
    });
  } catch (error) {
    list.innerHTML = '<p class="availability-note">Your order history could not be loaded.</p>';
  }
});
