import { CharacterMode, CHARACTER_HEIGHT, CHARACTER_WIDTH, CHARACTERS, drawCharacter } from "./characters";

const grid = document.getElementById("grid");

if (!grid) {
  throw new Error("Grid container not found");
}

const performers: { ctx: CanvasRenderingContext2D; character: (typeof CHARACTERS)[number]; phase: number }[] = [];

CHARACTERS.forEach((character, index) => {
  const card = document.createElement("div");
  card.className = "card";

  const canvas = document.createElement("canvas");
  canvas.width = CHARACTER_WIDTH;
  canvas.height = CHARACTER_HEIGHT;

  const ctx = canvas.getContext("2d");
  if (ctx) {
    drawCharacter(ctx, character);
    performers.push({ ctx, character, phase: index });
  }

  const name = document.createElement("div");
  name.className = "name";
  name.textContent = character.name;

  card.appendChild(canvas);
  card.appendChild(name);
  grid.appendChild(card);
});

const TICK_MS = 200;
let tick = 0;
let animationInterval: ReturnType<typeof setInterval> | null = null;
let activeMode: CharacterMode | null = null;

const modeButtons = Array.from(document.querySelectorAll<HTMLButtonElement>(".mode-toggle"));

function startMode(mode: CharacterMode): void {
  if (animationInterval !== null) {
    clearInterval(animationInterval);
  }

  activeMode = mode;
  animationInterval = setInterval(() => {
    tick += 1;
    for (const { ctx, character, phase } of performers) {
      drawCharacter(ctx, character, tick + phase, mode);
    }
  }, TICK_MS);

  for (const button of modeButtons) {
    button.classList.toggle("active", button.dataset.mode === mode);
    button.textContent = button.dataset.mode === mode ? "Stop" : (button.dataset.mode as string);
  }
}

function stopMode(): void {
  if (animationInterval !== null) {
    clearInterval(animationInterval);
    animationInterval = null;
  }
  activeMode = null;

  for (const { ctx, character } of performers) {
    drawCharacter(ctx, character);
  }

  for (const button of modeButtons) {
    button.classList.remove("active");
    button.textContent = capitalize(button.dataset.mode ?? "");
  }
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

for (const button of modeButtons) {
  button.addEventListener("click", () => {
    const mode = button.dataset.mode as CharacterMode;
    if (activeMode === mode) {
      stopMode();
    } else {
      startMode(mode);
    }
  });
}
