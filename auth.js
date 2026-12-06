import { auth, db } from "./firebase.js";
import { CURRENCIES, setCurrencyCode } from "./currency.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const authForm = document.getElementById("authForm");
const fullName = document.getElementById("fullName");
const currencySelect = document.getElementById("currency");

CURRENCIES.forEach((item) => {
  const option = document.createElement("option");
  option.value = item.code;
  option.textContent = `${item.name} (${item.code})`;
  currencySelect.appendChild(option);
});

currencySelect.value = "NGN";
const email = document.getElementById("email");
const password = document.getElementById("password");

const nameGroup = document.getElementById("nameGroup");
const submitBtn = document.getElementById("submitBtn");
const switchBtn = document.getElementById("switchBtn");
const switchText = document.getElementById("switchText");
const formTitle = document.getElementById("formTitle");
const formSubtitle = document.getElementById("formSubtitle");
const authMessage = document.getElementById("authMessage");

let isLogin = false;

// Full name is required only when registering
fullName.required = true;

function getDefaultSubmitText() {
  return isLogin ? "Login" : "Create Account";
}

function resetSubmitButton() {
  if (!submitBtn) return;
  submitBtn.disabled = false;
  submitBtn.textContent = getDefaultSubmitText();
}

function getFriendlyAuthMessage(error) {
  if (
    !navigator.onLine ||
    error?.code === "auth/network-request-failed" ||
    String(error?.message || "").includes("auth/network-request-failed")
  ) {
    return "No internet connection/Unstable connection";
  }

  switch (error?.code) {
    case "auth/email-already-in-use":
      return "This email is already registered. Please login instead.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/weak-password":
      return "Password should be at least 6 characters.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Invalid email or password.";
    default:
      return error?.message || "Something went wrong.";
  }
}

// Clear error message and restore button as user edits inputs
[fullName, email, password].forEach((input) => {
  input?.addEventListener("input", () => {
    if (authMessage && authMessage.textContent) {
      authMessage.textContent = "";
    }
    resetSubmitButton();
  });
});

// Switch between Register and Login
switchBtn.addEventListener("click", () => {
  isLogin = !isLogin;

  nameGroup.style.display = isLogin ? "none" : "block";
  fullName.required = !isLogin;

  submitBtn.textContent = getDefaultSubmitText();
  submitBtn.disabled = false;

  switchBtn.textContent = isLogin
    ? "Register"
    : "Login";

  switchText.textContent = isLogin
    ? "Don't have an account?"
    : "Already have an account?";

  formTitle.innerHTML = isLogin
    ? 'Welcome<br><span>Back</span>'
    : 'Create Your<br><span>Account</span>';

  formSubtitle.textContent = isLogin
    ? "Login to manage your store."
    : "Register to start managing your store.";

  authMessage.style.color = "";
  authMessage.textContent = "";
});

// After login, go back to the page that sent the user here (for example admin.html)
function getReturnPage() {
  const allowed = [
    "dashboard.html", "products.html", "sales.html", "sales-history.html",
    "receipt.html", "customers.html", "debts.html", "expenses.html",
    "reports.html", "upgrade.html", "admin.html"
  ];

  try {
    if (document.referrer) {
      const from = new URL(document.referrer);

      if (from.origin === window.location.origin) {
        const page = from.pathname.split("/").pop();

        if (allowed.includes(page)) {
          return page + from.search;
        }
      }
    }
  } catch (error) {
    // ignore and use the dashboard
  }

  return "dashboard.html";
}

// Register and Login
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  authMessage.style.color = "";
  authMessage.textContent = isLogin ? "Logging in..." : "Creating account...";
  submitBtn.disabled = true;
  submitBtn.textContent = isLogin ? "Please wait..." : "Creating...";

  let destination = getReturnPage();

  try {
    if (isLogin) {
      const loginResult = await signInWithEmailAndPassword(
        auth,
        email.value.trim(),
        password.value
      );

      // The app admin goes straight to the Admin page
      try {
        const adminDoc = await getDoc(
          doc(db, "admins", loginResult.user.uid)
        );

        if (adminDoc.exists()) {
          destination = "admin.html";
        }
      } catch (error) {
        // not an admin, use the normal page
      }
    } else {
      const name = fullName.value.trim();

      if (!name) {
        throw new Error("Please enter your full name.");
      }

      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.value.trim(),
        password.value
      );

      const user = userCredential.user;

      await updateProfile(user, {
        displayName: name
      });

      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        name: name,
        email: user.email,
        role: "owner",
        currency: currencySelect.value,
        createdAt: serverTimestamp()
      });

      setCurrencyCode(currencySelect.value);
    }

    window.location.href = destination;
  } catch (error) {
    console.error(error);
    authMessage.style.color = "#ff6b6b";
    authMessage.textContent = getFriendlyAuthMessage(error);
    resetSubmitButton();
  }
});
