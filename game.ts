import { Clurb, Partygoer, Song } from "./models";

export type GameStatus = "opening" | "playing" | "won" | "lost";

const GAME_DURATION_SECONDS = 6 * 60;
const ROUND_SECONDS = 30;

export class Game {
    clurb: Clurb;
    board: Song[];
    time_elapsed: number;
    score: number;
    status: GameStatus;

    constructor(opening_song: Song, board: Song[]) {
        this.clurb = new Clurb([], opening_song);
        this.board = board;
        this.time_elapsed = 0;
        this.score = 0;
        this.status = "opening";
    }

    // Club opens, opening track starts, one partygoer enters the club
    start(first_partygoer: Partygoer): void {
        this.clurb.partygoers.push(first_partygoer);
        this.status = "playing";
    }

    add_partygoer(partygoer: Partygoer): void {
        this.clurb.partygoers.push(partygoer);
    }

    // Applies a song pick immediately: the crowd reacts and the score
    // updates, but the round clock doesn't move yet. A player can call this
    // as many times as they like within a round to change their pick.
    apply_song(song: Song): void {
        if (this.status !== "playing") return;

        this.score += this.calculate_round_score(song);

        this.clurb.change_song(song);
        this.clurb.run_game_loop();
    }

    // Advances the round clock once the round actually ends, and checks
    // whether the night is won or lost.
    advance_round(): void {
        if (this.status !== "playing") return;

        this.time_elapsed += ROUND_SECONDS;

        this.check_game_over();
    }

    private calculate_round_score(song: Song): number {
        return this.clurb.partygoers.reduce(
            (total, partygoer) => total + partygoer.calculate_song_score(song),
            0,
        );
    }

    private check_game_over(): void {
        if (this.clurb.partygoers.length === 0) {
            this.status = "lost";
        } else if (this.time_elapsed >= GAME_DURATION_SECONDS) {
            this.status = "won";
        }
    }
}
