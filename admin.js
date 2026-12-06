// Admin page: approve or reject payment requests.
// Only works for accounts that have a document in the "admins" collection
// (create it once in Firebase Console: admins / YOUR_UID).

import { auth, db } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  doc,
  getDoc,
  writeBatch,
  serverTimestamp,
  Timestamp
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

import { PLANS } from "./billing.js";

const adminMessage = document.getElementById("adminMessage");
const adminSection = document.getElementById("adminSection");
const pendingList = document.getElementById("pendingList");
const doneList = document.getElementById("doneList");

let currentUser = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "auth.html";
    return;
  }

  currentUser = user;

  try {
    const adminDoc = await getDoc(doc(db, "admins", user.uid));

    if (!adminDoc.exists()) {
      adminMessage.textContent = "Access denied. This page is for the app owner only.";
      adminMessage.style.color = "#ff6b6b";
      return;
    }
  } catch (error) {
    adminMessage.textContent = "Access denied.";
    adminMessage.style.color = "#ff6b6b";
    return;
  }

  adminMessage.textContent = "";
  adminSection.style.display = "block";
  loadRequests();
});

function formatDate(timestamp) {
  return timestamp && timestamp.toDate
    ? timestamp.toDate().toLocaleString()
    : "-";
}

function loadRequests() {
  const requestsQuery = query(
    collection(db, "subscriptionRequests"),
    orderBy("createdAt", "desc"),
    limit(100)
  );

  onSnapshot(
    requestsQuery,
    (snapshot) => {
      pendingList.replaceChildren();
      doneList.replaceChildren();

      let pendingCount = 0;

      snapshot.docs.forEach((item) => {
        const request = { id: item.id, ...item.data() };
        const pending = request.status === "Pending";

        const card = document.createElement("div");
        card.className = "service-card";
        card.style.marginBottom = "12px";

        const email = document.createElement("h3");
        email.textContent = request.ownerEmail || request.ownerUid;

        const plan = document.createElement("p");
        plan.textContent = "Plan: " + request.plan;

        const reference = document.createElement("p");
        reference.textContent = "Reference: " + request.reference;

        const date = document.createElement("p");
        date.style.color = "var(--muted)";
        date.textContent = formatDate(request.createdAt);

        card.append(email, plan, reference, date);

        if (pending) {
          pendingCount++;

          const approve = document.createElement("button");
          approve.className = "primary-btn";
          approve.style.cssText = "width:100%;margin-top:10px;";
          approve.textContent = "✅ Approve and activate";
          approve.addEventListener("click", () => approveRequest(request, approve));

          const reject = document.createElement("button");
          reject.className = "primary-btn";
          reject.style.cssText = "width:100%;margin-top:10px;background:#dc3545;color:white;";
          reject.textContent = "❌ Reject";
          reject.addEventListener("click", () => rejectRequest(request, reject));

          card.append(approve, reject);
          pendingList.appendChild(card);
        } else {
          const status = document.createElement("p");
          status.style.fontWeight = "bold";
          status.style.color = request.status === "Approved" ? "#10b981" : "#ff6b6b";
          status.textContent = request.status;
          card.appendChild(status);
          doneList.appendChild(card);
        }
      });

      if (pendingCount === 0) {
        const empty = document.createElement("p");
        empty.style.color = "var(--muted)";
        empty.textContent = "No pending requests.";
        pendingList.appendChild(empty);
      }
    },
    (error) => {
      console.error("Admin requests error:", error);
      adminMessage.textContent = "Unable to load requests: " + error.message;
      adminMessage.style.color = "#ff6b6b";
    }
  );
}

async function approveRequest(request, button) {
  const plan = PLANS[request.plan];

  if (!plan) {
    alert("Unknown plan: " + request.plan);
    return;
  }

  if (!confirm("Activate " + request.plan + " plan for " + (request.ownerEmail || request.ownerUid) + "?")) {
    return;
  }

  button.disabled = true;

  try {
    const billingRef = doc(db, "users", request.ownerUid, "billing", "status");
    const current = await getDoc(billingRef);

    // extend from today, or from the end of the current plan if it is still active
    let start = new Date();

    if (current.exists() && current.data().expiresAt) {
      const currentEnd = current.data().expiresAt.toDate();
      if (currentEnd > start) start = currentEnd;
    }

    const expires = new Date(start.getTime() + plan.days * 24 * 60 * 60 * 1000);

    const batch = writeBatch(db);

    batch.set(billingRef, {
      plan: request.plan,
      expiresAt: Timestamp.fromDate(expires),
      updatedAt: serverTimestamp(),
      activatedBy: currentUser.uid
    });

    batch.update(doc(db, "subscriptionRequests", request.id), {
      status: "Approved",
      reviewedAt: serverTimestamp()
    });

    await batch.commit();
  } catch (error) {
    console.error("Approve error:", error);
    alert("Failed: " + error.message);
    button.disabled = false;
  }
}

async function rejectRequest(request, button) {
  if (!confirm("Reject this request?")) return;

  button.disabled = true;

  try {
    const batch = writeBatch(db);

    batch.update(doc(db, "subscriptionRequests", request.id), {
      status: "Rejected",
      reviewedAt: serverTimestamp()
    });

    await batch.commit();
  } catch (error) {
    console.error("Reject error:", error);
    alert("Failed: " + error.message);
    button.disabled = false;
  }
}
