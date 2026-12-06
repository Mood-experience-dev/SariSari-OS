import { formatCurrency, formatDateTime } from "./currency.js";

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
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// HTML ELEMENTS
const totalSales = document.getElementById("totalSales");
const totalRevenue = document.getElementById("totalRevenue");
const historyMessage = document.getElementById("historyMessage");
const salesHistoryList = document.getElementById("salesHistoryList");

// CURRENCY FORMAT
const naira = { format: formatCurrency };

let unsubscribeSales = null;
let currentUser = null;

// AUTHENTICATION
onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "auth.html";
    return;
  }

  currentUser = user;
  loadSalesHistory(user.uid);
});

// LOAD SALES HISTORY
function loadSalesHistory(uid) {
  if (unsubscribeSales) {
    unsubscribeSales();
  }

  const salesRef = collection(db, "users", uid, "sales");

  const salesQuery = query(
    salesRef,
    orderBy("createdAt", "desc"),
    limit(100)
  );

  unsubscribeSales = onSnapshot(
    salesQuery,
    (snapshot) => {

      const sales = snapshot.docs.map((saleDoc) => ({
        id: saleDoc.id,
        ...saleDoc.data()
      }));

      // Voided sales are not counted
      const activeSales = sales.filter(
        (sale) => sale.status !== "Voided"
      );

      totalSales.textContent = activeSales.length;

      const revenue = activeSales.reduce(
        (sum, sale) => sum + Number(sale.totalAmount || 0),
        0
      );

      totalRevenue.textContent = naira.format(revenue);

      salesHistoryList.replaceChildren();

      if (sales.length === 0) {
        historyMessage.style.color = "";
        historyMessage.textContent =
          "No sales records found yet.";

        return;
      }

      historyMessage.style.color = "#10b981";
      historyMessage.textContent =
        sales.length >= 100
          ? "Showing the latest 100 sales."
          : "Sales records loaded successfully.";

      sales.forEach((sale) => {
        const card = document.createElement("div");
        card.className = "service-card";
        card.style.marginBottom = "18px";

        const heading = document.createElement("h3");
        heading.textContent = "🧾 Completed Sale";

        const date = document.createElement("p");

        if (sale.createdAt?.toDate) {
          date.textContent =
            formatDateTime(sale.createdAt.toDate());
        } else {
          date.textContent = "Date unavailable";
        }

        const payment = document.createElement("p");
        payment.textContent =
          "Payment: " + (sale.paymentMethod || "Unknown");

        const total = document.createElement("h2");
        total.style.color = "var(--gold)";
        total.textContent =
          naira.format(Number(sale.totalAmount || 0));

        const itemsTitle = document.createElement("p");
        itemsTitle.textContent = "Products sold:";

        const itemsList = document.createElement("div");

        (sale.items || []).forEach((item) => {
          const itemRow = document.createElement("p");

          itemRow.textContent =
            `${item.name} × ${item.quantity} — ${naira.format(Number(item.subtotal || 0))}`;

          itemsList.appendChild(itemRow);
        });

        const received = document.createElement("p");
        received.textContent =
          "Amount Received: " +
          naira.format(Number(sale.amountReceived || 0));

        const change = document.createElement("p");
        change.textContent =
          "Change: " +
          naira.format(Number(sale.change || 0));

        const status = document.createElement("p");
        status.textContent = "Status: " + (sale.status || "Unknown");
        status.style.color =
          sale.status === "Voided" ? "#ff6b6b" : "#10b981";

        if (sale.status === "Voided") {
          total.style.textDecoration = "line-through";
          total.style.opacity = "0.6";
        }

        
const receiptButton = document.createElement("button");

receiptButton.textContent = "🧾 View Receipt";

receiptButton.style.width = "100%";
receiptButton.style.padding = "14px";
receiptButton.style.marginTop = "15px";
receiptButton.style.border = "none";
receiptButton.style.borderRadius = "10px";
receiptButton.style.background = "var(--gold)";
receiptButton.style.color = "#071510";
receiptButton.style.fontWeight = "bold";

receiptButton.addEventListener("click", () => {
  window.location.href =
    `receipt.html?id=${encodeURIComponent(sale.id)}`;
});


        const lines = [heading, date, payment];
        const isCredit = sale.paymentMethod === "Credit";

        if (isCredit) {
          const customerLine = document.createElement("p");
          customerLine.textContent =
            "👤 Customer: " + (sale.customerName || "Unknown");
          lines.push(customerLine);
        }

        lines.push(itemsTitle, itemsList, total);

        if (isCredit) {
          received.textContent =
            "Deposit Paid: " +
            naira.format(Number(sale.amountReceived || 0));

          const owed = document.createElement("p");
          owed.textContent =
            "Balance owed (Debt): " +
            naira.format(Number(sale.balanceDue || 0));
          owed.style.color = "#facc15";

          lines.push(received, owed);
        } else {
          lines.push(received, change);
        }

        lines.push(status);

        if (sale.status === "Voided") {
          const reasonLine = document.createElement("p");
          reasonLine.textContent =
            "Reason: " + (sale.voidReason || "-");
          reasonLine.style.color = "#ff6b6b";
          lines.push(reasonLine);
        }

        lines.push(receiptButton);

        if (sale.status !== "Voided") {
          const voidButton = document.createElement("button");
          voidButton.type = "button";
          voidButton.textContent = "↩️ Void / Refund";
          voidButton.style.width = "100%";
          voidButton.style.padding = "14px";
          voidButton.style.marginTop = "10px";
          voidButton.style.border = "none";
          voidButton.style.borderRadius = "10px";
          voidButton.style.background = "#dc3545";
          voidButton.style.color = "white";
          voidButton.style.fontWeight = "bold";

          voidButton.addEventListener("click", () => {
            voidSale(sale);
          });

          lines.push(voidButton);
        }

        card.append(...lines);

        salesHistoryList.appendChild(card);
      });
    },

    (error) => {
      console.error("Sales history error:", error);

      historyMessage.textContent =
        "Unable to load sales history: " + error.message;

      historyMessage.style.color = "#ff6b6b";
    }
  );
}


// VOID / REFUND A SALE
async function voidSale(sale) {
  if (!currentUser) return;

  if (!navigator.onLine) {
    alert("This action needs an internet connection.");
    return;
  }

  const reason = prompt("Reason for voiding this sale:");

  if (reason === null) return;

  if (!reason.trim()) {
    alert("Please enter a reason.");
    return;
  }

  const isCredit = sale.paymentMethod === "Credit";
  const refundAmount = isCredit
    ? Number(sale.amountReceived || 0)
    : Number(sale.totalAmount || 0);

  const confirmed = confirm(
    "Void this sale?\n\n" +
    "• Products will be returned to stock.\n" +
    (isCredit ? "• The linked debt will be cancelled.\n" : "") +
    "• Refund to customer: " + naira.format(refundAmount)
  );

  if (!confirmed) return;

  const uid = currentUser.uid;

  try {
    await runTransaction(db, async (transaction) => {
      const saleRef = doc(db, "users", uid, "sales", sale.id);
      const saleSnapshot = await transaction.get(saleRef);

      if (!saleSnapshot.exists()) {
        throw new Error("Sale not found.");
      }

      const latestSale = saleSnapshot.data();

      if (latestSale.status !== "Completed") {
        throw new Error("This sale has already been voided.");
      }

      const items = Array.isArray(latestSale.items) ? latestSale.items : [];

      // READS FIRST
      const productRefs = items.map((item) =>
        doc(db, "users", uid, "products", item.productId)
      );

      const productSnapshots = [];

      for (const productRef of productRefs) {
        productSnapshots.push(await transaction.get(productRef));
      }

      let debtRef = null;
      let debtSnapshot = null;

      if (latestSale.debtId) {
        debtRef = doc(db, "users", uid, "debts", latestSale.debtId);
        debtSnapshot = await transaction.get(debtRef);

        if (debtSnapshot.exists()) {
          const debt = debtSnapshot.data();

          if ((Number(debt.amountPaid) || 0) > 0) {
            throw new Error(
              "The customer has already paid part of this credit. This sale cannot be voided."
            );
          }
        }
      }

      // WRITES
      items.forEach((item, index) => {
        const productSnapshot = productSnapshots[index];

        if (productSnapshot.exists()) {
          const currentStock =
            Number(productSnapshot.data().stockQuantity) || 0;

          transaction.update(productRefs[index], {
            stockQuantity: currentStock + Number(item.quantity || 0)
          });
        }
      });

      if (
        debtRef &&
        debtSnapshot.exists() &&
        debtSnapshot.data().status !== "Voided"
      ) {
        transaction.update(debtRef, {
          status: "Voided",
          balance: 0
        });
      }

      transaction.update(saleRef, {
        status: "Voided",
        voidedAt: serverTimestamp(),
        voidReason: reason.trim().slice(0, 200)
      });
    });

    alert("Sale voided. Stock restored. Refund: " + naira.format(refundAmount));

  } catch (error) {
    console.error("Void sale error:", error);
    alert("Void failed: " + error.message);
  }
}
