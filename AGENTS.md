# HackZero agent instructions

Read the canonical Supertrack skill at `skills/supertrack/SKILL.md` and the public architecture and quality-gates documents before editing. The project-discovery copies under `.agents/skills/` and `.claude/skills/` must match the canonical file.

Implement only the explicitly authorized task and stack. For numbered maintenance work, use the owner's local plan if present. Stop at the current task; never assume authorization for later prompts. Keep secrets and private planning artifacts untracked. Add tests for new behavior and run applicable gates. Review the staged diff, use Conventional Commits and push verified public-code changes only to the intended configured remote; report blockers. Never bypass branch protection or push known secrets or broken changes.
