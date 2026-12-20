# Shared child-process coverage merge utility (isolated candidate)

`child-merge.mjs` exports `mergeChildCoverage(manifest)` and `emitReports(result, directory)`. No dependencies beyond the project's existing pinned Vitest, AST converter and Istanbul packages. Run `node --test --test-concurrency=1 child-merge.test.mjs` with those existing packages. The synthetic fixture makes two distinct real Node subprocess calls and one tiny Vitest run (`--maxWorkers=1`); the merged CLI achieves 100% on all four metrics from complementary real executions. 13 tests passed locally (Node 24.24/Vitest 5.0.5). Repeat in the pinned Node 22 runner before integrating into a gate. No production/game sources or thresholds touched.

## Trusted manifest contract

```js
const manifest = {
  root: '/canonical/checkout',
  unit: { path: '/canonical/runner-temp/coverage-final.json', sha256: '...64 lowercase hex...' },
  sources: [
    { path: 'src/cli.mjs', sha256: '...', unit: true, child: 'merge' },
    { path: 'src/unit-only.mjs', sha256: '...', unit: true, child: 'none' },
    { path: 'src/helper.mjs', sha256: '...', unit: false, child: 'ignore' },
  ],
  children: [
    { path: '/canonical/runner-temp/coverage-12345-123456789-0.json', sha256: '...' },
    { path: '/canonical/runner-temp/coverage-12346-123456790-0.json', sha256: '...' },
  ],
}
const result = await mergeChildCoverage(manifest)
emitReports(result, '/canonical/runner-temp/new-merged-directory')
```

Generate the manifest **inside a trusted pinned-SHA CI job** after real validated test outcomes; use actual source and report bytes. All paths absolute canonical except source paths relative to root; symlinks, traversal, case/Unicode aliases and unknown source/report paths are denied. Exact unit key set equals the sources marked `unit: true` and all expected merge targets must have child evidence. Unit-only files are preserved unchanged. Native `node:` internal script reports are deliberately ignored. All other child file scripts must be hash-bound and have explicit `merge` or `ignore` disposition; ignored sources are recorded, not covered/qualified by this utility. `none` child execution is unexpected. Refuse non-file scripts, source-map caches, unqualified `.mjs` mapping, duplicate process/thread identities, report paths/hashes, and repeated source scripts within one child report; multiple distinct child processes may legitimately execute the same source.

Each target must already have a nonempty unit map. Counters may be legitimately zero when their map is nonempty; validate counts, exact map equality and branch vectors before merging with Istanbul's authentic merge, then verify summed counts and scope. No invented values and no threshold changes. All-empty maps are **unqualified**, even though summary tools may display 100% for zero totals. A merge target with such maps is rejected; unit-only empty maps stay untouched and are listed in `uninstrumentedUnitFiles` in proof. This tool cannot establish their missing measurement; keep G1 blocked for them. A file with zero functions or branches but measured statements is different, and can qualify those present metrics under separately reviewed gate semantics.

`emitReports` accepts only an unchanged successful merge object from the same process, rechecks all bound source/report SHA-256 values, creates a fresh destination, emits Istanbul JSON, JSON-summary, LCOV plus `merge-proof.json`, and consumes the output capability. It does not declare a quality gate passed. Any output error requires an independent fresh run; never overwrite existing proof.

## Scope and limits

- This is not a cryptographically attested producer: hashes bind bytes to the supplied manifest, which is **trusted** only if constructed by the CI controller from actual executions; malicious inputs with newly minted hashes or a trusted administrator manipulating storage cannot be authenticated by this utility. Native process filenames are used to reject duplicate pid/thread evidence within a run, not to attest process identity. JSON is parsed as genuine Node/Vitest reports from the trusted process; malformed/negative counters and unexpected scope are rejected, but it does not authenticate arbitrary hostile JSON or duplicate JSON key encodings.
- Proven case: untransformed ESM `.mjs` with compatible V8→Istanbul AST map. CommonJS wrappers, transformed TS, browser coverage, or distinct source maps require separate qualification. The conversion serializes to JSON as Vitest does to normalize infinite end columns to null, without changing counters. Strict map equality rejects arbitrary remapping. No actual user/project branch or source edited.
- The existing per-file gate, complete test discovery and source/commit association must still be checked on the actual emitted report. Nominal CLI success is not a coverage proof. No app/game content, remote API, or paid calls.
