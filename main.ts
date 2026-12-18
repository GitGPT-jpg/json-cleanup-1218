import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The judged entry is the source of a Node.js 22 program. It is assembled
// in two parts below: reading and de-duplication first, then sorting and
// output. Keeping the parts separate makes each step easy to audit.
const PROGRAM_PART_1 = `// JSON cleanup: keep the first record for each id, then sort by id.
const fs = require("node:fs");

// Read all of stdin and parse it as one JSON array of records.
const records = JSON.parse(fs.readFileSync(0, "utf8"));

// One pass: a Map remembers the first record seen for each id.
// Later duplicates are dropped untouched, so every field of the
// surviving record is preserved exactly as it arrived.
const firstById = new Map();
for (const record of records) {
  if (!firstById.has(record.id)) {
    firstById.set(record.id, record);
  }
}
`;

// Second part: numeric sort and disciplined output. The comparator
// compares ids directly instead of subtracting them, so negative ids
// and large safe integers order numerically with no precision loss.
const PROGRAM_PART_2 = `
// Sort the survivors by ascending numeric id. Comparing ids directly
// (rather than subtracting) keeps negative and large safe-integer ids
// in true numeric order.
const sorted = [...firstById.values()].sort((a, b) =>
  a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
);

// Write exactly the resulting JSON array, nothing else.
process.stdout.write(JSON.stringify(sorted));
`;

function validateEntry(entry: string): string {
  if (entry.length < 1 || entry.length > 1000) {
    throw new Error(`entry must be 1-1000 characters, got ${entry.length}`);
  }
  for (const required of ["readFileSync(0", "firstById.has", "JSON.stringify(sorted)"]) {
    if (!entry.includes(required)) {
      throw new Error(`entry is missing required logic: ${required}`);
    }
  }
  return entry;
}

const entry = validateEntry(PROGRAM_PART_1 + PROGRAM_PART_2);
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "entry.txt"), entry, "utf8");
