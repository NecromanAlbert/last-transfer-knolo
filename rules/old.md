# Last Transfer · service 1.0 · passenger rules

The one-way turnstile at the Arcade accepts a blank ticket. Keep the ticket. The only punch is on the Pier, beyond the gate. The ferry at the Pier requires a punched ticket and takes the passenger to the Beacon. The Garden postcard is optional. A player can save after each action, including just after passing the turnstile.

The list below is complete. The player cannot teleport, reload an earlier checkpoint or use a command outside this list. Every ride and side trip is free. A flag survives every move unless an effect changes it. Loading an existing save does not repeat the preceding action.

```json
{
  "version": "1.0",
  "rooms": ["arcade", "yard", "garden", "pier", "beacon"],
  "flags": ["punched", "postcard"],
  "start": {"at":"arcade", "has":[]},
  "goal": "beacon",
  "actions": [
    {"id":"gate", "from":"arcade", "to":"yard"},
    {"id":"visit", "from":"yard", "to":"garden"},
    {"id":"collect", "from":"garden", "to":"garden", "block":["postcard"], "add":["postcard"]},
    {"id":"leave", "from":"garden", "to":"yard"},
    {"id":"walk", "from":"yard", "to":"pier"},
    {"id":"back", "from":"pier", "to":"yard"},
    {"id":"punch", "from":"pier", "to":"pier", "block":["punched"], "add":["punched"]},
    {"id":"sail", "from":"pier", "to":"beacon", "need":["punched"]}
  ]
}
```
