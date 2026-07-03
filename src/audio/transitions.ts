// Pure transition planning: Transition -> TransitionPlan.
//
// Each transition style is expressed as gain/EQ/rate automation plus effect
// cues. Nothing here touches Web Audio, so it can be unit-tested directly and
// reused by both the AudioEngine and (later) the audio-measured objective.

import { Transition } from "../djLogic";
import {
    AutomationPoint,
    DeckAutomation,
    EffectName,
    TransitionPlan,
} from "./types";

// How long each transition style takes to complete, in seconds.
const TRANSITION_DURATIONS: Record<string, number> = {
    crossfade: 8,
    fade: 6,
    slide: 6,
    wipe: 4,
    swap: 0.05, // effectively an instant cut
};

const DEFAULT_DURATION = 6;

function durationFor(type: string): number {
    return TRANSITION_DURATIONS[type.toLowerCase().trim()] ?? DEFAULT_DURATION;
}

// Beat-match a deck to the transition tempo. A track with no BPM (or 0) plays
// at its natural rate.
function rateFor(trackBpm: number, transitionBpm: number): number {
    if (!trackBpm || !transitionBpm) return 1;
    return transitionBpm / trackBpm;
}

function ramp(from: number, to: number, start: number, end: number): AutomationPoint[] {
    return [
        { time: start, value: from },
        { time: end, value: to },
    ];
}

export function planTransition(transition: Transition): TransitionPlan {
    const type = transition.transition_type.toLowerCase().trim();
    const d = durationFor(type);

    const rateA = rateFor(transition.track_a.bpm, transition.transition_bpm);
    const rateB = rateFor(transition.track_b.bpm, transition.transition_bpm);

    // Deck A is playing; deck B is incoming. Default: full A, silent B.
    const deckA: DeckAutomation = { gain: [{ time: 0, value: 1 }], playbackRate: rateA };
    const deckB: DeckAutomation = { gain: [{ time: 0, value: 0 }], playbackRate: rateB };
    const effects: { time: number; effect: EffectName }[] = [];

    switch (type) {
        case "crossfade": {
            // Both tracks audible throughout; A fades out as B fades in.
            deckA.gain = ramp(1, 0, 0, d);
            deckB.gain = ramp(0, 1, 0, d);
            break;
        }
        case "fade": {
            // A fades out, a brief dip, then B fades in — less overlap.
            deckA.gain = ramp(1, 0, 0, d * 0.55);
            deckB.gain = [
                { time: 0, value: 0 },
                { time: d * 0.45, value: 0 },
                { time: d, value: 1 },
            ];
            break;
        }
        case "slide": {
            // Crossfade with a bass swap: pull A's lows out early and bring B's
            // lows up so the low end never clashes.
            deckA.gain = ramp(1, 0, 0, d);
            deckB.gain = ramp(0, 1, 0, d);
            deckA.eqLow = ramp(0, -24, 0, d * 0.5);
            deckB.eqLow = ramp(-24, 0, d * 0.5, d);
            break;
        }
        case "wipe": {
            // Effect-driven quick blend: fire a sweep, then a fast crossfade.
            effects.push({ time: 0, effect: "sweep" });
            deckA.gain = ramp(1, 0, d * 0.25, d);
            deckB.gain = ramp(0, 1, d * 0.25, d);
            break;
        }
        case "swap":
        default: {
            // Hard cut: A off, B on, near-instantly.
            deckA.gain = ramp(1, 0, 0, d);
            deckB.gain = ramp(0, 1, 0, d);
            break;
        }
    }

    return { durationSeconds: d, deckA, deckB, effects };
}
