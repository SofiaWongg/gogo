// Song selection & transition evaluation for the DJ deck.

export interface CurrentTrack {
    track: Track;
    bpm: number;
}

export interface Track {
    id: string;
    name: string;
    artist: string;
    bpm: number;
    genre: string;
    // Optional URL to the track's audio. When absent the deck can still be
    // scored/planned; the audio engine simply has nothing to play.
    audioUrl?: string;
}

export interface Transition {
    track_a: Track;
    track_b: Track;
    current_track: CurrentTrack;
    transition_type: string;
    transition_bpm: number;
}

// ---------------------------------------------------------------------------
// Objective scoring
//
// The objective score rates how technically good a transition is, independent
// of any individual partygoer's taste (that's the separate crowd score). It
// answers: "would a DJ call this a clean mix?"
//
// It is a weighted blend of four 0..1 sub-scores (see README criteria):
//   - trackBpmMatch    : how close the two tracks' natural tempos are
//   - transitionBpmFit : how little pitch-shifting the chosen transition tempo
//                        asks of each track (distance from track A and track B)
//   - genreCloseness   : how well the genres sit together
//   - transitionQuality: how smooth the chosen transition style is
//
// Future criteria from the README (time-of-day match, Spotify stats) aren't
// modelled yet — the Transition doesn't carry that data. They can be folded in
// as extra weighted sub-scores once available.
// ---------------------------------------------------------------------------

export interface TransitionScoreBreakdown {
    trackBpmMatch: number;
    transitionBpmFit: number;
    genreCloseness: number;
    transitionQuality: number;
}

// DDR-style feedback flashed at the end of a transition.
export type Judgment = "PERFECT" | "GREAT" | "GOOD" | "OK" | "MISS";

export interface TransitionScore {
    total: number; // 0..100
    judgment: Judgment;
    breakdown: TransitionScoreBreakdown;
}

// Relative importance of each sub-score. Must sum to 1.
const WEIGHTS: TransitionScoreBreakdown = {
    trackBpmMatch: 0.3,
    transitionBpmFit: 0.25,
    genreCloseness: 0.25,
    transitionQuality: 0.2,
};

// Two tracks more than this many BPM apart are considered unmixable (score 0).
const MAX_TRACK_BPM_GAP = 40;
// A transition tempo more than this far from a track's own BPM sounds badly
// pitch-shifted; beyond it the fit for that track is 0.
const MAX_PITCH_SHIFT = 16;

// Smoothness of each transition style (0..1). Longer blends are smoother but
// less forgiving; a hard swap/cut is abrupt but always "works".
const TRANSITION_QUALITY: Record<string, number> = {
    crossfade: 1.0,
    fade: 0.85,
    slide: 0.7,
    wipe: 0.6,
    swap: 0.45,
};

// Genre adjacency: genres that blend well with each other. Same genre scores
// 1, an adjacent genre ~0.6, two known-but-unrelated genres 0.25, and anything
// unknown falls back to a neutral 0.5 so unseen genres aren't unfairly punished.
const GENRE_ADJACENCY: Record<string, string[]> = {
    pop: ["rnb", "edm", "indie", "hiphop"],
    hiphop: ["rnb", "pop", "reggaeton"],
    rnb: ["pop", "hiphop", "indie"],
    edm: ["pop", "techno", "house"],
    techno: ["edm", "house"],
    house: ["edm", "techno"],
    reggaeton: ["hiphop", "pop", "latin"],
    latin: ["reggaeton", "pop"],
    rock: ["indie", "pop"],
    indie: ["rock", "pop", "rnb"],
};

function clamp01(value: number): number {
    return Math.max(0, Math.min(1, value));
}

// 1 when the two values are equal, decaying linearly to 0 at `maxGap` apart.
function proximity(a: number, b: number, maxGap: number): number {
    if (maxGap <= 0) return a === b ? 1 : 0;
    return clamp01(1 - Math.abs(a - b) / maxGap);
}

// "Hip-Hop" -> "hiphop", "R&B" -> "rnb"
function normalizeGenre(genre: string): string {
    return genre.toLowerCase().replace(/[^a-z]/g, "");
}

function genreCloseness(a: string, b: string): number {
    const ga = normalizeGenre(a);
    const gb = normalizeGenre(b);

    if (!ga || !gb) return 0.5;
    if (ga === gb) return 1;

    const aAdjacent = GENRE_ADJACENCY[ga]?.includes(gb) ?? false;
    const bAdjacent = GENRE_ADJACENCY[gb]?.includes(ga) ?? false;
    if (aAdjacent || bAdjacent) return 0.6;

    // Both genres are known but not related -> a real clash. If either genre is
    // unknown to us, stay neutral rather than guessing.
    const bothKnown = ga in GENRE_ADJACENCY && gb in GENRE_ADJACENCY;
    return bothKnown ? 0.25 : 0.5;
}

function transitionQuality(type: string): number {
    return TRANSITION_QUALITY[type.toLowerCase().trim()] ?? 0.5;
}

export function judgmentFor(total: number): Judgment {
    if (total >= 90) return "PERFECT";
    if (total >= 75) return "GREAT";
    if (total >= 55) return "GOOD";
    if (total >= 35) return "OK";
    return "MISS";
}

// Full evaluation with a per-criterion breakdown, so the UI can show the DJ
// *why* a transition scored the way it did.
export function evaluateTransition(transition: Transition): TransitionScore {
    const { track_a, track_b, current_track, transition_type, transition_bpm } =
        transition;

    // BPM distance between the two songs themselves.
    const trackBpmMatch = proximity(track_a.bpm, track_b.bpm, MAX_TRACK_BPM_GAP);

    // How far the chosen transition tempo pulls each track from its own BPM.
    // Track A is judged against its live playing tempo (current_track.bpm),
    // which may already differ from its studio BPM.
    const fitFromA = proximity(transition_bpm, current_track.bpm, MAX_PITCH_SHIFT);
    const fitFromB = proximity(transition_bpm, track_b.bpm, MAX_PITCH_SHIFT);
    const transitionBpmFit = (fitFromA + fitFromB) / 2;

    const breakdown: TransitionScoreBreakdown = {
        trackBpmMatch,
        transitionBpmFit,
        genreCloseness: genreCloseness(track_a.genre, track_b.genre),
        transitionQuality: transitionQuality(transition_type),
    };

    const weighted =
        WEIGHTS.trackBpmMatch * breakdown.trackBpmMatch +
        WEIGHTS.transitionBpmFit * breakdown.transitionBpmFit +
        WEIGHTS.genreCloseness * breakdown.genreCloseness +
        WEIGHTS.transitionQuality * breakdown.transitionQuality;

    const total = Math.round(clamp01(weighted) * 100);

    return { total, judgment: judgmentFor(total), breakdown };
}

// Objective score for a transition, 0 (crowd killer) to 100 (seamless).
export function calculateObjectiveScore(transition: Transition): number {
    return evaluateTransition(transition).total;
}

export const sampleTracks: Track[] = [
    {
        id: "1",
        name: "Shotta Flow",
        artist: "NLE Choppa",
        bpm: 120,
        genre: "Hip-Hop"
    },
    {
        id: "2",
        name: "Killing Me",
        artist: "Omar Apollo",
        bpm: 130,
        genre: "Pop"
    },
    {
        id: "3",
        name: "Blinding Lights",
        artist: "The Weeknd",
        bpm: 140,
        genre: "Pop"
    },
    {
        id: "4",
        name: "Shape of You",
        artist: "Ed Sheeran",
        bpm: 150,
        genre: "Pop"
    },
    {
        id: "5",
        name: "Levitating",
        artist: "Dua Lipa",
        bpm: 160,
        genre: "Pop"
    }
]
