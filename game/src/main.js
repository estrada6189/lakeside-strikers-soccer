// Boot and the one loop: input every frame, world in fixed 1/60 s steps,
// renderer paints what is there. Screens: title, play, paused, full time.
// ?seed=N fixes the random pattern. ?shot=start|play|goal|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createSound } from './sound.js';
import { createWorld, EVENT_GOAL_AWAY, EVENT_GOAL_HOME, EVENT_KICK, EVENT_OVER, EVENT_WHISTLE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SHOOT, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(v) { try { window.localStorage.setItem(BEST_KEY, String(v)); } catch {} }

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (px, py) => renderer.toWorld(px, py));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  function announce(m) { status.textContent = m; }
  function startGame() {
    world.reset(); accumulator = 0; screen = SCREEN_PLAY;
    sound.resume(); sound.whistle();
    announce('Playing. Gulls versus Foxes, two minutes.');
  }
  function endGame() {
    screen = SCREEN_OVER;
    const margin = world.state.scoreHome - world.state.scoreAway;
    if (margin > best) { best = margin; saveBest(best); }
    sound.whistle();
    announce(`Full time. Gulls ${world.state.scoreHome}, Foxes ${world.state.scoreAway}.`);
  }
  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) { const on = sound.toggle(); announce(on ? 'Sound on.' : 'Sound off.'); }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) { sound.click(); startGame(); }
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
    else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
  }
  function step() {
    if (screen === SCREEN_TITLE) return;
    const mv = input.move();
    const actions = input.takeActions();
    const click = input.takeMouseClick();
    let action = null;
    if (actions & ACTION_SHOOT) action = { shoot: true, aimY: 0 };
    else if (click) action = { pass: true, passX: click.x, passY: click.y };
    const events = world.step(STEP, mv, action);
    if (events & EVENT_KICK) sound.kick();
    if (events & (EVENT_GOAL_HOME | EVENT_GOAL_AWAY)) { sound.goal(); announce(events & EVENT_GOAL_HOME ? 'Goal! Gulls score!' : 'Goal! Foxes score!'); }
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_WHISTLE) sound.whistle();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) { step(); accumulator -= STEP; }
    } else accumulator = 0;
    renderer.draw(world.state, screen, best);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });
  announce('Lakeside Strikers. Press Space or click to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
