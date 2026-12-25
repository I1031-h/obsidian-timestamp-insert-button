const { Plugin, MarkdownView, Notice } = require("obsidian");

module.exports = class TimestampInsertButtonPlugin extends Plugin {
  async onload() {
    document
      .querySelectorAll(".timestamp-insert-buttons")
      .forEach((element) => element.remove());

    this.container = document.createElement("div");
    this.container.className = "timestamp-insert-buttons";

    this.dateButton = this.createButton("日時", "現在の日時を挿入", () =>
      this.insertText(this.formatTimestamp())
    );
    this.timeButton = this.createButton("時刻", "現在の時刻を挿入", () =>
      this.insertText(this.formatTime())
    );

    this.container.appendChild(this.dateButton);
    this.container.appendChild(this.timeButton);
    document.body.appendChild(this.container);

    this.addCommand({
      id: "insert-current-timestamp",
      name: "現在の日時を挿入",
      editorCallback: () => this.insertText(this.formatTimestamp()),
    });
    this.addCommand({
      id: "insert-current-time",
      name: "現在の時刻を挿入",
      editorCallback: () => this.insertText(this.formatTime()),
    });

    this.editorFocused = false;
    this.focusTimer = null;

    this.updatePosition = () => {
      const viewport = window.visualViewport;
      const layoutHeight = window.innerHeight;
      const containerHeight = this.container.offsetHeight || 88;
      const toolbar = document.querySelector(".mobile-toolbar");
      const toolbarRect = toolbar ? toolbar.getBoundingClientRect() : null;
      const toolbarVisible =
        toolbarRect &&
        toolbarRect.height > 0 &&
        toolbarRect.top > 0 &&
        toolbarRect.top < layoutHeight * 0.8;
      const viewportShrunk =
        viewport && viewport.height < layoutHeight * 0.8;
      const keyboardOpen =
        this.editorFocused || toolbarVisible || viewportShrunk;

      if (!keyboardOpen) {
        this.container.style.top = "50%";
        this.container.style.transform = "translateY(-50%)";
        return;
      }

      let top;
      if (toolbarVisible) {
        top = toolbarRect.top - containerHeight - 12;
      } else if (viewportShrunk) {
        const visibleBottom = viewport.offsetTop + viewport.height;
        top = visibleBottom - containerHeight - 76;
      } else {
        // Obsidian's native iOS toolbar/keyboard can sit outside the web
        // view without shrinking visualViewport. Editor focus is the
        // reliable signal there, so move the pair into the upper area.
        top = layoutHeight * 0.32;
      }

      this.container.style.top = `${Math.max(72, top)}px`;
      this.container.style.transform = "none";
    };

    this.handleFocusIn = (event) => {
      const target = event.target;
      if (
        target &&
        target.closest &&
        target.closest(
          ".cm-editor, .markdown-source-view, [contenteditable='true']"
        )
      ) {
        if (this.focusTimer) clearTimeout(this.focusTimer);
        this.editorFocused = true;
        this.updatePosition();
      }
    };

    this.handleEditorPointerDown = (event) => {
      const target = event.target;
      if (
        target &&
        target.closest &&
        target.closest(
          ".cm-editor, .markdown-source-view, [contenteditable='true']"
        )
      ) {
        if (this.focusTimer) clearTimeout(this.focusTimer);
        this.editorFocused = true;
        this.updatePosition();
      }
    };

    this.handleFocusOut = (event) => {
      const next = event.relatedTarget;
      if (next && this.container.contains(next)) return;
      if (
        next &&
        next.closest &&
        next.closest(
          ".cm-editor, .markdown-source-view, [contenteditable='true']"
        )
      ) {
        return;
      }
      if (this.focusTimer) clearTimeout(this.focusTimer);
      this.focusTimer = setTimeout(() => {
        this.editorFocused = false;
        this.updatePosition();
      }, 50);
    };

    this.updateVisibility = () => {
      document
        .querySelectorAll(".timestamp-insert-buttons")
        .forEach((element) => {
          if (element !== this.container) element.remove();
        });
      const view = this.app.workspace.getActiveViewOfType(MarkdownView);
      const overlayOpen = document.querySelector(
        ".mobile-tab-switcher, .modal-container, .workspace-drawer-backdrop, .workspace-drawer.is-open, .workspace-drawer.mod-open"
      );
      const drawerOpen =
        overlayOpen ||
        (this.app.workspace.leftSplit &&
          this.app.workspace.leftSplit.collapsed === false) ||
        (this.app.workspace.rightSplit &&
          this.app.workspace.rightSplit.collapsed === false);
      this.container.style.display = view && !drawerOpen ? "flex" : "none";
      this.updatePosition();
    };

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", this.updatePosition);
      window.visualViewport.addEventListener("scroll", this.updatePosition);
    }
    window.addEventListener("resize", this.updatePosition);
    document.addEventListener("focusin", this.handleFocusIn);
    document.addEventListener("focusout", this.handleFocusOut);
    document.addEventListener(
      "pointerdown",
      this.handleEditorPointerDown,
      true
    );

    this.registerEvent(
      this.app.workspace.on("active-leaf-change", this.updateVisibility)
    );
    this.registerEvent(
      this.app.workspace.on("layout-change", this.updateVisibility)
    );
    this.registerEvent(
      this.app.workspace.on("file-open", this.updateVisibility)
    );

    this.observer = new MutationObserver(this.updateVisibility);
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });

    this.app.workspace.onLayoutReady(this.updateVisibility);
    this.updateVisibility();
  }

  createButton(label, ariaLabel, onClick) {
    const button = document.createElement("button");
    button.className = "timestamp-insert-button";
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-label", ariaLabel);
    button.addEventListener("pointerdown", (event) => event.preventDefault());
    button.addEventListener("click", onClick);
    return button;
  }

  onunload() {
    if (this.observer) this.observer.disconnect();
    if (window.visualViewport && this.updatePosition) {
      window.visualViewport.removeEventListener("resize", this.updatePosition);
      window.visualViewport.removeEventListener("scroll", this.updatePosition);
    }
    if (this.updatePosition) {
      window.removeEventListener("resize", this.updatePosition);
    }
    if (this.handleFocusIn) {
      document.removeEventListener("focusin", this.handleFocusIn);
    }
    if (this.handleFocusOut) {
      document.removeEventListener("focusout", this.handleFocusOut);
    }
    if (this.handleEditorPointerDown) {
      document.removeEventListener(
        "pointerdown",
        this.handleEditorPointerDown,
        true
      );
    }
    if (this.focusTimer) clearTimeout(this.focusTimer);
    if (this.container) this.container.remove();
  }

  formatTime(date = new Date()) {
    const hour = date.getHours();
    const minute = String(date.getMinutes()).padStart(2, "0");
    return `${hour}:${minute}`;
  }

  formatTimestamp(date = new Date()) {
    const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekday = weekdays[date.getDay()];
    return `${month}/${day} (${weekday}) ${this.formatTime(date)}`;
  }

  insertText(value) {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (!view || !view.editor) {
      new Notice("ノートを開いてから押してください");
      return;
    }

    const editor = view.editor;
    const cursor = editor.getCursor();
    const line = editor.getLine(cursor.line);
    const beforeCursor = line.slice(0, cursor.ch);
    const prefix = beforeCursor.trim().length === 0 ? "" : "\n\n";
    const text = `${prefix}${value}\n`;

    editor.replaceRange(text, cursor);
    const insertedLines = text.split("\n");
    editor.setCursor({
      line: cursor.line + insertedLines.length - 1,
      ch: insertedLines[insertedLines.length - 1].length,
    });
    editor.focus();
  }
};
