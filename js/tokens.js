/* ===========================================================
   tokens.js: Chapter 2, the tokenizer, step by step.
   =========================================================== */
(function () {
  const $ = id => document.getElementById(id);
  let src = "", tokens = [], shown = 0, tokError = null;

  const NICE = { NUMBER: "number", NAME: "name", KEYWORD: "keyword", OPERATOR: "operator", ASSIGN: "assign", BRACKET: "bracket", NEWLINE: "new line" };
  const escape = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

  function render() {
    // Grey out what has been scanned, highlight the latest token
    const last = tokens[shown - 1];
    const doneUpTo = last ? last.pos + (last.type === "NEWLINE" ? 1 : last.text.length) : 0;
    const curFrom = last ? last.pos : 0;
    $("scanText").innerHTML =
      `<span class="done">${escape(src.slice(0, curFrom))}</span>` +
      `<span class="cur">${escape(src.slice(curFrom, doneUpTo))}</span>` +
      escape(src.slice(doneUpTo));

    const box = $("tokens");
    box.innerHTML = "";
    tokens.slice(0, shown).forEach(t => {
      const el = document.createElement("span");
      el.className = "tok " + t.type;
      el.innerHTML = `${escape(t.text)}<small>${NICE[t.type]}</small>`;
      box.appendChild(el);
    });

    const c = $("scanComment");
    if (shown === 0) c.textContent = tokens.length ? "Press 'Scan next token' to start reading." : "";
    else if (shown < tokens.length) c.textContent = explain(last);
    else c.textContent = tokError
      ? "✗ Stopped! " + tokError.message
      : `Done: ${src.length} characters became ${tokens.length} tokens.`;
    $("scanStep").disabled = shown >= tokens.length;
  }

  function explain(t) {
    if (t.type === "NUMBER") return `Found digits "${t.text}" → kept reading until a non-digit → one NUMBER token.`;
    if (t.type === "NAME") return `Found letters "${t.text}" → a NAME (like a variable).`;
    if (t.type === "KEYWORD") return `"print" is on the list of special words → a KEYWORD.`;
    if (t.type === "NEWLINE") return "A new line ends an instruction, so it gets its own token.";
    if (t.type === "ASSIGN") return `"=" means "store into" → an ASSIGN token. (Spaces are simply skipped.)`;
    return `"${t.text}" → a ${NICE[t.type]} token.`;
  }

  Lang.subscribe(state => {
    src = state.src;
    tokError = state.error && state.error.stage === "tokenizer" ? state.error : null;
    // If the tokenizer failed, still show every token up to the bad symbol
    const upTo = tokError ? src.slice(0, tokError.pos) : src;
    tokens = Lang.tokenize(upTo).filter(t => t.type !== "END");
    shown = 0;
    render();
  });

  $("scanStep").addEventListener("click", () => { if (shown < tokens.length) shown++; render(); });
  $("scanAll").addEventListener("click", () => { shown = tokens.length; render(); });
  $("scanReset").addEventListener("click", () => { shown = 0; render(); });
})();
