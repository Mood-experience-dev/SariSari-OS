import { checkoutSale } from "./functions-client.js";
import { formatCurrency } from "./currency.js";
import { auth, db } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  runTransaction,
  getDoc,
  writeBatch
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// Offline sale: read from the phone's saved copy, save everything as one batch
// that is sent to the server when internet returns.
async function runSaleOffline(saleLogic) {
  const batch = writeBatch(db);

  const offlineTransaction = {
    get: (ref) => getDoc(ref),
    update: (ref, data) => batch.update(ref, data),
    set: (ref, data) => batch.set(ref, data)
  };

  await saleLogic(offlineTransaction);

  batch.commit().catch((error) => {
    console.error("Offline sale could not sync:", error);
  });
}

// HTML ELEMENTS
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

let currentUser = null;
let availableProducts = [];
let cart = [];
let unsubscribeProducts = null;
let processingSale = false;
let customersData = [];
let unsubscribeCustomers = null;

// Currency
const naira = { format: formatCurrency };

// Round money to 2 decimals to avoid floating point errors
function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function showMessage(element, message, color = "#9ca9a1") {
  element.textContent = message;
  element.style.color = color;
}

// AUTHENTICATION
onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "auth.html";
    return;
  }

  currentUser = user;
  loadAvailableProducts(user.uid);
  loadCustomers(user.uid);
});

function isCreditSale() {
  return paymentMethod.value === "Credit";
}

// LOAD CUSTOMERS (for credit sales)
function loadCustomers(uid) {
  if (unsubscribeCustomers) {
    unsubscribeCustomers();
  }

  unsubscribeCustomers = onSnapshot(
    collection(db, "users", uid, "customers"),
    (snapshot) => {
      customersData = snapshot.docs
        .map((item) => ({ id: item.id, ...item.data() }))
        .sort((a, b) =>
          String(a.name || "").localeCompare(String(b.name || ""))
        );

      const selected = creditCustomer.value;

      creditCustomer.replaceChildren();

      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = customersData.length
        ? "Select customer"
        : "No customers yet - add one first";
      creditCustomer.appendChild(placeholder);

      customersData.forEach((customer) => {
        const option = document.createElement("option");
        option.value = customer.id;
        option.textContent = `${customer.name} - ${customer.phone}`;
        creditCustomer.appendChild(option);
      });

      if (customersData.some((item) => item.id === selected)) {
        creditCustomer.value = selected;
      }
    },
    (error) => {
      console.error("Customers loading error:", error);
    }
  );
}

// SHOW / HIDE CREDIT FIELDS
function toggleCreditUI() {
  const credit = isCreditSale();

  creditSection.style.display = credit ? "block" : "none";
  balanceRow.style.display = credit ? "" : "none";
  amountReceived.required = !credit;
  amountReceived.placeholder = credit
    ? "Deposit paid now (0 if none)"
    : "Enter amount received";

  updateChange();
}

// LOAD INVENTORY PRODUCTS
function loadAvailableProducts(uid) {
  if (unsubscribeProducts) {
    unsubscribeProducts();
  }

  const productsRef = collection(
    db,
    "users",
    uid,
    "products"
  );

  unsubscribeProducts = onSnapshot(productsRef, (snapshot) => {
    availableProducts = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data()
    }));

    saleProduct.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select a product";
    saleProduct.appendChild(placeholder);

    availableProducts.forEach((product) => {
      const option = document.createElement("option");
      option.value = product.id;
      option.textContent =
        `${product.name} - ${naira.format(product.sellingPrice)} (Stock: ${product.stockQuantity})` +
        (product.stockQuantity > 0 && product.stockQuantity <= LOW_STOCK_LEVEL ? " ⚠️ Low" : "");
      option.disabled = product.stockQuantity <= 0;
      saleProduct.appendChild(option);
    });

    showMessage(
      salesMessage,
      availableProducts.length
        ? "Products loaded successfully."
        : "No products found. Add products to Inventory first.",
      availableProducts.length ? "#10b981" : "#facc15"
    );

    renderCart();

  }, (error) => {
    console.error("Product loading error:", error);
    showMessage(
      salesMessage,
      "Unable to load products: " + error.message,
      "#ff6b6b"
    );
  });
}

// ADD TO CART
salesForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const productId = saleProduct.value;
  const quantity = Number(saleQuantity.value);

  if (!productId) {
    showMessage(salesMessage, "Please select a product.", "#ff6b6b");
    return;
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    showMessage(salesMessage, "Enter a valid quantity.", "#ff6b6b");
    return;
  }

  const product = availableProducts.find(
    item => item.id === productId
  );

  if (!product) {
    showMessage(salesMessage, "Product not found.", "#ff6b6b");
    return;
  }

  if (quantity > product.stockQuantity) {
    showMessage(
      salesMessage,
      `Only ${product.stockQuantity} units available.`,
      "#ff6b6b"
    );
    return;
  }

  const existingItem = cart.find(
    item => item.productId === productId
  );

  const newQuantity =
    (existingItem ? existingItem.quantity : 0) + quantity;

  if (newQuantity > product.stockQuantity) {
    showMessage(
      salesMessage,
      "Cart quantity exceeds available stock.",
      "#ff6b6b"
    );
    return;
  }

  if (existingItem) {
    existingItem.quantity = newQuantity;
  } else {
    cart.push({
      productId: product.id,
      name: product.name,
      price: product.sellingPrice,
      quantity
    });
  }

  salesForm.reset();
  saleQuantity.value = 1;

  showMessage(salesMessage, "Product added to cart!", "#10b981");

  renderCart();
});

// RENDER CART
function renderCart() {
  cartList.replaceChildren();

  if (cart.length === 0) {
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
    info.textContent =
      `${item.quantity} × ${naira.format(item.price)}`;

    const lineTotal = document.createElement("p");
    lineTotal.textContent = naira.format(subtotal);

    details.append(name, info, lineTotal);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.className = "delete-product-btn";

    removeButton.addEventListener("click", () => {
      cart.splice(index, 1);
      renderCart();
    });

    row.append(details, removeButton);
    cartList.appendChild(row);
  });

  cartTotal.textContent = naira.format(total);

  updateChange();
}

// UPDATE CHANGE / BALANCE OWED
function updateChange() {
  const total = roundMoney(
    cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  );

  const received = Number(amountReceived.value) || 0;

  if (isCreditSale()) {
    changeAmount.textContent = naira.format(0);
    balanceDue.textContent = naira.format(
      total > received ? roundMoney(total - received) : 0
    );
    return;
  }

  if (total === 0) {
    changeAmount.textContent = naira.format(0);
    return;
  }

  const change = roundMoney(received - total);

  changeAmount.textContent = naira.format(
    change > 0 ? change : 0
  );
}

amountReceived.addEventListener("input", updateChange);
paymentMethod.addEventListener("change", toggleCreditUI);

// COMPLETE SALE
checkoutForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) {
    showMessage(checkoutMessage, "Please login first.", "#ff6b6b");
    return;
  }

  if (processingSale) return;

  if (cart.length === 0) {
    showMessage(checkoutMessage, "Your cart is empty.", "#ff6b6b");
    return;
  }

  const total = roundMoney(
    cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  );

  const method = paymentMethod.value;
  const isCredit = method === "Credit";

  let customer = null;
  let received;

  if (isCredit) {
    customer = customersData.find(
      (item) => item.id === creditCustomer.value
    );

    if (!customer) {
      showMessage(
        checkoutMessage,
        "Please select a customer for a credit sale.",
        "#ff6b6b"
      );
      return;
    }

    received = roundMoney(Number(amountReceived.value || 0));

    if (!Number.isFinite(received) || received < 0) {
      showMessage(checkoutMessage, "Enter a valid deposit amount.", "#ff6b6b");
      return;
    }

    if (received >= total) {
      showMessage(
        checkoutMessage,
        "Deposit must be less than the total. For full payment use Cash, Transfer or POS.",
        "#ff6b6b"
      );
      return;
    }
  } else {
    received = roundMoney(Number(amountReceived.value));

    if (!Number.isFinite(received) || received < total) {
      showMessage(
        checkoutMessage,
        "Amount received is not enough.",
        "#ff6b6b"
      );
      return;
    }
  }

  const saleItems = cart.map(item => ({ ...item }));

  processingSale = true;

  const checkoutButton = checkoutForm.querySelector(
    'button[type="submit"]'
  );
  checkoutButton.disabled = true;

  showMessage(checkoutMessage, "Processing sale...");

  try {
    const saleLogic = async (transaction) => {
      const productRefs = saleItems.map(item =>
        doc(
          db,
          "users",
          currentUser.uid,
          "products",
          item.productId
        )
      );

      const productSnapshots = [];

      for (const productRef of productRefs) {
        const productSnapshot = await transaction.get(productRef);
        productSnapshots.push(productSnapshot);
      }

      const verifiedItems = [];

      for (let i = 0; i < saleItems.length; i++) {
        const item = saleItems[i];
        const productSnapshot = productSnapshots[i];

        if (!productSnapshot.exists()) {
          throw new Error(`${item.name} no longer exists.`);
        }

        const latestProduct = productSnapshot.data();

        if (latestProduct.stockQuantity < item.quantity) {
          throw new Error(
            `Insufficient stock for ${item.name}. Available: ${latestProduct.stockQuantity}`
          );
        }

        if (latestProduct.sellingPrice !== item.price) {
          throw new Error(
            `The price of ${item.name} has changed. Please refresh and add it again.`
          );
        }

        verifiedItems.push({
          productId: item.productId,
          costPrice: latestProduct.costPrice,
          name: latestProduct.name,
          price: latestProduct.sellingPrice,
          quantity: item.quantity,
          subtotal: roundMoney(latestProduct.sellingPrice * item.quantity)
        });
      }

      // Verified total, calculated from the latest prices in the database
      const verifiedTotal = roundMoney(
        verifiedItems.reduce((sum, item) => sum + item.subtotal, 0)
      );

      if (!isCredit && received < verifiedTotal) {
        throw new Error("Amount received is not enough.");
      }

      if (isCredit && received >= verifiedTotal) {
        throw new Error("Deposit must be less than the total amount.");
      }

      for (let i = 0; i < saleItems.length; i++) {
        const latestProduct = productSnapshots[i].data();

        transaction.update(productRefs[i], {
          stockQuantity:
            latestProduct.stockQuantity - saleItems[i].quantity
        });
      }

      const salesRef = doc(
        collection(db, "users", currentUser.uid, "sales")
      );

      const saleData = {
        ownerUid: currentUser.uid,
        items: verifiedItems,
        totalAmount: verifiedTotal,
        amountReceived: received,
        change: isCredit ? 0 : roundMoney(received - verifiedTotal),
        paymentMethod: method,
        status: "Completed",
        createdAt: serverTimestamp()
      };

      if (isCredit) {
        const owed = roundMoney(verifiedTotal - received);

        const debtRef = doc(
          collection(db, "users", currentUser.uid, "debts")
        );

        const itemsText = verifiedItems
          .map((item) => `${item.name} x${item.quantity}`)
          .join(", ");

        transaction.set(debtRef, {
          ownerUid: currentUser.uid,
          customerName: customer.name,
          customerPhone: customer.phone,
          amount: owed,
          amountPaid: 0,
          balance: owed,
          description: ("Credit sale: " + itemsText).slice(0, 300),
          status: "Unpaid",
          saleId: salesRef.id,
          createdAt: serverTimestamp()
        });

        saleData.customerName = customer.name;
        saleData.customerPhone = customer.phone;
        saleData.debtId = debtRef.id;
        saleData.balanceDue = owed;
      }

      transaction.set(salesRef, saleData);
    };

    const savedOffline = !navigator.onLine;

    if (savedOffline) {
      await runSaleOffline(saleLogic);
    } else {
      await runTransaction(db, saleLogic);
    }

    cart = [];
    checkoutForm.reset();
    salesForm.reset();
    saleQuantity.value = 1;

    toggleCreditUI();
    renderCart();

    showMessage(
      checkoutMessage,
      savedOffline
        ? "Sale saved on this device. It will sync when internet returns."
        : isCredit
          ? "Credit sale saved! Debt recorded for " + customer.name + "."
          : "Sale completed successfully! Inventory updated.",
      "#10b981"
    );

    showMessage(salesMessage, "Ready for next sale.", "#10b981");

  } catch (error) {
    console.error("Checkout error:", error);
    showMessage(
      checkoutMessage,
      "Sale failed: " + error.message,
      "#ff6b6b"
    );
  } finally {
    processingSale = false;
    checkoutButton.disabled = false;
  }
});

window.addEventListener("beforeunload", () => {
  if (unsubscribeProducts) {
    unsubscribeProducts();
  }

  if (unsubscribeCustomers) {
    unsubscribeCustomers();
  }
});
