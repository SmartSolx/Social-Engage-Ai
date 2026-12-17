(() => {
  const root = (window.SocialEngage = window.SocialEngage || {});

  const LOGO_SVG = `
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="seGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#1E1B4B"/>
          <stop offset="50%" stop-color="#4F46E5"/>
          <stop offset="100%" stop-color="#06B6D4"/>
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.5" fill="url(#seGrad)"/>
      <path d="M8.4 6.2H15.6C17.2 6.2 18.4 7.4 18.4 9V13.4C18.4 15 17.2 16.2 15.6 16.2H10.6L6.6 18.8L7.6 15.9C6.4 15.4 5.6 14.5 5.6 13.4V9C5.6 7.4 6.8 6.2 8.4 6.2Z" fill="#FFFFFF"/>
      <path d="M11.8 8.3L12.7 10.6L15 11.5L12.7 12.4L11.8 14.7L10.9 12.4L8.6 11.5L10.9 10.6L11.8 8.3Z" fill="url(#seGrad)"/>
      <circle cx="15.6" cy="8.7" r="1" fill="url(#seGrad)"/>
    </svg>
  `;

  function createTriggerButton(onTriggerClick) {
    const host = document.createElement("span");
    host.setAttribute("data-social-engage-trigger-host", "true");
    host.style.cssText =
      "display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;flex-shrink:0;";

    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        .se-trigger {
          all: unset;
          box-sizing: border-box;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          height: 28px;
          padding: 0 8px;
          border-radius: 999px;
          background: linear-gradient(135deg, rgba(99, 102, 241, 0.12), rgba(14, 165, 233, 0.12));
          border: 1px solid rgba(99, 102, 241, 0.35);
          color: #4338ca;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.01em;
          cursor: pointer;
          user-select: none;
          transition: transform 0.14s ease, box-shadow 0.14s ease, background 0.14s ease;
        }
        .se-trigger:hover {
          transform: translateY(-1px);
          background: linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(14, 165, 233, 0.2));
          box-shadow: 0 3px 10px rgba(79, 70, 229, 0.22);
        }
        .se-trigger:active {
          transform: translateY(0);
        }
        .se-trigger svg {
          display: block;
          flex-shrink: 0;
        }
      </style>
      <button type="button" class="se-trigger" title="Social Engage AI — Generate comment" aria-label="Open Social Engage AI tone menu">
        ${LOGO_SVG}
        <span>AI</span>
      </button>
    `;

    const btn = shadow.querySelector(".se-trigger");
    const stopAll = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };
    btn.addEventListener("mousedown", stopAll);
    btn.addEventListener("click", (e) => {
      stopAll(e);
      onTriggerClick(host);
    });

    return host;
  }

  class SocialEngagePopover {
    constructor() {
      this.host = null;
      this.shadow = null;
      this.state = {
        isOpen: false,
        modeType: "comment",
        anchorEl: null,
        context: null,
        selectedTone: null,
        loading: false,
        comment: "",
        mode: "",
        error: "",
        onSelectTone: null,
        onInsert: null,
      };
      this.handleOutsideClick = this.handleOutsideClick.bind(this);
      this.handleKeyDown = this.handleKeyDown.bind(this);
    }

    ensureMounted() {
      if (this.host && document.documentElement.contains(this.host)) return;

      this.host = document.createElement("div");
      this.host.setAttribute("data-social-engage-popover-host", "true");
      this.host.style.cssText =
        "position:fixed;inset:0;pointer-events:none;z-index:2147483647;";

      this.shadow = this.host.attachShadow({ mode: "open" });
      this.shadow.innerHTML = `
        <style>
          :host { all: initial; }
          * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
          .se-card {
            position: fixed;
            inset: auto;
            margin: 0;
            width: 348px;
            max-width: calc(100vw - 24px);
            background: #ffffff;
            color: #111827;
            border: 1px solid #e5e7eb;
            border-radius: 14px;
            box-shadow: 0 18px 42px rgba(15, 23, 42, 0.22), 0 2px 8px rgba(15, 23, 42, 0.08);
            padding: 12px;
            pointer-events: auto;
            display: none;
            flex-direction: column;
            gap: 10px;
          }
          .se-card.is-open,
          .se-card:popover-open { display: flex; }
          @media (prefers-reduced-motion: no-preference) {
            .se-card.is-open,
            .se-card:popover-open {
              animation: sePopIn 0.14s ease-out;
            }
          }
          @keyframes sePopIn {
            from { opacity: 0; transform: translateY(4px) scale(0.98); }
            to { opacity: 1; transform: translateY(0) scale(1); }
          }
          .se-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .se-brand {
            display: flex;
            align-items: center;
            gap: 7px;
            font-size: 13px;
            font-weight: 700;
            color: #111827;
          }
          .se-mode-pill {
            font-size: 10px;
            font-weight: 600;
            padding: 2px 7px;
            border-radius: 999px;
            background: #eef2ff;
            color: #4338ca;
          }
          .se-mode-pill.is-demo {
            background: #fef3c7;
            color: #92400e;
          }
          .se-close {
            all: unset;
            width: 24px;
            height: 24px;
            border-radius: 6px;
            display: grid;
            place-items: center;
            color: #6b7280;
            font-size: 16px;
            cursor: pointer;
          }
          .se-close:hover { background: #f3f4f6; color: #111827; }
          .se-context {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 9px;
            padding: 7px 9px;
            font-size: 11px;
            color: #475569;
          }
          .se-context-author {
            font-weight: 700;
            color: #1e293b;
            margin-bottom: 2px;
          }
          .se-context-snippet {
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            line-height: 1.35;
          }
          .se-section-label {
            font-size: 11px;
            font-weight: 600;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.04em;
          }
          .se-tones {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 6px;
          }
          .se-tone-btn {
            all: unset;
            box-sizing: border-box;
            display: flex;
            align-items: flex-start;
            gap: 7px;
            padding: 7px 8px;
            border-radius: 9px;
            border: 1px solid #e5e7eb;
            background: #ffffff;
            cursor: pointer;
            transition: border-color 0.12s ease, background 0.12s ease;
          }
          .se-tone-btn:hover {
            border-color: #818cf8;
            background: #f5f7ff;
          }
          .se-tone-btn.is-active {
            border-color: #4f46e5;
            background: #eef2ff;
          }
          .se-tone-emoji { font-size: 14px; line-height: 1.2; }
          .se-tone-title { font-size: 12px; font-weight: 600; color: #111827; line-height: 1.2; }
          .se-tone-hint { font-size: 10px; color: #6b7280; line-height: 1.25; margin-top: 2px; }
          .se-output-wrap {
            display: none;
            flex-direction: column;
            gap: 8px;
          }
          .se-output-wrap.is-visible { display: flex; }
          .se-textarea {
            width: 100%;
            min-height: 78px;
            resize: vertical;
            border: 1px solid #cbd5e1;
            border-radius: 9px;
            padding: 8px 10px;
            font-size: 12.5px;
            line-height: 1.45;
            color: #0f172a;
            background: #ffffff;
            outline: none;
          }
          .se-textarea:focus {
            border-color: #4f46e5;
            box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.16);
          }
          .se-loading {
            display: none;
            align-items: center;
            gap: 8px;
            padding: 10px;
            border-radius: 9px;
            background: #f8fafc;
            font-size: 12px;
            color: #475569;
          }
          .se-loading.is-visible { display: flex; }
          .se-spinner {
            width: 14px;
            height: 14px;
            border: 2px solid #cbd5e1;
            border-top-color: #4f46e5;
            border-radius: 50%;
            animation: seSpin 0.7s linear infinite;
          }
          @media (prefers-reduced-motion: reduce) {
            .se-spinner { animation-duration: 4s; }
          }
          @keyframes seSpin { to { transform: rotate(360deg); } }
          .se-error {
            display: none;
            font-size: 11.5px;
            color: #991b1b;
            background: #fef2f2;
            border: 1px solid #fecaca;
            border-radius: 8px;
            padding: 7px 9px;
          }
          .se-error.is-visible { display: block; }
          .se-actions {
            display: flex;
            gap: 6px;
          }
          .se-btn {
            all: unset;
            box-sizing: border-box;
            flex: 1;
            text-align: center;
            padding: 8px 10px;
            border-radius: 8px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
          }
          .se-btn-primary {
            flex: 1.4;
            background: linear-gradient(135deg, #4f46e5, #0284c7);
            color: #ffffff;
          }
          .se-btn-primary:hover { filter: brightness(1.06); }
          .se-btn-secondary {
            background: #f1f5f9;
            color: #334155;
          }
          .se-btn-secondary:hover { background: #e2e8f0; }
        </style>
        <div class="se-card" popover="auto" role="dialog" aria-label="Social Engage AI Tone Menu">
          <div class="se-header">
            <div class="se-brand">
              ${LOGO_SVG}
              <span>Social Engage AI</span>
              <span class="se-mode-pill" data-role="mode-pill">Ready</span>
            </div>
            <button type="button" class="se-close" data-role="close" aria-label="Close">&times;</button>
          </div>
          <div class="se-context">
            <div class="se-context-author" data-role="ctx-author">Reading post...</div>
            <div class="se-context-snippet" data-role="ctx-snippet"></div>
          </div>
          <div class="se-section-label" data-role="section-label">Choose Comment Tone</div>
          <div class="se-tones" data-role="tones"></div>
          <div class="se-loading" data-role="loading">
            <span class="se-spinner"></span>
            <span>Crafting a tailored reply...</span>
          </div>
          <div class="se-error" data-role="error"></div>
          <div class="se-output-wrap" data-role="output-wrap">
            <textarea class="se-textarea" data-role="textarea"></textarea>
            <div class="se-actions">
              <button type="button" class="se-btn se-btn-secondary" data-role="regen">Regenerate</button>
              <button type="button" class="se-btn se-btn-secondary" data-role="copy">Copy</button>
              <button type="button" class="se-btn se-btn-primary" data-role="insert">Insert Comment</button>
            </div>
          </div>
        </div>
      `;

      document.documentElement.appendChild(this.host);
      this.renderToneButtons();
      this.bindCardEvents();
    }

    renderToneButtons() {
      const container = this.shadow.querySelector('[data-role="tones"]');
      const tones =
        this.state.modeType === "inbox" && Array.isArray(root.INBOX_TONES)
          ? root.INBOX_TONES
          : root.TONES;
      const buttons = tones.map((tone) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "se-tone-btn";
        btn.dataset.toneId = tone.id;

        const emoji = document.createElement("span");
        emoji.className = "se-tone-emoji";
        emoji.textContent = tone.emoji;

        const textWrap = document.createElement("span");
        const title = document.createElement("div");
        title.className = "se-tone-title";
        title.textContent = tone.label;

        const hint = document.createElement("div");
        hint.className = "se-tone-hint";
        hint.textContent = tone.hint;

        textWrap.append(title, hint);
        btn.append(emoji, textWrap);
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.triggerTone(tone.id);
        });
        return btn;
      });
      container.replaceChildren(...buttons);
    }

    bindCardEvents() {
      const card = this.shadow.querySelector(".se-card");
      const closeBtn = this.shadow.querySelector('[data-role="close"]');
      const regenBtn = this.shadow.querySelector('[data-role="regen"]');
      const copyBtn = this.shadow.querySelector('[data-role="copy"]');
      const insertBtn = this.shadow.querySelector('[data-role="insert"]');
      const textarea = this.shadow.querySelector('[data-role="textarea"]');

      card.addEventListener("toggle", (e) => {
        if (e.newState === "closed") {
          this.state.isOpen = false;
        }
      });
      closeBtn.addEventListener("click", () => this.close());
      regenBtn.addEventListener("click", () => {
        if (this.state.selectedTone) {
          this.triggerTone(this.state.selectedTone);
        }
      });
      copyBtn.addEventListener("click", async () => {
        const value = textarea.value.trim();
        if (!value) return;
        try {
          await navigator.clipboard.writeText(value);
          copyBtn.textContent = "Copied!";
          setTimeout(() => (copyBtn.textContent = "Copy"), 1200);
        } catch {
          copyBtn.textContent = "Select & Copy";
        }
      });
      insertBtn.addEventListener("click", () => {
        const value = textarea.value.trim();
        if (!value || !this.state.onInsert) return;
        this.state.onInsert(value);
        this.close();
      });
    }

    async triggerTone(toneId) {
      if (!this.state.onSelectTone) return;
      this.state.selectedTone = toneId;
      this.state.loading = true;
      this.state.error = "";
      this.syncUI();

      try {
        const res = await this.state.onSelectTone(toneId);
        this.state.loading = false;
        if (res?.ok) {
          this.state.comment = res.comment || "";
          this.state.mode = res.mode || "";
          this.state.error = "";
        } else {
          this.state.error = res?.error || "Could not generate a comment.";
        }
      } catch (err) {
        this.state.loading = false;
        this.state.error = err?.message || "Unexpected error while generating.";
      }

      this.syncUI();
      this.positionCard();
    }

    open({ anchorEl, context, modeType = "comment", onSelectTone, onInsert }) {
      this.ensureMounted();

      this.state = {
        isOpen: true,
        modeType,
        anchorEl,
        context,
        selectedTone: null,
        loading: false,
        comment: "",
        mode: "",
        error: "",
        onSelectTone,
        onInsert,
      };

      this.renderToneButtons();
      this.syncUI();
      const card = this.shadow.querySelector(".se-card");
      if (typeof card?.showPopover === "function") {
        if (!card.matches(":popover-open")) {
          card.showPopover();
        }
        this.positionCard();
      } else {
        this.positionCard();
        document.addEventListener("mousedown", this.handleOutsideClick, true);
        document.addEventListener("keydown", this.handleKeyDown, true);
      }
    }

    close() {
      if (!this.state.isOpen) return;
      this.state.isOpen = false;
      const card = this.shadow?.querySelector(".se-card");
      if (typeof card?.hidePopover === "function" && card.matches(":popover-open")) {
        card.hidePopover();
      }
      this.syncUI();
      document.removeEventListener("mousedown", this.handleOutsideClick, true);
      document.removeEventListener("keydown", this.handleKeyDown, true);
    }

    handleOutsideClick(e) {
      const path = e.composedPath ? e.composedPath() : [];
      if (path.includes(this.host) || (this.state.anchorEl && path.includes(this.state.anchorEl))) {
        return;
      }
      this.close();
    }

    handleKeyDown(e) {
      if (e.key === "Escape") {
        this.close();
      }
    }

    positionCard() {
      const card = this.shadow.querySelector(".se-card");
      if (!card || !this.state.anchorEl || !this.state.isOpen) return;

      const rect = this.state.anchorEl.getBoundingClientRect();
      const cardWidth = 348;
      const estimatedHeight = card.offsetHeight || 310;

      let left = rect.left;
      if (left + cardWidth > window.innerWidth - 12) {
        left = window.innerWidth - cardWidth - 12;
      }
      if (left < 12) left = 12;

      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      let top;
      if (spaceBelow >= estimatedHeight + 12 || spaceBelow >= spaceAbove) {
        top = Math.min(rect.bottom + 8, window.innerHeight - estimatedHeight - 12);
      } else {
        top = Math.max(12, rect.top - estimatedHeight - 8);
      }

      card.style.left = `${Math.round(left)}px`;
      card.style.top = `${Math.round(Math.max(12, top))}px`;
    }

    syncUI() {
      if (!this.shadow) return;
      const card = this.shadow.querySelector(".se-card");
      const modePill = this.shadow.querySelector('[data-role="mode-pill"]');
      const sectionLabel = this.shadow.querySelector('[data-role="section-label"]');
      const insertBtn = this.shadow.querySelector('[data-role="insert"]');
      const ctxAuthor = this.shadow.querySelector('[data-role="ctx-author"]');
      const ctxSnippet = this.shadow.querySelector('[data-role="ctx-snippet"]');
      const loadingEl = this.shadow.querySelector('[data-role="loading"]');
      const errorEl = this.shadow.querySelector('[data-role="error"]');
      const outputWrap = this.shadow.querySelector('[data-role="output-wrap"]');
      const textarea = this.shadow.querySelector('[data-role="textarea"]');

      card.classList.toggle("is-open", this.state.isOpen);

      const isInbox = this.state.modeType === "inbox";
      if (sectionLabel) {
        sectionLabel.textContent = isInbox ? "Choose Reply Tone" : "Choose Comment Tone";
      }
      if (insertBtn) {
        insertBtn.textContent = isInbox ? "Insert Reply" : "Insert Comment";
      }

      const ctx = this.state.context;
      if (ctx) {
        if (isInbox) {
          ctxAuthor.textContent = ctx.author ? `Message from ${ctx.author}` : "Detected Inbox Thread";
          ctxSnippet.textContent =
            ctx.incomingMessage || ctx.postText || "No message text detected—scroll thread into view.";
        } else {
          const prefix = ctx.replyToAuthor ? `Replying to ${ctx.replyToAuthor} on ` : "Post by ";
          ctxAuthor.textContent = ctx.author ? `${prefix}${ctx.author}` : "Detected Post Context";
          ctxSnippet.textContent = ctx.postText || "No post text detected yet—scroll post into view.";
        }
      }

      this.shadow.querySelectorAll(".se-tone-btn").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.toneId === this.state.selectedTone);
      });

      loadingEl.classList.toggle("is-visible", this.state.loading);
      errorEl.textContent = this.state.error;
      errorEl.classList.toggle("is-visible", Boolean(this.state.error));

      const showOutput = Boolean(!this.state.loading && this.state.comment);
      outputWrap.classList.toggle("is-visible", showOutput);
      if (showOutput) {
        textarea.value = this.state.comment;
      }

      if (this.state.mode === "demo") {
        modePill.textContent = "Demo Preview";
        modePill.classList.add("is-demo");
      } else if (this.state.mode === "live") {
        modePill.textContent = "Live AI";
        modePill.classList.remove("is-demo");
      } else {
        modePill.textContent = "Ready";
        modePill.classList.remove("is-demo");
      }
    }
  }

  root.ui = {
    createTriggerButton,
    SocialEngagePopover,
  };
})();
