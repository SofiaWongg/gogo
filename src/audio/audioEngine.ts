// Web Audio engine for the DJ deck.
//
// Owns the audio graph for two decks (A = playing, B = incoming) and applies
// the automation curves produced by planTransition(). Per deck the signal path
// is:  <audio> -> low(shelf) -> mid(peaking) -> high(shelf) -> gain -> master.
//
// This is the side-effect layer; the mixing logic lives in the pure planner.

import { Track, Transition, TransitionScore, evaluateTransition } from "../djLogic";
import { playEffect } from "./effects";
import { planTransition } from "./transitions";
import { AutomationPoint, Deck, DeckAutomation, EqSettings } from "./types";

// Center frequencies for the three EQ bands.
const LOW_SHELF_HZ = 250;
const MID_PEAK_HZ = 1500;
const HIGH_SHELF_HZ = 4000;

interface DeckChannel {
    el: HTMLAudioElement;
    source: MediaElementAudioSourceNode;
    low: BiquadFilterNode;
    mid: BiquadFilterNode;
    high: BiquadFilterNode;
    gain: GainNode;
    track: Track | null;
}

export class AudioEngine {
    private ctx: AudioContext | null = null;
    private master: GainNode | null = null;
    private channels: Record<Deck, DeckChannel | null> = { a: null, b: null };

    // Must be called from a user gesture (click) to satisfy autoplay policy.
    async resume(): Promise<void> {
        const ctx = this.ensureContext();
        if (ctx.state === "suspended") {
            await ctx.resume();
        }
    }

    private ensureContext(): AudioContext {
        if (!this.ctx) {
            this.ctx = new AudioContext();
            this.master = this.ctx.createGain();
            this.master.connect(this.ctx.destination);
        }
        return this.ctx;
    }

    private ensureChannel(deck: Deck): DeckChannel {
        const existing = this.channels[deck];
        if (existing) return existing;

        const ctx = this.ensureContext();
        const el = new Audio();
        el.crossOrigin = "anonymous";
        el.loop = true;

        const source = ctx.createMediaElementSource(el);
        const low = ctx.createBiquadFilter();
        low.type = "lowshelf";
        low.frequency.value = LOW_SHELF_HZ;
        const mid = ctx.createBiquadFilter();
        mid.type = "peaking";
        mid.frequency.value = MID_PEAK_HZ;
        const high = ctx.createBiquadFilter();
        high.type = "highshelf";
        high.frequency.value = HIGH_SHELF_HZ;
        const gain = ctx.createGain();
        gain.gain.value = deck === "a" ? 1 : 0;

        source.connect(low).connect(mid).connect(high).connect(gain).connect(this.master!);

        const channel: DeckChannel = { el, source, low, mid, high, gain, track: null };
        this.channels[deck] = channel;
        return channel;
    }

    // Point a deck at a track's audio. Does nothing audible until play().
    loadDeck(deck: Deck, track: Track): void {
        const channel = this.ensureChannel(deck);
        channel.track = track;
        if (track.audioUrl && channel.el.src !== track.audioUrl) {
            channel.el.src = track.audioUrl;
        }
    }

    play(deck: Deck): void {
        const channel = this.channels[deck];
        if (channel?.el.src) void channel.el.play().catch(() => {});
    }

    pause(deck: Deck): void {
        this.channels[deck]?.el.pause();
    }

    setVolume(deck: Deck, value: number): void {
        const channel = this.channels[deck];
        if (channel) channel.gain.gain.value = value;
    }

    setEq(deck: Deck, eq: Partial<EqSettings>): void {
        const channel = this.channels[deck];
        if (!channel) return;
        if (eq.low !== undefined) channel.low.gain.value = eq.low;
        if (eq.mid !== undefined) channel.mid.gain.value = eq.mid;
        if (eq.high !== undefined) channel.high.gain.value = eq.high;
    }

    private applyAutomation(param: AudioParam, points: AutomationPoint[], startAt: number): void {
        if (points.length === 0) return;
        param.cancelScheduledValues(startAt);
        param.setValueAtTime(points[0].value, startAt + points[0].time);
        for (let i = 1; i < points.length; i++) {
            param.linearRampToValueAtTime(points[i].value, startAt + points[i].time);
        }
    }

    private applyDeck(channel: DeckChannel, auto: DeckAutomation, startAt: number): void {
        channel.el.playbackRate = auto.playbackRate;
        this.applyAutomation(channel.gain.gain, auto.gain, startAt);
        if (auto.eqLow) this.applyAutomation(channel.low.gain, auto.eqLow, startAt);
        if (auto.eqMid) this.applyAutomation(channel.mid.gain, auto.eqMid, startAt);
        if (auto.eqHigh) this.applyAutomation(channel.high.gain, auto.eqHigh, startAt);
    }

    // Run a transition end-to-end: load deck B, schedule the automation and
    // effects, play both decks, and resolve when the transition finishes with
    // the objective score for the mix that was performed.
    async runTransition(transition: Transition): Promise<TransitionScore> {
        const ctx = this.ensureContext();
        await this.resume();

        const plan = planTransition(transition);
        const startAt = ctx.currentTime;

        this.loadDeck("a", transition.track_a);
        this.loadDeck("b", transition.track_b);

        const channelA = this.ensureChannel("a");
        const channelB = this.ensureChannel("b");

        this.applyDeck(channelA, plan.deckA, startAt);
        this.applyDeck(channelB, plan.deckB, startAt);

        this.play("a");
        this.play("b");

        for (const cue of plan.effects) {
            playEffect(ctx, this.master!, cue.effect, startAt + cue.time);
        }

        await wait(plan.durationSeconds * 1000);

        // Deck B is now the live track; deck A has faded out.
        this.pause("a");

        return evaluateTransition(transition);
    }
}

function wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
