# Deterministic new-test lot registry — synthetic prototype

`lot_registry.py` layers **readiness**, not a second model policy, on the
existing `policy.Lot` and `policy.validate_lots`. Copy alongside the existing
migration-harness Python modules when reviewing integration. Generic only;
no API client, credential access, filesystem reads, execution or paid requests.

- Draft `build_plan(...)` before coverage arrives, using immutable lot specs and
  explicit coverage targets that are exact hashed inputs. A batch has one full
  baseline SHA and one to four workers. Canonical serialization gives a stable
  SHA-256 independent of input ordering. Waves are deterministic and respect
  declared dependencies. This is a new-file-only batch: no write/write or
  read/write alias, including casefolded and Unicode-normalized path overlaps.
- `verify_ready(...)` checks an externally supplied complete checkout snapshot
  at that SHA, expected exact input hashes, candidate file/ancestor absence,
  coverage SHA-256 verified against report bytes, report baseline and target
  source hashes. A draft can be prepared early, but missing/stale/corrupt
  observations stop readiness. The ready receipt binds plan, checkout and report
  hashes. Test separately for changed hashes and colliding untracked paths.
- A trusted runner must obtain checkout SHA, SHA-256 of exact file bytes,
  **complete** tracked plus untracked inventory, and extract/reconcile the
  authentic coverage artifact and its source hashes. Symlink input reads must
  be rejected by that observer; inventory must include non-directory entries
  such as symlinks for ancestry collision detection. Revalidate immediately
  before dispatch, on isolated immutable worktrees to avoid TOCTOU. This pure
  module does not authenticate metadata, parse coverage formats, compute
  actual coverage gaps or enforce worker/dependency success at runtime. The
  manifest only plans waves; stage advancement still requires verified success.
- Do not use a `ReadyPlan` as a payment or execution authorization. It is not a
  replacement for existing budget/claim, policy, validator, CI or provider
  safeguards. No changes to the current live-generation gate.

Local validation from this directory, reusing current isolated policy:

```sh
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=/tmp/goonk-harness-live python3 -m unittest -v test_lot_registry
```
