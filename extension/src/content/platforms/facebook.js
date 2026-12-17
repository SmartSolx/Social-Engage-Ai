(() => {
  const root = (window.SocialEngage = window.SocialEngage || {});

  const EDITOR_SELECTOR =
    'div[role="textbox"][contenteditable="true"], div[data-lexical-editor="true"][contenteditable="true"]';
  const COMMENT_LABEL_RE = /(comment|reply|answer|komment|responder|comentar|write a)/i;
  const EXCLUDED_LABEL_RE = /(what's on your mind|create a post|search facebook|message|chat)/i;

  function normalizeText(value) {
    return (value || "").replace(/\s+/g, " ").trim();
  }

  function isElementVisible(el) {
    if (!el) return false;
    const style = window.getComputedStyle?.(el);
    if (style && (style.display === "none" || style.visibility === "hidden")) return false;
    const rect = el.getBoundingClientRect?.();
    return !rect || (rect.width > 0 && rect.height > 0);
  }

  function isCommentEditor(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest('[role="banner"], [role="navigation"]')) return false;

    const labelText = [
      el.getAttribute("aria-label") || "",
      el.getAttribute("aria-placeholder") || "",
      el.getAttribute("data-placeholder") || "",
      el.parentElement?.textContent?.slice(0, 80) || "",
    ].join(" ");

    if (EXCLUDED_LABEL_RE.test(labelText)) return false;
    if (COMMENT_LABEL_RE.test(labelText)) return true;

    // Lexical editor inside a form (excluding post composers)
    const isLexical = el.getAttribute("data-lexical-editor") === "true";
    if (isLexical && el.closest('form, [role="article"], [role="dialog"], [role="main"]')) {
      return true;
    }

    return false;
  }

  function findCommentEditors(scope = document) {
    const editors = new Set();
    scope.querySelectorAll(EDITOR_SELECTOR).forEach((el) => {
      if (isCommentEditor(el)) {
        editors.add(el);
      }
    });
    return [...editors];
  }

  function findAnchorContainer(editor) {
    // CRITICAL: Never inject elements inside Facebook's [data-lexical-editor="true"] node.
    const form = editor.closest("form");
    if (form) {
      // Find the visible comment toolbar holding emoji/sticker/GIF/photo buttons (never an autocomplete listbox)
      const actionBtn = form.querySelector(
        '[aria-label*="emoji" i], [aria-label*="sticker" i], [aria-label*="GIF" i], [aria-label*="photo" i], [aria-label*="attach" i]'
      );
      if (actionBtn) {
        const iconRow = actionBtn.closest('ul:not([role="listbox"]), [role="toolbar"]') || actionBtn.parentElement;
        if (iconRow && isElementVisible(iconRow)) {
          return { container: iconRow, mode: "inline" };
        }
      }

      const fallbackRow = form.querySelector('ul:not([role="listbox"]), [role="toolbar"]');
      if (fallbackRow && isElementVisible(fallbackRow)) {
        return { container: fallbackRow, mode: "inline" };
      }

      return { container: form, mode: "overlay" };
    }

    return { container: editor.parentElement, mode: "overlay" };
  }

  function getAncestorArticles(el) {
    const articles = [];
    let current = el.parentElement;
    while (current) {
      if (current.getAttribute && current.getAttribute("role") === "article") {
        articles.push(current);
      }
      current = current.parentElement;
    }
    return articles;
  }

  function extractPostAuthor(postRoot) {
    if (!postRoot) return "";
    const selectors = [
      '[data-ad-rendering-role="profile_name"] a',
      '[data-ad-rendering-role="profile_name"]',
      "h2 a",
      "h3 a",
      "h4 a",
      "strong a",
    ];
    for (const sel of selectors) {
      const candidates = postRoot.querySelectorAll(sel);
      for (const el of candidates) {
        // Ignore authors belonging to nested comment articles
        if (el.closest('[role="article"]') !== postRoot && postRoot.getAttribute("role") === "article") {
          continue;
        }
        const text = normalizeText(el.innerText || el.textContent);
        if (text && text.length > 1 && text.length < 80) {
          return text;
        }
      }
    }
    return "";
  }

  function extractPostText(postRoot) {
    if (!postRoot) return "";

    // 1. Canonical Facebook post message containers
    const messageSelectors = [
      '[data-ad-preview="message"]',
      '[data-ad-comet-preview="message"]',
      '[data-ad-rendering-role="story_message"]',
    ];
    for (const sel of messageSelectors) {
      const el = postRoot.querySelector(sel);
      if (el) {
        const text = normalizeText(el.innerText || el.textContent);
        if (text) return text;
      }
    }

    // 2. Fallback: collect top-level post text blocks outside nested comments, forms, and action buttons
    const blocks = [];
    postRoot.querySelectorAll('div[dir="auto"], span[dir="auto"], blockquote').forEach((el) => {
      if (postRoot.getAttribute("role") === "article" && el.closest('[role="article"]') !== postRoot) {
        return;
      }
      if (el.closest("form, [role='button'], ul")) return;

      const text = normalizeText(el.innerText || el.textContent);
      if (text.length < 4) return;
      if (/^(\d+[smhdwy]?|Like|Comment|Share|Send|Reply|See more|Most relevant|All comments|Top fan|Author)$/i.test(text)) {
        return;
      }

      // Avoid duplicate parent/child text
      if (!blocks.some((existing) => existing.includes(text) || text.includes(existing))) {
        blocks.push(text);
      }
    });

    return blocks.join(" ");
  }

  function findSiblingPostContainer(editor) {
    let cur = editor.parentElement;
    for (let depth = 0; cur && depth < 12; depth++) {
      if (
        cur.querySelector?.(
          '[data-ad-preview="message"], [data-ad-comet-preview="message"], [data-ad-rendering-role="story_message"]'
        )
      ) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function extractContext(editor) {
    const ancestorArticles = getAncestorArticles(editor);
    // Outermost [role="article"] is the post; inner [role="article"] (if any) is the comment being replied to.
    const postRoot =
      ancestorArticles[ancestorArticles.length - 1] ||
      editor.closest('[role="dialog"]') ||
      editor.closest('[data-pagelet^="FeedUnit_"]') ||
      findSiblingPostContainer(editor) ||
      editor.closest('[role="main"]') ||
      document.body;

    const replyArticle = ancestorArticles.length > 1 ? ancestorArticles[0] : null;

    const author = extractPostAuthor(postRoot);
    const postText = extractPostText(postRoot);

    let replyToAuthor = "";
    let replyToText = "";
    if (replyArticle) {
      replyToAuthor = extractPostAuthor(replyArticle);
      const replyBlocks = [];
      replyArticle.querySelectorAll('div[dir="auto"]').forEach((el) => {
        if (el.closest("form, [role='button']")) return;
        const txt = normalizeText(el.innerText || el.textContent);
        if (txt && txt !== replyToAuthor) replyBlocks.push(txt);
      });
      replyToText = replyBlocks.join(" ");
    }

    return {
      platform: "facebook",
      author,
      postText: postText.slice(0, 2500),
      replyToAuthor,
      replyToText: replyToText.slice(0, 800),
      pageUrl: window.location.href,
    };
  }

  function insertComment(editor, text) {
    if (!editor || !text) return false;

    editor.focus();

    // Select existing text safely before insertion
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

    // 1. Best path for Facebook's Lexical editor: synthetic paste event with DataTransfer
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

    // 3. Fallback: beforeinput + input events (or text node fallback for non-Lexical/test DOMs)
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
        if (editor.getAttribute("data-lexical-editor") !== "true") {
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

  const INBOX_LABEL_RE = /(message|chat|send a message|^aa$)/i;

  function findInboxEditors(scope = document) {
    const editors = new Set();
    scope.querySelectorAll(EDITOR_SELECTOR).forEach((el) => {
      if (!el || el.nodeType !== 1) return;
      if (el.closest('[role="banner"], [role="navigation"]')) return;
      const label = [
        el.getAttribute("aria-label") || "",
        el.getAttribute("aria-placeholder") || "",
        el.getAttribute("data-placeholder") || "",
      ].join(" ");
      if (EXCLUDED_LABEL_RE.test(label) && !/message/i.test(label)) return;
      const inMessengerThread = Boolean(
        el.closest('[aria-label*="Conversation" i], [data-pagelet*="Chat" i], [role="dialog"]')
      );
      if (INBOX_LABEL_RE.test(label) || (inMessengerThread && !COMMENT_LABEL_RE.test(label))) {
        if (isElementVisible(el)) editors.add(el);
      }
    });
    return [...editors];
  }

  function extractInboxContext(editor) {
    const thread =
      editor.closest('[aria-label*="Conversation" i], [role="dialog"], [role="main"]') ||
      document;

    let senderName = "";
    const headerEl = thread.querySelector("h1 span, h2 span, [role='heading'] span");
    if (headerEl) {
      senderName = normalizeText(headerEl.innerText || headerEl.textContent);
    }

    const msgNodes = [
      ...thread.querySelectorAll('[data-scope="messages_table"] [dir="auto"], [role="row"] [dir="auto"]'),
    ];
    const recentTexts = msgNodes
      .slice(-4)
      .map((n) => normalizeText(n.innerText || n.textContent))
      .filter((t) => t.length > 1);

    const incomingMessage = recentTexts.join("\n").slice(0, 2500);

    return {
      platform: "facebook",
      author: senderName,
      incomingMessage,
      postText: incomingMessage,
      pageUrl: window.location.href,
    };
  }

  root.platforms = root.platforms || {};
  root.platforms.facebook = {
    id: "facebook",
    matchesHost: (hostname) => /(^|\.)facebook\.com$/i.test(hostname),
    findCommentEditors,
    findInboxEditors,
    findAnchorContainer,
    extractContext,
    extractInboxContext,
    insertComment,
  };
})();
