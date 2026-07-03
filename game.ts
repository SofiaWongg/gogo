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

    // 30s of gameplay: user picks a song from the board; the crowd reacts and
    // the game checks whether the night is won or lost
    choose_song(song: Song): void {
        if (this.status !== "playing") return;

        this.score += this.calculate_round_score(song);

        this.clurb.change_song(song);
        this.clurb.run_game_loop();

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
