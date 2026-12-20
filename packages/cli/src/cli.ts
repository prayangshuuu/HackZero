#!/usr/bin/env node
import { rmSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { GenerationError, UsageError } from "./errors.ts";
import { generate, pendingDirectories } from "./generate.ts";
import { resolveStack, STACK_IDS, STACKS, type StackId } from "./stacks.ts";
import { VERSION } from "./version.ts";

const USAGE = `Usage: create-hackzero <directory> --stack <stack>

Create a standalone HackZero starter for one stack.

Options:
  -s, --stack <stack>  ${STACK_IDS.join(", ")}
      --list-stacks    Show the available stacks
  -h, --help           Show this help
  -v, --version        Show the version

Without --stack or a directory, an interactive terminal prompts for them.
Existing files are never overwritten.`;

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
        "list-stacks": { type: "boolean" },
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
    stack ??= await chooseStack(io);

    const result = await generate({
      stack,
      target,
      ...(io.cwd === undefined ? {} : { cwd: io.cwd }),
      ...(io.templateDir === undefined ? {} : { templateDir: io.templateDir }),
    });
    io.stdout(
      `Created a ${stack} project with ${String(result.files)} files in ${result.root}`,
    );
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
