/** Invalid command-line input. The CLI exits with status 2. */
export class UsageError extends Error {
  override name = "UsageError";
}

/** A refused or failed generation. The CLI exits with status 1. */
export class GenerationError extends Error {
  override name = "GenerationError";
}
