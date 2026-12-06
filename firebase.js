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

// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyBKKzz383Fp_zNvuzZW0ZXRxntXDusONa8",
  authDomain: "sarisari-os-39c56.firebaseapp.com",
  projectId: "sarisari-os-39c56",
  storageBucket: "sarisari-os-39c56.firebasestorage.app",
  messagingSenderId: "679950597090",
  appId: "1:679950597090:web:620773cbcc1999ae3197bb"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Firebase Services
export const auth = getAuth(app);

// Offline support: data is kept on the phone and synced when internet returns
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

// While offline, a write is saved on the phone but its promise only finishes
// after the server confirms. So we do not wait for it when offline.
export function settleWrite(promise, timeoutMs = 4000) {
  promise.catch(() => {});

  if (!navigator.onLine) {
    return Promise.resolve("queued");
  }

  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve("queued"), timeoutMs))
  ]);
}

export function addDoc(...args) {
  return settleWrite(firestoreAddDoc(...args));
}

export function updateDoc(...args) {
  return settleWrite(firestoreUpdateDoc(...args));
}

export function deleteDoc(...args) {
  return settleWrite(firestoreDeleteDoc(...args));
}

export function isOffline() {
  return !navigator.onLine;
}

// Small banner shown while there is no internet
function setupOfflineBanner() {
  if (document.getElementById("offlineBanner")) return;

  const banner = document.createElement("div");
  banner.id = "offlineBanner";
  banner.textContent =
    "📴 Offline mode - changes will sync when internet returns.";

  banner.style.cssText =
    "position:fixed;bottom:14px;left:50%;transform:translateX(-50%);" +
    "z-index:60;background:#7c5c00;color:#fff;padding:8px 14px;" +
    "border-radius:999px;font-size:13px;max-width:92%;text-align:center;" +
    "box-shadow:0 4px 14px rgba(0,0,0,.4);display:none;";

  document.body.appendChild(banner);

  const update = () => {
    banner.style.display = navigator.onLine ? "none" : "block";
  };

  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  update();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupOfflineBanner);
} else {
  setupOfflineBanner();
}
