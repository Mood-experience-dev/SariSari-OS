import { formatDate, formatDateTime } from "./currency.js";
import { auth, db, addDoc } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  collection,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

import {
  PLANS,
  PAYMENT_LINKS,
  CHECKOUT_ENDPOINT,
  MANUAL_PAYMENT,
  PAYMENT_INSTRUCTIONS,
  SUPPORT_WHATSAPP,
  watchBilling,
  isActive
} from "./billing.js";

// HTML ELEMENTS
const planStatus = document.getElementById("planStatus");
const planValidUntil = document.getElementById("planValidUntil");
const planSelect = document.getElementById("planSelect");
const planPrice = document.getElementById("planPrice");
const payNowBtn = document.getElementById("payNowBtn");
const payMessage = document.getElementById("payMessage");
const payInstructions = document.getElementById("payInstructions");
const payExtra = document.getElementById("payExtra");

const requestForm = document.getElementById("requestForm");
const paymentReference = document.getElementById("paymentReference");
const requestBtn = document.getElementById("requestBtn");
const requestMessage = document.getElementById("requestMessage");
const requestsList = document.getElementById("requestsList");

let currentUser = null;
let unsubscribeBilling = null;
let unsubscribeRequests = null;

function showMessage(element, text, color) {
  element.textContent = text;
  element.style.color = color || "";
}

function planLabel(key) {
  return key === "yearly" ? "Yearly" : "Monthly";
}

function renderPrice() {
  const plan = PLANS[planSelect.value];
  planPrice.textContent = plan ? plan.price : "";
}

planSelect.addEventListener("change", renderPrice);

payInstructions.textContent = PAYMENT_INSTRUCTIONS;
renderPrice();

// Automatic payment is on when CHECKOUT_ENDPOINT is set
const autoPayment = Boolean(CHECKOUT_ENDPOINT);

// Coming back from Paystack after paying
const params = new URLSearchParams(window.location.search);
const returnedFromPayment = params.has("reference") || params.has("trxref");

if (autoPayment && !MANUAL_PAYMENT) {
  // the bank transfer / manual request parts are not needed
  ["manualPayInfo", "requestSection", "requestsListSection"].forEach((id) => {
    const element = document.getElementById(id);
    if (element) element.style.display = "none";
  });
}

if (returnedFromPayment) {
  showMessage(payMessage, "Payment received. Your plan will activate in a moment.", "#facc15");
}

payNowBtn.addEventListener("click", async () => {
  // Old way: open a fixed payment link, or show the bank details
  if (!autoPayment) {
    const link = PAYMENT_LINKS[planSelect.value];

    if (link) {
      window.open(link, "_blank", "noopener");
    } else {
      showMessage(payMessage, "Use the payment details below to pay.", "#facc15");
    }

    return;
  }

  if (!navigator.onLine) {
    showMessage(payMessage, "This action needs an internet connection.", "#ff6b6b");
    return;
  }

  if (!auth.currentUser) return;

  payNowBtn.disabled = true;
  showMessage(payMessage, "Opening payment page...", "#facc15");

  try {
    const token = await auth.currentUser.getIdToken();

    const response = await fetch(CHECKOUT_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({ plan: planSelect.value })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.url) {
      throw new Error(data.message || "server " + response.status);
    }

    window.location.href = data.url;
  } catch (error) {
    console.error("Checkout error:", error);
    showMessage(payMessage, "Unable to start payment: " + error.message, "#ff6b6b");
    payNowBtn.disabled = false;
  }
});

// AUTH
onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "auth.html";
    return;
  }

  currentUser = user;

  if (unsubscribeBilling) unsubscribeBilling();
  if (unsubscribeRequests) unsubscribeRequests();

  unsubscribeBilling = watchBilling(user.uid, renderStatus);
  loadRequests(user.uid);
  renderWhatsApp(user);
});

function renderStatus(status) {
  const active = isActive(status);

  planStatus.textContent = active ? "Premium" : "Free";
  planStatus.style.color = active ? "#10b981" : "";

  planValidUntil.textContent =
    active && status.expiresAt && status.expiresAt.toDate
      ? formatDate(status.expiresAt.toDate())
      : "-";

  if (active && returnedFromPayment) {
    showMessage(payMessage, "Premium is now active. Thank you!", "#10b981");
  }
}

function renderWhatsApp(user) {
  payExtra.replaceChildren();

  if (!SUPPORT_WHATSAPP) return;

  const text =
    "SariSari OS payment\n" +
    "Email: " + (user.email || "") + "\n" +
    "Plan: " + planLabel(planSelect.value);

  const link = document.createElement("a");
  link.href = "https://wa.me/" + SUPPORT_WHATSAPP + "?text=" + encodeURIComponent(text);
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "💬 Send proof on WhatsApp";
  link.style.cssText = "display:block;margin-top:12px;color:var(--gold);";

  payExtra.appendChild(link);
}

// SEND PAYMENT REQUEST
requestForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) return;

  const reference = paymentReference.value.trim();

  if (!reference) {
    showMessage(requestMessage, "Please enter your payment reference.", "#ff6b6b");
    return;
  }

  requestBtn.disabled = true;

  try {
    await addDoc(collection(db, "subscriptionRequests"), {
      ownerUid: currentUser.uid,
      ownerEmail: currentUser.email || "",
      plan: planSelect.value,
      reference: reference.slice(0, 100),
      status: "Pending",
      createdAt: serverTimestamp()
    });

    requestForm.reset();

    showMessage(
      requestMessage,
      "Request sent. We will activate your plan after confirming your payment.",
      "#10b981"
    );
  } catch (error) {
    console.error("Payment request error:", error);
    showMessage(requestMessage, "Unable to send request: " + error.message, "#ff6b6b");
  } finally {
    requestBtn.disabled = false;
  }
});

// MY REQUESTS
function loadRequests(uid) {
  const requestsQuery = query(
    collection(db, "subscriptionRequests"),
    where("ownerUid", "==", uid)
  );

  unsubscribeRequests = onSnapshot(
    requestsQuery,
    (snapshot) => {
      const items = snapshot.docs
        .map((item) => ({ id: item.id, ...item.data() }))
        .sort((a, b) => {
          const first = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : Date.now();
          const second = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : Date.now();
          return second - first;
        });

      requestsList.replaceChildren();

      if (items.length === 0) {
        const empty = document.createElement("p");
        empty.style.color = "var(--muted)";
        empty.textContent = "No payment requests yet.";
        requestsList.appendChild(empty);
        return;
      }

      items.forEach((item) => {
        const card = document.createElement("div");
        card.className = "service-card";
        card.style.marginBottom = "12px";

        const plan = document.createElement("p");
        plan.textContent = "Plan: " + planLabel(item.plan);

        const reference = document.createElement("p");
        reference.textContent = "Reference: " + (item.reference || "-");

        const status = document.createElement("p");
        status.textContent = "Status: " + (item.status || "Pending");
        status.style.fontWeight = "bold";
        status.style.color =
          item.status === "Approved" ? "#10b981" :
          item.status === "Rejected" ? "#ff6b6b" : "#facc15";

        const date = document.createElement("p");
        date.style.color = "var(--muted)";
        date.textContent =
          "Date: " +
          (item.createdAt && item.createdAt.toDate
            ? formatDateTime(item.createdAt.toDate())
            : "-");

        card.append(plan, reference, status, date);
        requestsList.appendChild(card);
      });
    },
    (error) => {
      console.error("Requests loading error:", error);
    }
  );
}

window.addEventListener("beforeunload", () => {
  if (unsubscribeBilling) unsubscribeBilling();
  if (unsubscribeRequests) unsubscribeRequests();
});
