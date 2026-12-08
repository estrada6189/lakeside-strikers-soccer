// Lakeside Strikers — tuning, colours and names in one place.
// Logical playfield 1280x720; the renderer scales it to the window.
export const FIELD = { width: 1280, height: 720 };
export const PITCH = { x: 48, y: 92, width: 1184, height: 576 };
export const GOAL = { width: 26, height: 150 };
export const STEP = 1 / 60;
export const MATCH_SECONDS = 120;
export const BALL = { radius: 10, friction: 0.62, maxSpeed: 980 };
export const PLAYER = { radius: 17, speed: 265, sprint: 365, kickPower: 520, shootPower: 640, kickCooldown: 0.35 };
export const TEAMS = {
  home: { name: 'Gulls', short: 'GUL', colour: '#10b981', dark: '#065f46', accent: '#d1fae5' },
  away: { name: 'Foxes', short: 'FOX', colour: '#dc2626', dark: '#7f1d1d', accent: '#fee2e2' },
};
export const PALETTE = {
  backdrop: '#0b1f14',
  pitchA: '#2f9e44',
  pitchB: '#2a8f3d',
  line: '#f8fafc',
  panel: '#101c14',
  text: '#f1f5f9',
  muted: '#a7c4b5',
  gold: '#facc15',
  ball: '#ffffff',
};
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'lakeside-strikers.best';
