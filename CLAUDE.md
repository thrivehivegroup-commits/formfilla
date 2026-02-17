# CLAUDE.md — formfilla

This file provides guidance for AI assistants (Claude and others) working in this repository.

---

## Project Overview

**formfilla** is a project owned by the `thrivehivegroup-commits` organization. The repository is in its earliest stage — as of this writing it contains only a single initial commit with a bare `README.md`. There is no application code, framework, or tooling committed yet.

When future code is added, this file should be updated to reflect the actual architecture, dependencies, and conventions.

---

## Repository State (as of 2026-02-17)

| Item | Status |
|---|---|
| Language / framework | Not yet determined |
| Package manager | Not yet determined |
| Test runner | Not yet determined |
| Linter / formatter | Not yet determined |
| CI/CD | Not yet configured |
| Database | Not yet determined |

The repository structure is currently:

```
formfilla/
├── .git/
└── README.md
```

---

## Git Workflow

### Branch naming

- Feature branches follow the pattern `claude/<slug>-<session-id>` when created by AI assistants.
- Human feature branches should follow the team's agreed convention once established.

### Commits

- Write clear, imperative-mood commit messages (e.g. `Add user login form`, `Fix validation logic`).
- Keep commits focused on a single concern.
- Do not commit secrets, credentials, `.env` files, or large binary assets.

### Pushing

Always push with upstream tracking:

```bash
git push -u origin <branch-name>
```

The remote is:

```
http://local_proxy@127.0.0.1:49054/git/thrivehivegroup-commits/formfilla
```

---

## Development Conventions (to be established)

The sections below are placeholders. Fill them in as the project matures.

### Running the project

```bash
# Add setup / run instructions here
```

### Running tests

```bash
# Add test commands here
```

### Running the linter / formatter

```bash
# Add lint / format commands here
```

---

## AI Assistant Guidelines

- **Read before editing.** Always read a file in full before proposing or making changes to it.
- **Minimal changes.** Only modify what is directly required by the task. Avoid refactors, comment additions, or "improvements" that were not requested.
- **No fabricated commands.** Do not invent build/test/lint commands. If they are unknown, state that and ask the user.
- **Security.** Never introduce vulnerabilities (injection, XSS, insecure dependencies, etc.). Never commit secrets or credentials.
- **Branch discipline.** Develop on the designated feature branch; never push to `master` or `main` without explicit permission.
- **Update this file.** Whenever new tooling, frameworks, or conventions are introduced, update the relevant sections above.

---

## Updating This File

When the project gains a concrete tech stack, update the following sections:

1. **Project Overview** — describe what formfilla does.
2. **Repository State** — fill in language, framework, package manager, test runner, linter, CI/CD, database.
3. **Development Conventions** — add actual commands for setup, running, testing, and linting.
4. Remove placeholder text from any section that now has real content.
