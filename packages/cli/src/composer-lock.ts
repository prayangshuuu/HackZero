import { createHash } from "node:crypto";
import { GenerationError } from "./errors.ts";

// Composer uses this digest for manifest/lockfile compatibility.
function contentHash(manifest: string): string {
  const data = JSON.parse(manifest) as Record<string, unknown> & {
    config?: Record<string, unknown>;
  };
  const keys = [
    "name",
    "version",
    "require",
    "require-dev",
    "conflict",
    "replace",
    "provide",
    "minimum-stability",
    "prefer-stable",
    "repositories",
    "extra",
  ];
  const fields = keys
    .filter((key) => key in data)
    .map((key) => [key, data[key]] as const);
  const config = Object.fromEntries(
    ["platform", "policy"]
      .filter((option) => data.config?.[option] !== undefined)
      .map((option) => [option, data.config?.[option]]),
  );
  if (Object.keys(config).length > 0) fields.push(["config", config]);
  fields.sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
  const encoded = JSON.stringify(Object.fromEntries(fields))
    .replace(/\//g, "\\/")
    .replace(
      /[\u0080-\uffff]/g,
      (character) =>
        `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`,
    );
  return createHash("md5").update(encoded).digest("hex");
}

export function removePasskeyPackages(
  contents: string,
  manifest: string,
): string {
  const lock = JSON.parse(contents) as {
    "content-hash": string;
    packages: { name: string }[];
  };
  // These packages are exclusive to laravel/passkeys in the bundled Laravel lock.
  const owned = new Set([
    "doctrine/deprecations",
    "laravel/passkeys",
    "paragonie/constant_time_encoding",
    "phpdocumentor/reflection-common",
    "phpdocumentor/reflection-docblock",
    "phpdocumentor/type-resolver",
    "phpstan/phpdoc-parser",
    "spomky-labs/aes-key-wrap",
    "spomky-labs/cbor-php",
    "spomky-labs/pki-framework",
    "symfony/polyfill-php81",
    "symfony/property-access",
    "symfony/property-info",
    "symfony/serializer",
    "symfony/type-info",
    "web-auth/cose-lib",
    "web-auth/webauthn-lib",
    "webmozart/assert",
  ]);
  const kept = lock.packages.filter((record) => !owned.has(record.name));
  if (lock.packages.length - kept.length !== owned.size) {
    throw new GenerationError(
      "The bundled Composer passkey dependencies have changed.",
    );
  }
  lock.packages = kept;
  lock["content-hash"] = contentHash(manifest);
  return `${JSON.stringify(lock, null, 4)}\n`;
}
