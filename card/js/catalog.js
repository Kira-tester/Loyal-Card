import { getActiveProducts, supabaseIsConfigured } from "./db.js";

const grid = document.querySelector("#product-grid");
let products = [];

function card(product) {
  const article = document.createElement("article");
  article.className = "product-card";
  if (product.image_url) {
    const image = document.createElement("img");
    image.src = product.image_url;
    image.alt = product.name;
    image.loading = "lazy";
    article.append(image);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "product-placeholder";
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.textContent = "✧";
    article.append(placeholder);
  }
  const copy = document.createElement("div");
  copy.className = "product-card-copy";
  const title = document.createElement("h2");
  title.textContent = product.name;
  const description = document.createElement("p");
  description.textContent = product.description || "";
  const price = document.createElement("strong");
  price.textContent = `₹${Number(product.price).toFixed(2)}`;
  copy.append(title, description, price);
  article.append(copy);
  return article;
}

function render(filter = "all") {
  const visible = filter === "all"
    ? products
    : products.filter((product) => product.category === filter);
  grid.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement("p");
    empty.className = "availability-note";
    empty.textContent = supabaseIsConfigured()
      ? "No active products have been published yet."
      : "Connect Supabase in js/config.js to publish products.";
    grid.append(empty);
    return;
  }
  visible.forEach((product) => grid.append(card(product)));
}

document.querySelectorAll(".filter-chip").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter-chip").forEach((chip) => chip.setAttribute("aria-pressed", "false"));
    button.setAttribute("aria-pressed", "true");
    render(button.dataset.filter);
  });
});

getActiveProducts().then((data) => {
  products = data;
  render();
}).catch(() => {
  render();
});
