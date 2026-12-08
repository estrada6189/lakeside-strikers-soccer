// Screenshot scenes behind ?shot=start|play|goal|end. Each plays the real
// rules forward from a fresh world, with an autopilot steering the
// player-controlled striker, so the frame is what a real game looks like
// and the same seed always gives the same frame.
import { FIELD, PITCH, STEP } from './config.js';
import { EVENT_GOAL_AWAY, EVENT_GOAL_HOME, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 45;

function autopilot(state) {
  const c = state.controlled;
  const ball = state.ball;
  const dx = ball.x - c.x, dy = ball.y - c.y;
  const d = Math.hypot(dx, dy) || 1;
  const move = { x: dx / d, y: dy / d, sprint: d > 220 };
  // Chase only when the ball is on our half or close; otherwise hold shape.
  if (ball.x > FIELD.width * 0.62 && d > 320) return { move: { x: 0.3, y: 0, sprint: false }, action: null };
  let action = null;
  const goalDist = Math.hypot(PITCH.x + PITCH.width - ball.x, FIELD.height / 2 - ball.y);
  if (d < 34 && goalDist < 380) action = { shoot: true, aimY: 0 };
  return { move, action };
}

export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'goal' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? 135 : name === 'goal' ? 115 : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    const { move, action } = autopilot(world.state);
    const events = world.step(STEP, move, action);
    if (name === 'goal' && (events & (EVENT_GOAL_HOME | EVENT_GOAL_AWAY))) break;
    if (events & EVENT_OVER) break;
  }
  const over = world.state.over;
  const margin = Math.max(0, world.state.scoreHome - world.state.scoreAway);
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: margin };
}
