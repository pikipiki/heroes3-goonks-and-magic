# Extension: cumulative CLI coverage corpus (2 or 4 exact targets)

Drop-in extension of `prepare-cli-subset.mjs`, `recompose-cli-coverage.mjs`, `rule-recompose.mjs` and their existing synthetic tests. Keep existing `child-merge.mjs`, `merge-actual-cli.mjs` and trusted snapshot/binding workflows unchanged.

The global recomposition corpus must be either the exact original pair:

- `tests/quality/check-format.mjs`
- `tests/quality/coverage-inventory.mjs`

or the exact cumulative union of those two and:

- `tools/migration-harness/import-guard-cli.mjs`
- `tests/quality/verify-coverage.mjs`

The isolated new-pair pilot may still use the existing `merge-actual-cli.mjs`, but a new-pair-only, mixed-pair, three-file or arbitrary set global recomposition is refused so previous CLI proofs cannot be dropped. Sets match exact repo relative paths; no wildcard. All cardinalities and `nonTargetFilesVerified` are computed from the exact validated scope. The four-rule recomposer also validates the upstream CLI proof uses one of those two exact cumulative sets, with its exact output hashes, commit-bound source bytes, complete metric summaries and dynamic unchanged non-target count.

`prepare-cli-subset` command takes `TARGET...` arguments (2 or 4); existing old-pair calls continue unchanged. For the new cumulative pass use all four arguments for subset preparation and actual child merge. Recompositor arguments do not change; rule snapshot/bind/recompose commands do not change. Actual capture must include genuine executions of each requested target from the same trusted job, with complete hash-bound evidence.

Only `tests/quality/verify-coverage.mjs` has a narrow structural exception for `functions.total=0`, `covered=0`, `pct=100`, empty `fnMap` and `f`. Its exact canonical source is parsed with pinned Vitest `parseAst` to confirm no function syntax anywhere (function declaration/expression/arrow/method). Lines, statements and branches must remain nonempty and 100% for every CLI including verify. Every other CLI requires all four positive denominators and 100%; any negative count, incompatible map, missing/empty source map, unknown target or wrong set fails closed. No thresholds changed, no `0/0` placeholder promoted, no arbitrary counter arithmetic, and no global gate claim.

Tests (existing pinned packages, one worker; scratch only):

```sh
node --test --test-concurrency=1 global-cli-merge.test.mjs
node --test --test-concurrency=1 rule-recompose.test.mjs
```

9/9 global tests and 6/6 rule tests passed locally (about 0.9s and 4.5s respectively). Preserve prior tests with exact named synthetic fixture paths and original generic source bodies. Added actual cumulative four child Node executions and real Vitest/Istanbul merge, verify functionless source and strict rejection of new-only/mixed/three-target corpus, zero functions on another CLI, verify with nonempty function syntax, zero branch denominator. Rule recomposition accepts both verified old pair and full union upstream and preserves every non-target object, including invalid non-target counts (audited, not promoted). Synthetic fixture not project evidence; repeat with pinned Node 22 remote runner. No changes to application/game code, existing reports or thresholds.
