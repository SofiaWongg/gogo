// Synthesized DJ sound effects.
//
// These are generated with Web Audio (oscillators / filtered noise) so the game
// has working effects without shipping any audio assets. Each function
// schedules a one-shot at `startTime` (an AudioContext currentTime value) and
// routes it to `destination`.

import { EffectName } from "./types";

function noiseBuffer(ctx: BaseAudioContext, seconds: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    return buffer;
}

// White-noise sweep through a rising band-pass — the classic "whoosh".
function playSweep(ctx: AudioContext, dest: AudioNode, at: number, dur = 1.2): void {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx, dur);

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(400, at);
    filter.frequency.exponentialRampToValueAtTime(8000, at + dur);
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.5, at + dur * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);

    src.connect(filter).connect(gain).connect(dest);
    src.start(at);
    src.stop(at + dur);
}

// Rising tone — builds tension before a drop.
function playRiser(ctx: AudioContext, dest: AudioNode, at: number, dur = 1.5): void {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(200, at);
    osc.frequency.exponentialRampToValueAtTime(2000, at + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.3, at + dur * 0.9);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);

    osc.connect(gain).connect(dest);
    osc.start(at);
    osc.stop(at + dur);
}

// Falling tone — the "drop".
function playDrop(ctx: AudioContext, dest: AudioNode, at: number, dur = 0.8): void {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(600, at);
    osc.frequency.exponentialRampToValueAtTime(40, at + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);

    osc.connect(gain).connect(dest);
    osc.start(at);
    osc.stop(at + dur);
}

// Cheesy air-horn stab (stacked detuned square waves).
function playAirhorn(ctx: AudioContext, dest: AudioNode, at: number, dur = 0.6): void {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.25, at);
    gain.gain.setValueAtTime(0.25, at + dur * 0.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    gain.connect(dest);

    for (const freq of [220, 277, 330]) {
        const osc = ctx.createOscillator();
        osc.type = "square";
        osc.frequency.value = freq;
        osc.connect(gain);
        osc.start(at);
        osc.stop(at + dur);
    }
}

const EFFECTS: Record<EffectName, (ctx: AudioContext, dest: AudioNode, at: number) => void> = {
    sweep: playSweep,
    riser: playRiser,
    drop: playDrop,
    airhorn: playAirhorn,
};

export function playEffect(
    ctx: AudioContext,
    dest: AudioNode,
    effect: EffectName,
    at: number,
): void {
    EFFECTS[effect]?.(ctx, dest, at);
}
