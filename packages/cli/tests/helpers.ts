import { execFileSync } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bundleTemplates } from "../scripts/bundle-templates.ts";

export const REPO = execFileSync("git", ["rev-parse", "--show-toplevel"], {
  cwd: import.meta.dirname,
})
  .toString()
  .trim();

export function scratch(prefix: string): Promise<string> {
  return mkdtemp(join(tmpdir(), `hackzero-cli-${prefix}-`));
}

let bundled: Promise<string> | undefined;

/** Bundle the staged repository once per test process. */
export function templates(): Promise<string> {
  bundled ??= scratch("templates").then(async (directory) => {
    await bundleTemplates(REPO, directory);
    return directory;
  });
  return bundled;
}
