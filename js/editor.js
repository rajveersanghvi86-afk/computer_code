/* ===========================================================
   editor.js: the code box at the top.
   Every time you type, the program is re-processed (after a short
   pause) and all chapters update. "Run" runs the whole thing at once.
   =========================================================== */
(function () {
  const box = document.getElementById("code");
  const consoleEl = document.getElementById("console");
  const stages = document.querySelectorAll("#pipeline .stage");
  let timer = null;

  function showStatus(state) {
    // Colour the pipeline stage where an error happened
    stages.forEach(s => s.classList.remove("bad"));
    if (state.error) {
      const idx = state.error.stage === "tokenizer" ? 1 : 2;
      stages[idx].classList.add("bad");
      consoleEl.classList.add("err");
      consoleEl.textContent = (state.error.stage === "tokenizer" ? "TokenError" : "SyntaxError") +
        " (found by the " + state.error.stage + ")\n" + Lang.errorWithCaret(state.src, state.error);
    } else {
      consoleEl.classList.remove("err");
      consoleEl.textContent = "Press Run.";
    }
  }

  function run() {
    const state = Lang.get();
    if (state.error) { showStatus(state); return; }
    const result = CPU.runAll(state.compiled);   // CPU lives in cpu.js
    consoleEl.classList.toggle("err", !!result.error);
    consoleEl.textContent = result.output.join("\n") +
      (result.error ? (result.output.length ? "\n" : "") + result.error : "") +
      (result.output.length || result.error ? "" : "(the program ran, but printed nothing; add a print(...) line)");
  }

  box.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => Lang.set(box.value), 250);  // wait until you stop typing
  });
  // Ctrl+Enter also runs the code
  box.addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); Lang.set(box.value); run(); } });
  document.getElementById("runBtn").addEventListener("click", () => { Lang.set(box.value); run(); });

  Lang.subscribe(showStatus);
  Lang.set(box.value);
})();
