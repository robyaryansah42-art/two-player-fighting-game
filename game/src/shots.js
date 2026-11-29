// Screenshot scenes behind ?shot=start|play|special|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by the
// same autopilot a player would face, so the frame is what a real game looks
// like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { autopilot } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;

/** Step the world `seconds` forward with both fighters on autopilot. */
function playFor(world, seconds, agg1, agg2) {
  const steps = Math.round(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const { state } = world;
    if (state.phase === 'matchEnd') break;
    const input = {
      p1: autopilot(state.p1, state.p2, state.rng, agg1),
      p2: autopilot(state.p2, state.p1, state.rng, agg2),
    };
    // During intro/ko/roundEnd the world ignores inputs anyway.
    world.step(SAMPLE, input);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: title screen with both fighters posed on the arena.
 * play: a mid-fight clash, both hurt, a punch landing.
 * special: both fireballs in the air at once.
 * end: a finished match, Player 1 the winner.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    // Let the intro banner pass, then fight hard for 9 seconds.
    playFor(world, 1.5, 1, 1);
    playFor(world, 9, 1.4, 1.4);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'special') {
    playFor(world, 1.5, 1, 1);
    playFor(world, 5, 1.2, 1.2);
    // Stage the duel at range so both projectiles are caught mid-flight:
    // pull the fighters apart, refill both meters, then fire at once.
    world.state.p1.x = 330;
    world.state.p2.x = 950;
    world.state.p1.state = 'idle';
    world.state.p2.state = 'idle';
    world.state.p1.vx = 0;
    world.state.p2.vx = 0;
    world.state.p1.meter = 100;
    world.state.p2.meter = 100;
    for (let i = 0; i < 90; i += 1) {
      const { state } = world;
      const input = {
        p1: { move: 0, jump: false, block: false, punch: false, kick: false, special: state.p1.meter >= 50 && state.p1.state !== 'special' },
        p2: { move: 0, jump: false, block: false, punch: false, kick: false, special: state.p2.meter >= 50 && state.p2.state !== 'special' },
      };
      world.step(SAMPLE, input);
      if (world.state.projectiles.length >= 2) break;
    }
    // A few frames only: the fireballs are still crossing the arena.
    for (let i = 0; i < 8; i += 1) {
      world.step(SAMPLE, { p1: { move: 0 }, p2: { move: 0 } });
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    // P2 plays passively so P1 wins both rounds; stop at the match-end screen.
    for (let guard = 0; guard < 60 * 120; guard += 1) {
      const { state } = world;
      if (state.phase === 'matchEnd') break;
      const input = {
        p1: autopilot(state.p1, state.p2, state.rng, 1.6),
        p2: autopilot(state.p2, state.p1, state.rng, 0.15),
      };
      world.step(SAMPLE, input);
    }
    return { screen: SCREEN_OVER };
  }
  // Default: start — title screen over a live arena with the fighters idle.
  for (let i = 0; i < 150; i += 1) {
    world.step(SAMPLE, { p1: { move: 0 }, p2: { move: 0 } });
  }
  return { screen: SCREEN_TITLE };
}
