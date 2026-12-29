# Last Transfer · service 1.1 · passenger rules

The only punch has moved to the Arcade. Its one-way turnstile now opens only for a punched ticket. There is no return gate from the Yard. The ferry at the Pier requires a punched ticket and takes the passenger to the Beacon. The Garden postcard is optional. A player can save after each action, including just after passing the turnstile.

The list below is complete. The player cannot teleport, reload an earlier checkpoint or use a command outside this list. Every ride and side trip is free. A flag survives every move unless an effect changes it. Loading an existing save does not repeat the preceding action.

```json
{
  "version": "1.1",
  "rooms": ["arcade", "yard", "garden", "pier", "beacon"],
  "flags": ["punched", "postcard"],
  "start": {"at":"arcade", "has":[]},
  "goal": "beacon",
  "actions": [
    {"id":"gate", "from":"arcade", "to":"yard", "need":["punched"]},
    {"id":"visit", "from":"yard", "to":"garden"},
    {"id":"collect", "from":"garden", "to":"garden", "block":["postcard"], "add":["postcard"]},
    {"id":"leave", "from":"garden", "to":"yard"},
    {"id":"walk", "from":"yard", "to":"pier"},
    {"id":"back", "from":"pier", "to":"yard"},
    {"id":"punch", "from":"arcade", "to":"arcade", "block":["punched"], "add":["punched"]},
    {"id":"sail", "from":"pier", "to":"beacon", "need":["punched"]}
  ]
}
```
