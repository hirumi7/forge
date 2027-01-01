# TypeScript quality framework

## V1-01 · Survey reminders

A one-hour error can pass strict TypeScript checking. This development fixture shows how an independent behavior test catches it. The working source implements the correct policy. The deliberately faulty patch runs only in a disposable copy.

### Run the demonstration

With Node.js 24 or newer, npm and Git installed, run these commands from this folder. They work offline with no project dependencies installed.

```sh
npm test
npm run demo
```

The first command runs the full suite against the files on disk. The second replays the same 18 current reminder checks three times, in fresh test processes. Git applies and reverses patches in a temporary directory. A Git checkout is optional for this replay.

| Stage | Expected result | Reason |
| --- | --- | --- |
| Good | 18 of 18 pass | A started survey is due at 12 hours. |
| Fault | 17 of 18 pass | The threshold changes to 13. Only R12 fails, with wait instead of remind. |
| Repaired | 18 of 18 pass | The single-line change is reversed and tested again. |

The demo exits successfully only when the whole sequence matches. Running `npm test` on a broken working tree exits with a failure. The demo additionally checks that the good patch still reconstructs the checked-in policy. It refuses to demonstrate an outdated reference.

### Strict checks and evidence

Install the locked development dependencies on a machine with npm registry access or a populated cache.

```sh
npm ci --ignore-scripts
npm run check
npm run --silent demo -- --typecheck --json
```

The full check type-checks the source, tests and demo, runs all tests, then type-checks each replayed policy before running its cases. The JSON command emits the three decisions with run IDs, content fingerprints, counts and the reason for the intentional failure. Without `--typecheck`, replay reports that the compiler was not requested.

### Contract

The input is already validated. The policy returns `invite`, `remind` or `wait`. Evaluate the first matching condition.

| Condition | Action |
| --- | --- |
| Submitted or opted out, regardless of prior contact | wait |
| No previous message, represented by null | invite |
| Invited and at least 24 hours have elapsed | remind |
| Started and at least 12 hours have elapsed | remind |
| Otherwise, including zero elapsed hours | wait |

The delivery extension takes a fake clock in milliseconds and a local in-memory outbox. The caller supplies a unique delivery key per intended message. A retry with the same key cannot add a second message to the same outbox. A wait reserves no key. No real provider is contacted. This fixture does not establish durability or cross-process idempotency.

### Review the work

- [Current policy](fixtures/reminders/src/reminders.ts) and [fake delivery](fixtures/reminders/src/delivery.ts) contain the product behavior.
- [Original snapshot](fixtures/reminders/legacy/reminders.ts) and [historical tests](test/legacy.test.ts) retain the earlier 24-hour policy for both active states.
- [Current cases](test/contract.ts) store literal expectations independently of the implementation. [The runner](test/reminders.test.ts) executes them. These are visible development tests. Reserve different, unseen tasks for evaluating agent capability.
- [Good patch](tools/v1-01/patches/good.patch) transforms the original snapshot placed at the candidate path. [Fault patch](tools/v1-01/patches/fault.patch) changes only 12 to 13.
- [Replay](tools/v1-01/replay.ts) fingerprints the policy, types, contract, test runner and package manifest. [Evidence checks](tools/v1-01/evidence.ts) reject missing, malformed, duplicate, stale and skipped test results. Identical good and repaired code has the same content fingerprint and distinct run IDs.

### Scope and ownership

| Item | Record |
| --- | --- |
| Ticket | V1-01, development fixture for revision 2 of the V1 plan |
| Responsible role | TypeScript engineering, with QA responsible for reviewing expected outcomes |
| Local branch | `v1-01/reminder-fixture` |
| Original commit | `9495c1830357d8c5a667f4d8db8a1190f1355dbe` on `main` |
| Tested tools | Node.js 26.13.0, npm 11.20.0, TypeScript 6.0.3 and Git 2.52.0 |
| Test inventory | 9 historical, 18 current, 4 delivery and 8 evidence checks |

V1-01 is intentionally local. The artifact contains no user-specific instructions, agent hooks, production credentials, external scanners or model evaluations. Later tickets will define the shared decision schema and integrate live tools. This demo validates a known development example only.
