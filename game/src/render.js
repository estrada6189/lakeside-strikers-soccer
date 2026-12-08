// Drawing only: world state + screen in, pixels out. Logical 1280x720,
// scaled to fit the window and centred.
import { BALL, FIELD, FONT, GOAL, PALETTE, PITCH, PLAYER, TEAMS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 32, bottom: 76 };
const GOAL_Y0 = FIELD.height / 2 - GOAL.height / 2;

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }
  const fonts = new Map();
  function text(v, x, y, size, color, align = 'left', weight = '') {
    const key = size + weight;
    if (!fonts.has(key)) fonts.set(key, `${weight ? weight + ' ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color; context.textAlign = align; context.fillText(v, x, y);
  }
  function toWorld(px, py) {
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }
  function drawPitch() {
    // Mown stripes.
    for (let i = 0; i < 8; i += 1) {
      context.fillStyle = i % 2 ? PALETTE.pitchA : PALETTE.pitchB;
      context.fillRect(PITCH.x + (i * PITCH.width) / 8, PITCH.y, PITCH.width / 8, PITCH.height);
    }
    context.strokeStyle = PALETTE.line; context.lineWidth = 3;
    context.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
    context.beginPath(); context.moveTo(FIELD.width / 2, PITCH.y); context.lineTo(FIELD.width / 2, PITCH.y + PITCH.height); context.stroke();
    context.beginPath(); context.arc(FIELD.width / 2, FIELD.height / 2, 78, 0, Math.PI * 2); context.stroke();
    context.beginPath(); context.arc(FIELD.width / 2, FIELD.height / 2, 5, 0, Math.PI * 2); context.fillStyle = PALETTE.line; context.fill();
    // Penalty boxes.
    context.strokeRect(PITCH.x, FIELD.height / 2 - 110, 150, 220);
    context.strokeRect(PITCH.x + PITCH.width - 150, FIELD.height / 2 - 110, 150, 220);
    context.strokeRect(PITCH.x, FIELD.height / 2 - 52, 52, 104);
    context.strokeRect(PITCH.x + PITCH.width - 52, FIELD.height / 2 - 52, 52, 104);
    // Goals (drawn as netted boxes outside the pitch).
    for (const side of [0, 1]) {
      const gx = side === 0 ? PITCH.x - GOAL.width : PITCH.x + PITCH.width;
      context.fillStyle = 'rgba(255,255,255,0.16)';
      context.fillRect(gx, GOAL_Y0, GOAL.width, GOAL.height);
      context.strokeStyle = PALETTE.line; context.lineWidth = 4;
      context.strokeRect(gx, GOAL_Y0, GOAL.width, GOAL.height);
      context.lineWidth = 1; context.strokeStyle = 'rgba(255,255,255,0.45)';
      for (let i = 1; i < 4; i += 1) { context.beginPath(); context.moveTo(gx, GOAL_Y0 + (i * GOAL.height) / 4); context.lineTo(gx + GOAL.width, GOAL_Y0 + (i * GOAL.height) / 4); context.stroke(); }
    }
  }
  function drawPlayer(p) {
    const team = p.home ? TEAMS.home : TEAMS.away;
    context.beginPath(); context.arc(p.x, p.y + 3, PLAYER.radius, 0, Math.PI * 2); context.fillStyle = 'rgba(0,0,0,0.25)'; context.fill();
    context.beginPath(); context.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2); context.fillStyle = team.colour; context.fill();
    context.lineWidth = 3; context.strokeStyle = p.controlled ? PALETTE.gold : team.dark; context.stroke();
    text(String(p.number), p.x, p.y + 6, 17, '#fff', 'center', '700');
    if (p.controlled) {
      const lx = Math.max(28, Math.min(FIELD.width - 28, p.x));
      context.beginPath(); context.moveTo(lx, p.y - PLAYER.radius - 16); context.lineTo(lx - 8, p.y - PLAYER.radius - 28); context.lineTo(lx + 8, p.y - PLAYER.radius - 28); context.closePath();
      context.fillStyle = PALETTE.gold; context.fill();
      text('YOU', lx, p.y - PLAYER.radius - 34, 13, PALETTE.gold, 'center', '700');
    }
  }
  function drawBall(b) {
    context.beginPath(); context.arc(b.x, b.y + 4, BALL.radius, 0, Math.PI * 2); context.fillStyle = 'rgba(0,0,0,0.3)'; context.fill();
    context.beginPath(); context.arc(b.x, b.y, BALL.radius, 0, Math.PI * 2); context.fillStyle = PALETTE.ball; context.fill();
    context.lineWidth = 2; context.strokeStyle = '#1f2937'; context.stroke();
    context.beginPath(); context.arc(b.x - 3, b.y - 2, 3, 0, Math.PI * 2); context.fillStyle = '#1f2937'; context.fill();
    context.beginPath(); context.arc(b.x + 4, b.y + 3, 2, 0, Math.PI * 2); context.fillStyle = '#1f2937'; context.fill();
  }
  function drawScoreboard(state) {
    context.fillStyle = 'rgba(6,20,12,0.92)';
    context.fillRect(0, 0, FIELD.width, 76);
    text('LAKESIDE STRIKERS', 24, 30, 20, PALETTE.muted, 'left', '700');
    text('Pocket Soccer  •  2:00 match', 24, 56, 15, PALETTE.muted);
    const cx = FIELD.width / 2;
    text(TEAMS.home.name, cx - 95, 34, 24, TEAMS.home.colour, 'right', '800');
    text(`${state.scoreHome}  –  ${state.scoreAway}`, cx, 38, 34, PALETTE.text, 'center', '800');
    text(TEAMS.away.name, cx + 95, 34, 24, TEAMS.away.colour, 'left', '800');
    text(fmtClock(state.timeLeft), cx, 66, 18, PALETTE.gold, 'center', '700');
    text('WASD move  •  Space shoot  •  Click pass', FIELD.width - 24, 30, 13, PALETTE.muted, 'right');
    text('Shift sprint  •  P pause  •  M mute', FIELD.width - 24, 52, 13, PALETTE.muted, 'right');
  }
  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2; const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(16,28,20,0.94)'; context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.gold; context.lineWidth = 3; context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 76, 46, PALETTE.text, 'center', '800');
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + PANEL.top + i * PANEL.line, 21, PALETTE.muted, 'center'));
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.gold, 'center', '700');
  }
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop; context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawPitch();
    for (const p of state.players) drawPlayer(p);
    drawBall(state.ball);
    drawScoreboard(state);
    if (state.goalFlash > 0 && screen === SCREEN_PLAY) {
      text('GOAL!', FIELD.width / 2, FIELD.height / 2 - 40, 72, PALETTE.gold, 'center', '800');
      text(state.lastGoal === 'home' ? 'Gulls score!' : 'Foxes score!', FIELD.width / 2, FIELD.height / 2 + 8, 28, PALETTE.text, 'center', '700');
    }
    if (screen === SCREEN_TITLE) {
      drawPanel('Lakeside Strikers', [
        'Emerald Gulls vs Crimson Foxes — 5-a-side pocket soccer.',
        'You are #9 for the Gulls. Dribble, pass and shoot.',
        'First to lead when the 2:00 clock runs out wins.',
        best > 0 ? `Best margin so far: ${best} goal${best === 1 ? '' : 's'}` : '',
      ], 'Press Space or click to kick off');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The match waits for you.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      const winner = state.scoreHome > state.scoreAway ? 'Gulls win!' : state.scoreAway > state.scoreHome ? 'Foxes win!' : 'It is a draw!';
      drawPanel('Full time', [
        winner,
        `Gulls ${state.scoreHome}  –  ${state.scoreAway} Foxes`,
        best > 0 ? `Best margin so far: ${best} goal${best === 1 ? '' : 's'}` : 'Play again to set a best margin.',
      ], 'Press Space or click to play again');
    }
  }
  resize();
  window.addEventListener('resize', resize);
  return { draw, toWorld };
}
