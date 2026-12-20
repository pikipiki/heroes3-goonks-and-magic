# Synthetic persistent claim-store qualification

`sqlite_claim_store.py` implements the existing `AtomicClaimStore` protocol
for a **local trusted file and multiple processes**, using only Python stdlib.
It is not a production authority or an API dispatch token. It is not integrated
into the DeepSeek live authorization path.

## Semantics proved in this prototype

- An administrator explicitly provisions a new SQLite file (exclusive create,
  file mode 0600). A normal claim uses SQLite URI `mode=rw`, so a missing file is
  never implicitly recreated. Reinitializing an existing path is refused.
- A single `BEGIN IMMEDIATE` transaction validates schema, version and namespace,
  verifies the trusted-clock time window and record digest, and inserts immutable
  evidence. The approval nonce has a database-enforced unique primary key across
  the namespace; the exact conflict on that key is the only ignored conflict.
  A different intent for a consumed nonce cannot replace the original row.
  Expiry is rechecked just before commit. A newly committed insert alone yields
  `True`; a duplicate yields `False`. Errors raise a generic rejection, never
  retry or return an affirmative receipt. The file uses DELETE journal and FULL
  synchronous mode. Row update and delete triggers defend against accidental
  updates and deletions using ordinary SQLite writes.
- The tests launch four independent spawned processes racing on one nonce. One
  and only one commits. A child exits abruptly after a successful commit; a new
  instance refuses replay. An early child exit after insertion but before commit
  rolls back. **This storage rollback test is not permission to retry a possibly
  consumed approval.** A separate trusted approval/run authority must prevent
  retry of any ambiguous attempt, even if the storage row is absent.
- A schema mismatch, stale/invalid clock, bad digest, missing/corrupt database,
  wrong namespace, or expiry while holding the transaction is rejected.

## Limits (live gate remains closed)

- This only demonstrates local SQLite locking and process-restart behavior with
  an intact shared file on the same host. Different GitHub-hosted CI runners do
  not share the file. A persistent external trusted authority with genuinely
  atomic creation plus protected retention is still needed for cross-runner
  claims. Upload/download artifacts, independently created files, or merely
  sharing an unreliable network filesystem are not an equivalent authority.
- A trusted administrator/storage/filesystem with reliable locks and fsync,
  trusted clock and protected parent directory are required. No claim is made
  against database/file administrators, rollback/restore/replacement/deletion,
  arbitrary SQL access, compromised runners, filesystem surprises, or a commit
  occurring after the check due to arbitrary scheduling/time changes. Schema
  and trigger guards are diagnostic and defensive, not access control. A deleted
  database must not be blindly recreated or recovered from stale snapshots.
- Separate nonces are independent; this is **not** an aggregate budget ledger
  and does not prove a provider billing cap. Approval issuer/context, spend
  reservation across nonces, and an independently provider-enforced billing
  bound remain separately unqualified. No credentials, real provider calls,
  actual dispatch, or changes to the generation gate are present.

## Test

From this directory (with the existing `one_shot_claim.py` contract available):

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest -v test_sqlite_claim_store
```

All 14 tests passed on the local macOS file system in ~0.6 seconds with no third
party dependencies or network. A copy of the current contract is included in
this scratch directory for reproducibility; do not overwrite the canonical
contract on integration.
