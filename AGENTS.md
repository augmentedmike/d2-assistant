# Agent instructions — D2 Assistant

This is the **canonical** agent instructions file. Other entrypoints (for example `CLAUDE.md`) are symlinks to this file — edit only `AGENTS.md`.

Read `CONTEXT.md` and `CONTRIBUTING.md` for project scope and safety rules. The workflow below is **mandatory** for behavior changes.

## Test-Driven Development (mandatory)

Agents must practice **Canon TDD** (Kent Beck). Do **not** implement production behavior first and sprinkle tests afterward. Do **not** write a batch of speculative tests before any of them pass.

### What TDD means here

TDD is a programming loop that drives design from failing tests:

1. Specify one desired behavior with an automated test.
2. Watch that test fail for the right reason (**red**).
3. Write the **smallest** production change that makes it (and prior tests) pass (**green**).
4. Clean up design without changing behavior (**refactor**).
5. Repeat until the behavior list is done.

### Step-by-step process (follow this every time)

#### 0. Behavior list (before coding)

Given the requested change, write a short checklist of concrete behaviors / cases to cover. Examples:

- happy path
- empty / missing input
- boundary values
- regression for the bug you are fixing
- “must not match / must not break” cases

Keep this as analysis of **behavior**, not a premature implementation design. Add new cases to the list when you discover them while coding.

#### 1. Red — one failing test

- Pick **exactly one** item from the list (prefer the smallest useful next case).
- Write **one** real automated test with setup, invocation, and assertions.
- Run it and **confirm it fails**.
- Predict *how* it should fail before running. If it fails differently than expected (or passes unexpectedly), stop and fix the test or your assumptions before writing production code.
- Do **not** convert the whole list into tests up front.
- Do **not** write assertion-free “coverage” tests.

**This repo:**

- TypeScript / presentation / filter logic: `bun test tests-ts/<file>.test.ts` (or `bun run test:frontend`)
- Rust: `bun run test:rust` or `cargo test --manifest-path src-rs/Cargo.toml …`

#### 2. Green — make that test pass

- Change production code only as much as needed to make **this** failing test pass while keeping existing tests green.
- Hard-coding and ugly temporary structure are allowed in this step; correctness first.
- Do **not** delete or weaken assertions to fake a pass.
- Do **not** paste computed actuals into expected values without understanding them.
- If you discover another needed case, **add it to the behavior list** — do not implement it yet unless required for the current test.

#### 3. Refactor — improve design, keep tests green

- Only after green: remove duplication, improve names, simplify structure.
- Re-run tests after refactor. Behavior must stay the same.
- Do not start the next behavior mid-refactor.

#### 4. Repeat

Return to step 1 until the behavior list is empty (or the user’s requested scope is fully covered).

### Hard rules for agents

| Rule | Required |
| --- | --- |
| No production behavior without a failing test that demanded it | Yes |
| Prove red before green for each new case | Yes |
| One new failing test at a time | Yes |
| Keep the suite green after each green/refactor step | Yes |
| Prefer pure functions / testable modules for new logic | Yes |
| “I’ll add tests later” / “tests after the PR” | Forbidden for behavior changes |

### Narrow exceptions (must state explicitly)

TDD may be skipped **only** when the change has no testable behavior, and you say so in the response:

- docs / comments / changelog only
- pure formatting or import reorder
- config that cannot be asserted without new harness (note the gap)
- mechanical renames with no behavior change

UI-only styling with no logic still needs a test when you extract or change presentation/filter/parse helpers. If you touch `bankItemPresentation`, `runewordPresentation`, Rust parsers, commands, or similar — **TDD applies**.

### Definition of done

A behavior change is not done until:

1. Each item on the behavior list is checked off with a test that went red → green.
2. Relevant test commands were actually run and passed.
3. You can point to the tests that lock the new behavior (and the regression if fixing a bug).

## Project reminders

- Never modify original `.d2s` files; use `_d2a` outputs.
- Verify Diablo II data against canonical sources (`CONTEXT.md`) — do not invent affix/stat names.
- Keep PRs small and focused; no speculative frameworks.
- Do not add AI co-author trailers unless the owner asks.
