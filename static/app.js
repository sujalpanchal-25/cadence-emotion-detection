/**
 * Cadence — Emotion Insights Frontend
 * Pure vanilla JS client connected to the FastAPI backend.
 */

const THEME_STORAGE_KEY = "cadence-theme";

function getStoredTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" || saved === "light" ? saved : "light";
  } catch {
    return "light";
  }
}

function saveTheme(theme) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

function applyTheme(theme) {
  const resolved = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = resolved;

  const toggleBtn = document.getElementById("theme-toggle");
  if (toggleBtn) {
    const isDark = resolved === "dark";
    const nextLabel = isDark ? "Switch to light mode" : "Switch to dark mode";
    toggleBtn.setAttribute("aria-pressed", String(isDark));
    toggleBtn.setAttribute("aria-label", nextLabel);
    toggleBtn.setAttribute("title", nextLabel);
  }

  return resolved;
}

// Apply saved theme immediately before first interactive render.
applyTheme(getStoredTheme());

// Single centralized backend configuration.
// Empty baseUrl uses the current origin when served directly by FastAPI.
const API_CONFIG = {
  baseUrl: window.location.protocol === "file:" ? "http://127.0.0.1:8000" : "",
  endpoints: {
    health: "/health",
    predict: "/predict",
  },
  healthPollIntervalMs: 30000,
  requestTimeoutMs: 15000,
  maxCharacters: 10000,
};

const EMOTION_META = {
  sadness: {
    label: "Sadness",
    emoji: "😢",
    description: "Reflects loss, longing, or quiet heaviness.",
  },
  joy: {
    label: "Joy",
    emoji: "😃",
    description: "Reflects warmth, relief, or bright optimism.",
  },
  love: {
    label: "Love",
    emoji: "💘",
    description: "Reflects affection, care, and deep gratitude.",
  },
  anger: {
    label: "Anger",
    emoji: "😡",
    description: "Reflects frustration, tension, or sharp hurt.",
  },
  fear: {
    label: "Fear",
    emoji: "😨",
    description: "Reflects worry, unease, or anticipation of risk.",
  },
  surprise: {
    label: "Surprise",
    emoji: "😲",
    description: "Reflects sudden wonder or an unexpected turn.",
  },
};

const EMOTION_KEYS = Object.keys(EMOTION_META);

const dom = {
  themeToggle: document.getElementById("theme-toggle"),
  healthPill: document.getElementById("health-pill"),
  healthText: document.getElementById("health-text"),
  thoughtInput: document.getElementById("thought-input"),
  shortcutHint: document.getElementById("shortcut-hint"),
  charCounter: document.getElementById("char-counter"),
  clearBtn: document.getElementById("clear-btn"),
  inputFeedback: document.getElementById("input-feedback"),
  examplesList: document.getElementById("examples-list"),
  analyzeBtn: document.getElementById("analyze-btn"),
  btnLabel: document.querySelector("#analyze-btn .btn-label"),
  stateEmpty: document.getElementById("state-empty"),
  stateLoading: document.getElementById("state-loading"),
  stateError: document.getElementById("state-error"),
  stateResults: document.getElementById("state-results"),
  errorTitle: document.getElementById("error-title"),
  errorMessage: document.getElementById("error-message"),
  retryBtn: document.getElementById("retry-btn"),
  resultHero: document.getElementById("result-hero"),
  resultConfidence: document.getElementById("result-confidence"),
  resultEmoji: document.getElementById("result-emoji"),
  resultEmotion: document.getElementById("result-emotion"),
  resultCaption: document.getElementById("result-caption"),
  resultQuote: document.getElementById("result-quote"),
  probabilityList: document.getElementById("probability-list"),
};

const appState = {
  isAnalyzing: false,
  lastRequestedText: "",
};

function buildUrl(endpoint) {
  const base = API_CONFIG.baseUrl.replace(/\/+$/, "");
  return `${base}${endpoint}`;
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), API_CONFIG.requestTimeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(timerId);
  }
}

function formatPercentage(probability) {
  const clamped = Math.max(0, Math.min(1, Number(probability) || 0));
  const pct = clamped * 100;

  if (pct > 0 && pct < 0.1) {
    return "< 0.1%";
  }
  return `${pct.toFixed(1)}%`;
}

function hasReadableWords(text) {
  // Mirrors backend preprocessing (ASCII letters and digits remain after stripping punctuation).
  return /[a-z0-9]/i.test(text);
}

function setStatusBadge(variant, label) {
  dom.healthPill.className = `status-pill status-pill--${variant}`;
  dom.healthText.textContent = label;
}

function showInputFeedback(message) {
  if (!message) {
    dom.inputFeedback.textContent = "";
    dom.inputFeedback.hidden = true;
    return;
  }

  dom.inputFeedback.textContent = message;
  dom.inputFeedback.hidden = false;
}

function setActiveResultPanel(panelName) {
  dom.stateEmpty.hidden = panelName !== "empty";
  dom.stateLoading.hidden = panelName !== "loading";
  dom.stateError.hidden = panelName !== "error";
  dom.stateResults.hidden = panelName !== "results";
}

function showErrorState(title, message, { showRetry = true } = {}) {
  dom.errorTitle.textContent = title;
  dom.errorMessage.textContent = message;
  dom.retryBtn.hidden = !showRetry;
  setActiveResultPanel("error");
}

function updateComposerState() {
  const rawText = dom.thoughtInput.value;
  const trimmedText = rawText.trim();
  const length = rawText.length;

  dom.charCounter.textContent = `${length.toLocaleString()} / ${API_CONFIG.maxCharacters.toLocaleString()}`;
  dom.charCounter.classList.toggle("char-counter--near", length >= 9000 && length < API_CONFIG.maxCharacters);
  dom.charCounter.classList.toggle("char-counter--limit", length >= API_CONFIG.maxCharacters);

  dom.clearBtn.hidden = length === 0;
  dom.analyzeBtn.disabled = appState.isAnalyzing || trimmedText.length === 0;

  // Highlight active example chip only when textarea still matches it verbatim.
  const chips = dom.examplesList.querySelectorAll(".example-chip");
  chips.forEach((chip) => {
    chip.classList.toggle("is-active", chip.dataset.example === rawText);
  });
}

function autoResizeTextarea() {
  dom.thoughtInput.style.height = "auto";
  const nextHeight = Math.min(Math.max(dom.thoughtInput.scrollHeight, 184), 320);
  dom.thoughtInput.style.height = `${nextHeight}px`;
}

function setAnalyzingState(isLoading) {
  appState.isAnalyzing = isLoading;
  dom.analyzeBtn.classList.toggle("is-loading", isLoading);
  dom.analyzeBtn.setAttribute("aria-busy", String(isLoading));
  dom.btnLabel.textContent = isLoading ? "Analyzing…" : "Analyze Emotion";
  updateComposerState();

  if (isLoading) {
    setActiveResultPanel("loading");
  }
}

async function checkHealth() {
  try {
    const response = await fetchWithTimeout(buildUrl(API_CONFIG.endpoints.health), {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      setStatusBadge("offline", "Unavailable");
      return false;
    }

    const data = await response.json();
    if (data && data.model_loaded === true) {
      setStatusBadge("ready", "Service ready");
      return true;
    }

    setStatusBadge("loading", "Starting up");
    return false;
  } catch {
    setStatusBadge("offline", "Unavailable");
    return false;
  }
}

function normalizePrediction(payload) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const predicted = String(payload.predicted_emotion || "").toLowerCase();
  const probabilities = payload.all_probability;

  if (!EMOTION_META[predicted] || !probabilities || typeof probabilities !== "object") {
    return null;
  }

  const entries = EMOTION_KEYS.map((key) => {
    const value = Number(probabilities[key]);
    return {
      key,
      probability: Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0,
    };
  });

  // Sort highest probability first while guaranteeing predicted emotion leads ties.
  entries.sort((a, b) => {
    if (b.probability !== a.probability) {
      return b.probability - a.probability;
    }
    if (a.key === predicted) return -1;
    if (b.key === predicted) return 1;
    return 0;
  });

  const confidence = Number.isFinite(Number(payload.confidence))
    ? Number(payload.confidence)
    : probabilities[predicted];

  return {
    text: typeof payload.text === "string" ? payload.text : "",
    predicted,
    confidence,
    entries,
  };
}

function renderPredictionResults(prediction) {
  const meta = EMOTION_META[prediction.predicted];

  dom.resultHero.dataset.emotion = prediction.predicted;
  dom.resultEmoji.textContent = meta.emoji;
  dom.resultEmotion.textContent = meta.label;
  dom.resultCaption.textContent = meta.description;
  dom.resultConfidence.textContent = formatPercentage(prediction.confidence);
  dom.resultQuote.textContent = `“${prediction.text}”`;

  dom.probabilityList.replaceChildren();
  const barFills = [];

  prediction.entries.forEach((entry, index) => {
    const itemMeta = EMOTION_META[entry.key];
    const isPrimary = entry.key === prediction.predicted;
    const widthPercent = `${Math.max(0, Math.min(100, entry.probability * 100)).toFixed(2)}%`;

    const li = document.createElement("li");
    li.className = isPrimary ? "prob-row is-primary" : "prob-row";
    li.dataset.emotion = entry.key;

    const head = document.createElement("div");
    head.className = "prob-row-head";

    const labelWrap = document.createElement("div");
    labelWrap.className = "prob-label-wrap";

    const emojiSpan = document.createElement("span");
    emojiSpan.className = "prob-emoji";
    emojiSpan.setAttribute("aria-hidden", "true");
    emojiSpan.textContent = itemMeta.emoji;

    const nameSpan = document.createElement("span");
    nameSpan.className = "prob-name";
    nameSpan.textContent = itemMeta.label;

    labelWrap.append(emojiSpan, nameSpan);

    if (isPrimary) {
      const tag = document.createElement("span");
      tag.className = "prob-tag";
      tag.textContent = "Top match";
      labelWrap.append(tag);
    }

    const valueSpan = document.createElement("span");
    valueSpan.className = "prob-value";
    valueSpan.textContent = formatPercentage(entry.probability);

    head.append(labelWrap, valueSpan);

    const track = document.createElement("div");
    track.className = "prob-track";

    const fill = document.createElement("div");
    fill.className = "prob-fill";
    fill.style.width = "0%";
    fill.style.transitionDelay = `${index * 32}ms`;

    track.append(fill);
    li.append(head, track);
    dom.probabilityList.append(li);

    barFills.push({ fill, widthPercent });
  });

  setActiveResultPanel("results");

  // Trigger width transition on the next paint so probability bars animate smoothly.
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      barFills.forEach(({ fill, widthPercent }) => {
        fill.style.width = widthPercent;
      });
    });
  });
}

async function parseErrorMessage(response) {
  try {
    const body = await response.json();
    if (body && typeof body.detail === "string" && body.detail.trim()) {
      return body.detail.trim();
    }
  } catch {
    // Ignore non-JSON error bodies to avoid exposing raw markup or traces.
  }

  if (response.status === 422) {
    return "Please enter meaningful words so we can understand the emotion in your text.";
  }
  if (response.status === 503) {
    return "The emotion service is still warming up. Please try again in a few seconds.";
  }
  return "Something unexpected happened while analyzing your text. Please try again.";
}

async function analyzeEmotion(textOverride) {
  if (appState.isAnalyzing) {
    return;
  }

  const rawText = typeof textOverride === "string" ? textOverride : dom.thoughtInput.value;
  const trimmedText = rawText.trim();

  if (!trimmedText) {
    showInputFeedback("Please write a sentence or choose an example before analyzing.");
    dom.thoughtInput.focus();
    return;
  }

  if (rawText.length > API_CONFIG.maxCharacters) {
    showInputFeedback(`Please keep your reflection under ${API_CONFIG.maxCharacters.toLocaleString()} characters.`);
    dom.thoughtInput.focus();
    return;
  }

  if (!hasReadableWords(trimmedText)) {
    showInputFeedback("Please include some words or letters so we can read the emotional tone.");
    dom.thoughtInput.focus();
    return;
  }

  showInputFeedback("");
  appState.lastRequestedText = trimmedText;
  setAnalyzingState(true);

  try {
    const response = await fetchWithTimeout(buildUrl(API_CONFIG.endpoints.predict), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ text: trimmedText }),
    });

    if (!response.ok) {
      const friendlyDetail = await parseErrorMessage(response);

      if (response.status === 422) {
        showInputFeedback(friendlyDetail);
        setActiveResultPanel("empty");
      } else if (response.status === 503) {
        setStatusBadge("loading", "Starting up");
        showErrorState("Still warming up", friendlyDetail);
      } else {
        showErrorState("Analysis could not be completed", friendlyDetail);
      }
      return;
    }

    const payload = await response.json();
    const normalized = normalizePrediction(payload);

    if (!normalized) {
      showErrorState(
        "Unexpected response",
        "We received an incomplete reading from the service. Please try again."
      );
      return;
    }

    setStatusBadge("ready", "Service ready");
    renderPredictionResults(normalized);
  } catch (error) {
    const isTimeout = error && error.name === "AbortError";
    if (isTimeout) {
      showErrorState(
        "Request timed out",
        "The analysis took longer than expected. Please check the connection and try again."
      );
    } else {
      setStatusBadge("offline", "Unavailable");
      showErrorState(
        "Service unavailable",
        "We cannot reach the emotion analysis server right now. Make sure the backend is running and try again."
      );
    }
  } finally {
    setAnalyzingState(false);
  }
}

function handleClear() {
  dom.thoughtInput.value = "";
  showInputFeedback("");
  autoResizeTextarea();
  updateComposerState();
  setActiveResultPanel("empty");
  dom.thoughtInput.focus();
}

function handleExampleClick(event) {
  const chip = event.target.closest(".example-chip");
  if (!chip || appState.isAnalyzing) {
    return;
  }

  const exampleText = chip.dataset.example || "";
  dom.thoughtInput.value = exampleText;
  showInputFeedback("");
  autoResizeTextarea();
  updateComposerState();
  dom.analyzeBtn.focus();
}

function initShortcutLabel() {
  const isApple = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
  dom.shortcutHint.textContent = isApple ? "⌘ + Enter to analyze" : "Ctrl + Enter to analyze";
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
  saveTheme(next);
}

function init() {
  applyTheme(getStoredTheme());
  initShortcutLabel();
  updateComposerState();
  autoResizeTextarea();
  setActiveResultPanel("empty");

  if (dom.themeToggle) {
    dom.themeToggle.addEventListener("click", toggleTheme);
  }

  // Enable smooth theme transitions only after initial paint so reload has no flash.
  window.requestAnimationFrame(() => {
    document.documentElement.classList.add("theme-transitions");
  });

  dom.thoughtInput.addEventListener("input", () => {
    showInputFeedback("");
    autoResizeTextarea();
    updateComposerState();
  });

  dom.thoughtInput.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      if (!dom.analyzeBtn.disabled) {
        analyzeEmotion();
      }
    }
  });

  dom.clearBtn.addEventListener("click", handleClear);
  dom.examplesList.addEventListener("click", handleExampleClick);
  dom.analyzeBtn.addEventListener("click", () => analyzeEmotion());
  dom.retryBtn.addEventListener("click", () => {
    checkHealth();
    const candidate = dom.thoughtInput.value.trim()
      ? dom.thoughtInput.value
      : appState.lastRequestedText;
    if (candidate.trim()) {
      analyzeEmotion(candidate);
    } else {
      setActiveResultPanel("empty");
    }
  });

  dom.healthPill.addEventListener("click", () => {
    setStatusBadge("checking", "Checking status");
    checkHealth();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      checkHealth();
    }
  });

  checkHealth();
  window.setInterval(checkHealth, API_CONFIG.healthPollIntervalMs);
}

document.addEventListener("DOMContentLoaded", init);
