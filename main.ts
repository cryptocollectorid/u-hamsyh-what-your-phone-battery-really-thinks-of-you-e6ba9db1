// What Your Phone Battery Really Thinks of You
// Deterministic, no network, no dependencies. Node 22+ runs TypeScript natively.
// The whole entry is the battery's single line below. Guards verify the
// premise (a battery at exactly 3%), the shape (one line, one sentence),
// and the limits (<= 25 words, <= 200 characters) before anything is
// written, then read the file back to prove the bytes on disk match.
// Diagnostics go to stderr so stdout and entry.txt stay exactly the line.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const line =
  "I'm at 3% because you checked your ex's story four times since lunch, but sure, I'm the dramatic one.";

interface EntryStats {
  characters: number;
  words: number;
  sentences: number;
  bytes: number;
}

function measure(value: string): EntryStats {
  return {
    characters: [...value].length,
    words: value.trim() === "" ? 0 : value.trim().split(/\s+/).length,
    // Terminal punctuation marks; the line must contain exactly one,
    // at the very end, so it reads as a single sentence.
    sentences: (value.match(/[.!?]/g) ?? []).length,
    bytes: Buffer.byteLength(value, "utf8"),
  };
}

function assertEntry(value: string): EntryStats {
  const stats = measure(value);

  // Premise: the speaker is a battery at 3% — stated once, not implied.
  const chargeMentions = value.split("3%").length - 1;
  if (chargeMentions !== 1) {
    throw new Error(
      `entry must mention '3%' exactly once, got ${chargeMentions}`,
    );
  }

  // Shape: one line, one sentence, no padding whitespace.
  if (/[\r\n]/.test(value) || value.trim() !== value || value.trim() === "") {
    throw new Error("entry must be one line with no padding whitespace");
  }
  if (stats.sentences !== 1 || !value.endsWith(".")) {
    throw new Error(
      `entry must be a single sentence ending in '.', got ${stats.sentences} terminal marks`,
    );
  }

  // Limits: at most 25 words and 200 characters.
  if (stats.words > 25) {
    throw new Error(`entry must be at most 25 words, got ${stats.words}`);
  }
  if (stats.characters < 1 || stats.characters > 200) {
    throw new Error(
      `entry must be 1-200 characters, got ${stats.characters}`,
    );
  }
  // Keep a safety margin under the 200-character gate so no counting
  // variant (bytes vs code points, trailing newline) can tip it over.
  if (stats.characters > 195 || stats.bytes > 195) {
    throw new Error(
      `entry too close to the cap: ${stats.characters} characters / ${stats.bytes} bytes`,
    );
  }

  return stats;
}

const stats = assertEntry(line);

function writeEntry(target: string): string {
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, line, "utf8");
  // Read back and compare exactly: a successful write call alone does
  // not prove the file holds the line (no truncation, no added newline).
  const onDisk = readFileSync(target, "utf8");
  if (onDisk !== line) {
    throw new Error(
      `entry.txt mismatch: wrote ${stats.bytes} bytes, read back ${Buffer.byteLength(onDisk, "utf8")}`,
    );
  }
  return target;
}

let writtenTo: string;
try {
  writtenTo = writeEntry("/output/entry.txt");
} catch (error) {
  // A read-back mismatch is a real failure, not a permission problem:
  // only fall back when /output itself is unwritable.
  if (error instanceof Error && error.message.startsWith("entry.txt mismatch")) {
    throw error;
  }
  writtenTo = writeEntry(join(process.cwd(), "output", "entry.txt"));
}

console.log(line);
console.error(
  `verified: ${stats.characters} characters, ${stats.words} words (limit 25), ` +
    `${stats.sentences} sentence, '3%' present, ${stats.bytes} bytes -> ${writtenTo}`,
);
