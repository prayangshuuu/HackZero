import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { GenerationError } from "./errors.ts";

const exec = promisify(execFile);

export interface NodePackage {
  name: string;
  spec: string;
  dev: boolean;
}

async function npm(root: string, args: string[]) {
  const windows = process.platform === "win32";
  await exec(
    windows ? "npm.cmd" : "npm",
    [
      ...args,
      "--package-lock-only",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
    ],
    { cwd: root, shell: windows, timeout: 300_000 },
  );
}

type PackageJson = Record<string, Record<string, string> | undefined>;

export async function readPackageJson(root: string): Promise<PackageJson> {
  return JSON.parse(
    await readFile(join(root, "package.json"), "utf8"),
  ) as PackageJson;
}

export function declared(manifest: PackageJson, name: string): boolean {
  return (
    manifest.dependencies?.[name] !== undefined ||
    manifest.devDependencies?.[name] !== undefined
  );
}

/** Remove packages offline with npm so package.json and the lockfile stay consistent. */
export async function removeNodePackages(root: string, packages: string[]) {
  await npm(root, ["uninstall", ...packages, "--offline"]);
  const manifest = await readPackageJson(root);
  const left = packages.filter((name) => declared(manifest, name));
  if (left.length > 0) {
    throw new GenerationError(`npm did not remove ${left.join(", ")}.`);
  }
}

/** Add packages with the template's version ranges. This needs registry access. */
export async function installNodePackages(
  root: string,
  packages: NodePackage[],
) {
  for (const dev of [false, true]) {
    const group = packages.filter((item) => item.dev === dev);
    if (group.length === 0) continue;
    await npm(root, [
      "install",
      dev ? "--save-dev" : "--save-prod",
      ...group.map((item) => `${item.name}@${item.spec}`),
    ]);
  }
  const manifest = await readPackageJson(root);
  const missing = packages.filter((item) => !declared(manifest, item.name));
  if (missing.length > 0) {
    throw new GenerationError(
      `npm did not add ${missing.map((item) => item.name).join(", ")}.`,
    );
  }
}
