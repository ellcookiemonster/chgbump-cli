# chgbump-cli

I keep forgetting to update the changelog until release day, so this tool does the boring part. It reads conventional commit titles and rewrites the `Unreleased` section of a Markdown changelog.

## What it does

- Groups `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `build`, `ci`, and `chore` titles into readable sections.
- Keeps scopes visible, e.g. `feat(api): add health check` becomes `- **api:** add health check`.
- Marks breaking changes with a short `**breaking:**` prefix.
- Replaces an existing `## [Unreleased]` block, or inserts one after the changelog title.
- Leaves the rest of the file alone, including older release sections.

## Usage

```sh
chgbump CHANGELOG.md --since v1.2.0
```

By default the commit titles come from:

```sh
git log --format=%s v1.2.0..HEAD
```

The command writes the updated file in place. Add `--version 1.3.0` to use `## [1.3.0]` instead of `## [Unreleased]`.

## Edge cases

- Non-conventional commit titles are ignored rather than guessed.
- A commit with no scope still appears in its type section.
- Empty input leaves the changelog unchanged.
- The tool only reads local git history; it does not call a remote API.

## Tests

```sh
npm test
```

The tests use `node:test` and do not need network access or a git repository.
