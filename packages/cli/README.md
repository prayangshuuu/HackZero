# HackZero CLI contract

The planned TypeScript package will provide an interactive generator and a non-interactive command of the form `npx create-hackzero@latest my-app --stack typescript`. The package directory currently contains the contract only.

Generation will copy the chosen standalone stack, its lockfile, compatible selected features, the feature manifest, Supertrack, and stack setup instructions. A generated directory must install, run, and test independently. Generation will validate feature requirements and conflicts before writing and preserve existing target files by default.

Tests will cover stack selection, unknown choices, missing dependencies, conflicts, path and symlink containment, interruption and cleanup, and independent builds of generated projects.
