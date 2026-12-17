/* global chrome */
(() => {
  if (window.__socialEngageBootstrapped) return;
  window.__socialEngageBootstrapped = true;

  const root = (window.SocialEngage = window.SocialEngage || {});
  const popover = new root.ui.SocialEngagePopover();
  const activeTriggers = new Map(); // editor -> triggerHost

  let overlayLayer = null;
  let activeAdapter = null;
  let isEnabled = true;
  let scanScheduled = false;
  let repositionScheduled = false;

  function resolveAdapter() {
    const host = window.location.hostname;
    const platforms = Object.values(root.platforms || {});
    return platforms.find((p) => p.matchesHost(host)) || null;
  }

  function ensureOverlayLayer() {
    if (overlayLayer && document.documentElement.contains(overlayLayer)) {
      return overlayLayer;
    }
    overlayLayer = document.createElement("div");
    overlayLayer.setAttribute("data-social-engage-overlay-layer", "true");
    overlayLayer.style.cssText =
      "position:fixed;inset:0;pointer-events:none;z-index:2147483646;";
    document.documentElement.appendChild(overlayLayer);
    return overlayLayer;
  }

  function getStorageKeyForAdapter(adapter) {
    if (!adapter) return "enabledLinkedIn";
    if (adapter.id === "facebook") return "enabledFacebook";
    if (adapter.id === "x") return "enabledX";
    return "enabledLinkedIn";
  }

  async function syncEnabledSetting() {
    if (!activeAdapter) return;
    const key = getStorageKeyForAdapter(activeAdapter);
    try {
      const stored = await chrome.storage.local.get({ [key]: true });
      isEnabled = stored[key] !== false;
    } catch {
      isEnabled = true;
    }
  }

  function removeInjectedTriggers() {
    for (const host of activeTriggers.values()) {
      host.remove();
    }
    activeTriggers.clear();
  }

  function positionTrigger(editor, triggerHost) {
    if (!document.contains(editor)) {
      triggerHost.remove();
      activeTriggers.delete(editor);
      return;
    }

    const rect = editor.getBoundingClientRect?.();
    if (
      !rect ||
      rect.width < 40 ||
      rect.height < 16 ||
      rect.bottom <= 0 ||
      rect.top >= window.innerHeight ||
      rect.right <= 0 ||
      rect.left >= window.innerWidth
    ) {
      triggerHost.style.display = "none";
      return;
    }

    const badgeWidth = 52;
    const badgeHeight = 26;
    const left = Math.max(8, Math.min(window.innerWidth - badgeWidth - 8, rect.right - badgeWidth - 8));
    const top = Math.max(
      4,
      Math.min(
        window.innerHeight - badgeHeight - 4,
        rect.height > 44 ? rect.top + 6 : rect.top + (rect.height - badgeHeight) / 2
      )
    );

    triggerHost.style.display = "inline-flex";
    triggerHost.style.left = `${Math.round(left)}px`;
    triggerHost.style.top = `${Math.round(top)}px`;
  }

  function repositionAll() {
    repositionScheduled = false;
    for (const [editor, triggerHost] of activeTriggers.entries()) {
      positionTrigger(editor, triggerHost);
    }
  }

  function scheduleReposition() {
    if (repositionScheduled || activeTriggers.size === 0) return;
    repositionScheduled = true;
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(repositionAll);
    } else {
      setTimeout(repositionAll, 16);
    }
  }

  function attachToEditor(editor, modeType = "comment") {
    if (!activeAdapter || !isEnabled) return;

    const existingHost = activeTriggers.get(editor);
    if (existingHost && document.contains(existingHost)) {
      positionTrigger(editor, existingHost);
      return;
    }

    const layer = ensureOverlayLayer();
    const triggerHost = root.ui.createTriggerButton((hostEl) => {
      const isInbox = modeType === "inbox";
      const context =
        isInbox && typeof activeAdapter.extractInboxContext === "function"
          ? activeAdapter.extractInboxContext(editor)
          : activeAdapter.extractContext(editor);
      popover.open({
        anchorEl: hostEl,
        context,
        modeType,
        onSelectTone: (toneId) =>
          chrome.runtime.sendMessage({
            action: isInbox ? "GENERATE_INBOX_REPLY" : "GENERATE_COMMENT",
            context,
            toneId,
          }),
        onInsert: (commentText) => {
          activeAdapter.insertComment(editor, commentText);
        },
      });
    });

    triggerHost.style.position = "fixed";
    triggerHost.style.pointerEvents = "auto";
    triggerHost.style.zIndex = "2147483646";
    layer.appendChild(triggerHost);
    activeTriggers.set(editor, triggerHost);
    positionTrigger(editor, triggerHost);
  }

  function scanEditors() {
    scanScheduled = false;
    if (!activeAdapter || !isEnabled) return;

    const commentEditors = activeAdapter.findCommentEditors(document);
    for (const editor of commentEditors) {
      attachToEditor(editor, "comment");
    }

    if (typeof activeAdapter.findInboxEditors === "function") {
      const inboxEditors = activeAdapter.findInboxEditors(document);
      for (const editor of inboxEditors) {
        attachToEditor(editor, "inbox");
      }
    }
    repositionAll();
  }

  function scheduleScan() {
    if (scanScheduled) return;
    scanScheduled = true;
    setTimeout(scanEditors, 100);
  }

  async function init() {
    activeAdapter = resolveAdapter();
    if (!activeAdapter) return;

    await syncEnabledSetting();
    if (isEnabled) {
      scanEditors();
    }

    const observer = new MutationObserver(() => {
      if (isEnabled) scheduleScan();
    });

    observer.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
    });

    document.addEventListener("focusin", () => {
      if (isEnabled) scheduleScan();
    });

    document.addEventListener("click", () => {
      if (isEnabled) {
        scheduleScan();
        setTimeout(scanEditors, 400);
      }
    });

    window.addEventListener?.("scroll", scheduleReposition, { passive: true, capture: true });
    window.addEventListener?.("resize", scheduleReposition, { passive: true });

    if (chrome?.storage?.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== "local") return;
        const key = getStorageKeyForAdapter(activeAdapter);
        if (changes[key]) {
          isEnabled = changes[key].newValue !== false;
          if (isEnabled) {
            scanEditors();
          } else {
            popover.close();
            removeInjectedTriggers();
          }
        }
      });
    }
  }

  init();
})();
