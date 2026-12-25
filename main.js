const { Plugin, MarkdownView, Notice } = require("obsidian");

module.exports = class TimestampInsertButtonPlugin extends Plugin {
  async onload() {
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

    this.updatePosition = () => {
      const viewport = window.visualViewport;
      const layoutHeight = window.innerHeight;
      const keyboardOpen =
        viewport && viewport.height < layoutHeight * 0.8;

      if (!keyboardOpen) {
        this.container.style.top = "50%";
        this.container.style.transform = "translateY(-50%)";
        return;
      }

      const containerHeight = this.container.offsetHeight || 88;
      const toolbarClearance = 76;
      const visibleBottom = viewport.offsetTop + viewport.height;
      const top = Math.max(
        72,
        visibleBottom - containerHeight - toolbarClearance
      );
      this.container.style.top = `${top}px`;
      this.container.style.transform = "none";
    };

    this.updateVisibility = () => {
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
