# Contributing

Work in the intended stack or shared package only. Preserve independent installation and execution for each stack. Keep code modular and add tests for new or altered behavior. No payment features or mandatory paid services.

Use Conventional Commits, for example `feat(cli): add stack selection` and `fix(django): preserve authorization`. See https://www.conventionalcommits.org/.

Run the actual gates in [docs/quality-gates.md](docs/quality-gates.md), review staged changes and scan for credentials before committing. Push each coherent verified public change to the intended configured remote. Follow any branch and review restrictions; never circumvent them.

Never commit real environment files, secrets, local data, private execution records or build artifacts. Keep sanitized example configuration, public docs and dependency locks tracked.

Choose the runtime and local setup listed in [README.md](README.md). Each application owns its dependency lock and tests. Verify the registry contract and ignore policy from the repository root using the shared gate. Run the checks for all affected stacks when changing shared files.
