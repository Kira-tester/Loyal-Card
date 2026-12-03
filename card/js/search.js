import { getActiveProducts } from "./db.js";

const form = document.querySelector("#search-form");
const input = document.querySelector("#search-input");
const results = document.querySelector("#search-results");
let products = [];

function render(query = "") {
  const normalized = query.trim().toLowerCase();
  const matches = normalized
    ? products.filter((product) => [product.name, product.description, product.category]
        .join(" ").toLowerCase().includes(normalized))
    : products;
  results.replaceChildren();
  if (!matches.length) {
    const empty = document.createElement("p");
    empty.className = "availability-note";
    empty.textContent = normalized ? "No matching products found." : "No active products are available.";
    results.append(empty);
    return;
  }
  matches.forEach((product) => {
    const item = document.createElement("article");
    item.className = "search-result";
    const title = document.createElement("strong");
    title.textContent = product.name;
    const meta = document.createElement("span");
    meta.textContent = `${product.category || ""} · ₹${Number(product.price).toFixed(2)}`;
    item.append(title, meta);
    results.append(item);
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  render(input.value);
});

getActiveProducts().then((data) => {
  products = data;
  render();
}).catch(() => render());
