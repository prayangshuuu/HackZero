import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { after, before } from "node:test";
import { setTimeout } from "node:timers/promises";

export const operatorToken = randomBytes(32).toString("hex");
let server;
export let baseUrl;
let dataDirectory;

export function attachTestServer() {
  before(async () => {
    const hosted = process.env.HACKZERO_TEST_VERCEL === "1";
    const inherited = Object.fromEntries(
      Object.entries(process.env).filter(
        ([name]) => !/^(HACKZERO_|OPENAI_|VERCEL)/.test(name),
      ),
    );
    dataDirectory = await mkdtemp(join(tmpdir(), "hackzero-test-"));
    const reservation = createServer().listen(0, "127.0.0.1");
    await once(reservation, "listening");
    const { port } = reservation.address();
    await new Promise((resolve) => reservation.close(resolve));
    baseUrl = `http://127.0.0.1:${port}`;
    server = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "start",
        "-H",
        "127.0.0.1",
        "-p",
        String(port),
      ],
      {
        stdio: "inherit",
        env: {
          ...inherited,
          VERCEL: hosted ? "1" : "",
          TMPDIR: dataDirectory,
          TMP: dataDirectory,
          TEMP: dataDirectory,
          HACKZERO_SESSION_KEY: randomBytes(32).toString("hex"),
          HACKZERO_OPERATOR_TOKEN: operatorToken,
          HACKZERO_ORIGIN: baseUrl,
          HACKZERO_DATABASE_URL: "",
          HACKZERO_DATABASE_TOKEN: "",
          HACKZERO_DATABASE_FILE: hosted
            ? ""
            : join(dataDirectory, "workspace.db"),
        },
      },
    );
    for (let attempt = 0; attempt < 120; attempt++) {
      if (server.exitCode !== null)
        throw new Error("Next.js exited during startup");
      try {
        const response = await fetch(`${baseUrl}/health`, {
          signal: AbortSignal.timeout(500),
        });
        await response.body?.cancel();
        if (response.ok) return;
      } catch {
        await setTimeout(250);
      }
    }
    throw new Error("Next.js did not start");
  });

  after(async () => {
    if (server && server.exitCode === null && server.signalCode === null) {
      const exited = once(server, "exit");
      server.kill();
      await exited;
    }
    if (dataDirectory)
      await rm(dataDirectory, { recursive: true, force: true });
  });
}

export function signIn(form, origin = baseUrl) {
  return fetch(`${baseUrl}/auth/session`, {
    method: "POST",
    headers: { Origin: origin },
    body: new URLSearchParams(form),
    redirect: "manual",
  });
}

export async function demoCookie() {
  const response = await signIn({ intent: "demo" });
  return response.headers.get("set-cookie").split(";")[0];
}

export function postForm(path, cookie, form, origin = baseUrl) {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { Cookie: cookie, Origin: origin },
    body: new URLSearchParams(form),
    redirect: "manual",
  });
}
