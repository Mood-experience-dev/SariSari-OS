import { requireSubscription } from "./billing.js";
import { formatCurrency, formatDate } from "./currency.js";

import { auth, db, addDoc, updateDoc, deleteDoc } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  collection,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  doc
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const expenseForm = document.getElementById("expenseForm");
const expenseCategory = document.getElementById("expenseCategory");
const expenseAmount = document.getElementById("expenseAmount");
const expenseDescription = document.getElementById("expenseDescription");
const expenseDate = document.getElementById("expenseDate");

const expenseMessage = document.getElementById("expenseMessage");
const expensesList = document.getElementById("expensesList");
const expensesLoading = document.getElementById("expensesLoading");

const totalExpensesDisplay = document.getElementById("totalExpenses");
const monthlyExpensesDisplay = document.getElementById("monthlyExpenses");
const expenseCountDisplay = document.getElementById("expenseCount");
const lastExpenseDisplay = document.getElementById("lastExpense");

let currentUser = null;

// Check that a YYYY-MM-DD string is a real calendar date
function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function formatMoney(amount) {
  return formatCurrency(amount);
}

// Set today's date automatically
const today = new Date();
const localDate = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0")
].join("-");

expenseDate.value = localDate;

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "auth.html";
    return;
  }

  currentUser = user;

  // Premium feature
  if (!(await requireSubscription(user.uid, "Expenses"))) return;

  loadExpenses(user.uid);
});

// ADD NEW EXPENSE
expenseForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) return;

  const category = expenseCategory.value;
  const amount = Number(expenseAmount.value);
  const description = expenseDescription.value.trim();
  const date = expenseDate.value;

  if (
    !category ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !description ||
    !date ||
    !isValidDate(date)
  ) {
    expenseMessage.textContent = "Please enter valid expense details.";
    expenseMessage.style.color = "#ff6b6b";
    return;
  }

  try {
    expenseMessage.textContent = "Saving expense...";
    expenseMessage.style.color = "#d4af37";

    await addDoc(
      collection(db, "users", currentUser.uid, "expenses"),
      {
        ownerUid: currentUser.uid,
        category: category,
        amount: amount,
        description: description,
        expenseDate: date,
        createdAt: serverTimestamp()
      }
    );

    expenseForm.reset();
    expenseDate.value = localDate;

    expenseMessage.textContent = "Expense added successfully!";
    expenseMessage.style.color = "#45e6a0";

  } catch (error) {
    console.error("Add expense error:", error);

    expenseMessage.textContent = "Error: " + error.message;
    expenseMessage.style.color = "#ff6b6b";
  }
});

// LOAD EXPENSES
function loadExpenses(uid) {
  const expensesRef = collection(
    db,
    "users",
    uid,
    "expenses"
  );

  const expensesQuery = query(
    expensesRef,
    orderBy("createdAt", "desc")
  );

  onSnapshot(expensesQuery, (snapshot) => {

    expensesList.innerHTML = "";

    let totalExpenses = 0;
    let monthlyExpenses = 0;

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    if (snapshot.empty) {
      expensesList.innerHTML = `
        <p class="empty-products">
          No expenses found yet.
        </p>
      `;
    }

    snapshot.forEach((expenseDocument) => {
      const expense = expenseDocument.data();
      const amount = Number(expense.amount) || 0;

      totalExpenses += amount;

      const expenseDateValue = new Date(
        expense.expenseDate + "T00:00:00"
      );

      if (
        expenseDateValue.getMonth() === currentMonth &&
        expenseDateValue.getFullYear() === currentYear
      ) {
        monthlyExpenses += amount;
      }

      const card = document.createElement("div");
      card.className = "service-card";
      card.style.marginBottom = "18px";

      const title = document.createElement("h3");
      title.textContent = "💸 " + expense.category;

      const amountText = document.createElement("h2");
      amountText.textContent = formatMoney(amount);
      amountText.style.color = "#ff6b6b";

      const description = document.createElement("p");
      description.textContent = "📝 " + expense.description;

      const dateText = document.createElement("p");
      dateText.textContent = "📅 " + formatDate(expense.expenseDate);

      const editButton = document.createElement("button");
      editButton.textContent = "✏️ Edit";
      editButton.style.margin = "12px 8px 0 0";
      editButton.style.padding = "12px";
      editButton.style.background = "#d4af37";
      editButton.style.border = "none";
      editButton.style.borderRadius = "8px";
      editButton.style.color = "#071510";

      editButton.addEventListener("click", () => {
        editExpense(expenseDocument.id, expense);
      });

      const deleteButton = document.createElement("button");
      deleteButton.textContent = "🗑️ Delete";
      deleteButton.style.marginTop = "12px";
      deleteButton.style.padding = "12px";
      deleteButton.style.background = "#dc3545";
      deleteButton.style.border = "none";
      deleteButton.style.borderRadius = "8px";
      deleteButton.style.color = "white";

      deleteButton.addEventListener("click", () => {
        deleteExpense(expenseDocument.id);
      });

      card.append(
        title,
        amountText,
        description,
        dateText,
        editButton,
        deleteButton
      );

      expensesList.appendChild(card);
    });

    const expenseRecords = snapshot.docs.length;

    const lastExpense = expenseRecords > 0
      ? Number(snapshot.docs[0].data().amount) || 0
      : 0;

    totalExpensesDisplay.textContent = formatMoney(totalExpenses);
    monthlyExpensesDisplay.textContent = formatMoney(monthlyExpenses);
    expenseCountDisplay.textContent = expenseRecords;
    lastExpenseDisplay.textContent = formatMoney(lastExpense);

    expensesLoading.textContent = "Expenses loaded successfully.";

  }, (error) => {
    console.error("Load expenses error:", error);

    expensesLoading.textContent =
      "Error loading expenses: " + error.message;
  });
}

// EDIT EXPENSE
async function editExpense(expenseId, expense) {
  const newAmount = prompt(
    "Enter new expense amount:",
    expense.amount
  );

  if (newAmount === null) return;

  const amount = Number(newAmount);

  if (!Number.isFinite(amount) || amount <= 0) {
    alert("Please enter a valid amount.");
    return;
  }

  const newDescription = prompt(
    "Enter new description:",
    expense.description
  );

  if (newDescription === null) return;

  const newDate = prompt(
    "Enter expense date (YYYY-MM-DD):",
    expense.expenseDate
  );

  if (newDate === null) return;

  if (!isValidDate(newDate.trim())) {
    alert("Please enter a real date in YYYY-MM-DD format.");
    return;
  }

  if (!newDescription.trim()) {
    alert("Description cannot be empty.");
    return;
  }

  try {
    await updateDoc(
      doc(db, "users", currentUser.uid, "expenses", expenseId),
      {
        amount: amount,
        description: newDescription.trim(),
        expenseDate: newDate.trim()
      }
    );

    alert("Expense updated successfully!");

  } catch (error) {
    alert("Update failed: " + error.message);
  }
}

// DELETE EXPENSE
async function deleteExpense(expenseId) {
  const confirmed = confirm(
    "Are you sure you want to delete this expense?"
  );

  if (!confirmed) return;

  try {
    await deleteDoc(
      doc(db, "users", currentUser.uid, "expenses", expenseId)
    );

    alert("Expense deleted successfully!");

  } catch (error) {
    alert("Delete failed: " + error.message);
  }
}
