# Synthetic one-shot budget claim contract

This isolated Python standard-library fixture is **not** a production budget
authority, approval-verification service, or authorization to perform a paid API
request. It changes no current DeepSeek generation guard. It performs no network,
secret access, candidate execution, or disk writes in its implementation.

The immutable approved intent binds a globally unique approval nonce, account
and project, exact wire SHA-256, model and policy revisions, token limits, all
rates, the cap, intended run and attempt, and a validity window. Nominal reserve
is computed conservatively at the supplied cache-miss input rate and output rate.
The coordinator requires equality with an injected approval source and checks
its trusted-context assumptions; a local attempt is consumed before lookup;
only a freshly committed atomic store insertion returns a synthetic receipt.
Any ambiguous exception stops. A receipt is **test evidence only**, not a
dispatch capability.

## Guarantees and non-guarantees

- The included in-memory store is a thread-safe test fixture; its state is not
  durable across process restarts. Multiple synthetic coordinators exercise a
  single shared fixture, not a distributed system.
- A production adapter requires a trusted authenticated approval issuer and
  durable global append-only atomic claim store (e.g. unique create-only key,
  protected against deletion/overwrite; authorized trusted code only). Retain
  successful claim rows on restart and replay, and check expiry atomically using
  the store's trusted clock. No retries on unexpected result, lost response,
  crash, billing error, or unknown usage. A failure before commit is not
  provably consumed across runner resets; the separate approval/run authority
  must prevent retry of such ambiguity, even if a claim record is absent.
- Run/attempt and account/project identity, actual final wire hash, current
  model/policy/rates must come from trusted independent verification; the caller
  and injected mocks here are not trusted evidence. Returned truth values are
  reliable only if the external store actually conforms to the contract.
- This is not a global budget ledger: separate approved nonces can individually
  fit their envelopes and collectively exceed a batch cap. A production
  authority must allocate disjoint envelopes out of a single durable aggregate
  budget before issuance, retain unresolved charges, and reconcile with
  authoritative provider billing. Never release or reuse an ambiguous approval.
- A provider context window or nominal token calculation is not a contractually
  established billing upper bound on rejected/malformed requests or hidden
  output. A synthetic claim receipt does not establish a provider hard cap;
  the existing live fail-closed gate must remain intact pending separate
  evidence and reviewed production integration.

## Test

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest -v test_one_shot_claim
```

The tests cover approved bindings and nominal cap arithmetic; local,
cross-controller, and concurrent replay; changed intent/rates/identity;
invalid or expired bounds; absent approval; unknown result following committed
insertion; malformed store success indicator; and conflicting approval nonce.
No external packages or paid calls are used.
