(() => {
  const root = (window.SocialEngage = window.SocialEngage || {});

  const EDITOR_SELECTORS = [
    '.comments-comment-box [contenteditable="true"]',
    '.comments-comment-texteditor [contenteditable="true"]',
    '.comments-comment-box--cr [contenteditable="true"]',
    '.comments-comment-box-comment__text-editor [contenteditable="true"]',
    '[contenteditable="true"][aria-label*="comment" i]',
    '[contenteditable="true"][aria-label*="reply" i]',
    '[contenteditable="true"][data-placeholder*="comment" i]',
    '[contenteditable="true"][data-placeholder*="reply" i]',
    '[contenteditable="true"][aria-placeholder*="comment" i]',
    '.feed-shared-update-v2 [role="textbox"][contenteditable="true"]',
    '[data-urn^="urn:li:activity:"] [role="textbox"][contenteditable="true"]',
    '[data-urn^="urn:li:ugcPost:"] [role="textbox"][contenteditable="true"]',
  ];

  const POST_CONTAINER_SELECTORS = [
    ".feed-shared-update-v2",
    '[data-urn^="urn:li:activity:"]',
    '[data-urn^="urn:li:ugcPost:"]',
    '[data-id^="urn:li:activity:"]',
    '[data-view-name="feed-full-update"]',
    "article.occludable-update",
    '[role="article"]',
    '[role="listitem"]',
    '[role="dialog"]',
  ];

  const AUTHOR_SELECTORS = [
    ".update-components-actor__title span[aria-hidden='true']",
    ".update-components-actor__name span[aria-hidden='true']",
    ".update-components-actor__name",
    ".feed-shared-actor__name span[aria-hidden='true']",
    ".feed-shared-actor__name",
    'a[data-view-name="feed-actor-name"]',
    'a[href*="/in/"] span[aria-hidden="true"]',
    'a[href*="/company/"] span[aria-hidden="true"]',
    'a[href*="/in/"]',
    'a[href*="/company/"]',
  ];

  const POST_TEXT_SELECTORS = [
    ".update-components-text",
    ".feed-shared-update-v2__description",
    ".feed-shared-text",
    ".feed-shared-inline-show-more-text",
    '[data-test-id="main-feed-activity-card__commentary"]',
    '[data-view-name="feed-commentary"]',
    '[data-testid="expandable-text-box"]',
    ".attributed-text-segment-list__content",
  ];

  function normalizeText(value) {
    return (value || "").replace(/\s+/g, " ").trim();
  }

  function isExcludedComposer(editor) {
    return Boolean(
      editor.closest(
        ".share-creation-state__text-editor, .share-box-modal, .msg-form__contenteditable, [data-test-id='msg-form']"
      )
    );
  }

  function findCommentEditors(scope = document) {
    const found = new Set();
    for (const selector of EDITOR_SELECTORS) {
      scope.querySelectorAll(selector).forEach((el) => {
        if (!isExcludedComposer(el)) {
          found.add(el);
        }
      });
    }
    return [...found];
  }

  function isElementVisible(el) {
    if (!el) return false;
    const style = window.getComputedStyle?.(el);
    if (style && (style.display === "none" || style.visibility === "hidden")) return false;
    const rect = el.getBoundingClientRect?.();
    return !rect || (rect.width > 0 && rect.height > 0);
  }

  function findAnchorContainer(editor) {
    const commentBox =
      editor.closest(".comments-comment-box") ||
      editor.closest(".comments-comment-texteditor") ||
      editor.closest("form") ||
      editor.parentElement;

    if (!commentBox) return null;

    // Prefer LinkedIn's visible native icon toolbar inside the comment box so the button sits inline.
    const toolbarSelectors = [
      ".comments-comment-box__detour-container",
      ".comments-comment-texteditor__toolbar",
      ".comments-comment-box__form-container .display-flex",
    ];
    for (const sel of toolbarSelectors) {
      const toolbar = commentBox.querySelector(sel);
      if (toolbar && isElementVisible(toolbar)) {
        return { container: toolbar, mode: "inline" };
      }
    }

    return { container: commentBox, mode: "overlay" };
  }

  function isInsideCommentTree(el) {
    return Boolean(
      el.closest(
        ".comments-comment-item, .comments-comments-list, .comments-comment-box, .comments-comment-texteditor, form"
      )
    );
  }

  function findFirstText(rootEl, selectors, { excludeComments = false } = {}) {
    if (!rootEl) return "";
    for (const selector of selectors) {
      const matches = rootEl.querySelectorAll(selector);
      for (const el of matches) {
        if (excludeComments && isInsideCommentTree(el)) continue;
        const text = normalizeText(el.innerText || el.textContent);
        if (text) return text;
      }
    }
    return "";
  }

  function extractFallbackPostText(postContainer) {
    if (!postContainer) return "";
    const candidates = [];
    postContainer.querySelectorAll('div[dir="ltr"], span[dir="ltr"], p').forEach((el) => {
      if (isInsideCommentTree(el) || el.closest("button, [role='button'], nav")) return;
      const text = normalizeText(el.innerText || el.textContent);
      if (text.length < 20) return;
      if (/^(Like|Comment|Repost|Share|Send|Follow|Connect|See more|…more)$/i.test(text)) return;
      if (!candidates.some((c) => c.includes(text) || text.includes(c))) {
        candidates.push(text);
      }
    });
    candidates.sort((a, b) => b.length - a.length);
    return candidates[0] || "";
  }

  function extractContext(editor) {
    let postContainer = null;
    for (const selector of POST_CONTAINER_SELECTORS) {
      const candidate = editor.closest(selector);
      if (candidate) {
        postContainer = candidate;
        break;
      }
    }

    // Fallback for single-post permalink views
    if (!postContainer) {
      postContainer = editor.closest("main") || document.querySelector("main") || document.body;
    }

    const rawAuthor = findFirstText(postContainer, AUTHOR_SELECTORS, { excludeComments: true });
    const author = rawAuthor.replace(/\s*[•·]\s*(1st|2nd|3rd\+?)\s*$/i, "").trim();
    let postText = findFirstText(postContainer, POST_TEXT_SELECTORS, { excludeComments: true });
    if (!postText) {
      postText = extractFallbackPostText(postContainer);
    }

    // Detect if replying to a specific comment inside the post
    let replyToAuthor = "";
    let replyToText = "";
    const commentItem = editor.closest(".comments-comment-item, article.comments-comment-entity");
    if (commentItem && commentItem !== postContainer) {
      replyToAuthor = findFirstText(commentItem, [
        ".comments-post-meta__name-text span[aria-hidden='true']",
        ".comments-post-meta__name-text",
        ".comments-comment-meta__description-title",
      ]);
      replyToText = findFirstText(commentItem, [
        ".comments-comment-item__main-content",
        ".comments-comment-item-content-body",
        ".update-components-text",
      ]);
    }

    return {
      platform: "linkedin",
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

    // Select any existing content so replacement feels clean
    try {
      const selection = window.getSelection?.();
      if (selection && document.createRange) {
        const range = document.createRange();
        range.selectNodeContents(editor);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    } catch {
      // Ignore selection errors in constrained environments
    }

    let inserted = false;
    if (typeof document.execCommand === "function") {
      try {
        inserted = document.execCommand("insertText", false, text);
      } catch {
        inserted = false;
      }
    }

    if (!inserted || !normalizeText(editor.textContent).includes(normalizeText(text).slice(0, 20))) {
      const p = document.createElement("p");
      p.textContent = text;
      editor.replaceChildren(p);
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
    editor.dispatchEvent(new Event("change", { bubbles: true }));

    return true;
  }

  const INBOX_EDITOR_SELECTORS = [
    '.msg-form__contenteditable[contenteditable="true"]',
    '[data-test-id="msg-form"] [contenteditable="true"]',
    '.msg-form__msg-content-container [contenteditable="true"]',
  ];

  function findInboxEditors(scope = document) {
    const found = new Set();
    for (const selector of INBOX_EDITOR_SELECTORS) {
      scope.querySelectorAll(selector).forEach((el) => {
        if (isElementVisible(el)) found.add(el);
      });
    }
    return [...found];
  }

  function extractInboxContext(editor) {
    const thread =
      editor.closest(".msg-convo-wrapper, .msg-overlay-conversation-bubble, [data-test-id='msg-thread']") ||
      editor.closest("section, main, [role='dialog']") ||
      document;

    const senderName = findFirstText(thread, [
      ".msg-entity-lockup__entity-title",
      ".msg-overlay-bubble-header__title",
      ".msg-thread__link-to-profile",
      "h2",
    ]);

    const msgNodes = [
      ...thread.querySelectorAll(".msg-s-event-listitem__body, .msg-s-message-group__messages p"),
    ];
    const recentTexts = msgNodes
      .slice(-4)
      .map((n) => normalizeText(n.innerText || n.textContent))
      .filter(Boolean);

    const incomingMessage = recentTexts.join("\n").slice(0, 2500);

    return {
      platform: "linkedin",
      author: senderName,
      incomingMessage,
      postText: incomingMessage,
      pageUrl: window.location.href,
    };
  }

  root.platforms = root.platforms || {};
  root.platforms.linkedin = {
    id: "linkedin",
    matchesHost: (hostname) => /(^|\.)linkedin\.com$/i.test(hostname),
    findCommentEditors,
    findInboxEditors,
    findAnchorContainer,
    extractContext,
    extractInboxContext,
    insertComment,
  };
})();
