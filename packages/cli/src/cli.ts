#!/usr/bin/env node
import { rmSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { GenerationError, UsageError } from "./errors.ts";
import type { Catalog, FeatureRequest } from "./features.ts";
import { generate, loadCatalog, pendingDirectories } from "./generate.ts";
import {
  applyPlan,
  describeProject,
  openProject,
  planAdd,
  planRemove,
  type Plan,
} from "./project.ts";
import { resolveStack, STACK_IDS, STACKS, type StackId } from "./stacks.ts";
import { VERSION } from "./version.ts";

const USAGE = `Usage: create-hackzero <directory> --stack <stack> [--features <ids> | --without <ids>]

Create a standalone HackZero starter for one stack.

Options:
  -s, --stack <stack>     ${STACK_IDS.join(", ")}
  -f, --features <ids>    Keep only these optional features (comma-separated,
                          or "none"); their requirements are added
  -w, --without <ids>     Leave out these optional features
      --list-stacks       Show the available stacks
      --list-features     Show the features of --stack
  -h, --help              Show this help
  -v, --version           Show the version

Without --stack or a directory, an interactive terminal prompts for them.
Core features are always included. Existing files are never overwritten.

Change an existing project:
  create-hackzero list [--dir <project>]
  create-hackzero remove <ids...> [--dir <project>] [--dry-run]
  create-hackzero add <ids...> [--dir <project>] [--dry-run]

remove keeps migration history; add restores features from this CLI's
templates and refuses files with local changes. To generate into a
directory named list, add or remove, write it as ./list.`;

const COMMANDS = new Set(["list", "add", "remove"]);

function report(plan: Plan, dryRun: boolean, io: Io) {
  const done = plan.action === "add" ? "Added" : "Removed";
  io.stdout(
    `${dryRun ? `Would ${plan.action}` : done}: ${plan.features.join(", ")}`,
  );
  if (plan.added.length)
    io.stdout(`Required features included: ${plan.added.join(", ")}`);
  for (const path of [...plan.writes.keys()].sort())
    io.stdout(`  write   ${path}`);
  for (const path of [...plan.deletes].sort()) io.stdout(`  delete  ${path}`);
  for (const path of plan.retained.sort())
    io.stdout(`  keep    ${path} (migration history)`);
  for (const name of plan.removePackages) io.stdout(`  npm uninstall ${name}`);
  for (const item of plan.addPackages)
    io.stdout(`  npm install ${item.name}@${item.spec}`);
  if (!dryRun && plan.project.stack !== "typescript" && plan.action === "add") {
    io.stdout("Apply any new migrations before serving requests.");
  }
}

async function projectCommand(
  command: string,
  names: string[],
  directory: string,
  dryRun: boolean,
  io: Io,
): Promise<number> {
  const project = await openProject(directory);
  if (command === "list") {
    if (names.length) throw new UsageError("list takes no feature names.");
    io.stdout(`${project.root} (${project.stack})`);
    for (const row of await describeProject(project, io.templateDir)) {
      const state = row.installed ? "installed" : "available";
      const kind = row.removable ? "optional" : "core";
      const requires = row.requires.length
        ? ` requires ${row.requires.join(", ")};`
        : "";
      const needed = row.requiredBy.length
        ? ` required by ${row.requiredBy.join(", ")}`
        : "";
      io.stdout(
        `${row.id}\t${state}\t${kind}\t${row.name}${requires}${needed}`,
      );
    }
    return 0;
  }
  const plan =
    command === "add"
      ? await planAdd(project, names, io.templateDir)
      : await planRemove(project, names);
  if (!dryRun) await applyPlan(plan);
  report(plan, dryRun, io);
  return 0;
}

function parseList(value: string): string[] {
  const items = value
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter((item) => item !== "");
  return items.length === 1 && items[0]?.toLowerCase() === "none" ? [] : items;
}

function describeFeatures(catalog: Catalog, io: Io) {
  for (const feature of catalog.features) {
    const kind = feature.removable ? "optional" : "core";
    const requires = feature.requires.length
      ? ` (requires ${feature.requires.join(", ")})`
      : "";
    io.stdout(`${feature.id}\t${kind}\t${feature.name}${requires}`);
  }
}

async function chooseFeatures(stack: StackId, io: Io): Promise<FeatureRequest> {
  const catalog = await loadCatalog(stack, io.templateDir);
  io.stdout("Optional features:");
  for (const feature of catalog.features.filter((item) => item.removable)) {
    const requires = feature.requires.length
      ? ` (requires ${feature.requires.join(", ")})`
      : "";
    io.stdout(`  ${feature.id} - ${feature.name}${requires}`);
  }
  const answer = (
    await io.ask('Features to include, comma-separated [all, or "none"]: ')
  ).trim();
  return answer === "" || answer.toLowerCase() === "all"
    ? {}
    : { include: parseList(answer) };
}

export interface Io {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  interactive: boolean;
  ask: (question: string) => Promise<string>;
  templateDir?: string;
  cwd?: string;
}

async function chooseStack(io: Io): Promise<StackId> {
  io.stdout("Choose a stack:");
  STACK_IDS.forEach((id, index) => {
    io.stdout(`  ${String(index + 1)}. ${id} - ${STACKS[id].label}`);
  });
  const answer = (await io.ask("Stack [1]: ")).trim() || "1";
  const index = Number(answer);
  const byNumber = Number.isInteger(index) ? STACK_IDS[index - 1] : undefined;
  return byNumber ?? resolveStack(answer);
}

export async function run(argv: string[], io: Io): Promise<number> {
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      strict: true,
      options: {
        stack: { type: "string", short: "s" },
        features: { type: "string", short: "f" },
        without: { type: "string", short: "w" },
        "list-stacks": { type: "boolean" },
        "list-features": { type: "boolean" },
        dir: { type: "string", short: "C" },
        "dry-run": { type: "boolean" },
        help: { type: "boolean", short: "h" },
        version: { type: "boolean", short: "v" },
      },
    });
    if (values.help) {
      io.stdout(USAGE);
      return 0;
    }
    if (values.version) {
      io.stdout(VERSION);
      return 0;
    }
    if (values["list-stacks"]) {
      for (const id of STACK_IDS) {
        io.stdout(`${id}\t${STACKS[id].label}`);
      }
      return 0;
    }
    const [first, ...rest] = positionals;
    if (first !== undefined && COMMANDS.has(first)) {
      if (
        values.stack ??
        values.features ??
        values.without ??
        values["list-features"]
      ) {
        throw new UsageError(`${first} does not take generation options.`);
      }
      return await projectCommand(
        first,
        rest,
        values.dir ?? io.cwd ?? ".",
        values["dry-run"] ?? false,
        io,
      );
    }
    if (values.dir !== undefined || values["dry-run"]) {
      throw new UsageError(
        "--dir and --dry-run apply to list, add and remove.",
      );
    }
    if (values["list-features"]) {
      if (values.stack === undefined) {
        throw new UsageError("--list-features needs --stack.");
      }
      describeFeatures(
        await loadCatalog(resolveStack(values.stack), io.templateDir),
        io,
      );
      return 0;
    }
    if (values.features !== undefined && values.without !== undefined) {
      throw new UsageError("Use either --features or --without, not both.");
    }
    if (positionals.length > 1) {
      throw new UsageError("Give exactly one project directory.");
    }

    let target = positionals[0];
    let stack =
      values.stack === undefined ? undefined : resolveStack(values.stack);
    if ((target === undefined || stack === undefined) && !io.interactive) {
      throw new UsageError(
        "A project directory and --stack are required when not running in an interactive terminal.",
      );
    }
    target ??= (await io.ask("Project directory: ")).trim();
    if (target === "") {
      throw new UsageError("A project directory is required.");
    }
    const prompted = stack === undefined;
    stack ??= await chooseStack(io);
    let features: FeatureRequest = {};
    if (values.features !== undefined) {
      features = { include: parseList(values.features) };
    } else if (values.without !== undefined) {
      features = { exclude: parseList(values.without) };
    } else if (prompted) {
      features = await chooseFeatures(stack, io);
    }

    const result = await generate({
      stack,
      target,
      features,
      ...(io.cwd === undefined ? {} : { cwd: io.cwd }),
      ...(io.templateDir === undefined ? {} : { templateDir: io.templateDir }),
    });
    io.stdout(
      `Created a ${stack} project with ${String(result.files)} files in ${result.root}`,
    );
    if (result.added.length > 0) {
      io.stdout(`Added required features: ${result.added.join(", ")}`);
    }
    if (result.removed.length > 0) {
      io.stdout(`Left out: ${result.removed.join(", ")}`);
    }
    io.stdout("\nNext steps:");
    io.stdout(`  cd ${JSON.stringify(result.root)}`);
    for (const step of STACKS[stack].nextSteps) {
      io.stdout(`  ${step}`);
    }
    io.stdout("\nSee README.md for configuration and deployment notes.");
    return 0;
  } catch (error) {
    if (
      error instanceof UsageError ||
      (error instanceof TypeError && "code" in error)
    ) {
      io.stderr(`${error.message}\n\n${USAGE}`);
      return 2;
    }
    if (error instanceof GenerationError) {
      io.stderr(error.message);
      return 1;
    }
    throw error;
  }
}

function cleanupAndExit(signal: NodeJS.Signals) {
  for (const directory of pendingDirectories) {
    rmSync(directory, { recursive: true, force: true });
  }
  process.stderr.write(`\nInterrupted by ${signal}; no project was created.\n`);
  process.exit(signal === "SIGINT" ? 130 : 143);
}

if (import.meta.main) {
  process.once("SIGINT", cleanupAndExit);
  process.once("SIGTERM", cleanupAndExit);
  const interactive = process.stdin.isTTY && process.stdout.isTTY;
  const prompt = interactive
    ? createInterface({ input: process.stdin, output: process.stdout })
    : undefined;
  try {
    process.exitCode = await run(process.argv.slice(2), {
      stdout: (text) => process.stdout.write(`${text}\n`),
      stderr: (text) => process.stderr.write(`${text}\n`),
      interactive,
      ask: (question) => prompt?.question(question) ?? Promise.resolve(""),
    });
  } finally {
    prompt?.close();
  }
}
