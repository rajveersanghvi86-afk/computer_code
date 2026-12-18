/* ===========================================================
   bytecode.js: Chapter 4, the compiler's output.
   Lists the instructions for your program, what each one means,
   and the actual bytes a machine would read.
   =========================================================== */
(function () {
  const $ = id => document.getElementById(id);
  const hex = n => n.toString(16).toUpperCase().padStart(2, "0");
  const bin = n => n.toString(2).padStart(8, "0");

  function meaning(ins) {
    switch (ins.op) {
      case "PUSH": return `put ${ins.arg} on top of the stack`;
      case "LOAD": return `look up ${ins.arg} in memory slot ${ins.slot}, push it`;
      case "STORE": return `pop the top value, save it as ${ins.arg} (slot ${ins.slot})`;
      case "ADD": return "pop two values, push their sum";
      case "SUB": return "pop two values, push first − second";
      case "MUL": return "pop two values, push their product";
      case "PRINT": return "pop the top value and show it on screen";
      case "HALT": return "stop: the program is finished";
    }
  }

  Lang.subscribe(state => {
    const box = $("bytecode");
    box.innerHTML = "";
    if (state.error) {
      box.innerHTML = `<p class="comment" style="color:var(--pink)">The compiler never runs if the parser finds an error. Fix the code first!</p>`;
      return;
    }
    state.compiled.code.forEach((ins, i) => {
      const row = document.createElement("div");
      row.className = "bc-row";
      row.innerHTML =
        `<span class="line-tag">${i}</span>` +
        `<span><span class="op">${ins.op}</span> <span class="arg">${ins.arg !== undefined ? ins.arg : ""}</span></span>` +
        `<span class="mean">${meaning(ins)}</span>` +
        `<span class="hex">${ins.bytes.map(hex).join(" ")}</span>` +
        `<span class="bin">${ins.bytes.map(bin).join(" ")}</span>`;
      box.appendChild(row);
    });
  });

  $("showBits").addEventListener("change", e => {
    $("bytecode").parentElement.classList.toggle("bits-on", e.target.checked);
  });

  // ---------- interpreter vs compiler tabs ----------
  const FLOWS = {
    py: {
      steps: ["your .py code", "tokenizer", "parser → tree", "bytecode", "the Python virtual machine runs it, one instruction at a time"],
      text: "Python translates your code to bytecode (like this page does), then a program called the Python virtual machine reads that bytecode and carries it out. That's why we call Python \"interpreted\"."
    },
    c: {
      steps: ["your .c code", "tokenizer", "parser → tree", "optimise", "machine code for YOUR CPU", "saved as a program (.exe)", "the CPU runs it directly"],
      text: "A compiler for C, C++ or Rust does all the translating ahead of time, right down to the CPU's own machine code. The result runs fast, but it only works on the type of CPU it was built for."
    },
    js: {
      steps: ["your JavaScript", "tokenizer", "parser → tree", "bytecode (starts running quickly)", "hot code gets compiled to machine code while running"],
      text: "Modern browsers mix both: they start by interpreting bytecode, then compile the parts that run a lot into fast machine code. This is called \"just-in-time\" (JIT) compilation. This page itself runs that way!"
    }
  };
  function showFlow(key) {
    const f = FLOWS[key];
    $("langFlow").innerHTML = f.steps.map((s, i) =>
      `<span class="box">${s}</span>` + (i < f.steps.length - 1 ? `<span class="arr">→</span>` : "")).join("");
    $("langText").textContent = f.text;
  }
  document.querySelectorAll("#langTabs .tab").forEach(t => t.addEventListener("click", () => {
    document.querySelectorAll("#langTabs .tab").forEach(x => x.classList.remove("selected"));
    t.classList.add("selected");
    showFlow(t.dataset.l);
  }));
  showFlow("py");
})();
