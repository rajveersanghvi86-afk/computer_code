/* ===========================================================
   lang.js: a tiny programming language, "Tiny Python".
   It understands lines like:
       x = 2 + 3 * 4
       print(x - 1)
   It works in the same STAGES as real Python:
     1. tokenize  : text → list of tokens (words)
     2. parse     : tokens → syntax tree
     3. compile   : tree → bytecode instructions
   (Stage 4, running the bytecode, lives in cpu.js.)

   It also holds the visitor's current program. Every chapter
   "subscribes" and redraws itself when the program changes.
   =========================================================== */
const Lang = (function () {

  // A nice error object that remembers WHERE in the code it happened
  function CodeError(stage, message, pos) { return { stage, message, pos }; }

  // ---------- 1. TOKENIZER ----------
  // Reads the code one character at a time and groups characters into tokens.
  function tokenize(src) {
    const tokens = [];
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (ch === " " || ch === "\t" || ch === "\r") { i++; continue; }           // skip spaces
      if (ch === "\n") { tokens.push({ type: "NEWLINE", text: "\\n", pos: i }); i++; continue; }
      if (ch === "#") { while (i < src.length && src[i] !== "\n") i++; continue; }  // skip comments
      if (/[0-9]/.test(ch)) {                                                   // a number: keep reading digits
        let j = i;
        while (j < src.length && /[0-9]/.test(src[j])) j++;
        tokens.push({ type: "NUMBER", text: src.slice(i, j), pos: i });
        i = j; continue;
      }
      if (/[A-Za-z_]/.test(ch)) {                                               // a name: letters, digits, _
        let j = i;
        while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++;
        const word = src.slice(i, j);
        tokens.push({ type: word === "print" ? "KEYWORD" : "NAME", text: word, pos: i });
        i = j; continue;
      }
      if ("+-*()=".includes(ch)) {                                              // operators and brackets
        tokens.push({ type: ch === "(" || ch === ")" ? "BRACKET" : ch === "=" ? "ASSIGN" : "OPERATOR", text: ch, pos: i });
        i++; continue;
      }
      throw CodeError("tokenizer", `I don't know the symbol "${ch}". Tiny Python only knows numbers, names, + - * ( ) = and print.`, i);
    }
    tokens.push({ type: "END", text: "", pos: src.length });
    return tokens;
  }

  // ---------- 2. PARSER ----------
  // A "recursive descent" parser. Each function handles one level of
  // precedence: * binds tighter than + and -, which is why expr() calls
  // term(), and term() calls factor().
  function parse(tokens) {
    let k = 0;
    const peek = () => tokens[k];
    const next = () => tokens[k++];
    function expect(type, text, msg) {
      const t = next();
      if (t.type !== type || (text && t.text !== text)) throw CodeError("parser", msg, t.pos);
      return t;
    }

    // factor = number | name | ( expr )
    function factor() {
      const t = peek();
      if (t.type === "NUMBER") { next(); return { kind: "num", value: Number(t.text), pos: t.pos }; }
      if (t.type === "NAME") { next(); return { kind: "var", name: t.text, pos: t.pos }; }
      if (t.text === "(") {
        next();
        const inside = expr();
        expect("BRACKET", ")", "I expected a closing bracket \")\" here.");
        return inside;
      }
      if (t.text === "-") throw CodeError("parser", "Tiny Python doesn't do negative numbers. Try 0 - 5 instead!", t.pos);
      throw CodeError("parser", t.type === "END" || t.type === "NEWLINE"
        ? "The line ended too early. I expected a number or a name here."
        : `I expected a number or a name, but found "${t.text}".`, t.pos);
    }
    // term = factor ( * factor )*
    function term() {
      let left = factor();
      while (peek().text === "*") {
        const op = next();
        left = { kind: "bin", op: "*", left, right: factor(), pos: op.pos };
      }
      return left;
    }
    // expr = term ( (+|-) term )*
    function expr() {
      let left = term();
      while (peek().text === "+" || peek().text === "-") {
        const op = next();
        left = { kind: "bin", op: op.text, left, right: term(), pos: op.pos };
      }
      return left;
    }
    // statement = name = expr  |  print ( expr )
    function statement() {
      const t = peek();
      if (t.type === "KEYWORD") {
        next();
        expect("BRACKET", "(", "After print I expected an opening bracket \"(\".");
        const value = expr();
        expect("BRACKET", ")", "I expected a closing bracket \")\" to finish print(...).");
        return { kind: "print", value, pos: t.pos };
      }
      if (t.type === "NAME") {
        next();
        expect("ASSIGN", "=", `After the name "${t.text}" I expected "=" (like ${t.text} = 5).`);
        return { kind: "assign", name: t.text, value: expr(), pos: t.pos };
      }
      throw CodeError("parser", `A line must start with a name (like x = 5) or print(...), not "${t.text}".`, t.pos);
    }

    const program = [];
    while (peek().type !== "END") {
      if (peek().type === "NEWLINE") { next(); continue; }   // blank line
      program.push(statement());
      const t = peek();
      if (t.type !== "NEWLINE" && t.type !== "END") throw CodeError("parser", `Unexpected "${t.text}". Each line should hold one instruction.`, t.pos);
    }
    if (program.length === 0) throw CodeError("parser", "There's no code yet! Type something like print(1 + 2).", 0);
    return program;
  }

  // ---------- 3. COMPILER ----------
  // Walks the tree and writes simple instructions for a "stack machine":
  // numbers get pushed onto a stack, and ADD/SUB/MUL pop two numbers
  // and push the answer. Real Python works in the same style!
  const OPCODES = { PUSH: 0x01, LOAD: 0x02, STORE: 0x03, ADD: 0x10, SUB: 0x11, MUL: 0x12, PRINT: 0x20, HALT: 0xff };
  const OP_FOR = { "+": "ADD", "-": "SUB", "*": "MUL" };

  function compile(program) {
    const code = [];
    const slots = {};  // each variable gets a numbered memory slot
    const slotOf = name => (name in slots ? slots[name] : (slots[name] = Object.keys(slots).length));

    function emit(node) {
      if (node.kind === "num") code.push({ op: "PUSH", arg: node.value });
      else if (node.kind === "var") code.push({ op: "LOAD", arg: node.name, slot: slotOf(node.name) });
      else if (node.kind === "bin") { emit(node.left); emit(node.right); code.push({ op: OP_FOR[node.op] }); }
    }
    program.forEach((stmt, line) => {
      const start = code.length;
      emit(stmt.value);
      if (stmt.kind === "assign") code.push({ op: "STORE", arg: stmt.name, slot: slotOf(stmt.name) });
      else code.push({ op: "PRINT" });
      for (let i = start; i < code.length; i++) code[i].line = line;
    });
    code.push({ op: "HALT", line: program.length - 1 });

    // Machine-code bytes for each instruction: opcode byte + argument byte
    code.forEach(ins => {
      ins.bytes = [OPCODES[ins.op]];
      if (ins.op === "PUSH") ins.bytes.push(ins.arg & 0xff);
      if (ins.op === "LOAD" || ins.op === "STORE") ins.bytes.push(ins.slot);
    });
    return { code, slots };
  }

  // ---------- shared program state ----------
  let state = null;
  const listeners = [];

  function setProgram(src) {
    const s = { src, tokens: null, ast: null, compiled: null, error: null };
    try {
      s.tokens = tokenize(src);
      s.ast = parse(s.tokens);
      s.compiled = compile(s.ast);
    } catch (e) {
      if (e && e.stage) s.error = e; else throw e;
    }
    state = s;
    listeners.forEach(fn => fn(state));
  }

  // Evaluate an expression tree directly (used for previews)
  function evaluate(node, vars = {}) {
    if (node.kind === "num") return node.value;
    if (node.kind === "var") return vars[node.name];
    const a = evaluate(node.left, vars), b = evaluate(node.right, vars);
    return node.op === "+" ? a + b : node.op === "-" ? a - b : a * b;
  }

  // Show an error with a little ^ arrow under the right spot
  function errorWithCaret(src, err) {
    const lineStart = src.lastIndexOf("\n", err.pos - 1) + 1;
    let lineEnd = src.indexOf("\n", err.pos);
    if (lineEnd === -1) lineEnd = src.length;
    const lineNo = src.slice(0, lineStart).split("\n").length;
    return `Line ${lineNo}: ${src.slice(lineStart, lineEnd)}\n${" ".repeat(7 + String(lineNo).length + err.pos - lineStart)}^\n${err.message}`;
  }

  return {
    tokenize, parse, compile, evaluate, errorWithCaret, OPCODES,
    set: setProgram,
    get: () => state,
    subscribe: fn => { listeners.push(fn); if (state) fn(state); }
  };
})();
