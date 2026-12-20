import { randomBytes } from "node:crypto";
import { baseUrl } from "./server.mjs";

export const operatorToken = randomBytes(32).toString("hex");

export function authEnvironment({ baseUrl: origin }) {
  return {
    HACKZERO_SESSION_KEY: randomBytes(32).toString("hex"),
    HACKZERO_OPERATOR_TOKEN: operatorToken,
    HACKZERO_ORIGIN: origin,
  };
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
