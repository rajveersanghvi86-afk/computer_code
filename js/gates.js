/* ===========================================================
   gates.js: Chapter 6 (logic gates and an 8-bit adder) and the
   journey summary in "The answer".
   =========================================================== */
(function () {
  const $ = id => document.getElementById(id);

  // ---------- Gate playground ----------
  // Each gate: how to draw it, and its rule (a function of the inputs)
  const GATES = [
    { name: "AND", rule: "on only if BOTH inputs are on", inputs: 2, fn: (a, b) => a & b,
      shape: `<path d="M60 20 H90 A30 30 0 0 1 90 80 H60 Z" class="gate-body"/>` },
    { name: "OR", rule: "on if AT LEAST ONE input is on", inputs: 2, fn: (a, b) => a | b,
      shape: `<path d="M55 20 Q100 20 122 50 Q100 80 55 80 Q72 50 55 20 Z" class="gate-body"/>` },
    { name: "XOR", rule: "on if EXACTLY ONE input is on", inputs: 2, fn: (a, b) => a ^ b,
      shape: `<path d="M60 20 Q105 20 125 50 Q105 80 60 80 Q77 50 60 20 Z" class="gate-body"/><path d="M48 20 Q65 50 48 80" class="wire" style="stroke:#6b7598"/>` },
    { name: "NOT", rule: "flips the input: on ↔ off", inputs: 1, fn: a => 1 - a,
      shape: `<path d="M60 25 L110 50 L60 75 Z" class="gate-body"/><circle cx="117" cy="50" r="6" class="gate-body"/>` }
  ];

  GATES.forEach(g => {
    const ins = g.inputs === 2 ? [0, 0] : [0];
    const card = document.createElement("div");
    card.className = "gate";
    $("gates").appendChild(card);

    function draw() {
      const out = g.fn(...ins);
      const ys = g.inputs === 2 ? [35, 65] : [50];
      card.innerHTML =
        `<div class="name">${g.name}</div>` +
        `<svg viewBox="0 0 180 100">` +
        ys.map((y, i) => `<path d="M30 ${y} H${g.name === "XOR" ? 52 : 62}" class="wire${ins[i] ? " on" : ""}"/>`).join("") +
        g.shape +
        `<path d="M${g.name === "NOT" ? 123 : 120} 50 H152" class="wire${out ? " on" : ""}"/>` +
        ys.map((y, i) => `<g class="in-btn${ins[i] ? " on" : ""}" data-i="${i}"><circle cx="20" cy="${y}" r="13"/><text x="20" y="${y}" class="io-t${ins[i] ? "" : " off"}">${ins[i]}</text></g>`).join("") +
        `<circle cx="162" cy="50" r="13" class="out-dot${out ? " on" : ""}"/><text x="162" y="50" class="io-t${out ? "" : " off"}">${out}</text>` +
        `</svg><div class="rule">${g.rule}</div>`;
      card.querySelectorAll(".in-btn").forEach(btn => btn.addEventListener("click", () => {
        ins[btn.dataset.i] ^= 1;
        draw();
      }));
    }
    draw();
  });

  // ---------- 8-bit ripple-carry adder ----------
  let A = 3, B = 12;          // the two numbers being added
  let note = "";

  const bitsOf = n => [...Array(8)].map((_, i) => (n >> (7 - i)) & 1); // leftmost = biggest

  function drawAdder() {
    const a = bitsOf(A), b = bitsOf(B);
    // Work from the RIGHT (bit 7 in our list) to the left, like on paper.
    const sum = Array(8).fill(0), carryIn = Array(8).fill(0);
    let carry = 0;
    for (let i = 7; i >= 0; i--) {
      carryIn[i] = carry;
      sum[i] = a[i] ^ b[i] ^ carry;                        // XOR gives the sum digit
      carry = (a[i] & b[i]) | (carry & (a[i] ^ b[i]));     // AND/OR give the carry
    }
    const overflow = carry;
    const S = sum.reduce((v, bit) => v * 2 + bit, 0);

    const cell = (bit, cls, data) => data
      ? `<button class="abit${bit ? " on" : ""}" data-${data}>${bit}</button>`
      : `<span class="abit ${cls}${bit ? " on" : ""}">${bit}</span>`;

    $("adder").innerHTML =
      `<div class="add-grid">` +
      `<span class="lbl">${overflow ? "<b style='color:var(--amber)'>overflow!</b>" : "carries"}</span>` + carryIn.map(c => cell(c, "carry")).join("") + `<span></span>` +
      `<span class="lbl">A</span>` + a.map((bit, i) => cell(bit, "", `a="${i}"`)).join("") + `<span class="dec">${A}</span>` +
      `<span class="lbl">+ B</span>` + b.map((bit, i) => cell(bit, "", `b="${i}"`)).join("") + `<span class="dec">${B}</span>` +
      `<span class="rule"></span>` +
      `<span class="lbl">sum</span>` + sum.map(bit => cell(bit, "sum")).join("") + `<span class="dec">${S}</span>` +
      `</div>`;

    $("adder").querySelectorAll("[data-a]").forEach(btn => btn.addEventListener("click", () => { A ^= 1 << (7 - Number(btn.dataset.a)); note = ""; drawAdder(); }));
    $("adder").querySelectorAll("[data-b]").forEach(btn => btn.addEventListener("click", () => { B ^= 1 << (7 - Number(btn.dataset.b)); note = ""; drawAdder(); }));

    $("adderComment").innerHTML = (note ? note + " " : "") + (overflow
      ? `${A} + ${B} = ${A + B}, but that doesn't fit in 8 bits (max 255)! The last carry falls off the end, so the answer wraps round to ${S}. This is called <b>overflow</b>. Real CPUs use 64 bits to make it rare.`
      : `${A} + ${B} = ${S}. Every column used just a few gates: XOR for the digit, AND and OR for the carry.`);
  }

  // When the CPU (or the Run button) executes an ADD, show those numbers here
  let capturing = false, captured = false;
  CPU.onAdd((a, b) => {
    if (capturing && captured) return;      // during the silent pre-run, only keep the FIRST add
    captured = true;
    A = ((a % 256) + 256) % 256; B = ((b % 256) + 256) % 256;
    note = (a !== A || b !== B)
      ? `Your program added ${a} + ${b}. This adder only has 8 bits, so it shows the lowest 8 bits of each.`
      : `This is the ADD from your program: ${a} + ${b}.`;
    drawAdder();
  });

  Lang.subscribe(state => {
    if (!state.error) {
      capturing = true; captured = false;
      CPU.runAll(state.compiled);           // quietly run once to find the first ADD
      capturing = false;
      if (!captured) { note = "Your program has no + in it, so here's an example. Add a + to see yours!"; drawAdder(); }
    }
    drawJourney(state);
  });
  drawAdder();

  // ---------- The journey (in "The answer") ----------
  function drawJourney(state) {
    const box = $("journey");
    const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    if (state.error) { box.innerHTML = `<div class="jstep"><span class="jn">Your code</span><pre>${esc(state.src)}</pre></div><div class="jstep"><span class="jn">Stopped</span><pre style="color:var(--pink)">${esc(state.error.message)}</pre></div>`; return; }
    const first = state.src.split("\n")[0];
    const bytes = [...first].map(c => c.charCodeAt(0));
    const toks = Lang.tokenize(first).filter(t => t.type !== "END").map(t => `[${t.text}]`).join(" ");
    const tree = (function s(n) {
      if (n.kind === "num") return String(n.value);
      if (n.kind === "var") return n.name;
      if (n.kind === "bin") return `(${n.op} ${s(n.left)} ${s(n.right)})`;
      if (n.kind === "assign") return `(= ${n.name} ${s(n.value)})`;
      return `(print ${s(n.value)})`;
    })(state.ast[0]);
    const bc = state.compiled.code.filter(i => i.line === 0 && i.op !== "HALT");
    capturing = true; captured = true;      // don't let this run change the adder
    const run = CPU.runAll(state.compiled);
    capturing = false;
    const steps = [
      ["Your code", first],
      ["Bytes", bytes.join(" ")],
      ["Tokens", toks],
      ["Tree", tree],
      ["Bytecode", bc.map(i => i.op + (i.arg !== undefined ? " " + i.arg : "")).join(" · ")],
      ["Machine bits", bc.map(i => i.bytes.map(b => b.toString(2).padStart(8, "0")).join(" ")).join(" ")],
      ["Output", run.error ? run.error : run.output.join("\n") || "(this program prints nothing)"]
    ];
    box.innerHTML = steps.map(([n, v]) => `<div class="jstep"><span class="jn">${n}</span><pre>${esc(v)}</pre></div>`).join("");
  }
})();
