(() => {
  const root = (window.SocialEngage = window.SocialEngage || {});

  const EDITOR_SELECTOR =
    '[data-testid^="tweetTextarea_"][contenteditable="true"], [data-testid^="tweetTextarea_"] [contenteditable="true"], [role="textbox"][contenteditable="true"]';

  function normalizeText(value) {
    return (value || "").replace(/\s+/g, " ").trim();
  }

  function getPlaceholderText(editor) {
    const label = [
      editor.getAttribute("aria-label") || "",
      editor.getAttribute("aria-placeholder") || "",
      editor.getAttribute("data-placeholder") || "",
    ].join(" ");

    const draftWrapper = editor.closest(".DraftEditor-root") || editor.parentElement?.parentElement;
    const draftPlaceholder = draftWrapper?.querySelector(".public-DraftEditorPlaceholder-inner")?.textContent || "";

    return normalizeText(`${label} ${draftPlaceholder}`);
  }

  function isExcludedComposer(editor) {
    if (editor.closest('[data-testid="dmComposerTextInput"], [data-testid="DMDrawer"]')) {
      return true;
    }

    const hint = getPlaceholderText(editor);
    if (/(direct message|start a new message|search x|search twitter)/i.test(hint)) {
      return true;
    }

    // Exclude the home timeline "What is happening?!" new-post box unless inside a reply dialog or status page
    if (/(what is happening|what's happening)/i.test(hint)) {
      const inReplyDialog = Boolean(
        editor.closest('[role="dialog"]')?.querySelector('article[data-testid="tweet"]')
      );
      if (!inReplyDialog) return true;
    }

    return false;
  }

  function isReplyEditor(editor) {
    if (!editor || editor.nodeType !== 1) return false;
    if (isExcludedComposer(editor)) return false;

    const hint = getPlaceholderText(editor);
    if (/reply/i.test(hint)) return true;

    // Reply dialog containing a target tweet
    const dialog = editor.closest('[role="dialog"]');
    if (dialog && dialog.querySelector('article[data-testid="tweet"]')) {
      return true;
    }

    // Tweet detail / status page inline reply box
    if (/\/status\/\d+/i.test(window.location.pathname) && editor.closest('[data-testid^="tweetTextarea_"]')) {
      return true;
    }

    return false;
  }

  function findCommentEditors(scope = document) {
    const found = new Set();
    scope.querySelectorAll(EDITOR_SELECTOR).forEach((el) => {
      if (isReplyEditor(el)) {
        found.add(el);
      }
    });
    return [...found];
  }

  function findTargetTweet(editor) {
    // 1. Reply modal: the target tweet is inside the same [role="dialog"]
    const dialog = editor.closest('[role="dialog"]');
    if (dialog) {
      const tweetInDialog = dialog.querySelector('article[data-testid="tweet"]');
      if (tweetInDialog) return tweetInDialog;
    }

    // 2. Status/thread page: pick the nearest tweet preceding the reply box in primaryColumn
    const column = editor.closest('[data-testid="primaryColumn"]') || document.querySelector("main") || document.body;
    const tweets = [...column.querySelectorAll('article[data-testid="tweet"]')];
    if (tweets.length === 0) return null;

    if (typeof editor.compareDocumentPosition === "function") {
      const preceding = tweets.filter(
        (t) => (t.compareDocumentPosition(editor) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
      );
      if (preceding.length > 0) {
        return preceding[preceding.length - 1];
      }
    }

    return tweets[0];
  }

  function extractTweetAuthor(tweetEl) {
    if (!tweetEl) return "";
    const userNameEl = tweetEl.querySelector('[data-testid="User-Name"]');
    if (!userNameEl) return "";

    const raw = normalizeText(userNameEl.innerText || userNameEl.textContent);
    // Strip trailing @handle and timestamp (e.g., "Jane Doe @janedoe · 2h" -> "Jane Doe")
    const beforeHandle = raw.split(/\s+@\w+/)[0];
    return normalizeText(beforeHandle) || raw;
  }

  function extractTweetText(tweetEl) {
    if (!tweetEl) return "";
    const textEl = tweetEl.querySelector('[data-testid="tweetText"]');
    if (textEl) {
      const text = normalizeText(textEl.innerText || textEl.textContent);
      if (text) return text;
    }

    // Fallback for link/card posts without body text
    const cardEl = tweetEl.querySelector('[data-testid="card.wrapper"]');
    if (cardEl) {
      const cardText = normalizeText(cardEl.innerText || cardEl.textContent);
      if (cardText) return cardText;
    }

    return "";
  }

  function extractContext(editor) {
    const tweetEl = findTargetTweet(editor);
    const author = extractTweetAuthor(tweetEl);
    const postText = extractTweetText(tweetEl);

    return {
      platform: "x",
      author,
      postText: postText.slice(0, 2500),
      replyToAuthor: "",
      replyToText: "",
      pageUrl: window.location.href,
    };
  }

  function insertComment(editor, text) {
    if (!editor || !text) return false;

    editor.focus();

    try {
      const selection = window.getSelection?.();
      if (selection && document.createRange) {
        const range = document.createRange();
        range.selectNodeContents(editor);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    } catch {
      // Ignore selection errors
    }

    // 1. Best path for X's Draft.js editor: synthetic paste event with DataTransfer
    let applied = false;
    try {
      if (typeof DataTransfer === "function" && typeof ClipboardEvent === "function") {
        const dt = new DataTransfer();
        dt.setData("text/plain", text);
        const pasteEvent = new ClipboardEvent("paste", {
          bubbles: true,
          cancelable: true,
          clipboardData: dt,
        });
        editor.dispatchEvent(pasteEvent);
        applied = normalizeText(editor.textContent).includes(normalizeText(text).slice(0, 20));
      }
    } catch {
      applied = false;
    }

    // 2. Fallback: execCommand('insertText')
    if (!applied && typeof document.execCommand === "function") {
      try {
        applied = document.execCommand("insertText", false, text);
      } catch {
        applied = false;
      }
    }

    // 3. Fallback: beforeinput + input events (only mutate textContent if not Draft.js DOM)
    if (!applied || !normalizeText(editor.textContent).includes(normalizeText(text).slice(0, 20))) {
      if (typeof InputEvent === "function") {
        editor.dispatchEvent(
          new InputEvent("beforeinput", {
            bubbles: true,
            cancelable: true,
            inputType: "insertText",
            data: text,
          })
        );
      }

      if (!normalizeText(editor.textContent).includes(normalizeText(text).slice(0, 20))) {
        if (!editor.classList?.contains("public-DraftEditor-content")) {
          editor.textContent = text;
        }
      }

      if (typeof InputEvent === "function") {
        editor.dispatchEvent(
          new InputEvent("input", {
            bubbles: true,
            cancelable: true,
            inputType: "insertText",
            data: text,
          })
        );
      } else {
        editor.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }

    editor.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  const INBOX_EDITOR_SELECTOR =
    '[data-testid="dmComposerTextInput"][contenteditable="true"], [data-testid="dmComposerTextInput"] [contenteditable="true"], [data-testid="DMDrawer"] [role="textbox"][contenteditable="true"]';

  function findInboxEditors(scope = document) {
    const found = new Set();
    scope.querySelectorAll(INBOX_EDITOR_SELECTOR).forEach((el) => {
      found.add(el);
    });
    return [...found];
  }

  function extractInboxContext(editor) {
    const thread =
      editor.closest('[data-testid="DMDrawer"], [data-testid="DmActivityViewport"], section, main') ||
      document;

    let senderName = "";
    const nameEl = thread.querySelector('[data-testid="User-Name"], h2 span');
    if (nameEl) {
      senderName = normalizeText(nameEl.innerText || nameEl.textContent);
    }

    const msgNodes = [...thread.querySelectorAll('[data-testid="messageEntry"]')];
    const recentTexts = msgNodes
      .slice(-4)
      .map((n) => normalizeText(n.innerText || n.textContent))
      .filter(Boolean);

    const incomingMessage = recentTexts.join("\n").slice(0, 2500);

    return {
      platform: "x",
      author: senderName,
      incomingMessage,
      postText: incomingMessage,
      pageUrl: window.location.href,
    };
  }

  root.platforms = root.platforms || {};
  root.platforms.x = {
    id: "x",
    matchesHost: (hostname) => /(^|\.)(x|twitter)\.com$/i.test(hostname),
    findCommentEditors,
    findInboxEditors,
    extractContext,
    extractInboxContext,
    insertComment,
  };
})();
