/* ===========================================================
   cpu.js: Chapter 5, a pretend CPU that runs the bytecode.
   It has:
     - a program counter (pc): which instruction is next
     - a stack: a pile of numbers
     - variable memory: one slot per variable
   Each Step does ONE phase: fetch → decode → execute.
   =========================================================== */
const CPU = (function () {
  const $ = id => document.getElementById(id);
  const addListeners = [];

  // Do one instruction to a machine state. Returns an error string or null.
  // Shared by the step-by-step view AND the quick "Run" button.
  function execute(m, ins) {
    const pop = () => m.stack.pop();
    switch (ins.op) {
      case "PUSH": m.stack.push(ins.arg); break;
      case "LOAD":
        if (!(ins.arg in m.vars)) return `NameError: "${ins.arg}" is not defined (found while running, at instruction ${m.pc})`;
        m.stack.push(m.vars[ins.arg]); break;
      case "STORE": m.vars[ins.arg] = pop(); break;
      case "ADD": case "SUB": case "MUL": {
        const b = pop(), a = pop();
        if (ins.op === "ADD") addListeners.forEach(fn => fn(a, b));
        m.stack.push(ins.op === "ADD" ? a + b : ins.op === "SUB" ? a - b : a * b);
        break;
      }
      case "PRINT": m.output.push(String(pop())); break;
      case "HALT": m.halted = true; break;
    }
    m.pc++;
    return null;
  }

  // Run a whole program at once (used by the Run button at the top)
  function runAll(compiled) {
    const m = { pc: 0, stack: [], vars: {}, output: [], halted: false };
    let guard = 0;
    while (!m.halted && guard++ < 10000) {
      const err = execute(m, compiled.code[m.pc]);
      if (err) return { output: m.output, error: err };
    }
    return { output: m.output, error: null };
  }

  // ---------- the step-by-step view ----------
  let code = [], m = null, phase = "idle", current = null, cycles = 0, error = null, auto = null;

  function reset() {
    m = { pc: 0, stack: [], vars: {}, output: [], halted: false };
    phase = "idle"; current = null; cycles = 0; error = null;
    stopAuto();
    render("Press Step to begin. The program counter starts at 0.");
  }

  function explainDecode(ins) {
    switch (ins.op) {
      case "PUSH": return `Opcode 01 means PUSH. The next byte (${ins.arg}) is the number to push.`;
      case "LOAD": return `Opcode 02 means LOAD. Look in variable slot ${ins.slot} ("${ins.arg}").`;
      case "STORE": return `Opcode 03 means STORE. Save into variable slot ${ins.slot} ("${ins.arg}").`;
      case "ADD": return "Opcode 10 means ADD: send the top two numbers to the adder circuit.";
      case "SUB": return "Opcode 11 means SUB: subtract the top number from the one below it.";
      case "MUL": return "Opcode 12 means MUL: multiply the top two numbers.";
      case "PRINT": return "Opcode 20 means PRINT: send the top number to the screen.";
      case "HALT": return "Opcode FF means HALT: stop.";
    }
  }

  function step() {
    if (!code.length || m.halted || error) return;
    if (phase === "idle" || phase === "execute") {
      phase = "fetch";
      current = code[m.pc];
      render(`Read the instruction at address ${m.pc}: bytes ${current.bytes.map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ")}.`);
    } else if (phase === "fetch") {
      phase = "decode";
      render(explainDecode(current));
    } else {
      phase = "execute";
      const before = m.stack.slice(-2).join(" and ");
      error = execute(m, current);
      cycles++;
      let msg;
      if (error) msg = "💥 " + error;
      else if (current.op === "HALT") msg = "Program finished!";
      else if (["ADD", "SUB", "MUL"].includes(current.op)) msg = `Popped ${before}, pushed ${m.stack[m.stack.length - 1]}. PC moves to ${m.pc}.`;
      else msg = `Done. PC moves on to ${m.pc}.`;
      render(msg);
      if (error || m.halted) stopAuto();
    }
  }

  function render(explain) {
    // program listing with the PC arrow
    $("cpuProgram").innerHTML = code.map((ins, i) =>
      `<div class="cpu-ins${i === m.pc && !m.halted ? " pc" : ""}"><span class="addr">${i}</span><span>${ins.op} ${ins.arg !== undefined ? ins.arg : ""}</span></div>`
    ).join("");
    // keep the current instruction visible inside the listing box
    // (we scroll only the box, never the whole page)
    const list = $("cpuProgram"), pcEl = list.querySelector(".pc");
    if (pcEl) list.scrollTop = pcEl.offsetTop - list.offsetTop - list.clientHeight / 2;
    document.querySelectorAll(".phases span").forEach(s => s.classList.toggle("on", s.dataset.ph === phase));
    $("cpuExplain").textContent = explain;
    $("cpuPC").textContent = m.pc;
    $("cpuStack").innerHTML = m.stack.map(v => `<div class="plate">${v}</div>`).join("") || `<span class="small">(empty)</span>`;
    $("cpuVars").innerHTML = Object.entries(m.vars).map(([k, v]) => `<span class="var"><b>${k}</b> = ${v}</span>`).join("") || `<span class="small">(none yet)</span>`;
    $("cpuOut").innerHTML = m.output.join("\n") + (error ? `<span class="err">${m.output.length ? "\n" : ""}${error}</span>` : "");
    $("cpuCycles").textContent = cycles;
    $("cpuStep").disabled = !code.length || m.halted || !!error;
  }

  function stopAuto() {
    clearInterval(auto); auto = null;
    $("cpuRun").textContent = "▶ Auto-run";
  }
  function startAuto() {
    const speed = Number($("cpuSpeed").value);
    auto = setInterval(step, 900 / speed);
    $("cpuRun").textContent = "⏸ Pause";
  }

  $("cpuStep").addEventListener("click", () => { stopAuto(); step(); });
  $("cpuRun").addEventListener("click", () => {
    if (auto) return stopAuto();
    if (m.halted || error) reset();
    startAuto();
  });
  $("cpuSpeed").addEventListener("input", () => { if (auto) { clearInterval(auto); startAuto(); } });
  $("cpuReset").addEventListener("click", reset);

  Lang.subscribe(state => {
    code = state.error ? [] : state.compiled.code;
    reset();
    if (state.error) $("cpuExplain").textContent = "The CPU has nothing to run: the code has an error.";
  });

  return { runAll, onAdd: fn => addListeners.push(fn) };
})();
