export enum Genre {
    ROCK = 'rock',
    POP = 'pop',
    REGGEATON = 'reggaeton',
    HIPHOP = 'hiphop',
    EDM = 'edm',
    RNB = 'rnb',
    TECHNO = 'techno',
    INDIE = 'indie',
}

export interface Song {
    genre: Genre;
    age: number;
}

enum ScoreCriteria {
    GENRE,
    AGE,
    DANCEABILITY,
}


// Help me define thresholds for partygoer actions:
// Happiness score of 4 or higher and partigoers can start to move a bit
//Score of 8 and parygoers start to dance 
//score of - 2 partygoers will cry
//score of - 4 partygoers will leave the party


export class Partygoer {
    name: string;
    age: number;
    gender: string;
    favorite_music_genres: Genre[];
    least_favorite_music_genres: Genre[];
    happiness: number;

    constructor(
        name: string,
        age: number,
        gender: string,
        favorite_music_genres: Genre[],
        least_favorite_music_genres: Genre[],
    ) {
        this.name = name;
        this.age = age;
        this.gender = gender;
        this.favorite_music_genres = favorite_music_genres;
        this.least_favorite_music_genres = least_favorite_music_genres;
        this.happiness = 0.5;
    }

    calculate_song_score(song: Song): number {
        let score = 0;

        for (const criteria of Object.values(ScoreCriteria).filter(
            (value): value is ScoreCriteria => typeof value === 'number',
        )) {
            if (criteria === ScoreCriteria.GENRE) {
                if (this.favorite_music_genres.includes(song.genre)) {
                    score += 1;
                } else if (this.least_favorite_music_genres.includes(song.genre)) {
                    score -= 1;
                }
            } else if (criteria === ScoreCriteria.AGE) {
                if (song.age === this.age) {
                    score += 2;
                } else if (song.age === this.age - 10) {
                    score += 1;
                } else if (song.age === this.age + 10) {
                    score += 1;
                } else {
                    score -= 1;
                }
            }
        }

        return score;
    }

    update_happiness(current_happiness: number, song: Song): void {
        const song_score = this.calculate_song_score(song);
        this.happiness = (song_score + current_happiness) / 2;
    }
}


export enum PartygoerAction {
    IDLE = 'idle',
    MOVE = 'move',
    DANCE = 'dance',
    CRY = 'cry',
    LEAVE = 'leave',
}

const HAPPINESS_THRESHOLDS = {
    DANCE: 8,
    MOVE: 4,
    CRY: -2,
    LEAVE: -4,
};

export class Clurb {
    partygoers: Partygoer[];
    current_song: Song;

    constructor(partygoers: Partygoer[], current_song: Song) {
        this.partygoers = partygoers;
        this.current_song = current_song;
    }

    // Loop that triggers movements/actions for partygoers based on their happiness
    run_game_loop(): void {
        for (const partygoer of this.partygoers) {
            partygoer.update_happiness(partygoer.happiness, this.current_song);
        }

        this.partygoers = this.partygoers.filter(
            (partygoer) => this.get_action(partygoer) !== PartygoerAction.LEAVE,
        );
    }

    get_action(partygoer: Partygoer): PartygoerAction {
        if (partygoer.happiness <= HAPPINESS_THRESHOLDS.LEAVE) {
            return PartygoerAction.LEAVE;
        }
        if (partygoer.happiness <= HAPPINESS_THRESHOLDS.CRY) {
            return PartygoerAction.CRY;
        }
        if (partygoer.happiness >= HAPPINESS_THRESHOLDS.DANCE) {
            return PartygoerAction.DANCE;
        }
        if (partygoer.happiness >= HAPPINESS_THRESHOLDS.MOVE) {
            return PartygoerAction.MOVE;
        }
        return PartygoerAction.IDLE;
    }

    change_song(song: Song): void {
        this.current_song = song;
    }
}
