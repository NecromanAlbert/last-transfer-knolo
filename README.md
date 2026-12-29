# Last Transfer

**A game update passes every fresh-start check, yet six old saves become impossible to finish.** Reproduce the failure, inspect the loops that keep the player trapped and test a repair without taking away a collectible.

[Open the offline viewer file](last-transfer.html) · [Inspect the report](proof/report.json) · [Check the pins](proof/pins.json) · [Use your own rules](MODEL.md)

![An illustrated transit map with a one-way gate, two routes out of the Yard and a ferry that refuses an unpunched ticket.](preview.png)

### Try it in a minute

Use **Download raw file** on [last-transfer.html](last-transfer.html), then open the saved file in a browser. It has English and Chinese controls and no network dependencies.

1. Load **02 · Yard** in **1.0 Original**. Walk to the Pier, punch the ticket and board the ferry.
2. Switch to **1.1 Update**. The punch moved to the Arcade. The gate behind you only opens one way. Explore the Garden and pick up the postcard.
3. Choose **Repair this position**. You keep the postcard and your location. Follow the shortest route to the Beacon.
4. Expand **How do we know every exit is blocked?** Every move from the six listed states leads to another member of that set. None is the destination.

### Reproduce from the pinned rulebooks

Use Node 22 or newer. The first two commands need only Node. The install uses npm. All later checks run locally without a model, API token, registry lookup or hosted search.

```sh
node --test test/audit.test.mjs
node render.mjs --check
npm ci --ignore-scripts --no-audit --no-fund
npm run check
npm run replay
```

`check` runs the official CLI's `receipt verify` and `receipt cite` for all four shipped bundles. `replay` also rebuilds both images with Knolo Box, checks identical bytes, mounts both with the published stdio MCP server and retrieves the two documents per image. It captures fresh receipts in a temporary folder, verifies them, recomputes every result and compares the report. Fresh receipt IDs, times and bundle digests can vary. Image pins, retrieved objects and byte ranges must agree.

| Starting set | Reachable saves | Cannot reach the Beacon |
| --- | ---: | ---: |
| Original from a new game | 15 | 0 |
| Update from a new game | 10 | 0 |
| All original saves loaded in the update | 15 | 6 |
| Same saves after proposing one free punch where needed | 15 inputs | 0 |

These counts enumerate distinct checkpoints, including start and finish. They say nothing about how many players would encounter the defect.

### What the agent retrieves

| Scope | Route lookup | Migration policy lookup |
| --- | --- | --- |
| [Original](rules/old.md) | [verify](proof/old/route.verify.json) · [cite](proof/old/route.cite.json) | [verify](proof/old/policy.verify.json) · [cite](proof/old/policy.cite.json) |
| [Update](rules/new.md) | [verify](proof/new/route.verify.json) · [cite](proof/new/route.cite.json) | [verify](proof/new/policy.verify.json) · [cite](proof/new/policy.cite.json) |

Ask both mounts the same question. The route object changes, while the [repair contract](rules/contract.md) keeps its object ID. The agent reads machine-readable rules directly from each `knolo_get` response. It rejects an ambiguous hit, incomplete text or a mismatched source. The receipts establish which rules were retrieved. The [state search](lib/audit.mjs) separately proves which endings are possible.

To mount the distributed images in a local host, choose a fresh directory and run the following from the repository root.

```sh
node mount.mjs .local-mount
node node_modules/@knolo/mcp/bin/knolo-mcp.mjs --config .local-mount/mounts.json
```

The second command is the stdio server for your host. Use absolute paths in a host launched elsewhere. Try `knolo_search` with `{"query":"turnstile punch ferry","imageIds":["old"]}`, repeat with `["new"]`, then ask for `checkpoint migration contract` on both. Use the hit's image ID, object ID and state root for `knolo_get`. Keep the local audit directory private. Query text survives caller redaction.

### Scope and credit

The game, its map and both rulebooks are original fixtures. The viewer replays a saved report and runs transitions locally. It does not verify receipts in the browser or modify game files. Built and tested with OpenAI Codex. [Apache-2.0](LICENSE). Prepared for the [Knolo Open-Source Challenge, Lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294).
