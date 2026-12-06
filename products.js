import { formatCurrency } from "./currency.js";

import { auth, db, addDoc, updateDoc, deleteDoc } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  collection,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  doc
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// HTML Elements
const productForm = document.getElementById("productForm");
const productName = document.getElementById("productName");
const productCategory = document.getElementById("productCategory");
const costPrice = document.getElementById("costPrice");
const sellingPrice = document.getElementById("sellingPrice");
const stockQuantity = document.getElementById("stockQuantity");

const productMessage = document.getElementById("productMessage");
const productsList = document.getElementById("productsList");
const totalProducts = document.getElementById("totalProducts");
const totalStock = document.getElementById("totalStock");

let currentUser = null;
let unsubscribeProducts = null;

// Currency formatter
const naira = { format: formatCurrency };

// Check Authentication
onAuthStateChanged(auth, (user) => {

  if (!user) {
    window.location.href = "auth.html";
    return;
  }

  currentUser = user;
  loadProducts(user.uid);

});

// Validate product data
function validProduct(cost, selling, quantity) {

  return (
    Number.isFinite(cost) &&
    Number.isFinite(selling) &&
    Number.isInteger(quantity) &&
    cost >= 0 &&
    selling >= 0 &&
    quantity >= 0
  );

}

// Add Product
productForm.addEventListener("submit", async (event) => {

  event.preventDefault();

  if (!currentUser) {
    productMessage.textContent = "Please login first.";
    return;
  }

  const name = productName.value.trim();
  const category = productCategory.value.trim();
  const cost = Number(costPrice.value);
  const selling = Number(sellingPrice.value);
  const quantity = Number(stockQuantity.value);

  if (!name || !category) {
    productMessage.textContent = "Please fill all fields.";
    return;
  }

  if (!validProduct(cost, selling, quantity)) {
    productMessage.textContent =
      "Please enter valid prices and stock quantity.";
    return;
  }

  const submitButton = productForm.querySelector(
    'button[type="submit"]'
  );

  submitButton.disabled = true;
  productMessage.textContent = "Saving product...";

  try {

    await addDoc(
      collection(db, "users", currentUser.uid, "products"),
      {
        ownerUid: currentUser.uid,
        name,
        category,
        costPrice: cost,
        sellingPrice: selling,
        stockQuantity: quantity,
        createdAt: serverTimestamp()
      }
    );

    productForm.reset();

    productMessage.textContent =
      "Product added successfully!";

  } catch (error) {

    console.error("Product error:", error);

    productMessage.textContent =
      "Unable to save product: " + error.message;

  } finally {

    submitButton.disabled = false;

  }

});

// Edit Product
async function editProduct(productId, product) {

  const newName = prompt(
    "Enter Product Name:",
    product.name
  );

  if (newName === null) return;

  const newCategory = prompt(
    "Enter Category:",
    product.category
  );

  if (newCategory === null) return;

  const newCost = prompt(
    "Enter Cost Price:",
    product.costPrice
  );

  if (newCost === null) return;

  const newSelling = prompt(
    "Enter Selling Price:",
    product.sellingPrice
  );

  if (newSelling === null) return;

  const newQuantity = prompt(
    "Enter Stock Quantity:",
    product.stockQuantity
  );

  if (newQuantity === null) return;

  const name = newName.trim();
  const category = newCategory.trim();
  const cost = Number(newCost);
  const selling = Number(newSelling);
  const quantity = Number(newQuantity);

  if (!name || !category) {
    alert("Product name and category are required.");
    return;
  }

  if (
    newCost.trim() === "" ||
    newSelling.trim() === "" ||
    newQuantity.trim() === "" ||
    !validProduct(cost, selling, quantity)
  ) {
    alert("Please enter valid prices and stock quantity.");
    return;
  }

  try {

    productMessage.textContent = "Updating product...";

    const productRef = doc(
      db,
      "users",
      currentUser.uid,
      "products",
      productId
    );

    await updateDoc(productRef, {
      name,
      category,
      costPrice: cost,
      sellingPrice: selling,
      stockQuantity: quantity
    });

    productMessage.textContent =
      "Product updated successfully!";

  } catch (error) {

    console.error("Update error:", error);

    productMessage.textContent =
      "Unable to update product: " + error.message;

  }

}

// Delete Product
async function removeProduct(productId, productName) {

  const confirmed = confirm(
    "Are you sure you want to delete " +
    productName +
    "?"
  );

  if (!confirmed) return;

  try {

    productMessage.textContent = "Deleting product...";

    const productRef = doc(
      db,
      "users",
      currentUser.uid,
      "products",
      productId
    );

    await deleteDoc(productRef);

    productMessage.textContent =
      "Product deleted successfully!";

  } catch (error) {

    console.error("Delete error:", error);

    productMessage.textContent =
      "Unable to delete product: " + error.message;

  }

}

// Load Products
function loadProducts(uid) {

  const productsRef = collection(
    db,
    "users",
    uid,
    "products"
  );

  const productsQuery = query(
    productsRef,
    orderBy("createdAt", "desc")
  );

  if (unsubscribeProducts) unsubscribeProducts();

  unsubscribeProducts = onSnapshot(productsQuery, (snapshot) => {

    productsList.replaceChildren();

    totalProducts.textContent = snapshot.size;

    let stockCount = 0;

    if (snapshot.empty) {

      const emptyMessage = document.createElement("p");

      emptyMessage.textContent =
        "No products yet. Add your first product.";

      emptyMessage.style.color = "#9ca9a1";

      productsList.appendChild(emptyMessage);

    }

    snapshot.forEach((productDoc) => {

      const product = productDoc.data();

      stockCount += product.stockQuantity || 0;

      const card = document.createElement("div");

      card.className = "service-card";
      card.style.marginBottom = "15px";

      const title = document.createElement("h3");
      title.textContent = product.name;

      const category = document.createElement("p");
      category.textContent = "Category: " + product.category;

      const cost = document.createElement("p");
      cost.textContent =
        "Cost Price: " + naira.format(product.costPrice);

      const selling = document.createElement("p");
      selling.textContent =
        "Selling Price: " + naira.format(product.sellingPrice);

      const stock = document.createElement("p");
      stock.textContent =
        "Stock Quantity: " + product.stockQuantity;

      
// Stock Status Alert
const stockStatus = document.createElement("p");

if (product.stockQuantity === 0) {

  stockStatus.textContent = "🔴 OUT OF STOCK";
  stockStatus.style.color = "#ff6b6b";

} else if (product.stockQuantity <= 5) {

  stockStatus.textContent = "🟡 LOW STOCK";
  stockStatus.style.color = "#facc15";

} else {

  stockStatus.textContent = "🟢 IN STOCK";
  stockStatus.style.color = "#10b981";

}

stockStatus.style.fontWeight = "bold";
stockStatus.style.marginTop = "10px";


      // Action buttons
      const actions = document.createElement("div");
      actions.className = "product-actions";

      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.textContent = "✏️ Edit";
      editButton.className = "edit-product-btn";

      editButton.addEventListener("click", () => {
        editProduct(productDoc.id, product);
      });

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.textContent = "🗑️ Delete";
      deleteButton.className = "delete-product-btn";

      deleteButton.addEventListener("click", () => {
        removeProduct(productDoc.id, product.name);
      });

      actions.append(editButton, deleteButton);

      card.append(
  title,
  category,
  cost,
  selling,
  stock,
  stockStatus,
  actions
);

      productsList.appendChild(card);

    });

    totalStock.textContent = stockCount;

  }, (error) => {

    console.error("Loading products failed:", error);

    productMessage.textContent =
      "Unable to load products: " + error.message;

  });

}

window.addEventListener("beforeunload", () => {
  if (unsubscribeProducts) unsubscribeProducts();
});
