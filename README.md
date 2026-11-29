# Ember Clash — Bara vs Sora

A complete, original two-player fighting game for the make.fun bounty
**best-two-player-fighting-game-20261129-1200**. It plays offline in a desktop
browser from static files, with no network request.

## The game

**BARA the Ember Fox** (Player 1, crimson) versus **SORA the Storm Heron**
(Player 2, teal) on a stone arena at dusk, under a low sun, with torches and
drifting embers. Best of 3 rounds; first to 2 round wins takes the match.

- **Health bars, meter bars, round pips and a 60-second round timer.**
- **Moves with different ranges:** punch (fast, short), kick (slower, longer),
  special projectile (fireball / wind slash, costs 50 meter), block (cuts damage
  to a chip), jump.
- **A round ends with a winner:** K.O. banner, then the next round, then a
  `PLAYER 1 WINS` / `PLAYER 2 WINS` match screen with a rematch.
- **Effects:** hit sparks, damage numbers, screen shake, dust, projectiles with
  trails, and synthesised WebAudio sound (punch, kick, block, special, K.O.) —
  generated at play time, so the game ships no sound files.

## Controls

| | Move | Jump | Block | Punch | Kick | Special |
|---|---|---|---|---|---|---|
| **Player 1** | A / D | W | S | F | G | H |
| **Player 2** | ← / → | ↑ | ↓ | , | . | / |

Space / Enter / click starts and rematches; P or Esc pauses.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Build the submission output

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# out/ holds game/, screenshots/ and dossier.json
```

## Screenshots

Real renders of the game's own code, staged with `?shot=` (`shots.json`):

1. `1-start.jpg` — title screen
2. `2-fight.jpg` — mid-fight, both fighters hurt
3. `3-special.jpg` — both special projectiles crossing the arena
4. `4-win.jpg` — Player 1 wins the match

## Files

- `game/` — the playable game (`index.html` + `src/*.js`, no libraries)
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun's game library, copied unchanged from the kit
- `screenshots/` — the 4 JPEG screenshots above
- `.makefun/owner.json` — the owner's Solana wallet
