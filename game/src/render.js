// Ember Clash — canvas renderer: dusk arena, two vector fighters, HUD and banners.
// All art is drawn with canvas paths (no image files), so the game is fully self-contained.
import { ARENA, GROUND_Y, MAX_HP, MAX_METER, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let time = 0;

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, '#1b1035');
    g.addColorStop(0.45, '#4b2358');
    g.addColorStop(0.72, '#b34a2e');
    g.addColorStop(1, '#2a1420');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Low sun.
    const sg = ctx.createRadialGradient(640, 470, 10, 640, 470, 190);
    sg.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
    sg.addColorStop(0.4, 'rgba(255, 150, 80, 0.55)');
    sg.addColorStop(1, 'rgba(255, 120, 60, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(380, 210, 520, 520);
    ctx.fillStyle = '#ffd682';
    ctx.beginPath();
    ctx.arc(640, 470, 62, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 170, 140, 0.16)';
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 317 + time * 12) % 1500) - 110;
      const cy = 90 + i * 52;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 120, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 70, cy + 8, 90, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mountain silhouettes.
    ctx.fillStyle = '#2c1633';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(180, 380);
    ctx.lineTo(360, 520);
    ctx.lineTo(540, 360);
    ctx.lineTo(760, 540);
    ctx.lineTo(950, 390);
    ctx.lineTo(1120, 530);
    ctx.lineTo(1280, 420);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1e0f26';
    ctx.beginPath();
    ctx.moveTo(0, 600);
    ctx.lineTo(220, 470);
    ctx.lineTo(430, 580);
    ctx.lineTo(660, 460);
    ctx.lineTo(900, 590);
    ctx.lineTo(1100, 480);
    ctx.lineTo(1280, 580);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
  }

  function drawTorch(x) {
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(x - 4, GROUND_Y - 96, 8, 96);
    ctx.fillStyle = '#54402a';
    ctx.fillRect(x - 10, GROUND_Y - 104, 20, 12);
    const fl = 26 + Math.sin(time * 9 + x) * 6;
    const fg = ctx.createRadialGradient(x, GROUND_Y - 122, 2, x, GROUND_Y - 122, 34);
    fg.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    fg.addColorStop(0.5, 'rgba(255, 130, 40, 0.6)');
    fg.addColorStop(1, 'rgba(255, 90, 20, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y - 122, 20, fl, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFloor() {
    // Stone platform.
    const g = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW.height);
    g.addColorStop(0, '#6b5a49');
    g.addColorStop(0.12, '#4a3d31');
    g.addColorStop(1, '#241a14');
    ctx.fillStyle = g;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i += 1) {
      const x = i * 160;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.lineTo(x - 40, VIEW.height);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + 34);
    ctx.lineTo(VIEW.width, GROUND_Y + 34);
    ctx.stroke();
    ctx.fillStyle = '#ffd682';
    ctx.fillRect(0, GROUND_Y - 4, VIEW.width, 4);
    drawTorch(70);
    drawTorch(1210);
  }

  function drawEmbers(state) {
    for (const e of state.embers) {
      ctx.globalAlpha = Math.max(0, Math.min(1, e.life / 3));
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** One fighter, drawn in local space facing +x. Poses follow state and stateT. */
  function drawFighter(f) {
    const d = f.def;
    const isBara = d.name === 'BARA';
    const t = f.stateT;
    ctx.save();
    ctx.translate(f.x, f.y);
    // Ground shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 52, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    if (f.state === 'ko') {
      ctx.rotate(f.facing * Math.PI * 0.48);
      ctx.translate(0, -14);
    } else {
      ctx.scale(f.facing, 1);
    }
    const airborne = !f.onGround;
    const walkCycle = f.state === 'walk' ? Math.sin(time * 14) : 0;
    const bob = f.state === 'walk' ? Math.abs(Math.sin(time * 14)) * 3 : Math.sin(time * 3 + f.x) * 1.5;
    const lean = f.state === 'walk' ? 0.08 : f.state === 'hit' ? -0.22 : f.state === 'block' ? -0.06 : 0;
    ctx.rotate(lean);
    ctx.translate(0, -bob - (airborne ? 0 : 0));

    // Tail / wing behind the body.
    if (isBara) {
      ctx.fillStyle = d.accent;
      ctx.beginPath();
      ctx.moveTo(-22, -58);
      ctx.quadraticCurveTo(-72, -70 + Math.sin(time * 5) * 6, -66, -26);
      ctx.quadraticCurveTo(-52, -44, -24, -34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe9c9';
      ctx.beginPath();
      ctx.moveTo(-62, -30);
      ctx.quadraticCurveTo(-72, -44, -58, -52);
      ctx.quadraticCurveTo(-52, -38, -48, -30);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = d.bodyDark;
      ctx.beginPath();
      ctx.moveTo(-18, -70);
      ctx.quadraticCurveTo(-64, -96 - Math.sin(time * 4) * 8, -58, -52);
      ctx.quadraticCurveTo(-40, -66, -20, -46);
      ctx.closePath();
      ctx.fill();
    }

    // Legs.
    const legSwing = f.state === 'walk' ? walkCycle * 18 : 0;
    ctx.strokeStyle = d.bodyDark;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    if (f.state === 'kick') {
      const ext = Math.min(1, t / 0.1) * (t < 0.2 ? 1 : Math.max(0, 1 - (t - 0.2) / 0.2));
      ctx.beginPath();
      ctx.moveTo(-6, -62);
      ctx.lineTo(-14, -6);
      ctx.moveTo(6, -62);
      ctx.lineTo(6 + 58 * ext, -52 - 26 * ext);
      ctx.stroke();
    } else if (airborne) {
      ctx.beginPath();
      ctx.moveTo(-6, -62);
      ctx.lineTo(-18, -22);
      ctx.moveTo(6, -62);
      ctx.lineTo(16, -30);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-6, -62);
      ctx.lineTo(-10 + legSwing, -4);
      ctx.moveTo(6, -62);
      ctx.lineTo(12 - legSwing, -4);
      ctx.stroke();
    }

    // Body.
    ctx.fillStyle = d.body;
    ctx.beginPath();
    ctx.moveTo(-26, -58);
    ctx.quadraticCurveTo(-30, -108, 0, -110);
    ctx.quadraticCurveTo(30, -108, 26, -58);
    ctx.quadraticCurveTo(0, -48, -26, -58);
    ctx.closePath();
    ctx.fill();
    // Belly / chest plate.
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.ellipse(8, -78, 14, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Belt.
    ctx.fillStyle = d.trim;
    ctx.fillRect(-27, -64, 54, 7);
    ctx.fillStyle = '#7a4a12';
    ctx.fillRect(-4, -64, 10, 7);

    // Arms.
    ctx.strokeStyle = d.body;
    ctx.lineWidth = 11;
    if (f.state === 'punch') {
      const ext = Math.min(1, t / 0.06) * (t < 0.14 ? 1 : Math.max(0, 1 - (t - 0.14) / 0.14));
      ctx.beginPath();
      ctx.moveTo(10, -96);
      ctx.lineTo(10 + 52 * ext, -96 - 4 * ext);
      ctx.moveTo(-8, -92);
      ctx.lineTo(-20, -70);
      ctx.stroke();
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(12 + 52 * ext, -97 - 4 * ext, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.state === 'special') {
      const glow = 0.6 + Math.sin(time * 20) * 0.25;
      const gg = ctx.createRadialGradient(52, -92, 2, 52, -92, 30);
      gg.addColorStop(0, d.trim);
      gg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = glow;
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(52, -92, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(10, -96);
      ctx.lineTo(44, -92);
      ctx.moveTo(-8, -92);
      ctx.lineTo(34, -84);
      ctx.stroke();
    } else if (f.state === 'block') {
      ctx.beginPath();
      ctx.moveTo(8, -98);
      ctx.lineTo(30, -84);
      ctx.moveTo(-6, -98);
      ctx.lineTo(26, -70);
      ctx.stroke();
      ctx.strokeStyle = d.trim;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(34, -100);
      ctx.lineTo(34, -62);
      ctx.stroke();
    } else if (f.state === 'hit') {
      ctx.beginPath();
      ctx.moveTo(10, -96);
      ctx.lineTo(-16, -108);
      ctx.moveTo(-8, -92);
      ctx.lineTo(-26, -70);
      ctx.stroke();
    } else {
      const swing = f.state === 'walk' ? -walkCycle * 10 : Math.sin(time * 3) * 3;
      ctx.beginPath();
      ctx.moveTo(10, -96);
      ctx.lineTo(24 + swing, -66);
      ctx.moveTo(-8, -92);
      ctx.lineTo(-22 - swing, -66);
      ctx.stroke();
    }

    // Head.
    const hy = -128;
    if (isBara) {
      // Fox ears.
      ctx.fillStyle = d.body;
      ctx.beginPath();
      ctx.moveTo(-16, hy + 6);
      ctx.lineTo(-22, hy - 22);
      ctx.lineTo(-4, hy - 8);
      ctx.closePath();
      ctx.moveTo(10, hy - 6);
      ctx.lineTo(20, hy - 26);
      ctx.lineTo(26, hy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = d.trim;
      ctx.beginPath();
      ctx.moveTo(-16, hy - 2);
      ctx.lineTo(-19, hy - 14);
      ctx.lineTo(-9, hy - 7);
      ctx.closePath();
      ctx.fill();
      // Headband.
      ctx.fillStyle = d.trim;
      ctx.fillRect(-20, hy - 8, 40, 6);
    } else {
      // Heron crest + beak.
      ctx.fillStyle = d.trim;
      ctx.beginPath();
      ctx.moveTo(-6, hy - 4);
      ctx.quadraticCurveTo(-26, hy - 34, -34, hy - 30);
      ctx.quadraticCurveTo(-20, hy - 16, -10, hy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(14, hy + 2);
      ctx.lineTo(38, hy + 8);
      ctx.lineTo(14, hy + 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(0, hy, 21, 0, Math.PI * 2);
    ctx.fill();
    // Eyes: determined when hit, closed when KO.
    if (f.state === 'hit') {
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, hy - 6);
      ctx.lineTo(14, hy + 2);
      ctx.moveTo(14, hy - 6);
      ctx.lineTo(6, hy + 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1d1d1d';
      ctx.beginPath();
      ctx.arc(10, hy - 2, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(11, hy - 3.4, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawProjectile(pr) {
    const g = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, 26);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, pr.color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'text') {
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.font = 'bold 24px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a + 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function bar(x, y, w, h, frac, color, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 5);
    ctx.fill();
    ctx.fillStyle = '#3a0d0d';
    rr(ctx, x, y, w, h, 3);
    ctx.fill();
    const fw = Math.max(0, w * frac);
    ctx.fillStyle = color;
    if (flip) {
      rr(ctx, x + w - fw, y, fw, h, 3);
      ctx.fill();
    } else {
      rr(ctx, x, y, fw, h, 3);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(ctx, x, y, w, h / 2.2, 3);
    ctx.fill();
  }

  function drawHud(state) {
    const { p1, p2 } = state;
    // Names + health.
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 4;
    ctx.fillText('P1  BARA', 40, 44);
    ctx.textAlign = 'right';
    ctx.fillText('SORA  P2', 1240, 44);
    ctx.shadowBlur = 0;
    const hpColor = (hp) => (hp > 50 ? '#37d67a' : hp > 25 ? '#ffc93c' : '#ff4d4d');
    bar(40, 54, 500, 26, p1.hp / MAX_HP, hpColor(p1.hp), false);
    bar(740, 54, 500, 26, p2.hp / MAX_HP, hpColor(p2.hp), true);
    // Meter bars.
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd682';
    ctx.fillText('METER', 40, 102);
    bar(40, 106, 300, 10, p1.meter / MAX_METER, p1.def.accent, false);
    ctx.textAlign = 'right';
    ctx.fillText('METER', 1240, 102);
    bar(940, 106, 300, 10, p2.meter / MAX_METER, p2.def.accent, true);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(60 + i * 26, 136, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(1220 - i * 26, 136, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Timer.
    ctx.fillStyle = '#1d1d2e';
    ctx.beginPath();
    ctx.arc(640, 68, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd682';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.ceil(state.timer)), 640, 80);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#ffd682';
    ctx.fillText(`ROUND ${state.round}`, 640, 122);
  }

  function banner(text, sub, big) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 250, VIEW.width, big ? 150 : 120);
    ctx.fillStyle = '#ffd23f';
    ctx.font = `bold ${big ? 84 : 64}px system-ui, sans-serif`;
    ctx.shadowColor = 'rgba(255, 90, 20, 0.8)';
    ctx.shadowBlur = 26;
    ctx.fillText(text, 640, big ? 340 : 322);
    ctx.shadowBlur = 0;
    if (sub) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText(sub, 640, big ? 386 : 366);
    }
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(10, 6, 20, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 96px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(255, 90, 20, 0.9)';
    ctx.shadowBlur = 30;
    ctx.fillText('EMBER CLASH', 640, 190);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('BARA the Ember Fox  vs  SORA the Storm Heron', 640, 240);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('Best of 3 rounds — first to 2 round wins takes the match', 640, 282);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('P1:  A / D move · W jump · S block · F punch · G kick · H fireball', 640, 560);
    ctx.fillText('P2:  ← / → move · ↑ jump · ↓ block · , punch · . kick · / wind slash', 640, 596);
    const pulse = 0.65 + Math.sin(time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO FIGHT', 640, 660);
    ctx.globalAlpha = 1;
  }

  function drawOver(state) {
    ctx.fillStyle = 'rgba(10, 6, 20, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const w = state.matchWinner === 1 ? state.p1 : state.p2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 80px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(255, 90, 20, 0.9)';
    ctx.shadowBlur = 28;
    ctx.fillText(`PLAYER ${state.matchWinner} WINS`, 640, 300);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`${w.def.name} ${w.def.title}`, 640, 356);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(`Rounds ${state.p1.roundsWon} – ${state.p2.roundsWon}  ·  Press SPACE for a rematch`, 640, 404);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 6, 20, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    banner('PAUSED', 'Press P or Esc to continue', false);
  }

  function draw(state, screen) {
    time += 1 / 60;
    ctx.save();
    if (state.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawSky();
    drawFloor();
    drawEmbers(state);
    drawFighter(state.p1);
    drawFighter(state.p2);
    for (const pr of state.projectiles) drawProjectile(pr);
    drawParticles(state);
    if (screen !== SCREEN_TITLE) drawHud(state);
    if (screen === SCREEN_TITLE) drawTitle(state);
    else if (screen === SCREEN_OVER) drawOver(state);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (state.phase === 'intro') banner(state.banner, 'FIGHT!', false);
    else if (state.phase === 'ko') banner(state.banner, state.subBanner, true);
    else if (state.phase === 'roundEnd') banner(state.banner, state.subBanner, false);
    ctx.restore();
  }

  return { draw };
}
