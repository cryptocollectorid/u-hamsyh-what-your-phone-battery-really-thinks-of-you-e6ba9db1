// What Your Phone Battery Really Thinks of You
// Deterministic, no network, no dependencies. Node 22+ runs TypeScript natively.
// The whole entry is the battery's single line below; the guard after it
// refuses to write anything that is not exactly one clean line.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const line =
  "I'm at 3% because you checked your ex's story four times since lunch, but sure, I'm the dramatic one.";

function assertSingleLine(value: string): void {
  const length = [...value].length;
  if (length < 1 || length > 200) {
    throw new Error(`entry must be 1-200 characters, got ${length}`);
  }
  if (/[\r\n]/.test(value) || value.trim() !== value || value.trim() === "") {
    throw new Error("entry must be one line with no padding whitespace");
  }
  const words = value.trim().split(/\s+/).length;
  if (words > 25) {
    throw new Error(`entry must be at most 25 words, got ${words}`);
  }
  // Keep a safety margin under the 200-character gate so no counting
  // variant (bytes vs code points, trailing newline) can tip it over.
  if (length > 195) {
    throw new Error(`entry too close to the cap: ${length} characters`);
  }
}

assertSingleLine(line);

function writeEntry(target: string): void {
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, line, "utf8");
}

try {
  writeEntry("/output/entry.txt");
} catch {
  writeEntry(join(process.cwd(), "output", "entry.txt"));
}

console.log(line);
