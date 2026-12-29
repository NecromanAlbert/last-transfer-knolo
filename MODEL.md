# Checking another pair of builds

The engine accepts JSON. It knows about rooms, flags and actions. It has no station names, special travel rules or built-in permission to change flags. See [the queue example](test/audit.test.mjs) for an unrelated use with two equally small repairs.

To try the command-line gate on the included fixture, extract the three inputs from the report. Run the following in a fresh directory with a copy of this project.

```sh
node -e "const r = require('./proof/report.json'); for (const k of ['old','next','contract']) require('node:fs').writeFileSync(k+'.json', JSON.stringify(r[k], null, 2), {flag:'wx'})"
node compare.mjs old.json next.json contract.json
```

The command prints a JSON report. Exit code 1 means at least one regression, even when a repair is available. Exit code 0 means no previously winnable checkpoint lost its route. Check `freshDeadEnds` separately for new-game failures. An input error returns 2 without a report. A pipeline should reject either failure.

### Inputs

- Each build has a nonempty `version`, unique `rooms` and `flags`, a `start` with `at` and `has`, a terminal room `goal` and a list of `actions`. Identifiers begin with a lowercase ASCII letter. They may include digits, hyphens and underscores. The builds must agree on the rooms, flags and goal.
- An action has a unique `id`, a `from` and a `to` room. The optional arrays `need` and `block` require every listed flag present or absent respectively. The effects `drop` and `add` clear and set flags. Unmentioned flags persist. Unknown fields and contradictory guards or effects stop the comparison.
- The contract lists the flags a designer permits a migration to change, for example `{"mutable":[]}` if none can change. The sample's free ticket punch has no monetary value. Never use it to infer permission for a different domain.
- Up to 128 actions and 4,096 theoretical states per build. Keep cases small. The full report can repeat path and trap evidence for many starts. This format excludes timers, randomness, opponents, inventories with counts and save-schema conversions. Winning means there exists a sequence of player actions.

### Audit and review

1. Forward breadth-first search enumerates the original checkpoints. For each state, the parent tree records a shortest prefix from the original start.
2. Search the update from its own start, then separately from **all original checkpoints**. Walking backward from goals marks exactly the states with at least one winning route. A state marked in the original graph and unmarked after loading is stranded. An old loss is counted separately.
3. For a failure, the report gives a winning old route and the closure of the updated save. `checkTrap` checks membership of the start, exclusion of the goal and closure of every one-step successor. This certificate works even with cycles. Adding a single working return gate invalidates it.
4. Search the fresh updated states for the same location and the same values on every protected flag. Require a winning route. Minimize the count of changed mutable flags. Return both a natural path to the proposed state and a route to the goal. Abstain on a tie or if no candidate exists.

The solver proposes transitions for inspection. The sample fixes all six failures. A real game team still decides which changes preserve player intent.

### Evidence files

Each directory in [proof](proof/) has a V5 image and two receipt sets. Each set has its exported bundle, the parsed CLI verification output and its citation. Verify a single record after installing dependencies with the commands below.

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify proof/new/route.bundle.json --pack proof/new/manual.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite proof/new/route.bundle.json --pack proof/new/manual.v5
```

For a new edition of the sample, use a fresh copy without a `proof/` directory. Edit the source cards under `rules/`, run `node replay.mjs --record`, then `node render.mjs`. Recording refuses to replace existing evidence. The viewer and its narrative checks are specific to this map. For other games use `compare.mjs` directly. The CLI and engine work offline with plain Node.
