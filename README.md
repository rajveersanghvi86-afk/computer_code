# How Does a Computer Run Your Code? 💻

An interactive explorable explanation for the [Hack Club Explorables Challenge](https://explorables.hackclub.com/).

**Play it:** https://rajveersanghvi86-afk.github.io/computer_code/

You write a tiny program at the top of the page. Then you follow **your own code** all the way down:

1. **Text is bytes:** flip 8 switches to make a letter, then see your program as the numbers the computer stores.
2. **Tokenizer:** watch the code get chopped into tokens, one at a time.
3. **Parser:** see the syntax tree for your code, and why `2 + 3 * 4` is 14, not 20.
4. **Compiler:** your tree becomes bytecode instructions and real bytes. Compare Python, C and JavaScript.
5. **CPU:** step through fetch → decode → execute with a program counter, a stack and memory.
6. **Logic gates:** play with AND/OR/XOR/NOT, then watch an 8-bit adder built from gates do the `+` from your program (including overflow!).

Change the code at any time and every chapter updates. Make mistakes on purpose to see token errors, syntax errors and runtime errors.

## How it's built

Plain HTML, CSS and JavaScript with no libraries. The whole language ("Tiny Python") is about 200 lines in `js/lang.js`.

| File | What it does |
|---|---|
| `index.html` | Text and layout of every chapter |
| `style.css` | The dark "terminal" look |
| `js/lang.js` | Tiny Python: tokenizer, recursive-descent parser, bytecode compiler, shared program state |
| `js/editor.js` | The code box, Run button and error messages |
| `js/bytes.js` | Chapter 1: bit switches and program bytes |
| `js/tokens.js` | Chapter 2: step-by-step tokenizer view |
| `js/tree.js` | Chapter 3: draws the syntax tree as SVG |
| `js/bytecode.js` | Chapter 4: bytecode listing and interpreter vs compiler |
| `js/cpu.js` | Chapter 5: the fetch-decode-execute CPU simulator |
| `js/gates.js` | Chapter 6: logic gates, the 8-bit ripple-carry adder, and the summary |

Run locally: open `index.html`, or run `python3 -m http.server` in this folder.

## Sources

- CPython internal docs: [Compiler design](https://github.com/python/cpython/blob/main/InternalDocs/compiler.md)
- Python docs: [`dis` module](https://docs.python.org/3/library/dis.html)
- Robert Nystrom, [Crafting Interpreters](https://craftinginterpreters.com/)
- [Nand2Tetris](https://www.nand2tetris.org/)
- Wikipedia: Instruction cycle, Adder (electronics), ASCII
