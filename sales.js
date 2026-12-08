import { formatCurrency } from "./currency.js";
import {
  auth,
  db,
  checkoutSale,
  getOperationKey,
  clearOperationKey
} from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";
import { collection, onSnapshot } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const saleProduct = document.getElementById("saleProduct");
const saleQuantity = document.getElementById("saleQuantity");
const salesForm = document.getElementById("salesForm");
const checkoutForm = document.getElementById("checkoutForm");
const cartList = document.getElementById("cartList");
const cartTotal = document.getElementById("cartTotal");
const amountReceived = document.getElementById("amountReceived");
const changeAmount = document.getElementById("changeAmount");
const paymentMethod = document.getElementById("paymentMethod");
const salesMessage = document.getElementById("salesMessage");
const checkoutMessage = document.getElementById("checkoutMessage");
const creditSection = document.getElementById("creditSection");
const creditCustomer = document.getElementById("creditCustomer");
const balanceRow = document.getElementById("balanceRow");
const balanceDue = document.getElementById("balanceDue");

const LOW_STOCK_LEVEL = 5;
const money = { format: formatCurrency };
let currentUser = null;
let availableProducts = [];
let cart = [];
let unsubscribeProducts = null;
let unsubscribeCustomers = null;
let processingSale = false;
let customersData = [];

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}
function showMessage(element, message, color = "#9ca9a1") {
  element.textContent = message;
  element.style.color = color;
}
function isCreditSale() {
  return paymentMethod.value === "Credit";
}

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "auth.html";
    return;
  }
  currentUser = user;
  loadAvailableProducts(user.uid);
  loadCustomers(user.uid);
});

function loadCustomers(uid) {
  if (unsubscribeCustomers) unsubscribeCustomers();
  unsubscribeCustomers = onSnapshot(collection(db, "users", uid, "customers"), (snapshot) => {
    customersData = snapshot.docs
      .map((item) => ({ id: item.id, ...item.data() }))
      .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));

    const selected = creditCustomer.value;
    creditCustomer.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = customersData.length ? "Select customer" : "No customers yet - add one first";
    creditCustomer.appendChild(placeholder);
    customersData.forEach((customer) => {
      const option = document.createElement("option");
      option.value = customer.id;
      option.textContent = `${customer.name} - ${customer.phone}`;
      creditCustomer.appendChild(option);
    });
    if (customersData.some((item) => item.id === selected)) creditCustomer.value = selected;
  }, (error) => console.error("Customers loading error:", error));
}

function toggleCreditUI() {
  const credit = isCreditSale();
  creditSection.style.display = credit ? "block" : "none";
  balanceRow.style.display = credit ? "" : "none";
  amountReceived.required = !credit;
  amountReceived.placeholder = credit ? "Deposit paid now (0 if none)" : "Enter amount received";
  updateChange();
}

function loadAvailableProducts(uid) {
  if (unsubscribeProducts) unsubscribeProducts();
  unsubscribeProducts = onSnapshot(collection(db, "users", uid, "products"), (snapshot) => {
    availableProducts = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    saleProduct.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select a product";
    saleProduct.appendChild(placeholder);
    availableProducts.forEach((product) => {
      const option = document.createElement("option");
      option.value = product.id;
      option.textContent = `${product.name} - ${money.format(product.sellingPrice)} (Stock: ${product.stockQuantity})` +
        (product.stockQuantity > 0 && product.stockQuantity <= LOW_STOCK_LEVEL ? " ⚠️ Low" : "");
      option.disabled = product.stockQuantity <= 0;
      saleProduct.appendChild(option);
    });
    showMessage(
      salesMessage,
      availableProducts.length ? "Products loaded successfully." : "No products found. Add products to Inventory first.",
      availableProducts.length ? "#10b981" : "#facc15"
    );
    renderCart();
  }, (error) => {
    console.error("Product loading error:", error);
    showMessage(salesMessage, "Unable to load products: " + error.message, "#ff6b6b");
  });
}

salesForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const productId = saleProduct.value;
  const quantity = Number(saleQuantity.value);
  if (!productId) return showMessage(salesMessage, "Please select a product.", "#ff6b6b");
  if (!Number.isInteger(quantity) || quantity < 1) return showMessage(salesMessage, "Enter a valid quantity.", "#ff6b6b");
  const product = availableProducts.find((item) => item.id === productId);
  if (!product) return showMessage(salesMessage, "Product not found.", "#ff6b6b");
  const existing = cart.find((item) => item.productId === productId);
  const newQuantity = (existing ? existing.quantity : 0) + quantity;
  if (newQuantity > product.stockQuantity) return showMessage(salesMessage, "Cart quantity exceeds available stock.", "#ff6b6b");
  if (existing) existing.quantity = newQuantity;
  else cart.push({ productId, name: product.name, price: product.sellingPrice, quantity });
  salesForm.reset();
  saleQuantity.value = 1;
  showMessage(salesMessage, "Product added to cart!", "#10b981");
  renderCart();
});

function renderCart() {
  cartList.replaceChildren();
  if (!cart.length) {
    const empty = document.createElement("p");
    empty.textContent = "Your cart is empty.";
    cartList.appendChild(empty);
  }
  let total = 0;
  cart.forEach((item, index) => {
    const subtotal = item.price * item.quantity;
    total += subtotal;
    const row = document.createElement("div");
    row.className = "cart-item";
    const details = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = item.name;
    const info = document.createElement("p");
    info.textContent = `${item.quantity} × ${money.format(item.price)}`;
    const lineTotal = document.createElement("p");
    lineTotal.textContent = money.format(subtotal);
    details.append(name, info, lineTotal);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.className = "delete-product-btn";
    remove.addEventListener("click", () => { cart.splice(index, 1); renderCart(); });
    row.append(details, remove);
    cartList.appendChild(row);
  });
  cartTotal.textContent = money.format(total);
  updateChange();
}

function updateChange() {
  const total = roundMoney(cart.reduce((sum, item) => sum + item.price * item.quantity, 0));
  const received = Number(amountReceived.value) || 0;
  if (isCreditSale()) {
    changeAmount.textContent = money.format(0);
    balanceDue.textContent = money.format(total > received ? roundMoney(total - received) : 0);
    return;
  }
  changeAmount.textContent = money.format(total > 0 && received > total ? roundMoney(received - total) : 0);
}
amountReceived.addEventListener("input", updateChange);
paymentMethod.addEventListener("change", toggleCreditUI);

checkoutForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return showMessage(checkoutMessage, "Please login first.", "#ff6b6b");
  if (processingSale) return;
  if (!cart.length) return showMessage(checkoutMessage, "Your cart is empty.", "#ff6b6b");

  const method = paymentMethod.value;
  const credit = method === "Credit";
  const total = roundMoney(cart.reduce((sum, item) => sum + item.price * item.quantity, 0));
  const customer = credit ? customersData.find((item) => item.id === creditCustomer.value) : null;
  if (credit && !customer) return showMessage(checkoutMessage, "Please select a customer for a credit sale.", "#ff6b6b");
  const received = roundMoney(Number(amountReceived.value || 0));
  if (!Number.isFinite(received) || received < 0 || (!credit && received < total)) {
    return showMessage(checkoutMessage, credit ? "Enter a valid deposit amount." : "Amount received is not enough.", "#ff6b6b");
  }
  if (credit && received >= total) {
    return showMessage(checkoutMessage, "Deposit must be less than the total. For full payment use Cash, Transfer or POS.", "#ff6b6b");
  }
  if (!navigator.onLine) return showMessage(checkoutMessage, "Checkout needs an internet connection. No sale has been recorded.", "#ff6b6b");

  const payload = {
    items: cart.map(({ productId, quantity }) => ({ productId, quantity })),
    paymentMethod: method,
    amountReceived: received,
    customerId: credit ? customer.id : null
  };
  payload.idempotencyKey = getOperationKey("checkout", JSON.stringify(payload));

  processingSale = true;
  const button = checkoutForm.querySelector('button[type="submit"]');
  button.disabled = true;
  showMessage(checkoutMessage, "Processing sale...");
  try {
    const result = await checkoutSale(payload);
    clearOperationKey("checkout");
    cart = [];
    checkoutForm.reset();
    salesForm.reset();
    saleQuantity.value = 1;
    toggleCreditUI();
    renderCart();
    showMessage(checkoutMessage, credit ? `Credit sale saved! Debt recorded for ${customer.name}.` : "Sale completed successfully! Inventory updated.", "#10b981");
    showMessage(salesMessage, `Ready for next sale. Receipt: ${result.saleId}`, "#10b981");
  } catch (error) {
    console.error("Trusted checkout error:", error);
    showMessage(checkoutMessage, "Sale was not confirmed: " + error.message, "#ff6b6b");
  } finally {
    processingSale = false;
    button.disabled = false;
  }
});

window.addEventListener("beforeunload", () => {
  if (unsubscribeProducts) unsubscribeProducts();
  if (unsubscribeCustomers) unsubscribeCustomers();
});
