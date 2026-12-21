# Diagnostic recomposition of four isolated ESLint rule maps

Scope is fixed: `tests/quality/dom-visibility.mjs`, `tests/quality/no-hidden-native-markup.mjs`, `tests/quality/no-hidden-native-template.mjs`, `tests/quality/no-hidden-native-ui.mjs`. The tool is not a coverage gate and does not modify the source or original reports. It requires the already-qualified global CLI recomposition report from the same commit, and a separate actual isolated Vitest coverage report. It replaces exactly those four **raw objects**, not just counters; no summing, clamping, rounding, map guessing or scope reduction.

## Trusted capture/binding in each upstream job

Place `rule-recompose.mjs` beside `prepare-cli-subset.mjs` and existing pinned Istanbul package resolution. Before each upstream measurement (the original global Vitest coverage job and the isolated rule job), capture the exact committed rule source manifest outside the coverage report directory:

```sh
node tools/migration-harness/rule-recompose.mjs snapshot \
  "$GITHUB_WORKSPACE" "$GITHUB_SHA" "$RUNNER_TEMP/rules-before.json"
```

This checks checkout `git rev-parse HEAD`, exact source path and current file bytes against the committed blob (`git show SHA:path`) for all four sources. It rejects dirty target sources. Run the existing actual coverage job unchanged. In the global job, keep the original G1 coverage and existing CLI recomposition artifacts; bind the **recomposed global CLI** output using the snapshot taken before original coverage. In the isolated job, capture only the four exact rule coverage maps and bind its raw output. Qualification SHA files contain the actual runner SHA, not a guessed value. Vitest can clear its report directory, which is why the before snapshot initially lives outside it.

Global job:

```sh
GLOBAL="$RUNNER_TEMP/recomposed-coverage"
# Ensure qualification-sha.txt is already emitted by the trusted job at GITHUB_SHA.
node tools/migration-harness/rule-recompose.mjs bind \
  "$GITHUB_WORKSPACE" "$RUNNER_TEMP/rules-before.json" \
  "$GLOBAL/coverage-final.json" "$GLOBAL/qualification-sha.txt" \
  "$GLOBAL/source-binding.json" "$GLOBAL/recomposition-proof.json"
```

Isolated rule job:

```sh
RULE="$RUNNER_TEMP/rule-isolated-coverage"
node tools/migration-harness/rule-recompose.mjs bind \
  "$GITHUB_WORKSPACE" "$RUNNER_TEMP/rules-before.json" \
  "$RULE/coverage-final.json" "$RULE/qualification-sha.txt" \
  "$RULE/source-binding.json"
```

Each `bind` checks the same committed source hashes again, qualification SHA, actual report SHA and retained snapshot. It writes the exact before-snapshot bytes to `source-snapshot.json` and a new `source-binding.json` in the report directory. The global CLI proof is required and every previous output hash, scope, two actual CLI target source hashes, and four-metric summaries must agree. Keep the custody chain in trusted pinned-SHA CI; source manifests retroactively created without the actual pre-run capture are not equivalent proof. The recomposer does not authenticate arbitrary hostile manifests.

Upload both source-binding and source-snapshot alongside their original actual report artifacts. Global input additionally retains `recomposition-proof.json`, `coverage-summary.json`, `lcov.info`, `unqualified-files.json` (all output hashes in the upstream proof are rechecked). An independent downstream pinned checkout can then download both artifact directories. Absolute canonical checkout report paths must match; otherwise fail instead of guessing source remapping.

## Downstream diagnostic recomposition

```sh
node tools/migration-harness/rule-recompose.mjs recompose \
  "$GITHUB_WORKSPACE" "$GLOBAL" "$RULE" "$RUNNER_TEMP/rules-recomposed"
```

The downstream tool verifies both `qualification-sha.txt` hashes and matching commits, both raw reports and binding hashes, before-snapshots and exact four canonical committed source hashes. Isolated report must contain **exactly** the fixed four paths, all counts nonnegative and all four metrics genuinely 100% with positive denominators; all statement/function/branch maps must equal the corresponding raw global objects. The global object's previous negative counts are retained in an audit list before replacing its entire exact raw object with the isolated object; the tool never manipulates counters individually. Every non-target file object remains byte-structurally identical after authentic Istanbul JSON/JSON-summary/LCOV emission, including previous CLI-qualified objects and other negative/empty/uncovered maps. It emits `qualification-sha.txt`, `unqualified-files.json`, and final `rule-recomposition-proof.json` with input/output hashes, source hashes and `gateEligible:false`. Negative or empty unrelated files are not validated merely because Istanbul may display 100%; keep independent strict downstream controls and G1 scope requirements.

Outputs are fresh-only and never overwrite inputs. Missing final proof means failure; rerun in a new directory. No source map remapping, no actual source edits, no thresholds changed, no coverage gate promotion. Test `node --test --test-concurrency=1 rule-recompose.test.mjs` runs a tiny synthetic Git fixture with actual two CLI children, actual global and isolated Vitest, actual prior CLI recomposer, then rule recomposition. Five tests pass locally (~4 seconds), including deliberately invalid synthetic old target/non-target counts, isolated negative/incomplete maps, map drift, extra file, upstream/raw/SHA/source tampering and no overwrite. Synthetic fixture is not project evidence; repeat on Node 22 pinned remote runner.
