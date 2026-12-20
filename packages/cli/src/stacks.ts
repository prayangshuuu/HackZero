import { UsageError } from "./errors.ts";

export interface StackDefinition {
  readonly label: string;
  readonly aliases: readonly string[];
  readonly nextSteps: readonly string[];
}

export const STACKS = {
  typescript: {
    label: "Next.js and TypeScript (Node.js 24 or 26, npm 11)",
    aliases: ["ts", "next", "nextjs"],
    nextSteps: ["npm ci", "npm run dev"],
  },
  django: {
    label: "Django and Python (Python 3.12-3.14, uv)",
    aliases: ["python", "py"],
    nextSteps: [
      "uv sync --locked",
      "uv run --locked python manage.py migrate",
      "uv run --locked python manage.py runserver",
    ],
  },
  laravel: {
    label: "Laravel and PHP (PHP 8.3-8.5, Composer)",
    aliases: ["php"],
    nextSteps: [
      "composer install --no-interaction",
      "cp -n .env.example .env",
      "php artisan key:generate",
      "touch database/database.sqlite",
      "php artisan migrate",
      "php artisan serve",
    ],
  },
  flutter: {
    label:
      "Flutter and Dart (REST API client for TypeScript, Django, or Laravel)",
    aliases: ["dart", "mobile"],
    nextSteps: [
      "flutter pub get",
      "flutter run --dart-define=API_BASE_URL=http://127.0.0.1:8000 --dart-define=BACKEND_STACK=django",
    ],
  },
} as const satisfies Record<string, StackDefinition>;

export type StackId = keyof typeof STACKS;

export const STACK_IDS = Object.keys(STACKS) as StackId[];

export function isStackId(value: string): value is StackId {
  return Object.hasOwn(STACKS, value);
}

/** Resolve a stack ID or alias, case-insensitively. */
export function resolveStack(input: string): StackId {
  const wanted = input.trim().toLowerCase();
  for (const id of STACK_IDS) {
    const aliases: readonly string[] = STACKS[id].aliases;
    if (id === wanted || aliases.includes(wanted)) {
      return id;
    }
  }
  throw new UsageError(
    `Unknown stack "${input}". Choose one of: ${STACK_IDS.join(", ")}.`,
  );
}
