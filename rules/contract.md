# Last Transfer · checkpoint migration contract

Compare two finite games with identical rooms, Boolean flags and destination. Count each reachable save once, including start and finish. Counts say nothing about player frequency.

1. Load the exact room and flags. A save is stranded by the update only if it previously had a path to the goal and now has none. Old dead ends belong in a separate count. Also audit a fresh start in each build.
2. Reproduce a failure from an old start with a shortest action prefix. Give a legal old ending. For the new build list a set of states containing the checkpoint, excluding the goal, and closed under **every** enabled action. A failed attempt or a depth limit alone cannot establish this.
3. A repair may touch only flags in the list below. Require the same room, a state reachable from a fresh start in the new build and a route to the destination. Keep every other flag exactly as saved. Prefer the fewest changes. Abstain on a tie or if no such state exists. Never rewrite an unaffected save.
4. Show the route from the repaired state and one route proving the replacement can occur naturally. Rerunning migration on the result must leave it unchanged. These are proposals for review. No save file is modified.

Here a punch only records free passage. Never generalize this fictional repair to paid travel or unlocks.

```json
{"mutable":["punched"]}
```
