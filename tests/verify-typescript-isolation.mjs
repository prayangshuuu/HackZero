import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const stack = "stacks/typescript/";
const work = mkdtempSync(join(tmpdir(), "hackzero-isolation-"));
const source = join(work, "tracked");
const app = join(work, "app");
const read = (path) => readFileSync(join(app, path), "utf8");
const write = (path, text) => writeFileSync(join(app, path), text);
const json = (path) => JSON.parse(read(path));
const fixture = "tests/chat-absent.test.mjs";
const owned = [
  "app/dashboard/chat",
  "app/api/v1/chat",
  "lib/ai",
  "tests/ai-provider.test.mjs",
];
const hooks = [
  "app/dashboard/page.tsx",
  ".env.example",
  "features.json",
  "package.json",
  "package-lock.json",
];

function npm(...args) {
  execFileSync("npm", args, {
    cwd: app,
    env: { ...process.env, HACKZERO_TEST_VERCEL: "1" },
    stdio: "inherit",
  });
}

function verify(generated = []) {
  npm("ci");
  if (generated.length) npm("exec", "--", "prettier", "--write", ...generated);
  for (const script of ["lint", "format:check", "typecheck", "build", "test"]) {
    npm("run", script);
  }
  npm("audit");
}

try {
  const tracked = execFileSync("git", ["ls-files", "-z", "--", stack], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\0")
    .filter(Boolean);
  for (const path of tracked) {
    assert.ok(path.startsWith(stack));
    const absolute = join(root, path);
    assert.ok(
      lstatSync(absolute).isFile(),
      `Expected a regular tracked file: ${path}`,
    );
    const destination = join(source, path.slice(stack.length));
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(absolute, destination);
  }
  cpSync(source, app, { recursive: true });
  assert.ok(!existsSync(join(app, ".git")));

  const manifest = json("features.json");
  const chat = manifest.features.find((feature) => feature.id === "ai-chat");
  assert.ok(chat?.removable);
  assert.deepEqual(chat.ownedPaths, owned);
  assert.deepEqual(chat.packages, ["openai"]);
  const otherFeatures = manifest.features.filter((feature) => feature !== chat);
  assert.ok(
    otherFeatures.every((feature) => !feature.requires.includes(chat.id)),
  );

  console.log("Verifying the isolated stack after chat removal");
  for (const path of owned) rmSync(join(app, path), { recursive: true });
  const nav = read(hooks[0]);
  const reference = '  ["/dashboard/chat", "Workspace chat"],\n';
  assert.ok(nav.includes(reference));
  write(hooks[0], nav.replace(reference, ""));
  const env = read(hooks[1]).split("\n");
  for (const name of chat.environmentNames) assert.ok(env.includes(name + "="));
  write(
    hooks[1],
    env
      .filter(
        (line) =>
          !line.startsWith("# Optional operator-only OpenAI chat.") &&
          !chat.environmentNames.some((name) => line.startsWith(name + "=")),
      )
      .join("\n"),
  );
  manifest.features = otherFeatures;
  write("features.json", JSON.stringify(manifest, null, 2) + "\n");
  npm("uninstall", "openai", "--package-lock-only", "--ignore-scripts");
  assert.equal(json("package.json").dependencies.openai, undefined);
  assert.equal(
    json("package-lock.json").packages["node_modules/openai"],
    undefined,
  );
  copyFileSync(
    join(root, "tests/fixtures/typescript-chat-absent.mjs"),
    join(app, fixture),
  );
  verify(["features.json", fixture]);

  console.log("Verifying restoration from the tracked chat files");
  rmSync(join(app, fixture));
  for (const path of [...owned, ...hooks]) {
    cpSync(join(source, path), join(app, path), { recursive: true });
  }
  assert.ok(
    json("features.json").features.some((feature) => feature.id === "ai-chat"),
  );
  assert.ok(json("package-lock.json").packages["node_modules/openai"]);
  verify();
} finally {
  rmSync(work, { recursive: true, force: true });
}
