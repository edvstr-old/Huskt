# HUSKT

A browser-based, first-person extraction game prototype. It runs locally and has no game server or multiplayer backend.

## Run

Serve this directory over HTTP (ES modules and Web Crypto need a secure browser context):

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000` in a modern browser. Three.js and the display fonts load from public CDNs, so the first run needs an internet connection.

## Accounts and saved games

Create a profile with a username and password, then sign in to return to that profile. Passwords are salted and PBKDF2-hashed; the hash and game save are stored in this browser's local storage. There is no email, server, sync, or cross-device recovery. This is a local-game convenience, not server-grade authentication: someone with access to the browser profile can alter or delete saves.

## Game loop and systems

- The cave has an infinite stash, a raid loadout, an upgradable workbench, a shop, Scrappy's sell offers, quests, and quick-slot settings.
- Pack items from the stash and deploy as a scavenger (20 minutes) or a hostile (10 minutes, once every 7.5 minutes).
- The map layout stays the same. Extraction gates, spawned containers, and their loot vary between raids. Both exits are on one randomly chosen edge; deployment starts by the opposite wall.
- Search chests, barrels, medcrates, toolboxes, duffel bags, military crates, and keyed safes. Standard safes need a Safe Key; rare vault safes need a Vault Key. Search duration depends on the container; loot stays hidden until the timer finishes.
- Fighting hostiles is lethal: hostile bow and crossbow shots can hit for about half an unarmored player's health, and a sword husk can kill an unarmored player in one hit. Armor reduces damage and wears down.
- Bow and crossbow attacks use visible projectiles with a firing cooldown. Thrown explosives arc, bounce, and detonate after a short fuse.
- Extracting takes 10 seconds. Extraction prevents NPC damage while the timer runs. Death or raid timeout loses carried items and unextracted cash; extraction moves carried loot and cash into the stash.
- The Bag of Holding has a 1% military-crate drop chance. Its 27 pockets each open another 27-slot pack; its contents and ownership survive death.
- Workbench levels unlock recipes. A found anvil can be installed to merge duplicate gear durability and upgrades. Keys can open safes or be sold.

In hostile runs, fake survivors fight hostiles, loot containers, and retreat when outnumbered or badly hurt. Hostiles group around buildings, not deployment edges.

The map uses original procedural surface textures and distinct crate, barrel, bag, toolbox, and safe silhouettes. The AI and combat are intentionally lightweight and offline; this is not a production-ready multiplayer or secure account service.

## Controls

- Click the world to capture the mouse; move the mouse to look.
- `WASD` moves, `Shift` sprints, and `1`–`9` select quick slots.
- `F` opens a nearby container or starts/cancels extraction at a gate.
- `E` opens inventory. Left-click attacks with the main hand; right-click uses the selected item or uses/attacks with the offhand.
- `Shift`-click a quick slot to move its item to the offhand. In inventory, use the item actions to equip, stow, or move items.
- Right-click the map or quest quick slot to open it. Close panels with `Escape`.
