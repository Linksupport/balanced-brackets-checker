import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const inFile = readdirSync(inputDir).find((f) => f.endsWith(".in"));
if (!inFile) process.exit(0);

const buf = readFileSync(join(inputDir, inFile));
const n = buf.length;
const out: string[] = [];

let stack = new Uint8Array(256);
let depth = 0;

function resize(cap: number) {
  if (stack.length >= cap) return;
  let next = stack.length;
  while (next < cap) next *= 2;
  const grown = new Uint8Array(next);
  grown.set(stack.subarray(0, depth));
  stack = grown;
}

for (let i = 0; i < n; ) {
  let balanced = true;
  depth = 0;
  while (i < n) {
    const b = buf[i];
    i++;
    if (b === 0x0a) break; // LF ends line
    if (b >= 0x80) continue; // multibyte UTF-8, ignore
    if (b === 0x28 || b === 0x5b || b === 0x7b) {
      resize(depth + 1);
      stack[depth++] = b;
    } else if (b === 0x29 || b === 0x5d || b === 0x7d) {
      if (depth === 0) {
        balanced = false;
        while (i < n && buf[i] !== 0x0a) i++;
        if (i < n) i++; // consume LF
        break;
      }
      const top = stack[depth - 1];
      if (
        (b === 0x29 && top === 0x28) ||
        (b === 0x5d && top === 0x5b) ||
        (b === 0x7d && top === 0x7b)
      ) {
        depth--;
      } else {
        balanced = false;
        while (i < n && buf[i] !== 0x0a) i++;
        if (i < n) i++; // consume LF
        break;
      }
    }
    // any other byte ignored
  }
  if (balanced && depth !== 0) balanced = false;
  out.push(balanced ? "true" : "false");
}

mkdirSync(outputDir, { recursive: true });
const outName = inFile.slice(0, -3) + ".out";
writeFileSync(join(outputDir, outName), out.length ? out.join("\n") + "\n" : "");
