import {
  firebaseIsConfigured,
  sendOtp,
  verifyOtp,
  signOutCustomer,
  subscribeToAuth,
} from "./js/auth.js";
import {
  isAdmin,
  getAdminOrders,
  getAdminProducts,
  getStampSetting,
  saveStampSetting,
  saveProduct,
  updateOrderStatus,
  getAdminCustomers,
  getAdminLoyaltyCards,
  listProductImages,
  uploadProductImage,
  deleteProductImage,
  supabase,
} from "./js/db.js";

const login = document.querySelector("#admin-login");
const denied = document.querySelector("#admin-access-denied");
const shell = document.querySelector("#admin-shell");
const loginMessage = document.querySelector("#admin-login-message");
const phoneForm = document.querySelector("#admin-phone-form");
const otpForm = document.querySelector("#admin-otp-form");
let authorized = false;
let productsCache = [];
let ordersCache = [];

function textElement(tag, text, className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function showToast(message, isError = false) {
  const toast = document.querySelector("#admin-toast");
  toast.textContent = message;
  toast.className = `admin-toast is-visible${isError ? " is-error" : ""}`;
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    toast.className = "admin-toast";
  }, 3500);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function formatMoney(value) {
  return `₹${Number(value || 0).toFixed(2)}`;
}

function table(container, headings, rows) {
  container.replaceChildren();
  const tableElement = document.createElement("table");
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  headings.forEach((heading) => headerRow.append(textElement("th", heading)));
  thead.append(headerRow);
  tableElement.append(thead);
  const tbody = document.createElement("tbody");
  rows.forEach((cells) => {
    const row = document.createElement("tr");
    cells.forEach((cell) => {
      const td = document.createElement("td");
      if (cell instanceof Node) td.append(cell);
      else td.textContent = cell;
      row.append(td);
    });
    tbody.append(row);
  });
  tableElement.append(tbody);
  container.append(tableElement);
}

function emptyTable(container, message) {
  container.replaceChildren(textElement("p", message, "admin-empty"));
}

phoneForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!firebaseIsConfigured()) {
    loginMessage.textContent = "Firebase phone sign-in is not configured.";
    return;
  }
  const phone = phoneForm.elements.phone.value.trim();
  const submit = phoneForm.querySelector("button");
  submit.disabled = true;
  loginMessage.textContent = "";
  try {
    await sendOtp(phone, "recaptcha-container");
    otpForm.hidden = false;
    loginMessage.textContent = "Enter the code sent to your phone.";
  } catch (error) {
    loginMessage.textContent = error.message || "Could not send the verification code.";
  } finally {
    submit.disabled = false;
  }
});

otpForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = otpForm.querySelector("button");
  submit.disabled = true;
  loginMessage.textContent = "";
  try {
    await verifyOtp(otpForm.elements.code.value.trim());
  } catch (error) {
    loginMessage.textContent = error.message || "The verification code is not valid.";
  } finally {
    submit.disabled = false;
  }
});

async function denyAndSignOut() {
  await signOutCustomer();
  login.hidden = false;
  denied.hidden = true;
  shell.hidden = true;
}

document.querySelector("#admin-denied-signout").addEventListener("click", denyAndSignOut);
document.querySelector("#admin-logout").addEventListener("click", async () => {
  await signOutCustomer();
  window.location.replace("account.html");
});

subscribeToAuth(async (user) => {
  login.hidden = true;
  denied.hidden = true;
  shell.hidden = true;
  authorized = false;

  if (!user) {
    login.hidden = false;
    if (!firebaseIsConfigured()) {
      loginMessage.textContent = "Add the public Firebase and Supabase configuration before signing in.";
    }
    return;
  }

  try {
    authorized = await isAdmin();
  } catch (error) {
    denied.hidden = false;
    return;
  }
  if (!authorized) {
    denied.hidden = false;
    return;
  }
  shell.hidden = false;
  await loadDashboard();
});

function openView(viewName) {
  document.querySelectorAll("[data-view-panel]").forEach((panel) => {
    panel.classList.toggle("is-active", panel.dataset.viewPanel === viewName);
  });
  document.querySelectorAll(".admin-nav-item").forEach((item) => {
    item.classList.toggle("is-active", item.dataset.view === viewName);
  });
  const labels = {
    dashboard: "Dashboard", products: "Products", orders: "Orders",
    customers: "Customers", loyalty: "Loyalty & Rewards", media: "Media Library",
    settings: "Website Settings", activity: "Activity Log", security: "Security",
  };
  document.querySelector("#admin-page-label").textContent = labels[viewName] || viewName;
  document.querySelector("#admin-sidebar").classList.remove("is-open");
  document.querySelector("#admin-menu").setAttribute("aria-expanded", "false");

  if (viewName === "products") loadProducts();
  if (viewName === "orders") loadOrders();
  if (viewName === "customers") loadCustomers();
  if (viewName === "loyalty") loadLoyalty();
  if (viewName === "media") loadMedia();
}

document.querySelectorAll(".admin-nav-item").forEach((button) => {
  button.addEventListener("click", () => openView(button.dataset.view));
});
document.querySelectorAll("[data-open-view]").forEach((button) => {
  button.addEventListener("click", () => openView(button.dataset.openView));
});

const sidebar = document.querySelector("#admin-sidebar");
const menu = document.querySelector("#admin-menu");
menu.addEventListener("click", () => {
  const open = sidebar.classList.toggle("is-open");
  menu.setAttribute("aria-expanded", String(open));
});
document.querySelector("#admin-backdrop").addEventListener("click", () => {
  sidebar.classList.remove("is-open");
  menu.setAttribute("aria-expanded", "false");
});

async function loadDashboard() {
  try {
    const [products, orders, customers, cards] = await Promise.all([
      getAdminProducts(), getAdminOrders(), getAdminCustomers(), getAdminLoyaltyCards(),
    ]);
    productsCache = products;
    ordersCache = orders;
    const pending = orders.filter((order) => order.status === "placed").length;
    const kpis = [
      ["Total products", products.length],
      ["Total orders", orders.length],
      ["Total customers", customers.length],
      ["Pending orders", pending],
    ];
    const kpiGrid = document.querySelector("#dashboard-kpis");
    kpiGrid.replaceChildren();
    kpis.forEach(([label, value]) => {
      const card = document.createElement("article");
      card.className = "admin-kpi";
      card.append(textElement("span", label), textElement("strong", String(value)));
      kpiGrid.append(card);
    });

    const statuses = ["placed", "completed", "cancelled"];
    const counts = Object.fromEntries(statuses.map((status) => [status, orders.filter((order) => order.status === status).length]));
    const max = Math.max(1, ...Object.values(counts));
    const breakdown = document.querySelector("#status-breakdown");
    breakdown.replaceChildren();
    statuses.forEach((status) => {
      const row = document.createElement("div");
      row.className = "admin-status-row";
      const track = document.createElement("div");
      track.className = "admin-status-track";
      const fill = document.createElement("i");
      fill.style.width = `${(counts[status] / max) * 100}%`;
      track.append(fill);
      row.append(textElement("span", status[0].toUpperCase() + status.slice(1)), track, textElement("b", String(counts[status])));
      breakdown.append(row);
    });

    const recent = document.querySelector("#recent-orders");
    if (!orders.length) emptyTable(recent, "No orders yet.");
    else table(recent, ["Order", "Date", "Total", "Status"], orders.slice(0, 8).map((order) => [
      `#${order.id.slice(0, 8).toUpperCase()}`, formatDate(order.created_at), formatMoney(order.total),
      statusBadge(order.status),
    ]));
  } catch (error) {
    showToast("Dashboard data could not be loaded.", true);
  }
}

function statusBadge(status) {
  const badge = textElement("span", status[0].toUpperCase() + status.slice(1), `admin-status-badge status-${status}`);
  return badge;
}

async function loadProducts() {
  const container = document.querySelector("#product-list");
  try {
    productsCache = await getAdminProducts();
    renderProducts();
  } catch (error) {
    emptyTable(container, "Products could not be loaded.");
  }
}

function renderProducts() {
  const container = document.querySelector("#product-list");
  const search = document.querySelector("#product-search").value.trim().toLowerCase();
  const category = document.querySelector("#product-category").value;
  const filtered = productsCache.filter((product) =>
    (!search || product.name.toLowerCase().includes(search)) &&
    (!category || product.category === category)
  );
  const categorySelect = document.querySelector("#product-category");
  const categories = [...new Set(productsCache.map((product) => product.category).filter(Boolean))].sort();
  categorySelect.replaceChildren(new Option("All categories", ""));
  categories.forEach((value) => categorySelect.append(new Option(value, value)));
  categorySelect.value = category;
  if (!filtered.length) {
    emptyTable(container, "No products match these filters.");
    return;
  }
  table(container, ["Product", "Category", "Price", "State", "Action"], filtered.map((product) => {
    const productCell = document.createElement("div");
    productCell.className = "admin-product-cell";
    if (product.image_url) {
      const image = document.createElement("img");
      image.className = "admin-product-thumb";
      image.src = product.image_url;
      image.alt = "";
      productCell.append(image);
    } else productCell.append(textElement("div", "", "admin-product-thumb"));
    productCell.append(textElement("strong", product.name));
    const action = document.createElement("button");
    action.type = "button";
    action.className = "admin-table-action";
    action.textContent = "Edit";
    action.addEventListener("click", () => openProductDialog(product));
    return [productCell, product.category || "—", formatMoney(product.price),
      statusBadge(product.active ? "completed" : "cancelled").replaceChildren(document.createTextNode(product.active ? "Active" : "Inactive")),
      action];
  }));
}

document.querySelector("#product-search").addEventListener("input", renderProducts);
document.querySelector("#product-category").addEventListener("change", renderProducts);

const productDialog = document.querySelector("#product-dialog");
const productForm = document.querySelector("#product-form");
function openProductDialog(product = null) {
  productForm.reset();
  productForm.elements.id.value = product?.id || "";
  productForm.elements.name.value = product?.name || "";
  productForm.elements.description.value = product?.description || "";
  productForm.elements.price.value = product?.price || "";
  productForm.elements.category.value = product?.category || "";
  productForm.elements.image_url.value = product?.image_url || "";
  productForm.elements.active.checked = product ? Boolean(product.active) : true;
  document.querySelector("#product-dialog-title").textContent = product ? "Edit product" : "Add product";
  productDialog.showModal();
}
document.querySelector("#add-product").addEventListener("click", () => openProductDialog());
document.querySelectorAll(".admin-dialog-close").forEach((button) => button.addEventListener("click", () => productDialog.close()));
productDialog.addEventListener("cancel", (event) => event.preventDefault() || productDialog.close());

productForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = productForm.querySelector(".admin-dialog-footer button:last-child");
  submit.disabled = true;
  try {
    await saveProduct({
      id: productForm.elements.id.value || null,
      name: productForm.elements.name.value.trim(),
      description: productForm.elements.description.value.trim(),
      price: productForm.elements.price.value,
      category: productForm.elements.category.value.trim(),
      image_url: productForm.elements.image_url.value.trim(),
      active: productForm.elements.active.checked,
    });
    productDialog.close();
    showToast("Product saved.");
    await loadProducts();
  } catch (error) {
    document.querySelector("#product-form-message").textContent = "Product could not be saved.";
  } finally {
    submit.disabled = false;
  }
});

async function loadOrders() {
  const container = document.querySelector("#order-list");
  try {
    ordersCache = await getAdminOrders();
    renderOrders();
  } catch (error) {
    emptyTable(container, "Orders could not be loaded.");
  }
}

function renderOrders() {
  const container = document.querySelector("#order-list");
  const search = document.querySelector("#order-search").value.trim().toLowerCase();
  const status = document.querySelector("#order-status").value;
  const filtered = ordersCache.filter((order) =>
    (!search || order.id.toLowerCase().includes(search)) &&
    (!status || order.status === status)
  );
  if (!filtered.length) {
    emptyTable(container, "No orders match these filters.");
    return;
  }
  table(container, ["Order", "Date", "Items", "Total", "Status"], filtered.map((order) => {
    const select = document.createElement("select");
    ["placed", "completed", "cancelled"].forEach((value) => {
      select.append(new Option(value[0].toUpperCase() + value.slice(1), value));
    });
    select.value = order.status;
    select.setAttribute("aria-label", `Status for order ${order.id}`);
    select.addEventListener("change", async () => {
      if (!["placed", "completed", "cancelled"].includes(select.value)) return;
      if (select.value === "cancelled" && !window.confirm("Cancel this order? This can update loyalty stamps through the database trigger.")) {
        select.value = order.status;
        return;
      }
      select.disabled = true;
      try {
        await updateOrderStatus(order.id, select.value);
        showToast("Order status updated.");
        await loadOrders();
      } catch (error) {
        select.disabled = false;
        select.value = order.status;
        showToast("Order status could not be updated.", true);
      }
    });
    return [`#${order.id.slice(0, 8).toUpperCase()}`, formatDate(order.created_at),
      Array.isArray(order.items) ? String(order.items.length) : "—", formatMoney(order.total), select];
  }));
}
document.querySelector("#order-search").addEventListener("input", renderOrders);
document.querySelector("#order-status").addEventListener("change", renderOrders);

async function loadCustomers() {
  const container = document.querySelector("#customer-list");
  try {
    const [customers, cards, orders] = await Promise.all([
      getAdminCustomers(), getAdminLoyaltyCards(), getAdminOrders(),
    ]);
    if (!customers.length) {
      emptyTable(container, "No customers found.");
      return;
    }
    table(container, ["Customer", "Phone", "Joined", "Orders", "Loyalty"], customers.map((customer) => {
      const card = cards.find((item) => item.user_id === customer.id);
      const orderCount = orders.filter((order) => order.user_id === customer.id).length;
      return [customer.name || "Customer", customer.phone || "—", formatDate(customer.created_at),
        String(orderCount), card ? `${card.stamps}/${card.stamps_required}${card.completed ? " · Reward available" : ""}` : "0"];
    }));
  } catch (error) {
    emptyTable(container, "Customers could not be loaded.");
  }
}

async function loadLoyalty() {
  const target = await getStampSetting();
  document.querySelector("#stamp-target").value = target;
  try {
    const cards = await getAdminLoyaltyCards();
    const container = document.querySelector("#loyalty-list");
    if (!cards.length) emptyTable(container, "No loyalty cards found.");
    else table(container, ["Customer", "Stamps", "Target", "Progress", "Reward"], cards.map((card) => [
      card.user_id.slice(0, 12), String(card.stamps), String(card.stamps_required),
      `${Math.min(100, Math.round((card.stamps / card.stamps_required) * 100))}%`,
      card.completed ? "Available" : "Not available",
    ]));
    const overview = document.querySelector("#loyalty-overview");
    overview.replaceChildren();
    [
      ["Members", cards.length],
      ["Rewards available", cards.filter((card) => card.completed).length],
    ].forEach(([label, value]) => {
      const item = document.createElement("div");
      item.append(textElement("span", label), textElement("strong", String(value)));
      overview.append(item);
    });
  } catch (error) {
    emptyTable(document.querySelector("#loyalty-list"), "Loyalty cards could not be loaded.");
  }
}

document.querySelector("#stamp-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const target = Number(document.querySelector("#stamp-target").value);
  if (!Number.isInteger(target) || target < 1 || target > 100) {
    showToast("Enter a whole number from 1 to 100.", true);
    return;
  }
  if (!window.confirm("Changing the stamp target affects how progress is displayed. Continue?")) return;
  try {
    await saveStampSetting(target);
    showToast("Stamp target saved.");
  } catch (error) {
    showToast("Stamp target could not be saved.", true);
  }
});

async function loadMedia() {
  const grid = document.querySelector("#media-grid");
  try {
    const files = await listProductImages();
    const publicFiles = files.filter((file) => file.name && file.name !== ".emptyFolderPlaceholder");
    if (!publicFiles.length) {
      emptyTable(grid, "No images uploaded yet.");
      return;
    }
    grid.replaceChildren();
    publicFiles.forEach((file) => {
      const { data } = supabase.storage.from("product-images").getPublicUrl(file.name);
      const card = document.createElement("article");
      card.className = "admin-media-item";
      const image = document.createElement("img");
      image.src = data.publicUrl;
      image.alt = file.name;
      const meta = document.createElement("div");
      meta.className = "admin-media-meta";
      meta.append(textElement("strong", file.name), textElement("span", `${Math.round((file.metadata?.size || 0) / 1024)} KB`));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Delete";
      remove.addEventListener("click", async () => {
        if (!window.confirm("Delete this image?")) return;
        try {
          await deleteProductImage(file.name);
          showToast("Image deleted.");
          await loadMedia();
        } catch (error) {
          showToast("Image could not be deleted.", true);
        }
      });
      meta.append(remove);
      card.append(image, meta);
      grid.append(card);
    });
  } catch (error) {
    emptyTable(grid, "Media could not be loaded.");
  }
}

document.querySelector("#media-upload").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    await uploadProductImage(file);
    showToast("Image uploaded.");
    await loadMedia();
  } catch (error) {
    showToast("Image could not be uploaded.", true);
  } finally {
    event.target.value = "";
  }
});
