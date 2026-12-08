// SariSari OS - paid plan (subscription) helper
// A shop owner pays through Paystack and the plan is activated automatically
// (or by you in admin.html when you use the manual way).
// While the plan is active, Receipts, Customers and Expenses are unlocked.

import { auth, db } from "./firebase.js";

import {
  doc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// =====================================================
// EDIT THESE (your prices, payment details and contact)
// =====================================================
export const PLANS = {
  monthly: { days: 30, price: "₦3,000 / month" },
  yearly: { days: 365, price: "₦33,000 / year" }
};

// Automatic payment through Paystack (the plan is activated by itself after payment).
// This is the address of the createCheckout function on Netlify. Leave "" to turn it off.
// The real prices are set on the server (PRICE_MONTHLY_NGN and PRICE_YEARLY_NGN in Netlify),
// so keep them equal to the prices above.
export const CHECKOUT_ENDPOINT =
  "https://sarisari-ai.netlify.app/.netlify/functions/createCheckout";

// true: also show the old way (bank transfer + payment request approved in admin.html)
export const MANUAL_PAYMENT = false;

// Payment links from Paystack / Flutterwave / Stripe / PayMongo (leave "" if none)
// Only used when CHECKOUT_ENDPOINT is empty.
export const PAYMENT_LINKS = {
  monthly: "https://paystack.shop/pay/mbcii-fe91",
  yearly: "https://paystack.shop/pay/k0vnexlyz1"
};

// Shown to the shop owner under "How to pay"
export const PAYMENT_INSTRUCTIONS =
  "Bank: YOUR BANK\nAccount name: YOUR ACCOUNT NAME\nAccount number: 0000000000";

// WhatsApp number with country code, digits only, e.g. 2348012345678 ("" to hide)
export const SUPPORT_WHATSAPP = "";

// =====================================================
// PLAN STATUS
// =====================================================
export function isActive(status) {
  if (!status || !status.expiresAt) return false;

  const expires = status.expiresAt.toDate
    ? status.expiresAt.toDate()
    : new Date(status.expiresAt);

  return expires.getTime() > Date.now();
}

// Live status of the plan: users/{uid}/billing/status
export function watchBilling(uid, callback, onError) {
  return onSnapshot(
    doc(db, "users", uid, "billing", "status"),
    (snapshot) => callback(snapshot.exists() ? snapshot.data() : null),
    (error) => {
      console.error("Plan status error:", error);
      if (onError) onError(error);
      else callback(null);
    }
  );
}

// =====================================================
// LOCK SCREEN FOR PREMIUM PAGES
// =====================================================
function showLock(featureName) {
  if (document.getElementById("planLock")) return;

  const overlay = document.createElement("div");
  overlay.id = "planLock";
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:80;display:flex;align-items:center;" +
    "justify-content:center;padding:20px;background:rgba(6,30,20,0.97);";

  const card = document.createElement("div");
  card.className = "service-card";
  card.style.cssText = "max-width:420px;width:100%;text-align:center;";

  const title = document.createElement("h2");
  title.textContent = "🔒 Premium feature";

  const text = document.createElement("p");
  text.style.color = "#9ca9a1";
  text.textContent = featureName + " is a premium feature. Subscribe to unlock it.";

  const upgrade = document.createElement("a");
  upgrade.href = "upgrade.html";
  upgrade.className = "primary-btn";
  upgrade.style.cssText =
    "display:block;margin-top:18px;text-decoration:none;text-align:center;";
  upgrade.textContent = "⭐ Upgrade now";

  const back = document.createElement("a");
  back.href = "dashboard.html";
  back.style.cssText =
    "display:block;margin-top:14px;color:#d4af37;text-decoration:none;";
  back.textContent = "← Back to Dashboard";

  card.append(title, text, upgrade, back);
  overlay.appendChild(card);
  document.body.appendChild(overlay);
}

function removeLock() {
  const overlay = document.getElementById("planLock");
  if (overlay) overlay.remove();
}

// Use on a premium page. Resolves true when the plan is active.
// If not active, a lock screen covers the page and it resolves false.
export function requireSubscription(uid, featureName) {
  return new Promise((resolve) => {
    let answered = false;
    let lockShown = false;

    watchBilling(uid, (status) => {
      if (isActive(status)) {
        removeLock();

        if (!answered) {
          answered = true;
          resolve(true);
        } else if (lockShown) {
          // plan was activated while this page was open
          window.location.reload();
        }
      } else {
        showLock(featureName);
        lockShown = true;

        if (!answered) {
          answered = true;
          resolve(false);
        }
      }
    });
  });
}
