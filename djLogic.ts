// Song selection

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
}

export interface Transition {
    track_a: Track;
    track_b: Track;
    current_track: CurrentTrack;
    transition_type: string;
    transition_bpm: number;
}

// Evaluation Logic:
// Objective score:
// -Distance in BPM (songs from each other)
// -Distance in BPM (songs from track a)
// -Distance in BPM (songs from track b)
// -Genre closeness
// -Transition used - audio processing 
// -Time of day match
// -Spotify stats?
function calculateObjectiveScore(transition: Transition): number {
    return 0;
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