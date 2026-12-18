/* ===========================================================
   bytes.js: Chapter 1.
   Part 1: eight clickable switches make one byte.
   Part 2: your program shown as the numbers the computer stores.
   =========================================================== */
(function () {
  const $ = id => document.getElementById(id);
  const bits = [0, 0, 0, 0, 0, 0, 0, 0]; // bits[0] is the leftmost (worth 128)

  // Make a 3-character-wide name for invisible characters
  function show(code) {
    if (code === 32) return "space";
    if (code === 10) return "new line";
    if (code < 32 || code === 127) return "(invisible)";
    return String.fromCharCode(code);
  }

  // ---------- Part 1: switches ----------
  const row = $("bitRow");
  bits.forEach((_, i) => {
    const b = document.createElement("button");
    b.className = "bit";
    b.innerHTML = `<span class="sw">0</span><span>${2 ** (7 - i)}</span>`;
    b.addEventListener("click", () => { bits[i] ^= 1; updateBits(); });
    row.appendChild(b);
  });

  function updateBits() {
    // value = sum of the switches that are on, each worth its power of 2
    const value = bits.reduce((sum, bit, i) => sum + bit * 2 ** (7 - i), 0);
    [...row.children].forEach((el, i) => {
      el.classList.toggle("on", !!bits[i]);
      el.querySelector(".sw").textContent = bits[i];
    });
    $("byteNum").textContent = value;
    $("byteChar").textContent = show(value);
    let c = "";
    if (value === 65) c = "That's A! 65 = 64 + 1. Now try 97 (lowercase a) or 33 (!).";
    else if (value === 97) c = "Lowercase a. Lowercase letters are exactly 32 more than capitals.";
    else if (value >= 48 && value <= 57) c = "Digits have their own codes too. The character \"" + show(value) + "\" is stored as " + value + ", not " + show(value) + "!";
    else if (value === 255) c = "All switches on = 255, the biggest number one byte can hold.";
    $("bitComment").textContent = c;
  }
  updateBits();

  // ---------- Part 2: your program as bytes ----------
  Lang.subscribe(state => {
    const box = $("bytes");
    box.innerHTML = "";
    [...state.src].forEach(ch => {
      const code = ch.charCodeAt(0);
      const el = document.createElement("span");
      el.className = "byte";
      el.innerHTML = `<span class="c">${code === 32 ? "␣" : code === 10 ? "↵" : ch.replace(/</g, "&lt;")}</span>` +
                     `<span class="n">${code}</span><span class="b">${code.toString(2).padStart(8, "0")}</span>`;
      el.title = `"${show(code)}" is stored as ${code} = ${code.toString(2).padStart(8, "0")}`;
      el.addEventListener("click", () => el.classList.toggle("active"));
      box.appendChild(el);
      // start a new row after each new-line character so it looks like the code
      if (code === 10) { const br = document.createElement("span"); br.className = "byte nl"; box.appendChild(br); }
    });
  });
})();
