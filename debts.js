import { formatCurrency, formatDateTime } from "./currency.js";
import { auth, db, addDoc } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  collection,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  doc,
  runTransaction,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const debtForm = document.getElementById("debtForm");
const debtCustomer = document.getElementById("debtCustomer");
const debtPhone = document.getElementById("debtPhone");
const debtAmount = document.getElementById("debtAmount");
const debtDescription = document.getElementById("debtDescription");

const debtMessage = document.getElementById("debtMessage");
const debtsList = document.getElementById("debtsList");
const debtsLoading = document.getElementById("debtsLoading");

const totalDebtsDisplay = document.getElementById("totalDebts");
const totalPaidDisplay = document.getElementById("totalPaid");
const remainingBalanceDisplay = document.getElementById("remainingBalance");
const customersOwingDisplay = document.getElementById("customersOwing");

let currentUser = null;
let savingDebt = false;

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function formatMoney(amount) {
  return formatCurrency(amount);
}

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "auth.html";
    return;
  }

  currentUser = user;
  loadDebts(user.uid);
  loadPaymentHistory(user.uid);
});

debtForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser || savingDebt) return;

  const name = debtCustomer.value.trim();
  const phone = debtPhone.value.trim();
  const amount = Number(debtAmount.value);
  const description = debtDescription.value.trim();

  if (!name || !phone || !description || !Number.isFinite(amount) || amount <= 0) {
    debtMessage.textContent = "Please enter valid debt information.";
    debtMessage.style.color = "#ff6b6b";
    return;
  }

  const submitBtn = debtForm.querySelector('button[type="submit"]');
  savingDebt = true;
  if (submitBtn) submitBtn.disabled = true;

  try {
    debtMessage.textContent = "Saving debt...";
    debtMessage.style.color = "#d4af37";

    await addDoc(
      collection(db, "users", currentUser.uid, "debts"),
      {
        ownerUid: currentUser.uid,
        customerName: name,
        customerPhone: phone,
        amount: amount,
        amountPaid: 0,
        balance: amount,
        description: description,
        status: "Unpaid",
        createdAt: serverTimestamp()
      }
    );

    debtForm.reset();
    debtMessage.textContent = "Debt added successfully!";
    debtMessage.style.color = "#45e6a0";

  } catch (error) {
    console.error("Add debt error:", error);
    debtMessage.textContent = "Error: " + error.message;
    debtMessage.style.color = "#ff6b6b";
  } finally {
    savingDebt = false;
    if (submitBtn) submitBtn.disabled = false;
  }
});

function loadDebts(uid) {
  const debtsRef = collection(db, "users", uid, "debts");
  const debtsQuery = query(debtsRef, orderBy("createdAt", "desc"));

  onSnapshot(debtsQuery, (snapshot) => {
    debtsList.innerHTML = "";

    let totalDebts = 0;
    let totalPaid = 0;
    let remainingBalance = 0;
    let customersOwing = 0;

    if (snapshot.empty) {
      debtsList.innerHTML = `
        <p class="empty-products">
          No customer debts found yet.
        </p>
      `;
    }

    snapshot.forEach((documentSnapshot) => {
      const debt = documentSnapshot.data();

      const amount = Number(debt.amount) || 0;
      const paid = Number(debt.amountPaid) || 0;
      const balance = Number(debt.balance) || 0;

      const isVoided = debt.status === "Voided";

      if (!isVoided) {
        totalDebts += amount;
        totalPaid += paid;
        remainingBalance += balance;

        if (balance > 0) {
          customersOwing++;
        }
      }

      const card = document.createElement("div");
      card.className = "service-card";
      card.style.marginBottom = "18px";

      const name = document.createElement("h3");
      name.textContent = "👤 " + debt.customerName;

      const phone = document.createElement("p");
      phone.textContent = "📞 " + debt.customerPhone;

      const description = document.createElement("p");
      description.textContent = "🛍️ " + debt.description;

      const amountText = document.createElement("p");
      amountText.textContent = "Debt: " + formatMoney(amount);

      const paidText = document.createElement("p");
      paidText.textContent = "Paid: " + formatMoney(paid);

      const balanceText = document.createElement("h3");
      balanceText.textContent = "Remaining: " + formatMoney(balance);
      balanceText.style.color = balance > 0 ? "#ff6b6b" : "#45e6a0";

      const status = document.createElement("p");
      status.textContent = "Status: " + debt.status;

      if (isVoided) {
        status.style.color = "#ff6b6b";
      }

      const paymentButton = document.createElement("button");
      paymentButton.textContent = "💰 Record Payment";
      paymentButton.style.marginTop = "15px";
      paymentButton.style.padding = "12px";
      paymentButton.style.width = "100%";
      paymentButton.style.border = "none";
      paymentButton.style.borderRadius = "10px";
      paymentButton.style.background = "#d4af37";
      paymentButton.style.color = "#071510";
      paymentButton.style.fontWeight = "bold";
      paymentButton.style.cursor = "pointer";

      if (isVoided) {
        paymentButton.disabled = true;
        paymentButton.textContent = "🚫 Voided (sale cancelled)";
        paymentButton.style.opacity = "0.6";
      } else if (balance <= 0) {
        paymentButton.disabled = true;
        paymentButton.textContent = "✅ Fully Paid";
      }

      paymentButton.addEventListener("click", () => {
        if (!navigator.onLine) {
          alert("This action needs an internet connection.");
          return;
        }

        const payment = prompt(
          "Remaining Balance: " + formatMoney(balance) +
          "\nEnter payment amount:"
        );

        if (payment === null) return;

        recordDebtPayment(documentSnapshot.id, payment);
      });

      card.append(
        name,
        phone,
        description,
        amountText,
        paidText,
        balanceText,
        status,
        paymentButton
      );

      debtsList.appendChild(card);
    });

    totalDebtsDisplay.textContent = formatMoney(totalDebts);
    totalPaidDisplay.textContent = formatMoney(totalPaid);
    remainingBalanceDisplay.textContent = formatMoney(remainingBalance);
    customersOwingDisplay.textContent = customersOwing;

    debtsLoading.textContent = "Debts loaded successfully.";
  }, (error) => {
    console.error("Load debts error:", error);
    debtsLoading.textContent = "Error loading debts: " + error.message;
  });
}

async function recordDebtPayment(debtId, paymentAmount) {
  if (!currentUser) return;

  const amount = roundMoney(paymentAmount);

  if (!Number.isFinite(amount) || amount <= 0) {
    alert("Please enter a valid payment amount.");
    return;
  }

  const debtRef = doc(db, "users", currentUser.uid, "debts", debtId);
  const paymentRef = doc(
    collection(db, "users", currentUser.uid, "debts", debtId, "payments")
  );

  try {
    await runTransaction(db, async (transaction) => {
      const debtSnapshot = await transaction.get(debtRef);

      if (!debtSnapshot.exists()) {
        throw new Error("Debt record not found.");
      }

      const debt = debtSnapshot.data();
      const oldPaid = Number(debt.amountPaid) || 0;
      const balance = Number(debt.balance) || 0;

      if (balance <= 0) {
        throw new Error("This debt has already been fully paid.");
      }

      if (amount > balance) {
        throw new Error("Payment cannot exceed the remaining balance.");
      }

      const newPaid = roundMoney(oldPaid + amount);
      const newBalance = roundMoney(balance - amount);
      const newStatus = newBalance <= 0 ? "Paid" : "Partially Paid";

      transaction.update(debtRef, {
        amountPaid: newPaid,
        balance: newBalance,
        status: newStatus
      });

      transaction.set(paymentRef, {
        ownerUid: currentUser.uid,
        debtId: debtId,
        amount: amount,
        createdAt: serverTimestamp()
      });
    });

    await loadPaymentHistory(currentUser.uid);
    alert("Payment recorded successfully!");

  } catch (error) {
    console.error("Payment error:", error);
    alert("Payment failed: " + error.message);
  }
}

async function loadPaymentHistory(uid) {
  const historyList = document.getElementById("paymentHistoryList");
  historyList.innerHTML = "";

  try {
    const debtsRef = collection(db, "users", uid, "debts");
    const debtSnapshot = await getDocs(debtsRef);

    let paymentCount = 0;
    let totalPayments = 0;

    for (const debtDocument of debtSnapshot.docs) {
      const debt = debtDocument.data();

      const paymentsRef = collection(
        db,
        "users",
        uid,
        "debts",
        debtDocument.id,
        "payments"
      );

      const paymentsQuery = query(paymentsRef, orderBy("createdAt", "desc"));
      const paymentSnapshot = await getDocs(paymentsQuery);

      paymentSnapshot.forEach((paymentDocument) => {
        const payment = paymentDocument.data();
        const amount = Number(payment.amount) || 0;

        paymentCount++;
        totalPayments += amount;

        const card = document.createElement("div");
        card.className = "service-card";
        card.style.marginBottom = "15px";

        const name = document.createElement("h3");
        name.textContent = "👤 " + debt.customerName;

        const amountText = document.createElement("h2");
        amountText.textContent = formatMoney(amount);
        amountText.style.color = "#45e6a0";

        const description = document.createElement("p");
        description.textContent = "🛍️ " + debt.description;

        const date = document.createElement("p");
        if (payment.createdAt?.toDate) {
          date.textContent = "📅 " + formatDateTime(payment.createdAt.toDate());
        } else {
          date.textContent = "📅 Date unavailable";
        }

        card.append(name, amountText, description, date);
        historyList.appendChild(card);
      });
    }

    if (paymentCount === 0) {
      historyList.innerHTML = `
        <p class="empty-products">
          No payment history found yet.
        </p>
      `;
    }

    const summary = document.createElement("h3");
    summary.textContent =
      "Total Payments: " + paymentCount +
      " | Total Amount: " + formatMoney(totalPayments);

    historyList.prepend(summary);

  } catch (error) {
    console.error("Payment history error:", error);
    historyList.textContent = "Error loading payment history: " + error.message;
  }
}
