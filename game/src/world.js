// Ember Clash — the fight itself: two fighters, physics, moves, projectiles,
// particles, the round timer and best-of-3 rounds. Pure logic: no DOM, no audio
// here, so the screenshot stager can drive it with scripted inputs.
import {
  ARENA, FIGHTER, GRAVITY, GROUND_Y, MAX_HP, MAX_METER,
  ROUND_TIME, SPECIAL_COST, STEP, P1, P2,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_SPECIAL = 16;

const ROUNDS_TO_WIN = 2;

function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: MAX_HP,
    meter: 0,
    state: 'idle',
    stateT: 0,
    attackHit: false,
    roundsWon: 0,
    onGround: true,
  };
}

export function createWorld(rng) {
  const state = {
    rng,
    phase: 'intro', // intro | fight | ko | roundEnd | matchEnd
    phaseT: 0,
    round: 1,
    timer: ROUND_TIME,
    winner: 0, // 1 or 2 once a round/match is decided
    matchWinner: 0,
    koSlow: 0,
    shake: 0,
    p1: makeFighter(P1, 420, 1),
    p2: makeFighter(P2, 860, -1),
    projectiles: [],
    particles: [],
    embers: [],
    banner: 'ROUND 1',
    subBanner: 'First to 2 rounds — FIGHT!',
  };

  function other(f) {
    return f === state.p1 ? state.p2 : state.p1;
  }

  function addSpark(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = state.rng() * Math.PI * 2;
      const v = speed * (0.4 + state.rng() * 0.8);
      state.particles.push({
        kind: 'spark', x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
        life: 0.35 + state.rng() * 0.25, maxLife: 0.6,
        color, size: 3 + state.rng() * 4,
      });
    }
  }

  function addText(x, y, text, color) {
    state.particles.push({
      kind: 'text', x, y, vx: 0, vy: -70,
      life: 0.8, maxLife: 0.8, color, size: 22, text,
    });
  }

  function addDust(x, y, n) {
    for (let i = 0; i < n; i += 1) {
      state.particles.push({
        kind: 'dust', x: x + (state.rng() - 0.5) * 40, y: y - 4,
        vx: (state.rng() - 0.5) * 120, vy: -20 - state.rng() * 50,
        life: 0.4 + state.rng() * 0.3, maxLife: 0.7,
        color: '#cbb59a', size: 4 + state.rng() * 5,
      });
    }
  }

  function startAttack(f, move) {
    f.state = move;
    f.stateT = 0;
    f.attackHit = false;
    f.vx = 0;
  }

  function dealDamage(att, def, move) {
    const blocked = def.state === 'block' && def.onGround && def.facing === -att.facing;
    const dmg = blocked ? 1 : move.damage;
    def.hp = Math.max(0, def.hp - dmg);
    att.meter = Math.min(MAX_METER, att.meter + 9);
    def.meter = Math.min(MAX_METER, def.meter + 4);
    const hitX = def.x - def.facing * 20;
    const hitY = def.y - 88;
    if (blocked) {
      addSpark(hitX, hitY, '#9fd8ff', 8, 220);
      addText(hitX, hitY - 24, 'BLOCK', '#9fd8ff');
      def.vx = -def.facing * 60;
      return EVENT_BLOCK;
    }
    addSpark(hitX, hitY, att.def.accent, 16, 380);
    addText(hitX, hitY - 26, `-${dmg}`, '#ffffff');
    def.state = 'hit';
    def.stateT = 0;
    def.vx = -def.facing * move.knock;
    state.shake = Math.max(state.shake, move.damage >= 10 ? 9 : 5);
    return EVENT_HIT;
  }

  function tryMelee(att, move) {
    const def = other(att);
    if (att.attackHit || def.hp <= 0) return 0;
    const reach = FIGHTER.width / 2 + move.range;
    const gap = Math.abs(def.x - att.x);
    const facingOk = Math.sign(def.x - att.x) === att.facing || gap < 30;
    if (gap <= reach && facingOk && Math.abs(def.y - att.y) < 120) {
      att.attackHit = true;
      return dealDamage(att, def, move);
    }
    return 0;
  }

  function fireSpecial(f) {
    f.meter -= SPECIAL_COST;
    state.projectiles.push({
      owner: f === state.p1 ? 1 : 2,
      x: f.x + f.facing * 50,
      y: f.y - 92,
      vx: f.facing * FIGHTER.special.speed,
      damage: FIGHTER.special.damage,
      color: f.def.accent,
      life: 1.6,
    });
    addSpark(f.x + f.facing * 50, f.y - 92, f.def.accent, 10, 260);
    return EVENT_SPECIAL;
  }

  function endRound(winnerNum) {
    state.winner = winnerNum;
    const winner = winnerNum === 1 ? state.p1 : state.p2;
    const loser = winnerNum === 1 ? state.p2 : state.p1;
    winner.roundsWon += 1;
    loser.state = 'ko';
    loser.stateT = 0;
    loser.vx = -loser.facing * 120;
    state.phase = 'ko';
    state.phaseT = 0;
    state.koSlow = 1;
    state.banner = 'K.O.!';
    state.subBanner = `${winner.def.name} takes Round ${state.round}`;
    addSpark(loser.x, loser.y - 80, '#ffd23f', 30, 520);
    return EVENT_KO;
  }

  function nextPhase() {
    if (state.p1.roundsWon >= ROUNDS_TO_WIN || state.p2.roundsWon >= ROUNDS_TO_WIN) {
      state.matchWinner = state.p1.roundsWon >= ROUNDS_TO_WIN ? 1 : 2;
      state.phase = 'matchEnd';
      state.phaseT = 0;
      const w = state.matchWinner === 1 ? state.p1 : state.p2;
      state.banner = `PLAYER ${state.matchWinner} WINS`;
      state.subBanner = `${w.def.name} ${w.def.title} — Champion of Ember Clash`;
      return;
    }
    state.round += 1;
    state.p1.hp = MAX_HP;
    state.p2.hp = MAX_HP;
    state.p1.meter = 0;
    state.p2.meter = 0;
    state.p1.x = 420;
    state.p2.x = 860;
    state.p1.y = GROUND_Y;
    state.p2.y = GROUND_Y;
    state.p1.vx = 0;
    state.p2.vx = 0;
    state.p1.state = 'idle';
    state.p2.state = 'idle';
    state.projectiles.length = 0;
    state.timer = ROUND_TIME;
    state.winner = 0;
    state.phase = 'intro';
    state.phaseT = 0;
    state.banner = `ROUND ${state.round}`;
    state.subBanner = 'First to 2 rounds — FIGHT!';
  }

  function updateFighter(f, input, dt) {
    let events = 0;
    const foe = other(f);
    f.stateT += dt;
    if (f.hp <= 0 && f.state !== 'ko') {
      f.state = 'ko';
      f.stateT = 0;
    }
    // Face the opponent whenever standing.
    if (f.state === 'idle' || f.state === 'walk' || f.state === 'block') {
      f.facing = foe.x >= f.x ? 1 : -1;
    }
    switch (f.state) {
      case 'idle':
      case 'walk': {
        if (input.block && f.onGround) {
          f.state = 'block';
          f.stateT = 0;
          f.vx = 0;
        } else if (input.punch && f.onGround) startAttack(f, 'punch');
        else if (input.kick && f.onGround) startAttack(f, 'kick');
        else if (input.special && f.onGround && f.meter >= SPECIAL_COST) startAttack(f, 'special');
        else if (input.jump && f.onGround) {
          f.vy = -FIGHTER.jumpSpeed;
          f.onGround = false;
          f.state = 'jump';
          f.stateT = 0;
          addDust(f.x, f.y, 5);
        } else if (input.move !== 0) {
          f.state = 'walk';
          f.vx = input.move * FIGHTER.walkSpeed;
        } else {
          f.state = 'idle';
          f.vx = 0;
        }
        break;
      }
      case 'jump': {
        f.vx = input.move * FIGHTER.walkSpeed * 0.85;
        break;
      }
      case 'block': {
        f.vx = 0;
        if (!input.block || !f.onGround) {
          f.state = 'idle';
          f.stateT = 0;
        }
        break;
      }
      case 'punch':
      case 'kick': {
        const move = FIGHTER[f.state];
        if (f.stateT >= move.startup && f.stateT <= move.startup + move.active) {
          // Melee connects during the active window.
          events |= tryMelee(f, move);
        }
        if (f.stateT >= move.startup + move.active + move.recover) {
          f.state = 'idle';
          f.stateT = 0;
        }
        break;
      }
      case 'special': {
        if (!f.attackHit && f.stateT >= FIGHTER.special.startup) {
          f.attackHit = true;
          events |= fireSpecial(f);
        }
        if (f.stateT >= FIGHTER.special.startup + FIGHTER.special.recover) {
          f.state = 'idle';
          f.stateT = 0;
        }
        break;
      }
      case 'hit': {
        const stun = 0.32;
        if (f.stateT >= stun) {
          f.state = 'idle';
          f.stateT = 0;
        }
        break;
      }
      case 'ko':
      case 'win':
        break;
      default:
        break;
    }

    // Gravity and ground.
    if (!f.onGround) {
      f.vy += GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y;
        f.vy = 0;
        f.onGround = true;
        if (f.state === 'jump') {
          f.state = 'idle';
          f.stateT = 0;
          addDust(f.x, f.y, 6);
        }
      }
    }
    f.x += f.vx * dt;
    // Friction for knockback slides.
    if (f.state === 'hit' || f.state === 'ko') f.vx *= Math.max(0, 1 - 6 * dt);
    f.x = Math.max(ARENA.left, Math.min(ARENA.right, f.x));
    return events;
  }

  function separate() {
    const { p1, p2 } = state;
    const minGap = FIGHTER.width * 0.85;
    const gap = p2.x - p1.x;
    if (Math.abs(gap) < minGap && Math.abs(p1.y - p2.y) < 100) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      p1.x = Math.max(ARENA.left, p1.x - push * dir);
      p2.x = Math.min(ARENA.right, p2.x + push * dir);
    }
  }

  function updateProjectiles(dt) {
    let events = 0;
    for (const pr of state.projectiles) {
      pr.x += pr.vx * dt;
      pr.life -= dt;
      state.particles.push({
        kind: 'spark', x: pr.x, y: pr.y, vx: (state.rng() - 0.5) * 60, vy: (state.rng() - 0.5) * 60,
        life: 0.25, maxLife: 0.25, color: pr.color, size: 4,
      });
      const target = pr.owner === 1 ? state.p2 : state.p1;
      if (pr.life > 0 && target.hp > 0 && Math.abs(pr.x - target.x) < 46 && Math.abs(pr.y - (target.y - 88)) < 90) {
        pr.life = 0;
        events |= dealDamage(pr.owner === 1 ? state.p1 : state.p2, target, FIGHTER.special);
      }
    }
    state.projectiles = state.projectiles.filter((pr) => pr.life > 0 && pr.x > 40 && pr.x < 1240);
    return events;
  }

  function updateParticles(dt) {
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.kind === 'spark' ? 500 * dt : 60 * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    // Ambient embers drifting up over the arena.
    if (state.rng() < 0.25) {
      state.embers.push({
        x: 60 + state.rng() * 1160, y: 700,
        vy: -(18 + state.rng() * 30), vx: (state.rng() - 0.5) * 14,
        life: 6 + state.rng() * 4, size: 2 + state.rng() * 3,
        color: state.rng() < 0.5 ? '#ffb347' : '#ff6b35',
      });
    }
    for (const e of state.embers) {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.life -= dt;
    }
    state.embers = state.embers.filter((e) => e.life > 0 && e.y > -10);
    state.shake = Math.max(0, state.shake - 30 * dt);
  }

  function step(dt, input) {
    let events = 0;
    state.phaseT += dt;
    if (state.phase === 'intro') {
      if (state.phaseT >= 1.4) {
        state.phase = 'fight';
        state.phaseT = 0;
        events |= EVENT_ROUND;
      }
    } else if (state.phase === 'fight') {
      state.timer = Math.max(0, state.timer - dt);
      events |= updateFighter(state.p1, input.p1, dt);
      events |= updateFighter(state.p2, input.p2, dt);
      separate();
      events |= updateProjectiles(dt);
      if (state.p1.hp <= 0 && state.p2.hp > 0) events |= endRound(2);
      else if (state.p2.hp <= 0 && state.p1.hp > 0) events |= endRound(1);
      else if (state.p1.hp <= 0 && state.p2.hp <= 0) events |= endRound(state.p1.hp >= state.p2.hp ? 1 : 2);
      else if (state.timer <= 0) {
        if (state.p1.hp === state.p2.hp) {
          // Draw on time: replay the round.
          state.timer = ROUND_TIME;
          state.banner = 'DRAW';
          state.subBanner = 'Round replayed';
        } else events |= endRound(state.p1.hp > state.p2.hp ? 1 : 2);
      }
    } else if (state.phase === 'ko') {
      events |= updateFighter(state.p1, { move: 0 }, dt);
      events |= updateFighter(state.p2, { move: 0 }, dt);
      events |= updateProjectiles(dt);
      if (state.phaseT >= 2.0) {
        state.phase = 'roundEnd';
        state.phaseT = 0;
      }
    } else if (state.phase === 'roundEnd') {
      if (state.phaseT >= 1.6) nextPhase();
    }
    updateParticles(dt);
    return events;
  }

  function reset() {
    const fresh = createWorld(state.rng);
    Object.assign(state, fresh);
    state.p1.roundsWon = 0;
    state.p2.roundsWon = 0;
  }

  return { state, step, reset, addSpark, addDust };
}

/** Simple autopilot for screenshot staging: approaches, attacks in range, blocks sometimes. */
export function autopilot(f, foe, rng, aggression) {
  const gap = Math.abs(foe.x - f.x);
  const input = { move: 0, jump: false, block: false, punch: false, kick: false, special: false };
  if (f.state === 'hit' || f.state === 'ko') return input;
  if (foe.state === 'punch' || foe.state === 'kick' || foe.state === 'special') {
    if (rng() < 0.3) {
      input.block = true;
      return input;
    }
  }
  if (gap > FIGHTER.kick.range + 20) {
    input.move = foe.x > f.x ? 1 : -1;
    if (rng() < 0.01 * aggression) input.jump = true;
  } else if (gap > FIGHTER.punch.range) {
    input.move = foe.x > f.x ? 1 : -1;
    if (rng() < 0.12 * aggression) input.kick = true;
  } else {
    const r = rng();
    if (r < 0.3 * aggression) input.punch = true;
    else if (r < 0.45 * aggression) input.kick = true;
    else if (f.meter >= SPECIAL_COST && r < 0.6) input.special = true;
    else if (r < 0.7) input.move = foe.x > f.x ? 1 : -1;
  }
  if (f.meter >= SPECIAL_COST && gap > 200 && rng() < 0.06 * aggression) input.special = true;
  return input;
}

export { STEP };
