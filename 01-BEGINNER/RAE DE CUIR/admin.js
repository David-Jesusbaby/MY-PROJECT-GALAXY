import { getSupabaseClient, isSupabaseConfigured } from "./supabase-client.js";

const adminStatus = document.querySelector("#admin-status");
const workspace = document.querySelector("#admin-workspace");
const signoutButton = document.querySelector("#admin-signout");
const productForm = document.querySelector("#product-form");
const productList = document.querySelector("#admin-product-list");
const productCount = document.querySelector("#product-count");
const formFeedback = document.querySelector("#product-form-feedback");
const saveButton = document.querySelector("#save-product");
const cancelButton = document.querySelector("#cancel-edit");
let supabase;
let products = [];

function formatPrice(amount) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

function setStatus(message, kind = "") {
  adminStatus.textContent = message;
  adminStatus.dataset.kind = kind;
  adminStatus.hidden = false;
}

function setWorkspace(allowed) {
  workspace.hidden = !allowed;
  signoutButton.hidden = !allowed;
}

function safeImageSource(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function renderProducts() {
  productCount.textContent = String(products.length);
  productList.replaceChildren();
  if (!products.length) {
    const empty = document.createElement("p");
    empty.className = "admin-empty";
    empty.textContent = "Your collection is waiting for its first piece.";
    productList.append(empty);
    return;
  }
  products.forEach((product) => {
    const row = document.createElement("article");
    row.className = "admin-product";
    const image = document.createElement("img");
    image.src = safeImageSource(product.image_url);
    image.alt = "";
    image.loading = "lazy";

    const details = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = product.name;
    const categoryPrice = document.createElement("p");
    categoryPrice.textContent = `${product.category} · ${formatPrice(product.price)}`;
    const inventory = document.createElement("p");
    inventory.textContent = `Stock: ${product.inventory}`;
    const state = document.createElement("span");
    state.className = `product-status${product.is_active ? "" : " inactive"}`;
    state.textContent = product.is_active ? "Live" : "Hidden";
    details.append(name, categoryPrice, inventory, state);

    const actions = document.createElement("div");
    actions.className = "product-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.dataset.edit = product.id;
    edit.textContent = "Edit";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.dataset.delete = product.id;
    remove.className = "delete-product";
    remove.textContent = "Delete";
    actions.append(edit, remove);
    row.append(image, details, actions);
    productList.append(row);
  });
}

async function loadProducts() {
  const { data, error } = await supabase
    .from("products")
    .select("id, name, category, description, price, image_url, inventory, label, alt_text, is_active")
    .order("created_at", { ascending: false });
  if (error) throw error;
  products = data;
  renderProducts();
}

function resetForm() {
  productForm.reset();
  productForm.elements.id.value = "";
  productForm.elements.inventory.value = "0";
  productForm.elements.is_active.checked = true;
  document.querySelector("#editor-title").textContent = "Add a piece";
  saveButton.textContent = "Save product";
  cancelButton.hidden = true;
  formFeedback.textContent = "";
}

function editProduct(product) {
  productForm.elements.id.value = product.id;
  productForm.elements.name.value = product.name;
  productForm.elements.category.value = product.category;
  productForm.elements.description.value = product.description || "";
  productForm.elements.price.value = String(Math.round(Number(product.price)));
  productForm.elements.image_url.value = product.image_url;
  productForm.elements.inventory.value = String(product.inventory);
  productForm.elements.label.value = product.label || "";
  productForm.elements.alt_text.value = product.alt_text || "";
  productForm.elements.is_active.checked = product.is_active;
  document.querySelector("#editor-title").textContent = "Edit this piece";
  saveButton.textContent = "Save changes";
  cancelButton.hidden = false;
  productForm.elements.name.focus();
}

async function checkAdminAccess() {
  if (!isSupabaseConfigured()) {
    setStatus("Supabase isn’t configured. Add the project URL and publishable key to supabase-config.js, then run supabase/schema.sql in your project.", "error");
    return;
  }
  try {
    supabase = await getSupabaseClient();
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session) {
      setStatus("Sign in with the admin account to open the studio.");
      const link = document.createElement("a");
      link.href = "account.html?next=admin";
      link.textContent = " Sign in";
      adminStatus.append(link);
      return;
    }
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!user) {
      setStatus("Sign in with the admin account to open the studio.");
      const link = document.createElement("a");
      link.href = "account.html?next=admin";
      link.textContent = " Sign in";
      adminStatus.append(link);
      return;
    }
    if (user.app_metadata?.role !== "admin") {
      setStatus("This account doesn’t have studio access. Ask the project owner to grant the admin role.", "error");
      return;
    }
    setStatus(`Signed in as ${user.email}. Product changes are protected by Supabase row-level security.`, "success");
    setWorkspace(true);
    await loadProducts();
  } catch (error) {
    setStatus(`Could not verify admin access: ${error.message}`, "error");
  }
}

productForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!productForm.reportValidity()) return;
  const formData = new FormData(productForm);
  const imageUrl = String(formData.get("image_url")).trim();
  if (!safeImageSource(imageUrl)) {
    formFeedback.textContent = "Use a secure HTTPS image URL.";
    productForm.elements.image_url.focus();
    return;
  }
  const product = {
    name: String(formData.get("name")).trim(),
    category: String(formData.get("category")).trim(),
    description: String(formData.get("description")).trim(),
    price: Number(formData.get("price")),
    image_url: imageUrl,
    inventory: Number(formData.get("inventory")),
    label: String(formData.get("label")).trim(),
    alt_text: String(formData.get("alt_text")).trim(),
    is_active: productForm.elements.is_active.checked,
  };
  if (!Number.isSafeInteger(product.price) || product.price <= 0 || !Number.isInteger(product.inventory) || product.inventory < 0) {
    formFeedback.textContent = "Enter a whole-number price in NGN and a whole-number stock count of zero or more.";
    return;
  }
  saveButton.disabled = true;
  formFeedback.textContent = "";
  try {
    const id = String(formData.get("id"));
    const result = id
      ? await supabase.from("products").update(product).eq("id", id)
      : await supabase.from("products").insert(product);
    if (result.error) throw result.error;
    resetForm();
    await loadProducts();
    setStatus("Product saved. Changes are live in the storefront.", "success");
  } catch (error) {
    formFeedback.textContent = `Could not save product: ${error.message}`;
  } finally {
    saveButton.disabled = false;
  }
});

productList.addEventListener("click", async (event) => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");
  if (editButton) {
    const product = products.find((entry) => entry.id === editButton.dataset.edit);
    if (product) editProduct(product);
  }
  if (deleteButton) {
    const product = products.find((entry) => entry.id === deleteButton.dataset.delete);
    if (!product || !window.confirm(`Permanently delete "${product.name}"?`)) return;
    deleteButton.disabled = true;
    try {
      const { error } = await supabase.from("products").delete().eq("id", product.id);
      if (error) throw error;
      await loadProducts();
      setStatus("Product deleted from the catalogue.", "success");
    } catch (error) {
      setStatus(`Could not delete product: ${error.message}`, "error");
    } finally {
      deleteButton.disabled = false;
    }
  }
});

document.querySelector("#refresh-products").addEventListener("click", async () => {
  try {
    await loadProducts();
    setStatus("Catalogue refreshed.", "success");
  } catch (error) {
    setStatus(`Could not refresh catalogue: ${error.message}`, "error");
  }
});

cancelButton.addEventListener("click", resetForm);
signoutButton.addEventListener("click", async () => {
  signoutButton.disabled = true;
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    window.location.assign("account.html");
  } catch (error) {
    setStatus(`Could not sign out: ${error.message}`, "error");
    signoutButton.disabled = false;
  }
});

checkAdminAccess();
