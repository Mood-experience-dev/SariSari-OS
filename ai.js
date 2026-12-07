import { getLanguage } from "./i18n.js";
import { getCurrencyCode } from "./currency.js";
import { auth } from "./firebase.js";
import { requireSubscription } from "./billing.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

// =====================================================
// EDIT THIS: the address of your deployed askAssistant function
// =====================================================
const AI_ENDPOINT = "https://sarisari-ai.netlify.app/.netlify/functions/askAssistant";

const chatBox = document.getElementById("chatBox");
const chatChips = document.getElementById("chatChips");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatSend = document.getElementById("chatSend");
const chatStatus = document.getElementById("chatStatus");

const SUGGESTIONS = [
  "How can I increase my profit?",
  "Which products are low on stock?",
  "Who owes me money?",
  "Give me a 7-day plan to grow my sales"
];

let history = [];
let busy = false;

function addBubble(text, who) {
  const bubble = document.createElement("div");

  bubble.style.cssText =
    "padding:12px 14px;border-radius:14px;max-width:88%;white-space:pre-wrap;" +
    "line-height:1.5;word-break:break-word;" +
    (who === "user"
      ? "align-self:flex-end;background:#d4af37;color:#102017;"
      : "align-self:flex-start;background:#123122;border:1px solid #ffffff20;");

  bubble.textContent = text;
  chatBox.appendChild(bubble);
  chatBox.scrollTop = chatBox.scrollHeight;

  return bubble;
}

// Short technical note under the error, to help find the problem
function showError(message, detail) {
  chatStatus.style.color = "#ff6b6b";
  chatStatus.textContent = message;

  if (detail) {
    const small = document.createElement("small");
    small.style.cssText = "display:block;margin-top:4px;color:var(--muted);";
    small.textContent = "(" + detail + ")";
    chatStatus.appendChild(small);
  }
}

function renderChips() {
  chatChips.replaceChildren();

  SUGGESTIONS.forEach((text) => {
    const chip = document.createElement("button");

    chip.type = "button";
    chip.textContent = text;
    chip.style.cssText =
      "padding:8px 12px;border-radius:999px;border:1px solid #ffffff30;" +
      "background:#0d2419;color:var(--text);font-size:13px;cursor:pointer;";

    chip.addEventListener("click", () => {
      chatInput.value = text;
      sendQuestion();
    });

    chatChips.appendChild(chip);
  });
}

async function sendQuestion() {
  const question = chatInput.value.trim();

  if (!question || busy) return;

  if (!navigator.onLine) {
    chatStatus.style.color = "#ff6b6b";
    chatStatus.textContent = "This action needs an internet connection.";
    return;
  }

  if (!auth.currentUser) return;

  busy = true;
  chatSend.disabled = true;
  chatStatus.style.color = "";
  chatStatus.textContent = "";
  chatChips.style.display = "none";

  addBubble(question, "user");
  history.push({ role: "user", content: question });
  chatInput.value = "";

  const waiting = addBubble("...", "assistant");

  try {
    const token = await auth.currentUser.getIdToken();

    const response = await fetch(AI_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({
        messages: history.slice(-10),
        language: getLanguage(),
        currency: getCurrencyCode()
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      waiting.remove();
      history.pop();

      if (data.error === "premium_required") {
        showError("Premium plan is required.");
      } else if (data.error === "daily_limit") {
        showError("Daily limit reached. Try again tomorrow.");
      } else if (data.error === "ai_busy") {
        showError("The assistant is busy. Try again in a minute.");
      } else {
        showError(
          "The assistant is not available right now.",
          "server " + response.status + (data.error ? ": " + data.error : "")
        );
      }

      return;
    }

    waiting.textContent = data.reply;
    history.push({ role: "assistant", content: data.reply });

    if (typeof data.remaining === "number") {
      chatStatus.textContent = "Questions left today: " + data.remaining;
    }
  } catch (error) {
    console.error("AI chat error:", error);
    waiting.remove();
    history.pop();

    showError(
      "The assistant is not available right now.",
      AI_ENDPOINT.includes("REGION-PROJECT_ID")
        ? "AI_ENDPOINT is not set in ai.js"
        : "cannot reach the server (check the address or CORS)"
    );
  } finally {
    busy = false;
    chatSend.disabled = false;
    chatBox.scrollTop = chatBox.scrollHeight;
  }
}

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  sendQuestion();
});

chatInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendQuestion();
  }
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "auth.html";
    return;
  }

  // Premium feature
  if (!(await requireSubscription(user.uid, "AI Assistant"))) return;

  renderChips();
});
    
