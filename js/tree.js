/* ===========================================================
   tree.js: Chapter 3, the parser's syntax tree.
   Draws the tree for one line of your program as SVG, and shows
   each operator's result underneath it (worked out bottom-up).
   =========================================================== */
(function () {
  const $ = id => document.getElementById(id);
  const svg = $("tree");
  const NS = "http://www.w3.org/2000/svg";
  let state = null, line = 0;

  const COLORS = { num: "#ffc861", var: "#7cb8ff", bin: "#ff7aa8", assign: "#7ef0a8", print: "#b79cff", target: "#7cb8ff" };

  // Turn a statement into a simple {label, kind, children} tree for drawing
  function toDraw(node) {
    if (node.kind === "assign") return { label: "=", kind: "assign", node, children: [{ label: node.name, kind: "target", children: [] }, toDraw(node.value)] };
    if (node.kind === "print") return { label: "print", kind: "print", node, children: [toDraw(node.value)] };
    if (node.kind === "bin") return { label: node.op === "*" ? "×" : node.op, kind: "bin", node, children: [toDraw(node.left), toDraw(node.right)] };
    if (node.kind === "num") return { label: String(node.value), kind: "num", node, children: [] };
    return { label: node.name, kind: "var", node, children: [] };
  }

  // Layout: every leaf gets its own column; parents sit above the middle of their children.
  function layout(t, depth, next) {
    t.depth = depth;
    if (!t.children.length) { t.col = next.col++; return; }
    t.children.forEach(c => layout(c, depth + 1, next));
    t.col = (t.children[0].col + t.children[t.children.length - 1].col) / 2;
  }
  function maxDepth(t) { return t.children.length ? 1 + Math.max(...t.children.map(maxDepth)) : 0; }

  // Variables known before this line (so we can show values)
  function varsBefore(n) {
    const vars = {};
    for (let i = 0; i < n; i++) {
      const s = state.ast[i];
      if (s.kind === "assign") {
        try { const v = Lang.evaluate(s.value, vars); if (v !== undefined && !Number.isNaN(v)) vars[s.name] = v; } catch (e) { /* ignore */ }
      }
    }
    return vars;
  }

  function el(tag, attrs, text) {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (text !== undefined) e.textContent = text;
    svg.appendChild(e);
    return e;
  }

  function draw() {
    svg.innerHTML = "";
    if (state.error) {
      el("text", { x: 350, y: 150, class: "node-t", fill: "#ff7aa8" }, "No tree: the code has an error.");
      el("text", { x: 350, y: 185, class: "val-t" }, "Fix it (see the console at the top) and the tree comes back.");
      $("treeComment").textContent = "";
      return;
    }
    const stmt = state.ast[line];
    const t = toDraw(stmt);
    const next = { col: 0 };
    layout(t, 0, next);
    const cols = next.col, depth = maxDepth(t) + 1;
    const W = 700, H = 340;
    const x = c => (cols === 1 ? W / 2 : 60 + (c / (cols - 1)) * (W - 120));
    const y = d => 40 + (depth === 1 ? 0 : (d / (depth - 1)) * (H - 90));
    const vars = varsBefore(line);

    // edges first (so they're behind the circles)
    (function edges(n) {
      n.children.forEach(c => { el("line", { x1: x(n.col), y1: y(n.depth), x2: x(c.col), y2: y(c.depth), class: "edge" }); edges(c); });
    })(t);
    // then nodes
    (function nodes(n) {
      const cx = x(n.col), cy = y(n.depth);
      const w = Math.max(44, n.label.length * 11 + 22);
      el("rect", { x: cx - w / 2, y: cy - 20, width: w, height: 40, rx: 20, fill: "#0a0e1a", stroke: COLORS[n.kind], class: "node-c" });
      el("text", { x: cx, y: cy, class: "node-t", fill: COLORS[n.kind] }, n.label);
      if (n.kind === "bin") {
        const v = Lang.evaluate(n.node, vars);
        el("text", { x: cx, y: cy + 36, class: "val-t" }, v === undefined || Number.isNaN(v) ? "= ?" : "= " + v);
      }
      n.children.forEach(nodes);
    })(t);

    // Explain the order things happen in
    const order = [];
    (function post(n) { if (n.kind === "bin") { n.children.forEach(post); order.push(n.label); } else n.children.forEach(post); })(t.kind === "bin" ? t : t.children[t.children.length - 1]);
    $("treeComment").textContent = order.length > 1
      ? "Worked out from the bottom up: the " + order.map(o => "\"" + o + "\"").join(" happens before the ") + "."
      : order.length === 1 ? "Just one operation here. Try a longer sum like 1 + 2 * 3 - 4." : "No maths on this line, so the tree is tiny.";
  }

  function tabs() {
    const box = $("lineTabs");
    box.innerHTML = "";
    if (state.error) return;
    state.ast.forEach((s, i) => {
      const b = document.createElement("button");
      b.className = "tab" + (i === line ? " selected" : "");
      b.textContent = "Line " + (i + 1);
      b.addEventListener("click", () => { line = i; tabs(); draw(); });
      box.appendChild(b);
    });
  }

  Lang.subscribe(s => {
    state = s;
    if (!s.error && line >= s.ast.length) line = 0;
    tabs();
    draw();
  });

  // ---------- precedence quiz ----------
  document.querySelectorAll("#precQuiz [data-a]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#precQuiz [data-a]").forEach(b => {
        b.classList.remove("right", "wrong");
        if (b.dataset.a === "14") b.classList.add("right");
      });
      if (btn.dataset.a !== "14") btn.classList.add("wrong");
      $("precResult").textContent = btn.dataset.a === "14"
        ? "Right! 3 × 4 = 12 first, then 2 + 12 = 14. But how does the computer know to do that?"
        : "Not quite. Multiplication goes first: 3 × 4 = 12, then 2 + 12 = 14. The computer needs a way to know that too…";
    });
  });
})();
