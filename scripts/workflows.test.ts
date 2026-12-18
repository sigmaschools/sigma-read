// The GitHub Actions workflows keep four habits, so a change to one cannot quietly drop them:
// every action is pinned to a full commit (a tag can be moved to other code, a commit cannot),
// every workflow names its permissions and none of them is a write, no checkout leaves a token
// behind for later steps, and a workflow that runs on every pull request reads no secret. Only
// the label-run ones do, and there the key is set on the one step that needs it, never on a job
// or a whole workflow, where the installs could read it.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(__dirname, "..", ".github", "workflows");
const files = readdirSync(dir).filter(f => /\.ya?ml$/.test(f));
assert.ok(files.length > 0, "no workflow files found");

export function problems(name: string, text: string): string[] {
  const found: string[] = [];
  const lines = text.split("\n");

  lines.forEach((line, i) => {
    const uses = line.match(/^\s*(?:-\s*)?uses:\s*(\S+)/);
    if (!uses) return;
    if (!/^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/.test(uses[1])) {
      found.push(`${name}:${i + 1} ${uses[1]} is not pinned to a full commit`);
    }
    if (/^actions\/checkout@/i.test(uses[1])) {
      // The step runs to the next list item at the same indent
      const indent = line.match(/^\s*/)![0].length;
      const rest = lines.slice(i + 1);
      const end = rest.findIndex(l => l.trim() !== "" && l.match(/^\s*/)![0].length <= indent && /^\s*-\s/.test(l));
      const step = rest.slice(0, end === -1 ? rest.length : end).join("\n");
      if (!/^\s*persist-credentials:\s*false\s*$/m.test(step)) {
        found.push(`${name}:${i + 1} checkout without persist-credentials: false`);
      }
    }
  });

  if (!/^permissions:/m.test(text)) found.push(`${name} names no permissions at the top`);
  if (/^\s*permissions:\s*write-all\s*$|^\s*[\w-]+:\s*write\s*$/m.test(text)) {
    found.push(`${name} gives a job write access`);
  }

  const labelRun = /types:\s*\[labeled\]/.test(text);
  lines.forEach((line, i) => {
    if (!/\$\{\{[^}]*\bsecrets\b|\bsecrets:\s*inherit\b/.test(line)) return;
    if (!labelRun) {
      found.push(`${name}:${i + 1} reads a secret in a workflow that is not run by a label`);
      return;
    }
    // Inside a step: some line above, less indented, starts a list item before any job-level key does
    const indent = line.match(/^\s*/)![0].length;
    let inStep = false;
    for (let j = i - 1, limit = indent; j >= 0; j--) {
      const at = lines[j].match(/^\s*/)![0].length;
      if (lines[j].trim() === "" || at >= limit) continue;
      limit = at;
      if (/^\s*-\s/.test(lines[j])) inStep = true;
      if (/^\s*steps:\s*$/.test(lines[j])) break;
      if (at === 0) { inStep = false; break; }
    }
    if (!inStep) found.push(`${name}:${i + 1} sets a secret outside a single step`);
  });
  return found;
}

// The check itself catches each habit when it is broken.
assert.equal(problems("x.yml", "permissions:\n  contents: read\njobs:\n  a:\n    steps:\n      - uses: actions/checkout@v4\n").length, 2);
assert.equal(problems("x.yml", "jobs:\n  a:\n    steps:\n      - run: echo ${{ secrets.KEY }}\n").length, 2);
const top = "on:\n  pull_request:\n    types: [labeled]\npermissions:\n  contents: read\n";
const key = "KEY: ${{ secrets.KEY }}";
assert.deepEqual(problems("x.yml", `${top}jobs:\n  a:\n    steps:\n      - name: one\n        env:\n          ${key}\n        run: true\n`), []);
assert.equal(problems("x.yml", `${top}jobs:\n  a:\n    env:\n      ${key}\n    steps:\n      - run: true\n`).length, 1);
assert.equal(problems("x.yml", `${top}env:\n  ${key}\njobs:\n  a:\n    steps:\n      - run: true\n`).length, 1);
assert.equal(problems("x.yml", "permissions:\n  contents: read\njobs:\n  a:\n    steps:\n      - run: echo ${{ secrets['KEY'] }}\n").length, 1);
assert.equal(problems("x.yml", "permissions:\n  contents: read\njobs:\n  a:\n    uses: ./.github/workflows/b.yml\n    secrets: inherit\n").length, 2);
assert.equal(problems("x.yml", "permissions: write-all\njobs: {}\n").length, 1);
assert.equal(problems("x.yml", "permissions:\n  contents: read\njobs:\n  a:\n    permissions:\n      pull-requests: write\n").length, 1);
assert.deepEqual(
  problems(
    "x.yml",
    "permissions:\n  contents: read\njobs:\n  a:\n    steps:\n      - uses: actions/checkout@" + "a".repeat(40) + " # v5\n        with:\n          persist-credentials: false\n      - run: true\n",
  ),
  [],
);
assert.equal(
  problems(
    "x.yml",
    "permissions:\n  contents: read\njobs:\n  a:\n    steps:\n      - uses: actions/checkout@" + "a".repeat(40) + "\n      - uses: actions/setup-node@" + "b".repeat(40) + "\n        with:\n          persist-credentials: false\n",
  ).length,
  1,
);

const all = files.flatMap(f => problems(f, readFileSync(join(dir, f), "utf8")));
assert.deepEqual(all, [], all.join("\n"));

console.log("workflows: ok");
