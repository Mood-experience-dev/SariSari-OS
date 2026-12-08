import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  addDoc as firestoreAddDoc,
  updateDoc as firestoreUpdateDoc,
  deleteDoc as firestoreDeleteDoc
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBKKzz383Fp_zNvuzZW0ZXRxntXDusONa8",
  authDomain: "sarisari-os-39c56.firebaseapp.com",
  projectId: "sarisari-os-39c56",
  storageBucket: "sarisari-os-39c56.firebasestorage.app",
  messagingSenderId: "679950597090",
  appId: "1:679950597090:web:620773cbcc1999ae3197bb"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

let database;
try {
  database = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager()
    })
  });
} catch (error) {
  console.warn("Offline storage not available, using online mode:", error);
  database = getFirestore(app);
}
export const db = database;

const TRUSTED_FUNCTIONS_BASE = "https://sarisari-ai.netlify.app/.netlify/functions";

async function callTrustedFunction(name, payload) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in again.");
  if (!navigator.onLine) throw new Error("This action needs an internet connection.");

  const token = await user.getIdToken();
  const response = await fetch(`${TRUSTED_FUNCTIONS_BASE}/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status}).`);
    error.code = data.error || "request_failed";
    error.status = response.status;
    throw error;
  }
  return data;
}

export const checkoutSale = (payload) => callTrustedFunction("checkoutSale", payload);
export const recordDebtPayment = (payload) => callTrustedFunction("recordDebtPayment", payload);
export const voidSale = (payload) => callTrustedFunction("voidSale", payload);

export function getOperationKey(scope, signature) {
  const storageKey = `sarisari_operation_${scope}`;
  try {
    const existing = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (existing && existing.signature === signature && existing.key) return existing.key;
    const key = crypto.randomUUID();
    sessionStorage.setItem(storageKey, JSON.stringify({ signature, key }));
    return key;
  } catch {
    return crypto.randomUUID();
  }
}

export function clearOperationKey(scope) {
  try {
    sessionStorage.removeItem(`sarisari_operation_${scope}`);
  } catch {
    // Session storage may be unavailable.
  }
}

// Existing writes outside checkout still retain the app's offline-friendly behavior.
export function settleWrite(promise, timeoutMs = 4000) {
  promise.catch(() => {});
  if (!navigator.onLine) return Promise.resolve("queued");
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve("queued"), timeoutMs))
  ]);
}
export function addDoc(...args) { return settleWrite(firestoreAddDoc(...args)); }
export function updateDoc(...args) { return settleWrite(firestoreUpdateDoc(...args)); }
export function deleteDoc(...args) { return settleWrite(firestoreDeleteDoc(...args)); }
export function isOffline() { return !navigator.onLine; }

function setupOfflineBanner() {
  if (document.getElementById("offlineBanner")) return;
  const banner = document.createElement("div");
  banner.id = "offlineBanner";
  banner.textContent = "📴 Offline mode - changes will sync when internet returns.";
  banner.style.cssText =
    "position:fixed;bottom:14px;left:50%;transform:translateX(-50%);" +
    "z-index:60;background:#7c5c00;color:#fff;padding:8px 14px;" +
    "border-radius:999px;font-size:13px;max-width:92%;text-align:center;" +
    "box-shadow:0 4px 14px rgba(0,0,0,.4);display:none;";
  document.body.appendChild(banner);
  const update = () => { banner.style.display = navigator.onLine ? "none" : "block"; };
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  update();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupOfflineBanner);
} else {
  setupOfflineBanner();
}
