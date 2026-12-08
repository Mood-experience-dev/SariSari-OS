import { formatCurrency, formatDateTime } from "./currency.js";
import { auth, db, voidSale as voidSaleRequest, getOperationKey, clearOperationKey } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";
import { collection, query, orderBy, limit, onSnapshot } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const totalSales = document.getElementById("totalSales");
const totalRevenue = document.getElementById("totalRevenue");
const historyMessage = document.getElementById("historyMessage");
const salesHistoryList = document.getElementById("salesHistoryList");
const money = { format: formatCurrency };
let unsubscribeSales = null;
let currentUser = null;

onAuthStateChanged(auth, (user) => {
  if (!user) { window.location.href = "auth.html"; return; }
  currentUser = user;
  loadSalesHistory(user.uid);
});

function loadSalesHistory(uid) {
  if (unsubscribeSales) unsubscribeSales();
  const salesQuery = query(collection(db, "users", uid, "sales"), orderBy("createdAt", "desc"), limit(100));
  unsubscribeSales = onSnapshot(salesQuery, (snapshot) => {
    const sales = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    const activeSales = sales.filter((sale) => sale.status !== "Voided");
    totalSales.textContent = activeSales.length;
    totalRevenue.textContent = money.format(activeSales.reduce((sum, sale) => sum + Number(sale.totalAmount || 0), 0));
    salesHistoryList.replaceChildren();
    if (!sales.length) {
      historyMessage.style.color = "";
      historyMessage.textContent = "No sales records found yet.";
      return;
    }
    historyMessage.style.color = "#10b981";
    historyMessage.textContent = sales.length >= 100 ? "Showing the latest 100 sales." : "Sales records loaded successfully.";

    sales.forEach((sale) => {
      const card = document.createElement("div"); card.className = "service-card"; card.style.marginBottom = "18px";
      const heading = document.createElement("h3"); heading.textContent = sale.status === "Voided" ? "↩️ Voided Sale" : "🧾 Completed Sale";
      const date = document.createElement("p"); date.textContent = sale.createdAt?.toDate ? formatDateTime(sale.createdAt.toDate()) : "Date unavailable";
      const payment = document.createElement("p"); payment.textContent = "Payment: " + (sale.paymentMethod || "Unknown");
      const total = document.createElement("h2"); total.style.color = "var(--gold)"; total.textContent = money.format(Number(sale.totalAmount || 0));
      if (sale.status === "Voided") { total.style.textDecoration = "line-through"; total.style.opacity = "0.6"; }
      const itemsTitle = document.createElement("p"); itemsTitle.textContent = "Products sold:";
      const items = document.createElement("div");
      (Array.isArray(sale.items) ? sale.items : []).forEach((item) => {
        const line = document.createElement("p");
        line.textContent = `${item.name} × ${item.quantity} — ${money.format(Number(item.subtotal || 0))}`;
        items.appendChild(line);
      });
      const lines = [heading, date, payment];
      const credit = sale.paymentMethod === "Credit";
      if (credit) { const customer = document.createElement("p"); customer.textContent = "👤 Customer: " + (sale.customerName || "Unknown"); lines.push(customer); }
      lines.push(itemsTitle, items, total);
      const received = document.createElement("p"); received.textContent = (credit ? "Deposit Paid: " : "Amount Received: ") + money.format(Number(sale.amountReceived || 0));
      if (credit) {
        const owed = document.createElement("p"); owed.textContent = "Balance owed (Debt): " + money.format(Number(sale.balanceDue || 0)); owed.style.color = "#facc15";
        lines.push(received, owed);
      } else {
        const change = document.createElement("p"); change.textContent = "Change: " + money.format(Number(sale.change || 0));
        lines.push(received, change);
      }
      const status = document.createElement("p"); status.textContent = "Status: " + (sale.status || "Unknown"); status.style.color = sale.status === "Voided" ? "#ff6b6b" : "#10b981";
      lines.push(status);
      if (sale.status === "Voided") { const reason = document.createElement("p"); reason.textContent = "Reason: " + (sale.voidReason || "-"); reason.style.color = "#ff6b6b"; lines.push(reason); }

      const receipt = document.createElement("button"); receipt.type = "button"; receipt.textContent = "🧾 View Receipt";
      receipt.style.cssText = "width:100%;padding:14px;margin-top:15px;border:0;border-radius:10px;background:var(--gold);color:#071510;font-weight:bold;";
      receipt.addEventListener("click", () => { window.location.href = `receipt.html?id=${encodeURIComponent(sale.id)}`; });
      lines.push(receipt);

      if (sale.status !== "Voided") {
        const button = document.createElement("button"); button.type = "button"; button.textContent = "↩️ Void Sale";
        button.style.cssText = "width:100%;padding:14px;margin-top:10px;border:0;border-radius:10px;background:#dc3545;color:white;font-weight:bold;";
        button.addEventListener("click", () => voidSale(sale, button));
        lines.push(button);
      }
      card.append(...lines);
      salesHistoryList.appendChild(card);
    });
  }, (error) => {
    console.error("Sales history error:", error);
    historyMessage.textContent = "Unable to load sales history: " + error.message;
    historyMessage.style.color = "#ff6b6b";
  });
}

async function voidSale(sale, button) {
  if (!currentUser) return;
  if (!navigator.onLine) { alert("This action needs an internet connection."); return; }
  const reason = prompt("Reason for voiding this sale:");
  if (reason === null) return;
  if (!reason.trim()) { alert("Please enter a reason."); return; }
  const refundAmount = sale.paymentMethod === "Credit" ? Number(sale.amountReceived || 0) : Number(sale.totalAmount || 0);
  const confirmed = confirm("Void this sale?\n\n• Products will be returned to stock.\n" +
    (sale.paymentMethod === "Credit" ? "• The linked debt will be cancelled.\n" : "") +
    "• Firestore records will be corrected. Any cash refund must be processed separately: " + money.format(refundAmount));
  if (!confirmed) return;

  const payload = { saleId: sale.id, reason: reason.trim().slice(0, 200) };
  payload.idempotencyKey = getOperationKey(`void_${sale.id}`, JSON.stringify(payload));
  button.disabled = true;
  try {
    const result = await voidSaleRequest(payload);
    clearOperationKey(`void_${sale.id}`);
    alert(result.cashRefundProcessed
      ? "Sale voided and refund processed."
      : "Sale voided and stock restored. No cash refund was processed by this action.");
  } catch (error) {
    console.error("Void sale error:", error);
    alert("Void was not confirmed: " + error.message);
    button.disabled = false;
  }
}

window.addEventListener("beforeunload", () => {
  if (unsubscribeSales) unsubscribeSales();
});
