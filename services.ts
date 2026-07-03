// Service that creates new party goers
// Should:
// -Assign an image
// -randomly assign a starting happiness (0-4)
// -assign 4 favorite genres
// -assign 2 least favorite genres
// -assign gender
// -assign age 18-105 - with a hard drop off of likelyhood around 36

import { Genre, Partygoer } from "./models";
import { CHARACTERS, CharacterConfig } from "./src/characters";

const GENDERS = ["male", "female", "non-binary"];

const MIN_AGE = 18;
const MAX_AGE = 105;
const AGE_CLIFF = 36;
const CHANCE_BELOW_CLIFF = 0.85;
const TAIL_DECAY_RATE = 0.15;

export interface GeneratedPartygoer {
    partygoer: Partygoer;
    image: CharacterConfig;
}

export function createPartygoer(): GeneratedPartygoer {
    const image = pickRandom(CHARACTERS);
    const gender = pickRandom(GENDERS);
    const age = assignAge();
    const { favorite, leastFavorite } = assignGenres();

    const partygoer = new Partygoer(image.name, age, gender, favorite, leastFavorite);
    partygoer.happiness = assignHappiness();

    return { partygoer, image };
}

function assignGenres(): { favorite: Genre[]; leastFavorite: Genre[] } {
    const allGenres = Object.values(Genre);

    const favorite = pickRandomUnique(allGenres, 4);
    const remaining = allGenres.filter((genre) => !favorite.includes(genre));
    const leastFavorite = pickRandomUnique(remaining, 2);

    return { favorite, leastFavorite };
}

// 85% of partygoers land in the young, dense 18-36 range; the rest trail off
// exponentially past the cliff, rarely reaching the 105 cap.
function assignAge(): number {
    if (Math.random() < CHANCE_BELOW_CLIFF) {
        return randomInt(MIN_AGE, AGE_CLIFF);
    }

    const tailAge = AGE_CLIFF + 1 + Math.floor(-Math.log(Math.random()) / TAIL_DECAY_RATE);
    return Math.min(tailAge, MAX_AGE);
}

function assignHappiness(): number {
    return randomInt(0, 4);
}

function randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(items: T[]): T {
    return items[randomInt(0, items.length - 1)];
}

function pickRandomUnique<T>(items: T[], count: number): T[] {
    const pool = [...items];
    const picked: T[] = [];

    for (let i = 0; i < count && pool.length > 0; i++) {
        const index = randomInt(0, pool.length - 1);
        picked.push(pool.splice(index, 1)[0]);
    }

    return picked;
}
