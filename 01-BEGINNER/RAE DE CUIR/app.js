import { getSupabaseClient, isSupabaseConfigured } from "./supabase-client.js";

const previewProducts = [
  { id: "solene-tote", name: "Solène Everyday Tote", category: "Bags", price: 148000, label: "Bestseller", image: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80", alt_text: "Structured brown leather tote bag", inventory: 8 },
  { id: "marais-crossbody", name: "Marais Crossbody", category: "Bags", price: 126000, label: "Just in", image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80", alt_text: "Minimal leather shoulder bag", inventory: 6 },
  { id: "weekend-carryall", name: "Weekend Carryall", category: "Bags", price: 188000, label: "", image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80", alt_text: "Classic leather carryall bag", inventory: 3 },
  { id: "mini-shoulder", name: "The Mini Shoulder", category: "Bags", price: 112000, label: "", image: "https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=800&q=80", alt_text: "Compact everyday shoulder bag", inventory: 5 },
  { id: "fold-wallet", name: "Fold Card Wallet", category: "Small leather", price: 48000, label: "Small but mighty", image: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=800&q=80", alt_text: "Slim leather wallet", inventory: 12 },
  { id: "key-loop", name: "Everyday Key Loop", category: "Small leather", price: 28000, label: "", image: "https://images.unsplash.com/photo-1614179689702-355944cd0918?auto=format&fit=crop&w=800&q=80", alt_text: "Leather key holder", inventory: 15 },
  { id: "weekender-mug", name: "Sunday Stoneware Mug", category: "Everyday finds", price: 34000, label: "A little ritual", image: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=80", alt_text: "Handmade ceramic coffee mug", inventory: 7 },
  { id: "linen-journal", name: "Linen Daybook", category: "Everyday finds", price: 24000, label: "", image: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=800&q=80", alt_text: "Open notebook and stationery", inventory: 9 },
];

const deliveryZones = [
  { label: "Lagos", estimate: 5000, states: ["Lagos"] },
  { label: "South West", estimate: 7000, states: ["Ekiti", "Ogun", "Ondo", "Osun", "Oyo"] },
  { label: "South East & South South", estimate: 10000, states: ["Abia", "Anambra", "Akwa Ibom", "Bayelsa", "Cross River", "Delta", "Ebonyi", "Edo", "Enugu", "Imo", "Rivers"] },
  { label: "North Central & FCT", estimate: 12000, states: ["Benue", "Federal Capital Territory", "Kogi", "Kwara", "Nasarawa", "Niger", "Plateau"] },
  { label: "North West", estimate: 14000, states: ["Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Sokoto", "Zamfara"] },
  { label: "North East", estimate: 16000, states: ["Adamawa", "Bauchi", "Borno", "Gombe", "Taraba", "Yobe"] },
];

const productGrid = document.querySelector("#product-grid");
const categoryTabs = document.querySelector("#category-tabs");
const searchInput = document.querySelector("#search-input");
const sortSelect = document.querySelector("#sort-select");
const resultsMessage = document.querySelector("#results-message");
const catalogStatus = document.querySelector("#catalog-status");
const cartOverlay = document.querySelector("#cart-overlay");
const cartItems = document.querySelector("#cart-items");
const cartEmpty = document.querySelector("#cart-empty");
const cartSummary = document.querySelector("#cart-summary");
const cartCount = document.querySelector("#cart-count");
const cartTitleCount = document.querySelector("#cart-title-count");
const cartSubtotal = document.querySelector("#cart-subtotal");
const checkoutDialog = document.querySelector("#checkout-dialog");
const deliveryState = document.querySelector("#delivery-state");
const estimateSubtotal = document.querySelector("#estimate-subtotal");
const estimateShipping = document.querySelector("#estimate-shipping");
const estimateTotal = document.querySelector("#estimate-total");

let products = previewProducts;
let activeCategory = "All";
let cart = loadCart();

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("rae-de-cuir-cart") || "[]");
    if (!Array.isArray(saved)) throw new Error("Saved bag is not a list.");
    return saved.filter((item) =>
      item &&
      typeof item.id === "string" &&
      Number.isInteger(item.quantity) &&
      item.quantity > 0 &&
      item.quantity <= 99
    );
  } catch {
    catalogStatus.textContent = "Your saved bag could not be read, so it was started fresh.";
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem("rae-de-cuir-cart", JSON.stringify(cart));
  } catch {
    catalogStatus.textContent = "Your bag is available for this visit, but browser storage is unavailable.";
  }
}

function formatPrice(amount) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getDeliveryEstimate(state) {
  const zone = deliveryZones.find((entry) => entry.states.includes(state));
  return zone ? { zone: zone.label, amount: zone.estimate } : null;
}

function populateDeliveryStates() {
  deliveryZones.forEach((zone) => {
    zone.states.forEach((state) => {
      const option = document.createElement("option");
      option.value = state;
      option.textContent = state;
      deliveryState.append(option);
    });
  });
}

function renderDeliveryEstimate() {
  const subtotal = cart.reduce((total, item) => {
    const product = products.find((entry) => entry.id === item.id);
    return total + (product ? product.price * item.quantity : 0);
  }, 0);
  const estimate = getDeliveryEstimate(deliveryState.value);
  estimateSubtotal.textContent = formatPrice(subtotal);
  estimateShipping.textContent = estimate ? `${formatPrice(estimate.amount)} · ${estimate.zone}` : "Choose a state";
  estimateTotal.textContent = estimate ? formatPrice(subtotal + estimate.amount) : "Choose a state";
}

function renderCategories() {
  const counts = products.reduce((map, product) => {
    map.set(product.category, (map.get(product.category) || 0) + 1);
    return map;
  }, new Map());
  if (activeCategory !== "All" && !counts.has(activeCategory)) activeCategory = "All";
  const categories = ["All", ...counts.keys()];
  categoryTabs.replaceChildren();
  categories.forEach((category) => {
    const button = document.createElement("button");
    button.className = `category-tab${category === activeCategory ? " active" : ""}`;
    button.type = "button";
    button.dataset.category = category;
    button.setAttribute("aria-pressed", String(category === activeCategory));
    button.append(document.createTextNode(category === "All" ? "Everything " : `${category} `));
    const count = document.createElement("span");
    count.textContent = String(category === "All" ? products.length : counts.get(category)).padStart(2, "0");
    button.append(count);
    categoryTabs.append(button);
  });
}

function visibleProducts() {
  const term = searchInput.value.trim().toLocaleLowerCase();
  const matches = products.filter((product) => {
    const categoryMatches = activeCategory === "All" || product.category === activeCategory;
    const termMatches = !term || `${product.name} ${product.category}`.toLocaleLowerCase().includes(term);
    return categoryMatches && termMatches;
  });
  const sort = sortSelect.value;
  if (sort === "price-low") matches.sort((a, b) => a.price - b.price);
  if (sort === "price-high") matches.sort((a, b) => b.price - a.price);
  if (sort === "name") matches.sort((a, b) => a.name.localeCompare(b.name));
  return matches;
}

function createProductCard(product) {
  const article = document.createElement("article");
  article.className = "product-card";
  const imageWrap = document.createElement("div");
  imageWrap.className = "product-image-wrap";
  const image = document.createElement("img");
  image.className = "product-image";
  image.src = product.image;
  image.alt = product.alt_text || product.name;
  image.loading = "lazy";
  imageWrap.append(image);

  if (product.label) {
    const badge = document.createElement("span");
    badge.className = "product-badge";
    badge.textContent = product.label;
    imageWrap.append(badge);
  }

  const addButton = document.createElement("button");
  addButton.className = "quick-add";
  addButton.type = "button";
  addButton.dataset.add = product.id;
  addButton.disabled = product.inventory < 1;
  addButton.textContent = product.inventory < 1 ? "Sold out" : `Add to bag — ${formatPrice(product.price)}`;
  addButton.setAttribute("aria-label", product.inventory < 1 ? `${product.name} is sold out` : `Add ${product.name} to bag`);
  imageWrap.append(addButton);
  article.append(imageWrap);

  const meta = document.createElement("div");
  meta.className = "product-meta";
  const nameAndCategory = document.createElement("div");
  const name = document.createElement("h3");
  name.className = "product-name";
  name.textContent = product.name;
  const category = document.createElement("p");
  category.className = "product-category";
  category.textContent = product.category;
  nameAndCategory.append(name, category);
  const price = document.createElement("p");
  price.className = "product-price";
  price.textContent = formatPrice(product.price);
  meta.append(nameAndCategory, price);
  article.append(meta);
  return article;
}

function renderProducts() {
  const visible = visibleProducts();
  resultsMessage.textContent = `${visible.length} ${visible.length === 1 ? "piece" : "pieces"} to discover`;
  productGrid.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement("p");
    empty.className = "no-results";
    empty.textContent = "Nothing here just yet. Try another search.";
    productGrid.append(empty);
    return;
  }
  visible.forEach((product) => productGrid.append(createProductCard(product)));
}

function addToCart(id) {
  const product = products.find((entry) => entry.id === id);
  if (!product || product.inventory < 1) return;
  const existing = cart.find((item) => item.id === id);
  if (existing) {
    if (existing.quantity >= Math.min(99, product.inventory)) return;
    existing.quantity += 1;
  } else {
    cart.push({ id, quantity: 1 });
  }
  saveCart();
  renderCart();
}

function updateQuantity(id, amount) {
  const item = cart.find((entry) => entry.id === id);
  const product = products.find((entry) => entry.id === id);
  if (!item || !product) return;
  item.quantity += amount;
  if (item.quantity <= 0) cart = cart.filter((entry) => entry.id !== id);
  if (item.quantity > Math.min(99, product.inventory)) item.quantity = Math.min(99, product.inventory);
  if (item.quantity < 1) cart = cart.filter((entry) => entry.id !== id);
  saveCart();
  renderCart();
}

function renderCart() {
  cart = cart.flatMap((item) => {
    const product = products.find((entry) => entry.id === item.id);
    if (!product || product.inventory < 1) return [];
    return [{ ...item, quantity: Math.min(item.quantity, product.inventory, 99) }];
  });
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce((total, item) => {
    const product = products.find((entry) => entry.id === item.id);
    return total + product.price * item.quantity;
  }, 0);
  cartCount.textContent = count;
  cartTitleCount.textContent = `(${count})`;
  cartEmpty.hidden = count > 0;
  cartSummary.hidden = count === 0;
  cartItems.replaceChildren();
  cart.forEach((item) => {
    const product = products.find((entry) => entry.id === item.id);
    const line = document.createElement("article");
    line.className = "cart-line";
    const image = document.createElement("img");
    image.src = product.image;
    image.alt = "";
    const details = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = product.name;
    const category = document.createElement("p");
    category.textContent = product.category;
    const quantity = document.createElement("div");
    quantity.className = "quantity-control";
    quantity.setAttribute("aria-label", `Quantity for ${product.name}`);
    const decrement = document.createElement("button");
    decrement.type = "button";
    decrement.dataset.quantity = product.id;
    decrement.dataset.change = "-1";
    decrement.setAttribute("aria-label", `Remove one ${product.name}`);
    decrement.textContent = "−";
    const amount = document.createElement("span");
    amount.textContent = String(item.quantity);
    const increment = document.createElement("button");
    increment.type = "button";
    increment.dataset.quantity = product.id;
    increment.dataset.change = "1";
    increment.setAttribute("aria-label", `Add one ${product.name}`);
    increment.disabled = item.quantity >= Math.min(99, product.inventory);
    increment.textContent = "+";
    quantity.append(decrement, amount, increment);
    details.append(name, category, quantity);

    const price = document.createElement("div");
    price.className = "cart-line-price";
    price.append(document.createTextNode(formatPrice(product.price * item.quantity)));
    const remove = document.createElement("button");
    remove.className = "remove-item";
    remove.type = "button";
    remove.dataset.remove = product.id;
    remove.textContent = "Remove";
    price.append(remove);
    line.append(image, details, price);
    cartItems.append(line);
  });
  cartSubtotal.textContent = formatPrice(subtotal);
  renderDeliveryEstimate();
}

async function loadLiveProducts() {
  if (!isSupabaseConfigured()) {
    catalogStatus.textContent = "Preview catalogue. Connect Supabase to publish and manage live products.";
    renderCategories();
    renderProducts();
    renderCart();
    return;
  }
  catalogStatus.textContent = "Loading the live collection…";
  try {
    const supabase = await getSupabaseClient();
    const { data, error } = await supabase
      .from("products")
      .select("id, name, category, description, price, image_url, inventory, label, alt_text")
      .eq("is_active", true)
      .order("created_at", { ascending: false });
    if (error) throw error;
    products = data.map((product) => ({
      ...product,
      price: Number(product.price),
      image: product.image_url,
      inventory: Number(product.inventory),
    }));
    catalogStatus.textContent = "";
  } catch (error) {
    catalogStatus.textContent = `Live products could not be loaded: ${error.message}. Showing the preview collection instead.`;
    products = previewProducts;
  }
  renderCategories();
  renderProducts();
  renderCart();
}

categoryTabs.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  renderCategories();
  renderProducts();
});

document.querySelectorAll("[data-nav-category]").forEach((link) => {
  link.addEventListener("click", () => {
    activeCategory = link.dataset.navCategory;
    renderCategories();
    renderProducts();
  });
});

searchInput.addEventListener("input", renderProducts);
sortSelect.addEventListener("change", renderProducts);
productGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");
  if (button) addToCart(button.dataset.add);
});
cartItems.addEventListener("click", (event) => {
  const quantityButton = event.target.closest("[data-quantity]");
  const removeButton = event.target.closest("[data-remove]");
  if (quantityButton) updateQuantity(quantityButton.dataset.quantity, Number(quantityButton.dataset.change));
  if (removeButton) {
    cart = cart.filter((item) => item.id !== removeButton.dataset.remove);
    saveCart();
    renderCart();
  }
});

function openCart() {
  cartOverlay.hidden = false;
  document.body.style.overflow = "hidden";
  cartOverlay.querySelector("[data-close-cart]").focus();
}

function closeCart() {
  cartOverlay.hidden = true;
  document.body.style.overflow = "";
  document.querySelector("#cart-trigger").focus();
}

document.querySelector("#cart-trigger").addEventListener("click", openCart);
cartOverlay.addEventListener("click", (event) => {
  if (event.target.matches("[data-close-cart]")) closeCart();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !cartOverlay.hidden) closeCart();
});
document.querySelector("#checkout-trigger").addEventListener("click", () => {
  if (!cart.length) return;
  renderDeliveryEstimate();
  checkoutDialog.showModal();
});
document.querySelector("#close-checkout").addEventListener("click", () => checkoutDialog.close());
document.querySelector("#close-estimate").addEventListener("click", () => checkoutDialog.close());
deliveryState.addEventListener("change", renderDeliveryEstimate);

populateDeliveryStates();
renderCategories();
renderProducts();
renderCart();
loadLiveProducts();
