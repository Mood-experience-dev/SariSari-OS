
import { auth, db, updateDoc } from "./firebase.js";
import { CURRENCIES, getCurrencyCode, setCurrencyCode, formatDate } from "./currency.js";
import { watchBilling, isActive } from "./billing.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  doc,
  getDoc,
  collection,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const ownerName = document.getElementById("ownerName");
const logoutBtn = document.getElementById("logoutBtn");
const dashboardMessage = document.getElementById("dashboardMessage");
const lowStockSection = document.getElementById("lowStockSection");
const lowStockList = document.getElementById("lowStockList");

const LOW_STOCK_LEVEL = 5;
const MAX_LOW_STOCK_SHOWN = 10;
let unsubscribeLowStock = null;

// Watch products and show those that are low or out of stock
function watchLowStock(uid) {
  if (unsubscribeLowStock) {
    unsubscribeLowStock();
  }

  unsubscribeLowStock = onSnapshot(
    collection(db, "users", uid, "products"),
    (snapshot) => {
      const lowItems = snapshot.docs
        .map((item) => ({ id: item.id, ...item.data() }))
        .filter((item) => Number(item.stockQuantity) <= LOW_STOCK_LEVEL)
        .sort((a, b) => Number(a.stockQuantity) - Number(b.stockQuantity));

      lowStockList.replaceChildren();

      if (lowItems.length === 0) {
        lowStockSection.style.display = "none";
        return;
      }

      lowStockSection.style.display = "block";

      lowItems.slice(0, MAX_LOW_STOCK_SHOWN).forEach((item) => {
        const quantity = Number(item.stockQuantity) || 0;

        const card = document.createElement("div");
        card.className = "service-card";
        card.style.marginBottom = "10px";

        const name = document.createElement("h3");
        name.textContent = item.name;

        const status = document.createElement("p");
        status.style.fontWeight = "bold";

        if (quantity <= 0) {
          status.textContent = "🔴 OUT OF STOCK";
          status.style.color = "#ff6b6b";
        } else {
          status.textContent = "🟡 Only " + quantity + " left";
          status.style.color = "#facc15";
        }

        card.append(name, status);
        lowStockList.appendChild(card);
      });

      if (lowItems.length > MAX_LOW_STOCK_SHOWN) {
        const more = document.createElement("p");
        more.style.color = "#9ca9a1";
        more.textContent =
          "+ " + (lowItems.length - MAX_LOW_STOCK_SHOWN) + " more products need restocking.";
        lowStockList.appendChild(more);
      }

      const link = document.createElement("a");
      link.href = "products.html";
      link.textContent = "Open Inventory →";
      link.style.color = "#d4af37";
      lowStockList.appendChild(link);
    },
    (error) => {
      console.error("Low stock error:", error);
    }
  );
}

// Check logged-in user
onAuthStateChanged(auth, async (user) => {

  if (user) {
    ownerName.textContent =
      user.displayName || user.email || "Store Owner";

    watchLowStock(user.uid);
    showAdminLink(user.uid);

    watchBilling(user.uid, (status) => {
      const planText = document.getElementById("planText");
      if (!planText) return;

      if (isActive(status) && status.expiresAt && status.expiresAt.toDate) {
        planText.textContent =
          "✅ Premium active until " + formatDate(status.expiresAt.toDate());
        planText.style.color = "#10b981";
      } else {
        planText.textContent =
          "Free plan. Receipts, Customers and Expenses are locked.";
        planText.style.color = "#9ca9a1";
      }
    });

    // Fallback: if displayName is not ready yet, use the saved profile name
    if (!user.displayName) {
      try {
        const profile = await getDoc(doc(db, "users", user.uid));
        if (profile.exists() && profile.data().name) {
          ownerName.textContent = profile.data().name;
        }
      } catch (error) {
        console.error("Profile load error:", error);
      }
    }

    dashboardMessage.textContent =
      "Your account is active. Welcome to SariSari OS!";

  } else {
    window.location.href = "auth.html";
  }

});

// Logout
logoutBtn.addEventListener("click", async () => {

  logoutBtn.disabled = true;

  try {
    await signOut(auth);
    window.location.href = "auth.html";

  } catch (error) {
    console.error("Logout error:", error);

    dashboardMessage.textContent =
      "Unable to logout. Please try again.";

    logoutBtn.disabled = false;
  }

});


// STORE CURRENCY SETTINGS
const currencySelect = document.getElementById("currencySelect");
const saveCurrencyBtn = document.getElementById("saveCurrencyBtn");
const currencyMessage = document.getElementById("currencyMessage");

if (currencySelect) {
  CURRENCIES.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.code;
    option.textContent = `${item.name} (${item.code})`;
    currencySelect.appendChild(option);
  });

  currencySelect.value = getCurrencyCode();
}

if (saveCurrencyBtn) {
  saveCurrencyBtn.addEventListener("click", async () => {
    const user = auth.currentUser;

    if (!user) return;

    saveCurrencyBtn.disabled = true;
    currencyMessage.style.color = "";
    currencyMessage.textContent = "Saving...";

    try {
      await updateDoc(doc(db, "users", user.uid), {
        currency: currencySelect.value
      });

      setCurrencyCode(currencySelect.value);

      currencyMessage.style.color = "#10b981";
      currencyMessage.textContent = "Currency saved.";

      setTimeout(() => window.location.reload(), 600);
    } catch (error) {
      console.error("Currency save error:", error);
      currencyMessage.style.color = "#ff6b6b";
      currencyMessage.textContent = "Could not save currency. Try again.";
      saveCurrencyBtn.disabled = false;
    }
  });
}


// ADMIN LINK (only the app owner, who has a document in "admins", sees it)
async function showAdminLink(uid) {
  const adminLink = document.getElementById("adminLink");

  if (!adminLink) return;

  try {
    const adminDoc = await getDoc(doc(db, "admins", uid));

    if (adminDoc.exists()) {
      adminLink.style.display = "block";
    }
  } catch (error) {
    // not an admin, keep the link hidden
  }
}
