import { formatCurrency, formatDateTime } from "./currency.js";
import { auth, db, addDoc, getOperationKey, clearOperationKey } from "./firebase.js";
import { recordDebtPayment as recordDebtPaymentCall } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";
import {
  collection, query, orderBy, onSnapshot, serverTimestamp, getDocs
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
const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
const formatMoney = (amount) => formatCurrency(amount);

onAuthStateChanged(auth, (user) => {
  if (!user) { window.location.href = "auth.html"; return; }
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
  const button = debtForm.querySelector('button[type="submit"]');
  savingDebt = true;
  if (button) button.disabled = true;
  try {
    debtMessage.textContent = "Saving debt...";
    debtMessage.style.color = "#d4af37";
    await addDoc(collection(db, "users", currentUser.uid, "debts"), {
      ownerUid: currentUser.uid,
      customerName: name,
      customerPhone: phone,
      amount,
      amountPaid: 0,
      balance: amount,
      description,
      status: "Unpaid",
      createdAt: serverTimestamp()
    });
    debtForm.reset();
    debtMessage.textContent = "Debt added successfully!";
    debtMessage.style.color = "#45e6a0";
  } catch (error) {
    console.error("Add debt error:", error);
    debtMessage.textContent = "Error: " + error.message;
    debtMessage.style.color = "#ff6b6b";
  } finally {
    savingDebt = false;
    if (button) button.disabled = false;
  }
});

function loadDebts(uid) {
  const debtsQuery = query(collection(db, "users", uid, "debts"), orderBy("createdAt", "desc"));
  onSnapshot(debtsQuery, (snapshot) => {
    debtsList.replaceChildren();
    let totalDebts = 0, totalPaid = 0, remainingBalance = 0, customersOwing = 0;
    if (snapshot.empty) {
      const empty = document.createElement("p");
      empty.className = "empty-products";
      empty.textContent = "No customer debts found yet.";
      debtsList.appendChild(empty);
    }
    snapshot.forEach((documentSnapshot) => {
      const debt = documentSnapshot.data();
      const amount = Number(debt.amount) || 0;
      const paid = Number(debt.amountPaid) || 0;
      const balance = Number(debt.balance) || 0;
      const voided = debt.status === "Voided";
      if (!voided) {
        totalDebts += amount;
        totalPaid += paid;
        remainingBalance += balance;
        if (balance > 0) customersOwing++;
      }
      const card = document.createElement("div");
      card.className = "service-card";
      card.style.marginBottom = "18px";
      const name = document.createElement("h3"); name.textContent = "👤 " + debt.customerName;
      const phone = document.createElement("p"); phone.textContent = "📞 " + debt.customerPhone;
      const descriptionText = document.createElement("p"); descriptionText.textContent = "🛍️ " + debt.description;
      const amountText = document.createElement("p"); amountText.textContent = "Debt: " + formatMoney(amount);
      const paidText = document.createElement("p"); paidText.textContent = "Paid: " + formatMoney(paid);
      const balanceText = document.createElement("h3"); balanceText.textContent = "Remaining: " + formatMoney(balance); balanceText.style.color = balance > 0 ? "#ff6b6b" : "#45e6a0";
      const status = document.createElement("p"); status.textContent = "Status: " + debt.status; if (voided) status.style.color = "#ff6b6b";
      const paymentButton = document.createElement("button");
      paymentButton.textContent = voided ? "🚫 Voided (sale cancelled)" : balance <= 0 ? "✅ Fully Paid" : "💰 Record Payment";
      paymentButton.disabled = voided || balance <= 0;
      paymentButton.style.cssText = "margin-top:15px;padding:12px;width:100%;border:0;border-radius:10px;background:#d4af37;color:#071510;font-weight:bold;cursor:pointer;";
      if (!paymentButton.disabled) paymentButton.addEventListener("click", async () => {
        if (!navigator.onLine) { alert("This action needs an internet connection."); return; }
        const payment = prompt("Remaining Balance: " + formatMoney(balance) + "\nEnter payment amount:");
        if (payment !== null) await recordDebtPayment(documentSnapshot.id, payment);
      });
      card.append(name, phone, descriptionText, amountText, paidText, balanceText, status, paymentButton);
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
  if (!Number.isFinite(amount) || amount <= 0) { alert("Please enter a valid payment amount."); return; }
  const signature = JSON.stringify({ debtId, amount });
  const payload = { debtId, amount, idempotencyKey: getOperationKey("debtPayment", signature) };
  try {
    const result = await recordDebtPaymentCall(payload);
    clearOperationKey("debtPayment");
    await loadPaymentHistory(currentUser.uid);
    alert("Payment recorded successfully! Remaining: " + formatMoney(result.balance));
  } catch (error) {
    console.error("Payment error:", error);
    alert("Payment failed or not confirmed: " + error.message);
  }
}

async function loadPaymentHistory(uid) {
  const historyList = document.getElementById("paymentHistoryList");
  historyList.replaceChildren();
  try {
    const debtSnapshot = await getDocs(collection(db, "users", uid, "debts"));
    let paymentCount = 0;
    let totalPayments = 0;
    for (const debtDocument of debtSnapshot.docs) {
      const debt = debtDocument.data();
      const paymentSnapshot = await getDocs(query(
        collection(db, "users", uid, "debts", debtDocument.id, "payments"),
        orderBy("createdAt", "desc")
      ));
      paymentSnapshot.forEach((paymentDocument) => {
        const payment = paymentDocument.data();
        const amount = Number(payment.amount) || 0;
        const card = document.createElement("div"); card.className = "service-card"; card.style.marginBottom = "15px";
        const name = document.createElement("h3"); name.textContent = "👤 " + debt.customerName;
        const amountText = document.createElement("h2"); amountText.textContent = formatMoney(amount); amountText.style.color = "#45e6a0";
        const descriptionText = document.createElement("p"); descriptionText.textContent = "🛍️ " + debt.description;
        const date = document.createElement("p"); date.textContent = payment.createdAt?.toDate ? "📅 " + formatDateTime(payment.createdAt.toDate()) : "📅 Date unavailable";
        card.append(name, amountText, descriptionText, date);
        historyList.appendChild(card);
        paymentCount++;
        totalPayments += amount;
      });
    }
    if (!paymentCount) {
      const empty = document.createElement("p"); empty.className = "empty-products"; empty.textContent = "No payment history found yet."; historyList.appendChild(empty);
    }
    const summary = document.createElement("h3");
    summary.textContent = `Total Payments: ${paymentCount} | Total Amount: ${formatMoney(totalPayments)}`;
    historyList.prepend(summary);
  } catch (error) {
    console.error("Payment history error:", error);
    historyList.textContent = "Error loading payment history: " + error.message;
  }
}
