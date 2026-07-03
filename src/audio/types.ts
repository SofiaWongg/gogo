// Shared types for the DJ audio engine.
//
// The audio layer is split in two on purpose:
//   - planTransition() (transitions.ts) is a PURE function: given a Transition
//     it returns a TransitionPlan — automation curves for gain/EQ/rate plus
//     effect cues. No Web Audio, no timers, fully unit-testable.
//   - AudioEngine (audioEngine.ts) is the SIDE-EFFECT layer: it owns the Web
//     Audio graph and applies a TransitionPlan against the real clock.
//
// This keeps the mixing logic (which also drives the objective score)
// verifiable in Node, and isolates the untestable browser bits.

export type Deck = "a" | "b";

// Three-band EQ, in decibels of gain/cut (0 = flat, negative = cut).
export interface EqSettings {
    low: number;
    mid: number;
    high: number;
}

export const FLAT_EQ: EqSettings = { low: 0, mid: 0, high: 0 };

// A single automation keyframe. `time` is seconds from the start of the
// transition; `value` is the target reached at that time (ramped linearly
// from the previous point).
export interface AutomationPoint {
    time: number;
    value: number;
}

// Per-deck automation for one transition.
export interface DeckAutomation {
    // Linear gain, 0..1.
    gain: AutomationPoint[];
    // Playback rate multiplier (1 = original tempo). Used to beat-match a deck
    // to the transition tempo. Constant for the whole transition for now.
    playbackRate: number;
    // Optional per-band EQ automation (dB). Omitted bands stay flat.
    eqLow?: AutomationPoint[];
    eqMid?: AutomationPoint[];
    eqHigh?: AutomationPoint[];
}

// A one-shot sound effect fired at a point during the transition.
export interface EffectCue {
    time: number;
    effect: EffectName;
}

export type EffectName = "riser" | "sweep" | "drop" | "airhorn";

export interface TransitionPlan {
    durationSeconds: number;
    deckA: DeckAutomation;
    deckB: DeckAutomation;
    effects: EffectCue[];
}
