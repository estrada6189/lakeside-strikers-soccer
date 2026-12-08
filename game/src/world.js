// Lakeside Strikers rules: 5-a-side, player-controlled striker for the
// Emerald Gulls vs the AI Crimson Foxes. No drawing, no browser in here:
// step() advances one fixed step and returns event flags, so the caller
// can react (sound, announcements) without the world knowing about screens.
import { BALL, FIELD, GOAL, MATCH_SECONDS, PITCH, PLAYER, STEP } from './config.js';

export const EVENT_GOAL_HOME = 1;
export const EVENT_GOAL_AWAY = 2;
export const EVENT_KICK = 4;
export const EVENT_OVER = 8;
export const EVENT_WHISTLE = 16;

const GOAL_Y0 = FIELD.height / 2 - GOAL.height / 2;
const GOAL_Y1 = FIELD.height / 2 + GOAL.height / 2;

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

// Formation anchors, as fractions of the pitch (x: 0 = own goal, 1 = enemy goal).
const HOME_ANCHORS = [
  { x: 0.06, y: 0.5, role: 'gk' },
  { x: 0.30, y: 0.22, role: 'df' },
  { x: 0.30, y: 0.78, role: 'df' },
  { x: 0.58, y: 0.38, role: 'fw' },
  { x: 0.58, y: 0.62, role: 'st' }, // player-controlled striker
];
const AWAY_ANCHORS = [
  { x: 0.94, y: 0.5, role: 'gk' },
  { x: 0.70, y: 0.22, role: 'df' },
  { x: 0.70, y: 0.78, role: 'df' },
  { x: 0.42, y: 0.38, role: 'fw' },
  { x: 0.42, y: 0.62, role: 'st' },
];
const NUMBERS = [1, 2, 4, 7, 9];

function makeTeam(side, anchors, isHome) {
  return anchors.map((a, i) => ({
    side, role: a.role, number: NUMBERS[i], anchor: a,
    x: 0, y: 0, vx: 0, vy: 0, controlled: false,
    kickCooldown: 0, home: isHome,
  }));
}

export function createWorld(random) {
  const home = makeTeam('home', HOME_ANCHORS, true);
  const away = makeTeam('away', AWAY_ANCHORS, false);
  const players = [...home, ...away];
  const controlled = home[4];
  controlled.controlled = true;
  const ball = { x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0, lastTouch: null };
  const state = {
    players, home, away, controlled, ball,
    scoreHome: 0, scoreAway: 0, timeLeft: MATCH_SECONDS, elapsed: 0,
    over: false, goalFlash: 0, lastGoal: null, kickoff: 'home', resetTimer: 0,
  };

  function placeForKickoff(kickoffSide) {
    for (const p of players) {
      const px = PITCH.x + p.anchor.x * PITCH.width;
      const py = PITCH.y + p.anchor.y * PITCH.height;
      // Strikers start just behind the centre spot on their own half.
      p.x = p.role === 'st' ? FIELD.width / 2 + (p.home ? -40 : 40) : px;
      p.y = p.role === 'st' ? FIELD.height / 2 + (p.home ? 26 : -26) : py;
      p.vx = 0; p.vy = 0; p.kickCooldown = 0;
    }
    ball.x = FIELD.width / 2; ball.y = FIELD.height / 2;
    ball.vx = kickoffSide === 'home' ? 60 : -60; ball.vy = 0;
    ball.lastTouch = null;
    state.resetTimer = 0;
  }

  function reset() {
    state.scoreHome = 0; state.scoreAway = 0;
    state.timeLeft = MATCH_SECONDS; state.elapsed = 0;
    state.over = false; state.goalFlash = 0; state.lastGoal = null;
    state.kickoff = 'home';
    placeForKickoff('home');
  }

  function kickBall(p, power, tx, ty) {
    const dx = tx - ball.x, dy = ty - ball.y;
    const len = Math.hypot(dx, dy) || 1;
    ball.vx = (dx / len) * power;
    ball.vy = (dy / len) * power;
    ball.lastTouch = p.side;
    p.kickCooldown = PLAYER.kickCooldown;
    return EVENT_KICK;
  }

  function aiMove(p, dt) {
    // Goalkeeper: hold the line, track the ball vertically, rush out if close.
    let tx, ty, speed = 320;
    if (p.role === 'gk') {
      const goalX = p.home ? PITCH.x + 14 : PITCH.x + PITCH.width - 14;
      tx = goalX + (p.home ? 18 : -18);
      ty = clamp(ball.y, PITCH.y + 60, PITCH.y + PITCH.height - 60);
      // Stay on the line: rushing out after a save leaves an empty net.
      // Only step out a little when the ball is right on top of the keeper.
      const d = dist(p.x, p.y, ball.x, ball.y);
      if (d < 70) { tx = clamp(ball.x, goalX - 55, goalX + 55); ty = ball.y; speed = 300; }
      tx = clamp(tx, goalX - 55, goalX + 55);
    } else {
      const homeX = PITCH.x + p.anchor.x * PITCH.width;
      const homeY = PITCH.y + p.anchor.y * PITCH.height;
      // Chase the ball only if this player is the closest on their team.
      const team = p.home ? home : away;
      let closest = team[0];
      for (const q of team) if (dist(q.x, q.y, ball.x, ball.y) < dist(closest.x, closest.y, ball.x, ball.y)) closest = q;
      const attacking = p.home ? ball.x > FIELD.width / 2 - 120 : ball.x < FIELD.width / 2 + 120;
      if (closest === p || (attacking && p.role === 'fw')) { tx = ball.x; ty = ball.y; speed = 250; }
      else {
        // Shift the formation toward the ball a little, so the team moves as a unit.
        const shift = (ball.x - FIELD.width / 2) * 0.18;
        tx = clamp(homeX + shift, PITCH.x + 20, PITCH.x + PITCH.width - 20);
        ty = clamp(homeY + (ball.y - FIELD.height / 2) * 0.12, PITCH.y + 20, PITCH.y + PITCH.height - 20);
      }
    }
    const dx = tx - p.x, dy = ty - p.y, len = Math.hypot(dx, dy);
    if (len > 6) { p.vx = (dx / len) * speed; p.vy = (dy / len) * speed; }
    else { p.vx = 0; p.vy = 0; }
    p.x = clamp(p.x + p.vx * dt, PITCH.x - 10, PITCH.x + PITCH.width + 10);
    p.y = clamp(p.y + p.vy * dt, PITCH.y - 10, PITCH.y + PITCH.height + 10);
    if (p.kickCooldown > 0) p.kickCooldown -= dt;
    // AI shoots when close to the enemy goal with the ball at its feet.
    const dBall = dist(p.x, p.y, ball.x, ball.y);
    if (dBall < PLAYER.radius + BALL.radius + 4 && p.kickCooldown <= 0) {
      const goalX = p.home ? PITCH.x + PITCH.width : PITCH.x;
      const goalY = FIELD.height / 2 + (random() - 0.5) * 70;
      const toGoal = dist(p.x, p.y, goalX, goalY);
      if (toGoal < 420) return kickBall(p, PLAYER.shootPower * 0.9, goalX, goalY);
      return kickBall(p, PLAYER.kickPower, goalX, goalY);
    }
    return 0;
  }

  function step(dt, move, action) {
    // move: {x, y} unit vector for the controlled player. action: {shoot, passX, passY} or null.
    let events = 0;
    if (state.over) return 0;
    state.elapsed += dt;
    state.timeLeft = Math.max(0, MATCH_SECONDS - state.elapsed);
    if (state.goalFlash > 0) state.goalFlash -= dt;
    if (state.timeLeft <= 0) { state.over = true; return EVENT_OVER | EVENT_WHISTLE; }
    if (state.resetTimer > 0) {
      state.resetTimer -= dt;
      if (state.resetTimer <= 0) placeForKickoff(state.kickoff);
      return 0;
    }

    // Controlled player.
    const c = controlled;
    const spd = move.sprint ? PLAYER.sprint : PLAYER.speed;
    c.vx = move.x * spd; c.vy = move.y * spd;
    c.x = clamp(c.x + c.vx * dt, PITCH.x - 10, PITCH.x + PITCH.width + 10);
    c.y = clamp(c.y + c.vy * dt, PITCH.y - 10, PITCH.y + PITCH.height + 10);
    if (c.kickCooldown > 0) c.kickCooldown -= dt;

    // AI for everyone else.
    for (const p of players) if (!p.controlled) events |= aiMove(p, dt);

    // Player ball contact: dribble push, plus shoot / pass on action.
    const dBall = dist(c.x, c.y, ball.x, ball.y);
    if (dBall < PLAYER.radius + BALL.radius + 3) {
      if (action && action.shoot && c.kickCooldown <= 0) {
        events |= kickBall(c, PLAYER.shootPower, PITCH.x + PITCH.width, FIELD.height / 2 + (action.aimY ?? 0));
      } else if (action && action.pass && c.kickCooldown <= 0) {
        events |= kickBall(c, PLAYER.kickPower, action.passX, action.passY);
      } else {
        // Dribble: the ball stays at the player's feet, moving with them.
        const dx = ball.x - c.x, dy = ball.y - c.y, len = Math.hypot(dx, dy) || 1;
        ball.vx = c.vx * 1.05 + (dx / len) * 120;
        ball.vy = c.vy * 1.05 + (dy / len) * 120;
      }
    }

    // Ball physics.
    const damp = Math.exp(-BALL.friction * dt);
    ball.vx *= damp; ball.vy *= damp;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > BALL.maxSpeed) { ball.vx *= BALL.maxSpeed / speed; ball.vy *= BALL.maxSpeed / speed; }
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;

    // Every player is a body the ball can bounce off — this is what lets a
    // goalkeeper save and a defender block a shot. A ball moving away from
    // a player (just kicked, or being dribbled) is left alone.
    for (const p of players) {
      const dx = ball.x - p.x, dy = ball.y - p.y;
      const d = Math.hypot(dx, dy);
      const minD = PLAYER.radius + BALL.radius;
      if (d >= minD || d === 0) continue;
      const nx = dx / d, ny = dy / d;
      ball.x = p.x + nx * minD; ball.y = p.y + ny * minD;
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx = (ball.vx - 1.6 * vn * nx) * 0.55;
        ball.vy = (ball.vy - 1.6 * vn * ny) * 0.55;
        ball.lastTouch = p.side;
      }
    }

    // Top / bottom walls bounce.
    if (ball.y < PITCH.y + BALL.radius) { ball.y = PITCH.y + BALL.radius; ball.vy = Math.abs(ball.vy) * 0.7; }
    if (ball.y > PITCH.y + PITCH.height - BALL.radius) { ball.y = PITCH.y + PITCH.height - BALL.radius; ball.vy = -Math.abs(ball.vy) * 0.7; }

    // Goals: ball crosses the goal line inside the mouth.
    const inMouth = ball.y > GOAL_Y0 && ball.y < GOAL_Y1;
    if (ball.x < PITCH.x - GOAL.width && inMouth) {
      state.scoreAway += 1; state.lastGoal = 'away'; state.goalFlash = 1.6; state.kickoff = 'home'; state.resetTimer = 1.6;
      return EVENT_GOAL_AWAY;
    }
    if (ball.x > PITCH.x + PITCH.width + GOAL.width && inMouth) {
      state.scoreHome += 1; state.lastGoal = 'home'; state.goalFlash = 1.6; state.kickoff = 'away'; state.resetTimer = 1.6;
      return EVENT_GOAL_HOME;
    }
    // Side walls bounce outside the mouth.
    if (ball.x < PITCH.x + BALL.radius && !inMouth) { ball.x = PITCH.x + BALL.radius; ball.vx = Math.abs(ball.vx) * 0.7; }
    if (ball.x > PITCH.x + PITCH.width - BALL.radius && !inMouth) { ball.x = PITCH.x + PITCH.width - BALL.radius; ball.vx = -Math.abs(ball.vx) * 0.7; }
    // Keep the ball from getting stuck behind a goal.
    if (ball.x < PITCH.x - GOAL.width) { ball.x = PITCH.x - GOAL.width; ball.vx = Math.abs(ball.vx); }
    if (ball.x > PITCH.x + PITCH.width + GOAL.width) { ball.x = PITCH.x + PITCH.width + GOAL.width; ball.vx = -Math.abs(ball.vx); }
    return events;
  }

  reset();
  return { state, reset, step };
}
export { STEP };
