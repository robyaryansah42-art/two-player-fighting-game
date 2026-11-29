// Ember Clash — shared constants for the two-player fighting game.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const GRAVITY = 2600;
export const GROUND_Y = 620;
export const ARENA = { left: 90, right: 1190 };
export const ROUND_TIME = 60;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;

/** Fighter tuning: speed, jump, and each move's reach, damage and timing. */
export const FIGHTER = {
  width: 64,
  height: 132,
  walkSpeed: 320,
  jumpSpeed: 950,
  punch: { range: 92, damage: 6, startup: 0.06, active: 0.08, recover: 0.14, stun: 0.28, knock: 160 },
  kick: { range: 122, damage: 10, startup: 0.1, active: 0.1, recover: 0.2, stun: 0.38, knock: 260 },
  special: { damage: 14, speed: 620, startup: 0.14, recover: 0.3, stun: 0.4, knock: 200 },
};

export const P1 = {
  name: 'BARA',
  title: 'the Ember Fox',
  body: '#e8491d',
  bodyDark: '#a82e0c',
  trim: '#ffb347',
  accent: '#ff6b35',
  skin: '#f7c08a',
};
export const P2 = {
  name: 'SORA',
  title: 'the Storm Heron',
  body: '#0e9aa7',
  bodyDark: '#075e68',
  trim: '#7fe7f2',
  accent: '#2fd4c4',
  skin: '#d9f4f6',
};

export const BEST_KEY = 'ember-clash-best';
