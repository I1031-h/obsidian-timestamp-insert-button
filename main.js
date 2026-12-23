const { Plugin, MarkdownView, Notice } = require("obsidian");

module.exports = class TimestampInsertButtonPlugin extends Plugin {
  async onload() {
    this.button = document.createElement("button");
    this.button.className = "timestamp-insert-button";
    this.button.type = "button";
    this.button.textContent = "日時";
    this.button.setAttribute("aria-label", "現在の日時を挿入");
    this.button.addEventListener("click", () => this.insertTimestamp());
    document.body.appendChild(this.button);

    this.addCommand({
      id: "insert-current-timestamp",
      name: "現在の日時を挿入",
      editorCallback: () => this.insertTimestamp(),
    });
  }

  onunload() {
    if (this.button) this.button.remove();
  }

  formatTimestamp(date = new Date()) {
    const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekday = weekdays[date.getDay()];
    const hour = date.getHours();
    const minute = String(date.getMinutes()).padStart(2, "0");
    return `${month}/${day} (${weekday}) ${hour}:${minute}`;
  }

  insertTimestamp() {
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
    const text = `${prefix}${this.formatTimestamp()}\n`;

    editor.replaceRange(text, cursor);
    const insertedLines = text.split("\n");
    editor.setCursor({
      line: cursor.line + insertedLines.length - 1,
      ch: insertedLines[insertedLines.length - 1].length,
    });
    editor.focus();
  }
};
