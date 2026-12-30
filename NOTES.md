# NOTES.md — balanced brackets

## Round 1 — design

**Goal**: `node main.ts` reads the only `.in` in `/input`, writes `/output/<id>.out`, byte-exact.

**I/O**
- Env `MAKEFUN_INPUT_DIR`/`MAKEFUN_OUTPUT_DIR`, default `/input`/`/output`.
- Find `*.in` in input dir; output name = base minus `.in` + `.out`.
- `mkdirSync(outputDir, {recursive:true})`.
- `readFileSync` -> Buffer, byte-scan (ASCII brackets `<0x80`; UTF-8 multibyte bytes `>=0x80` ignored naturally).

**Algorithm (per line)**
- `(` `[` `{` = `0x28 0x5b 0x7b`; `)` `]` `}` = `0x29 0x5d 0x7d`.
- Small `Uint8Array` stack + `depth` counter (grow by doubling on demand).
- Push open byte; on close, if `depth==0` or top != matching open -> line false, skip to next LF (still emit false).
- Line balanced iff scan finishes and `depth==0`. Empty line -> true.
- Handle final line w/o LF (scan to EOF) and empty file -> empty output.

**Output**
- Collect `'true'/'false'` in array, `join('\n')` + trailing `'\n'` if any lines, single `writeFileSync`.

## Round 2 — notes after v1

- `ensure()` reallocation: used `let stack` (not const) + `@ts-expect-error`; TS type-strip in Node 24 ignores types so reassign is fine, but let's simplify to a single resize that doubles from 256.
- Byte values confirmed: open `0x28/0x5b/0x7b`, close `0x29/0x5d/0x7d`; LF `0x0a`; CR `0x0d` and all `>=0x80` ignored.
- Early-false fast path: when a close mismatches or stack nonempty, skip to next LF without further byte checks (CR is ignored, so skipping to LF is safe).
- Final line without LF: outer `for` naturally processes last segment; loop breaks on `i>=n`.
- Empty file: loop body never runs, `out=[]`, writes empty string. Correct per spec.
- Output: trailing LF only when there are lines; byte-exact (single `\n` per line).

## Round 3 — final constraint-by-constraint pass (17/17 green)

1. `node main.ts`, no args, cwd-not-repo: uses only `env` dirs / defaults; no argv/cwd dependence. OK.
2. Reads only `.in` in input dir, writes `output/<id>.out`, `mkdirSync` recursive. OK (verify uses temp subdir via env overrides).
3. Byte-exact spec: only `()[]{}` counted, others ignored; multibyte `>=0x80` skipped; CR ignored, LF ends line; final-line-without-LF handled (loop terminates at EOF); empty file -> empty output. OK (syn-empty-file / syn-no-trailing-lf / syn-crlf / syn-unicode pass).
4. Balanced iff close matches last open in reverse order, all on same line; empty line true. OK.
5. Output `true`/`false` lowercase, one per line, each + LF, nothing else. OK (byte-equal vs reference for all 5 kit examples).
6. Performance: byte-scan Buffer, per-line `Uint8Array` stack + depth, early-false skip to LF. Largest kit `p1-practice` (~4.7MB) and `p2-lines` (~2.5MB) each complete in well under 1s. OK.
7. verify.mjs reads kit examples at runtime (byte-exact compare, timed) + 12 synthetics. All PASS.

Timings (node v24.22.1): kit examples 200–380ms; synthetics ~180–220ms (process spawn dominates).

