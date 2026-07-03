import { Game } from "../game";
import { Genre, Partygoer, PartygoerAction, Song } from "../models";
import { createPartygoer } from "../services";
import { Bartender } from "./bartender";
import { CHARACTER_HEIGHT, CHARACTER_WIDTH, CharacterConfig, CharacterMode, drawCharacter } from "./characters";
import { DanceFloorEffects, EffectsToggles } from "./effects";

const BACKGROUND_SCALE = 2;
const CHAR_DISPLAY_SCALE = 4;
const CHAR_DISPLAY_WIDTH = CHARACTER_WIDTH * CHAR_DISPLAY_SCALE;
const CHAR_DISPLAY_HEIGHT = CHARACTER_HEIGHT * CHAR_DISPLAY_SCALE;
const WALK_SPEED = 4; // canvas px per frame
const WALK_FRAME_INTERVAL_MS = 150;
const EDGE_MARGIN = 40;
const ROUND_DURATION_MS = 10_000; // temporary shorter round for testing
const ROUND_LOW_TIME_MS = 3_000;
const NEW_ARRIVALS_PER_ROUND = 2;

// Bar/counter + velvet-rope area in the source image (1050x630), scaled up by
// BACKGROUND_SCALE. Partygoers may not stop here.
const BAR_ZONE = {
  minX: 25 * BACKGROUND_SCALE,
  maxX: 530 * BACKGROUND_SCALE,
  minY: 25 * BACKGROUND_SCALE,
  maxY: 310 * BACKGROUND_SCALE,
};

// The one genuine break in the border (a doorway notch), found by scanning
// the source image's alpha channel: the border is absent between x:742-839,
// y:28-38. All entering/leaving happens through its center.
const ENTRANCE = {
  x: 790 * BACKGROUND_SCALE - CHAR_DISPLAY_WIDTH / 2,
  y: 45 * BACKGROUND_SCALE,
};

const canvas = document.getElementById("scene") as HTMLCanvasElement;
const ctx = canvas.getContext("2d");
const startButton = document.getElementById("start-button") as HTMLButtonElement;
const nextSongButton = document.getElementById("next-song-button") as HTMLButtonElement;
const timerBarWrap = document.getElementById("timer-bar-wrap") as HTMLDivElement;
const timerBarFill = document.getElementById("timer-bar-fill") as HTMLDivElement;
const statusEl = document.getElementById("status") as HTMLDivElement;

if (!ctx) {
  throw new Error("2D context not available");
}

const background = new Image();
background.src = "/club_background.png";

interface PartygoerSprite {
  partygoer: Partygoer;
  image: CharacterConfig;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  arrived: boolean;
  leaving: boolean;
  mode: CharacterMode | null;
}

let sprites: PartygoerSprite[] = [];
let walkFrame = 0;
let lastWalkFrameTime = 0;
let lastFrameTimestamp = 0;
let roundActive = false;
let roundTimeRemainingMs = 0;
let songChosenThisRound = false;

const effects = new DanceFloorEffects();
const effectsToggles: EffectsToggles = { lasers: false, disco: false };
const bartender = new Bartender();

background.onload = () => {
  canvas.width = background.naturalWidth * BACKGROUND_SCALE;
  canvas.height = background.naturalHeight * BACKGROUND_SCALE;
  requestAnimationFrame(renderLoop);
};

function renderLoop(timestamp: number): void {
  if (!ctx) return;

  const dt = lastFrameTimestamp ? timestamp - lastFrameTimestamp : 16;
  lastFrameTimestamp = timestamp;

  if (timestamp - lastWalkFrameTime > WALK_FRAME_INTERVAL_MS) {
    walkFrame += 1;
    lastWalkFrameTime = timestamp;
  }

  effects.update(dt);
  bartender.update(dt);

  if (roundActive) {
    roundTimeRemainingMs = Math.max(0, roundTimeRemainingMs - dt);
    updateTimerBar();

    if (roundTimeRemainingMs <= 0) {
      if (songChosenThisRound && game) {
        game.advance_round();
        if (game.status === "playing") {
          spawnNewArrivals(NEW_ARRIVALS_PER_ROUND);
          syncSpriteActions();
          updateStatus();
          startRoundTimer();
        } else {
          endRoundTimer();
          resetBoard();
          resetControlsForGameEnd();
          updateStatus();
        }
      } else {
        handleRoundTimeout();
      }
    }
  }

  drawBackground();
  bartender.draw(ctx, BACKGROUND_SCALE, canvas.height);
  for (const sprite of sprites) {
    updateSprite(sprite);
    drawSprite(sprite);
  }
  sprites = sprites.filter((sprite) => !(sprite.leaving && sprite.arrived));
  effects.draw(ctx, effectsToggles, canvas.width, canvas.height);

  requestAnimationFrame(renderLoop);
}

function drawBackground(): void {
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(background, 0, 0, canvas.width, canvas.height);
}

function updateSprite(sprite: PartygoerSprite): void {
  if (sprite.arrived) return;

  const dx = sprite.targetX - sprite.x;
  const dy = sprite.targetY - sprite.y;
  const distance = Math.hypot(dx, dy);

  if (distance <= WALK_SPEED) {
    sprite.x = sprite.targetX;
    sprite.y = sprite.targetY;
    sprite.arrived = true;
    return;
  }

  sprite.x += (dx / distance) * WALK_SPEED;
  sprite.y += (dy / distance) * WALK_SPEED;
}

const spriteCanvas = document.createElement("canvas");
spriteCanvas.width = CHARACTER_WIDTH;
spriteCanvas.height = CHARACTER_HEIGHT;
const spriteCtx = spriteCanvas.getContext("2d");

function drawSprite(sprite: PartygoerSprite): void {
  if (!ctx || !spriteCtx) return;

  if (!sprite.arrived) {
    drawCharacter(spriteCtx, sprite.image, walkFrame, "walk");
  } else if (sprite.mode) {
    drawCharacter(spriteCtx, sprite.image, walkFrame, sprite.mode);
  } else {
    drawCharacter(spriteCtx, sprite.image);
  }

  ctx.drawImage(spriteCanvas, sprite.x, sprite.y, CHAR_DISPLAY_WIDTH, CHAR_DISPLAY_HEIGHT);
}

function randomStopPosition(): { x: number; y: number } {
  const maxX = canvas.width - CHAR_DISPLAY_WIDTH - EDGE_MARGIN;
  const maxY = canvas.height - CHAR_DISPLAY_HEIGHT - EDGE_MARGIN;

  for (let attempt = 0; attempt < 50; attempt++) {
    const x = EDGE_MARGIN + Math.random() * (maxX - EDGE_MARGIN);
    const y = EDGE_MARGIN + Math.random() * (maxY - EDGE_MARGIN);

    const overlapsBar =
      x < BAR_ZONE.maxX && x + CHAR_DISPLAY_WIDTH > BAR_ZONE.minX && y < BAR_ZONE.maxY && y + CHAR_DISPLAY_HEIGHT > BAR_ZONE.minY;

    if (!overlapsBar) {
      return { x, y };
    }
  }

  // Fallback: bottom of the floor, well clear of the bar.
  return { x: maxX / 2, y: maxY };
}

function spawnPartygoerSprite(partygoer: Partygoer, image: CharacterConfig): void {
  const target = randomStopPosition();

  sprites.push({
    partygoer,
    image,
    x: ENTRANCE.x,
    y: ENTRANCE.y,
    targetX: target.x,
    targetY: target.y,
    arrived: false,
    leaving: false,
    mode: null,
  });
}

function spawnNewArrivals(count: number): void {
  if (!game) return;

  for (let i = 0; i < count; i++) {
    const { partygoer, image } = createPartygoer();
    game.add_partygoer(partygoer);
    spawnPartygoerSprite(partygoer, image);
  }
}

function modeForAction(action: PartygoerAction): CharacterMode | null {
  switch (action) {
    case PartygoerAction.DANCE:
      return "dance";
    case PartygoerAction.MOVE:
      return "shuffle";
    case PartygoerAction.CRY:
      return "cry";
    default:
      return null;
  }
}

function sendSpriteToExit(sprite: PartygoerSprite): void {
  sprite.leaving = true;
  sprite.arrived = false;
  sprite.targetX = ENTRANCE.x;
  sprite.targetY = ENTRANCE.y;
}

// Reconciles every sprite's animation with its partygoer's current happiness
// action. Call this whenever the game state advances (e.g. after choosing a
// song), since that's what changes happiness.
function syncSpriteActions(): void {
  if (!game) return;

  for (const sprite of sprites) {
    if (sprite.leaving) continue;

    const action = game.clurb.get_action(sprite.partygoer);
    if (action === PartygoerAction.LEAVE) {
      sendSpriteToExit(sprite);
    } else {
      sprite.mode = modeForAction(action);
    }
  }
}

const OPENING_SONG: Song = { genre: Genre.POP, age: 25 };
const BOARD: Song[] = [
  { genre: Genre.POP, age: 25 },
  { genre: Genre.HIPHOP, age: 22 },
  { genre: Genre.TECHNO, age: 28 },
  { genre: Genre.REGGEATON, age: 24 },
];

let game: Game | null = null;

startButton.addEventListener("click", () => {
  sprites = [];
  game = new Game(OPENING_SONG, BOARD);
  const { partygoer, image } = createPartygoer();
  game.start(partygoer);
  spawnPartygoerSprite(partygoer, image);
  syncSpriteActions();

  startButton.textContent = "Playing…";
  startButton.disabled = true;
  nextSongButton.style.display = "inline-block";
  startRoundTimer();

  updateStatus();
});

function updateStatus(): void {
  if (!game) return;
  statusEl.textContent = `Status: ${game.status} | Crowd: ${game.clurb.partygoers.length} | Score: ${game.score} | Time: ${game.time_elapsed}s`;
}

function startRoundTimer(): void {
  roundActive = true;
  roundTimeRemainingMs = ROUND_DURATION_MS;
  songChosenThisRound = false;
  nextSongButton.classList.remove("pressed");
  timerBarWrap.style.display = "block";
  updateTimerBar();
}

function updateTimerBar(): void {
  const ratio = roundTimeRemainingMs / ROUND_DURATION_MS;
  timerBarFill.style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`;
  timerBarFill.classList.toggle("low", roundTimeRemainingMs <= ROUND_LOW_TIME_MS);
}

function endRoundTimer(): void {
  roundActive = false;
  timerBarWrap.style.display = "none";
}

// Called when a round expires without the player having chosen a new song
// at any point during it: the crowd was left hanging, so the night ends here.
function handleRoundTimeout(): void {
  if (!game) return;

  game.status = "lost";
  game.clurb.partygoers = [];
  endRoundTimer();
  resetBoard();
  updateStatus();
  resetControlsForGameEnd();
}

// Clears the dance floor and switches off every effect, used when a game
// ends without the player resetting the round themselves.
function resetBoard(): void {
  sprites = [];

  for (const key of Object.keys(effectsToggles) as (keyof EffectsToggles)[]) {
    effectsToggles[key] = false;
    effectButtons[key]?.classList.remove("active");
  }

  bartender.setHappy(false);
  bartenderButton.classList.remove("active");
  bartenderButton.textContent = "🍸 Hype Bartender";
}

function resetControlsForGameEnd(): void {
  startButton.textContent = "Start Game";
  startButton.disabled = false;
  nextSongButton.style.display = "none";
  nextSongButton.classList.remove("pressed");
}

let boardIndex = 0;

// Applies the chosen song's effect on the crowd right away, but does not
// advance the round clock or reset the timer — that only happens once the
// timer actually runs out, and only because a song was picked this round.
// The button stays visually pressed the whole time as a reminder.
nextSongButton.addEventListener("click", () => {
  if (!game || game.status !== "playing" || !roundActive) return;

  const song = BOARD[boardIndex % BOARD.length];
  boardIndex += 1;

  game.apply_song(song);
  songChosenThisRound = true;
  nextSongButton.classList.add("pressed");
  syncSpriteActions();
  updateStatus();
});

const effectButtons: Partial<Record<keyof EffectsToggles, HTMLButtonElement>> = {};

function bindEffectToggle(buttonId: string, key: keyof EffectsToggles): void {
  const button = document.getElementById(buttonId) as HTMLButtonElement;
  effectButtons[key] = button;
  button.addEventListener("click", () => {
    effectsToggles[key] = !effectsToggles[key];
    button.classList.toggle("active", effectsToggles[key]);
  });
}

bindEffectToggle("fx-lasers", "lasers");
bindEffectToggle("fx-disco", "disco");

const bartenderButton = document.getElementById("bartender-toggle") as HTMLButtonElement;
bartenderButton.addEventListener("click", () => {
  const nextHappy = !bartender.isHappy();
  bartender.setHappy(nextHappy);
  bartenderButton.classList.toggle("active", nextHappy);
  bartenderButton.textContent = nextHappy ? "🍸 Bartender Hyped!" : "🍸 Hype Bartender";
});
