/* global chrome */
(() => {
  const DEFAULT_MODELS = {
    groq: "llama-3.1-8b-instant",
    gemini: "gemini-2.5-flash",
    openrouter: "openrouter/free",
    cloudflare: "@cf/meta/llama-3.1-8b-instruct",
    custom: "llama-3.1-8b-instant",
  };

  const PROVIDER_HINTS = {
    groq: "Free: 30 req/min, 1,000 req/day • No credit card (console.groq.com)",
    gemini: "Free: Generous daily quota • No credit card (aistudio.google.com)",
    openrouter: "Free: 50 req/day on :free models • No credit card (openrouter.ai)",
    cloudflare: "Free: 10,000 Neurons/day • Enter Account Email if using Global API Key",
    custom: "Use any free OpenAI-compatible or local Ollama endpoint.",
  };

  const form = document.getElementById("settings-form");
  const modeBadge = document.getElementById("mode-badge");
  const toggleLinkedIn = document.getElementById("toggle-linkedin");
  const toggleFacebook = document.getElementById("toggle-facebook");
  const toggleX = document.getElementById("toggle-x");
  const providerSelect = document.getElementById("provider-select");
  const providerHint = document.getElementById("provider-hint");
  const cloudflareAccountField = document.getElementById("cloudflare-account-field");
  const cloudflareAccountInput = document.getElementById("cloudflare-account-input");
  const cloudflareEmailField = document.getElementById("cloudflare-email-field");
  const cloudflareEmailInput = document.getElementById("cloudflare-email-input");
  const customEndpointField = document.getElementById("custom-endpoint-field");
  const customEndpointInput = document.getElementById("custom-endpoint-input");
  const apiKeyInput = document.getElementById("api-key-input");
  const toggleKeyBtn = document.getElementById("toggle-key-btn");
  const modelInput = document.getElementById("model-input");
  const personaInput = document.getElementById("persona-input");
  const testBtn = document.getElementById("test-btn");
  const statusBox = document.getElementById("status-box");

  // SaaS Sync elements
  const saasConnectedView = document.getElementById("saas-connected-view");
  const saasDisconnectedView = document.getElementById("saas-disconnected-view");
  const saasUserEmail = document.getElementById("saas-user-email");
  const saasUsageText = document.getElementById("saas-usage-text");
  const saasSyncBtn = document.getElementById("saas-sync-btn");
  const saasDisconnectBtn = document.getElementById("saas-disconnect-btn");
  const saasUrlInput = document.getElementById("saas-url-input");
  const saasConnectBtn = document.getElementById("saas-connect-btn");
  const saasManualToggle = document.getElementById("saas-manual-toggle");
  const saasManualBox = document.getElementById("saas-manual-box");
  const saasTokenInput = document.getElementById("saas-token-input");
  const saasTokenSaveBtn = document.getElementById("saas-token-save-btn");

  function showStatus(text, type = "success") {
    statusBox.textContent = text;
    statusBox.className = `status-box is-${type}`;
  }

  function updateProviderUI() {
    const provider = providerSelect.value;
    cloudflareAccountField.classList.toggle("hidden", provider !== "cloudflare");
    cloudflareEmailField.classList.toggle("hidden", provider !== "cloudflare");
    customEndpointField.classList.toggle("hidden", provider !== "custom");
    modelInput.placeholder = DEFAULT_MODELS[provider] || DEFAULT_MODELS.groq;
    if (providerHint) {
      providerHint.textContent = PROVIDER_HINTS[provider] || "";
    }
  }

  function updateModeBadge(apiKey, saasToken) {
    if (saasToken) {
      modeBadge.textContent = "Cloud Synced";
      modeBadge.className = "badge badge-live";
      return;
    }
    const hasKey = Boolean((apiKey || "").trim());
    modeBadge.textContent = hasKey ? "Local Live AI" : "Demo Mode";
    modeBadge.className = `badge ${hasKey ? "badge-live" : "badge-demo"}`;
  }

  function renderSaasState(s) {
    const isConnected = Boolean(s.saasToken);
    saasConnectedView.classList.toggle("hidden", !isConnected);
    saasDisconnectedView.classList.toggle("hidden", isConnected);
    if (isConnected) {
      saasUserEmail.textContent = s.saasUser?.email || "Connected";
      if (s.saasUsage) {
        saasUsageText.textContent = `${s.saasUsage.planName} • ${s.saasUsage.remaining}/${s.saasUsage.limit} left`;
      } else {
        saasUsageText.textContent = "Synced";
      }
    }
  }

  async function loadSettings() {
    const res = await chrome.runtime.sendMessage({ action: "GET_SETTINGS" });
    if (!res?.ok || !res.settings) return;
    const s = res.settings;

    saasUrlInput.value = s.saasUrl || "http://localhost:3000";
    toggleLinkedIn.checked = s.enabledLinkedIn !== false;
    toggleFacebook.checked = s.enabledFacebook !== false;
    toggleX.checked = s.enabledX !== false;

    const validProvider = Object.prototype.hasOwnProperty.call(DEFAULT_MODELS, s.provider)
      ? s.provider
      : "groq";
    providerSelect.value = validProvider;
    cloudflareAccountInput.value = s.cloudflareAccountId || "";
    cloudflareEmailInput.value = s.cloudflareEmail || "";
    customEndpointInput.value = s.customEndpoint || "";
    apiKeyInput.value = s.apiKey || "";
    modelInput.value = s.model || "";
    personaInput.value = s.persona || "";

    updateProviderUI();
    renderSaasState(s);
    updateModeBadge(s.apiKey, s.saasToken);
  }

  async function ensureOriginPermission(urlStr) {
    if (!urlStr || !chrome?.permissions?.request) return true;
    try {
      const originPattern = `${new URL(urlStr).origin}/*`;
      return await chrome.permissions.request({ origins: [originPattern] });
    } catch {
      return false;
    }
  }

  async function handleSaasConnect() {
    const saasUrl = saasUrlInput.value.trim().replace(/\/+$/, "");
    if (!saasUrl) {
      showStatus("Please enter your Social Engage AI URL.", "error");
      return;
    }
    const granted = await ensureOriginPermission(saasUrl);
    if (!granted) {
      showStatus("Host permission is required to connect to that URL.", "error");
      return;
    }

    saasConnectBtn.disabled = true;
    saasConnectBtn.textContent = "Opening...";
    try {
      const res = await chrome.runtime.sendMessage({
        action: "START_SAAS_PAIRING",
        saasUrl,
      });
      if (res?.ok) {
        showStatus("Approve the connection in the browser tab that just opened.", "success");
      } else {
        showStatus(res?.error || "Could not start pairing.", "error");
      }
    } finally {
      saasConnectBtn.disabled = false;
      saasConnectBtn.textContent = "Connect Account";
    }
  }

  async function handleManualTokenLink() {
    const saasUrl = saasUrlInput.value.trim().replace(/\/+$/, "");
    const token = saasTokenInput.value.trim();
    if (!saasUrl || !token) {
      showStatus("Enter both SaaS URL and Extension Token.", "error");
      return;
    }
    const granted = await ensureOriginPermission(saasUrl);
    if (!granted) {
      showStatus("Host permission is required.", "error");
      return;
    }
    const res = await chrome.runtime.sendMessage({
      action: "CONNECT_WITH_TOKEN",
      saasUrl,
      token,
    });
    if (res?.ok) {
      saasTokenInput.value = "";
      await loadSettings();
      showStatus("Account connected and synced!", "success");
    } else {
      showStatus(res?.error || "Invalid or expired token.", "error");
    }
  }

  async function handleSaasSync() {
    saasSyncBtn.disabled = true;
    saasSyncBtn.textContent = "Syncing...";
    try {
      const res = await chrome.runtime.sendMessage({ action: "SYNC_SAAS_ACCOUNT" });
      if (res?.ok) {
        await loadSettings();
        showStatus("Synced persona, platforms, and quota from SaaS.", "success");
      } else {
        showStatus(res?.error || "Sync failed.", "error");
      }
    } finally {
      saasSyncBtn.disabled = false;
      saasSyncBtn.textContent = "Sync Persona & Settings";
    }
  }

  async function handleSaasDisconnect() {
    await chrome.runtime.sendMessage({ action: "DISCONNECT_SAAS" });
    await loadSettings();
    showStatus("Disconnected from SaaS account.", "success");
  }

  async function saveSettings(e) {
    if (e) e.preventDefault();

    const provider = providerSelect.value;
    const cloudflareAccountId = cloudflareAccountInput.value.trim();
    const cloudflareEmail = cloudflareEmailInput.value.trim();
    const customEndpoint = customEndpointInput.value.trim();

    if (provider === "cloudflare" && !cloudflareAccountId) {
      showStatus("Please enter your Cloudflare Account ID.", "error");
      return false;
    }

    if (provider === "custom") {
      if (!customEndpoint) {
        showStatus("Please enter a valid custom endpoint URL.", "error");
        return false;
      }
      const granted = await ensureOriginPermission(customEndpoint);
      if (!granted) {
        showStatus("Host permission was not granted for the custom endpoint.", "error");
        return false;
      }
    }

    const payload = {
      saasUrl: saasUrlInput.value.trim().replace(/\/+$/, "") || "http://localhost:3000",
      enabledLinkedIn: toggleLinkedIn.checked,
      enabledFacebook: toggleFacebook.checked,
      enabledX: toggleX.checked,
      provider,
      cloudflareAccountId,
      cloudflareEmail,
      customEndpoint,
      apiKey: apiKeyInput.value.trim(),
      model: modelInput.value.trim(),
      persona: personaInput.value.trim(),
    };

    await chrome.storage.local.set(payload);
    const res = await chrome.runtime.sendMessage({ action: "GET_SETTINGS" });
    updateModeBadge(payload.apiKey, res?.settings?.saasToken);
    showStatus("Settings saved.", "success");
    return true;
  }

  async function handleTest() {
    const saved = await saveSettings();
    if (!saved) return;

    testBtn.disabled = true;
    testBtn.textContent = "Testing...";

    try {
      const res = await chrome.runtime.sendMessage({ action: "TEST_CONNECTION" });
      if (res?.ok) {
        const label =
          res.mode === "live"
            ? `Live (${res.provider}${res.model ? ` / ${res.model}` : ""})`
            : "Demo Preview";
        showStatus(`${label} sample: "${res.comment}"`, "success");
      } else {
        showStatus(res?.error || "Test failed.", "error");
      }
    } catch (err) {
      showStatus(err?.message || "Test failed.", "error");
    } finally {
      testBtn.disabled = false;
      testBtn.textContent = "Test AI";
    }
  }

  saasConnectBtn.addEventListener("click", handleSaasConnect);
  saasManualToggle.addEventListener("click", () => {
    saasManualBox.classList.toggle("hidden");
  });
  saasTokenSaveBtn.addEventListener("click", handleManualTokenLink);
  saasSyncBtn.addEventListener("click", handleSaasSync);
  saasDisconnectBtn.addEventListener("click", handleSaasDisconnect);

  providerSelect.addEventListener("change", updateProviderUI);
  toggleKeyBtn.addEventListener("click", () => {
    const isPassword = apiKeyInput.type === "password";
    apiKeyInput.type = isPassword ? "text" : "password";
    toggleKeyBtn.textContent = isPassword ? "Hide" : "Show";
  });

  toggleLinkedIn.addEventListener("change", saveSettings);
  toggleFacebook.addEventListener("change", saveSettings);
  toggleX.addEventListener("change", saveSettings);
  form.addEventListener("submit", saveSettings);
  testBtn.addEventListener("click", handleTest);

  document.addEventListener("DOMContentLoaded", loadSettings);
})();
