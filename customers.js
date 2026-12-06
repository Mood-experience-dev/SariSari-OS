import "./i18n.js";
import { requireSubscription } from "./billing.js";

import { auth, db, addDoc, updateDoc, deleteDoc } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  collection,
  doc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// HTML ELEMENTS
const customerForm = document.getElementById("customerForm");
const customerName = document.getElementById("customerName");
const customerPhone = document.getElementById("customerPhone");
const customerAddress = document.getElementById("customerAddress");

const totalCustomers = document.getElementById("totalCustomers");
const customersList = document.getElementById("customersList");
const customersLoading = document.getElementById("customersLoading");
const customerMessage = document.getElementById("customerMessage");

const customerFormTitle = document.getElementById("customerFormTitle");
const customerSubmitBtn = document.getElementById("customerSubmitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

// VARIABLES
let currentUser = null;
let customers = [];
let editingCustomerId = null;
let unsubscribeCustomers = null;
let savingCustomer = false;

// PHONE CHECK (digits, spaces, +, -, brackets; 7-15 digits)
function isValidPhone(phone) {
  if (!/^[0-9+\-()\s]+$/.test(phone)) return false;
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

// MESSAGE
function showMessage(message, color = "#10b981") {
  customerMessage.textContent = message;
  customerMessage.style.color = color;
}

// AUTHENTICATION
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "auth.html";
    return;
  }

  currentUser = user;

  // Premium feature
  if (!(await requireSubscription(user.uid, "Customers"))) return;

  loadCustomers(user.uid);
});

// LOAD CUSTOMERS
function loadCustomers(uid) {
  const customersRef = collection(db, "users", uid, "customers");

  const customersQuery = query(
    customersRef,
    orderBy("createdAt", "desc")
  );

  unsubscribeCustomers = onSnapshot(
    customersQuery,
    (snapshot) => {
      customers = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data()
      }));

      totalCustomers.textContent = customers.length;

      customersLoading.textContent = customers.length
        ? "Customers loaded successfully."
        : "No customers found yet.";

      customersLoading.style.color = customers.length
        ? "#10b981"
        : "var(--muted)";

      renderCustomers();
    },
    (error) => {
      console.error("Customers loading error:", error);

      customersLoading.textContent =
        "Unable to load customers: " + error.message;

      customersLoading.style.color = "#ff6b6b";
    }
  );
}

// DISPLAY CUSTOMERS
function renderCustomers() {
  customersList.replaceChildren();

  customers.forEach((customer) => {
    const card = document.createElement("div");
    card.className = "service-card";
    card.style.marginBottom = "18px";

    const name = document.createElement("h3");
    name.textContent = "👤 " + customer.name;

    const phone = document.createElement("p");
    phone.textContent = "📞 " + customer.phone;

    const address = document.createElement("p");
    address.textContent = "📍 " + (customer.address || "No address provided");

    const actions = document.createElement("div");
    actions.className = "product-actions";

    const editButton = document.createElement("button");
    editButton.className = "edit-product-btn";
    editButton.textContent = "✏️ Edit";

    editButton.addEventListener("click", () => {
      editCustomer(customer.id);
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-product-btn";
    deleteButton.textContent = "🗑️ Delete";

    deleteButton.addEventListener("click", () => {
      deleteCustomer(customer.id);
    });

    actions.append(editButton, deleteButton);

    card.append(name, phone, address, actions);

    customersList.appendChild(card);
  });
}

// ADD OR UPDATE CUSTOMER
customerForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser || savingCustomer) return;

  const name = customerName.value.trim();
  const phone = customerPhone.value.trim();
  const address = customerAddress.value.trim();

  if (!name || !phone) {
    showMessage("Please enter customer name and phone number.", "#ff6b6b");
    return;
  }

  if (!isValidPhone(phone)) {
    showMessage("Please enter a valid phone number.", "#ff6b6b");
    return;
  }

  const normalizedPhone = phone.replace(/\D/g, "");
  const duplicate = customers.find(
    (item) =>
      item.id !== editingCustomerId &&
      String(item.phone || "").replace(/\D/g, "") === normalizedPhone
  );

  if (duplicate) {
    showMessage(
      "A customer with this phone number already exists: " + duplicate.name,
      "#ff6b6b"
    );
    return;
  }

  savingCustomer = true;
  customerSubmitBtn.disabled = true;

  try {
    if (editingCustomerId) {
      const customerRef = doc(
        db,
        "users",
        currentUser.uid,
        "customers",
        editingCustomerId
      );

      await updateDoc(customerRef, {
        name,
        phone,
        address
      });

      showMessage("Customer updated successfully!");

    } else {
      await addDoc(
        collection(db, "users", currentUser.uid, "customers"),
        {
          ownerUid: currentUser.uid,
          name,
          phone,
          address,
          createdAt: serverTimestamp()
        }
      );

      showMessage("Customer added successfully!");
    }

    resetCustomerForm();

  } catch (error) {
    console.error("Customer save error:", error);
    showMessage("Unable to save customer: " + error.message, "#ff6b6b");

  } finally {
    savingCustomer = false;
    customerSubmitBtn.disabled = false;
  }
});

// EDIT CUSTOMER
function editCustomer(id) {
  const customer = customers.find((item) => item.id === id);

  if (!customer) return;

  editingCustomerId = id;

  customerName.value = customer.name || "";
  customerPhone.value = customer.phone || "";
  customerAddress.value = customer.address || "";

  customerFormTitle.textContent = "✏️ Edit Customer";
  customerSubmitBtn.textContent = "Update Customer";
  cancelEditBtn.style.display = "block";

  customerForm.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

// DELETE CUSTOMER
async function deleteCustomer(id) {
  if (!currentUser) return;

  const confirmed = confirm(
    "Are you sure you want to delete this customer?"
  );

  if (!confirmed) return;

  try {
    await deleteDoc(
      doc(db, "users", currentUser.uid, "customers", id)
    );

    if (editingCustomerId === id) {
      resetCustomerForm();
    }

    showMessage("Customer deleted successfully!");

  } catch (error) {
    console.error("Customer delete error:", error);
    showMessage("Unable to delete customer: " + error.message, "#ff6b6b");
  }
}

// RESET FORM
function resetCustomerForm() {
  customerForm.reset();

  editingCustomerId = null;

  customerFormTitle.textContent = "➕ Add New Customer";
  customerSubmitBtn.textContent = "Save Customer";
  cancelEditBtn.style.display = "none";
}

// CANCEL EDIT
cancelEditBtn.addEventListener("click", resetCustomerForm);

// CLEANUP
window.addEventListener("beforeunload", () => {
  if (unsubscribeCustomers) {
    unsubscribeCustomers();
  }
});
