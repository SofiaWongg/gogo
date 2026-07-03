// React Component with DJ Deck for song selection
import { useEffect, useState } from 'react';
import {
    CurrentTrack,
    Track,
    Transition,
    TransitionScore,
    evaluateTransition,
    sampleTracks,
} from './djLogic';

const transitionTypes = [
    "Crossfade",
    "Fade",
    "Wipe",
    "Slide",
    "Swap",
    "Crossfade",
    "Fade",
];

function Deck() {
    const [currentTrack, setCurrentTrack] = useState<CurrentTrack | null>({track: sampleTracks[0], bpm: sampleTracks[0].bpm});
    const [trackB, setTrackB] = useState<Track | null>(null);
    const [transition, setTransition] = useState<Transition | null>(null);
    const [score, setScore] = useState<TransitionScore | null>(null);
    const [transitionType, setTransitionType] = useState<string | null>(null);
    const [search, setSearch] = useState<string>("");
    const [filteredTracks, setFilteredTracks] = useState<Track[]>(sampleTracks);
    const [transitionBpm, setTransitionBpm] = useState<number>(trackB?.bpm || 0);

    useEffect(() => {
        setFilteredTracks(sampleTracks.filter((track) => track.name.toLowerCase().includes(search.toLowerCase())));
    }, [search]);

    function submitTransition() {
        const submitted: Transition = {
            track_a: currentTrack?.track as Track,
            track_b: trackB as Track,
            current_track: currentTrack as CurrentTrack,
            transition_bpm: transitionBpm,
            transition_type: transitionType as string
        };
        setTransition(submitted);
        setScore(evaluateTransition(submitted));
    }

    return (
        <div className="deck">
            <div className="deck-header">
                <h1>DJ Deck</h1>
            </div>
            <div className="deck-body" style={{ display: 'flex', flexDirection: 'row'}}>
                <div className="track-a-container">
                    <h1>Track A</h1>
                    {currentTrack && (
                        <div className="current-track-info">
                            <h2>{currentTrack.track.id}</h2>
                            <p>{currentTrack.track.artist}</p>
                            <p>{currentTrack.track.name}</p>
                            <p>{currentTrack.track.genre}</p>
                            <p>{currentTrack.bpm}</p>
                        </div>
                    )}
                </div>
                <div className="track-b-container" style={{ border: "1px solid black" }}>
                    <h1>Track B</h1>
                    {trackB && (
                        <div className="track-b-info">
                            <h2>{trackB.id}</h2>
                            <p>{trackB.name}</p>
                            <p>{trackB.artist}</p>
                            <p>{trackB.genre}</p>
                            <p>{trackB.bpm}</p>
                        </div>
                    )}
                    {!trackB && (
                        // table list view with search bar
                        <div className="track-b-selection">
                            <input type="text" placeholder="Search for a track" onChange={(e) => setSearch(e.target.value)} />
                            <table>
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Artist</th>
                                        <th>Genre</th>
                                        <th>BPM</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredTracks.map((track) => (
                                        <tr key={track.id} onClick={() => setTrackB(track)}>
                                            <td>{track.name}</td>
                                            <td>{track.artist}</td>
                                            <td>{track.genre}</td>
                                            <td>{track.bpm}</td>
                                            <td><button onClick={() => setTrackB(track)}>Select</button></td>
                                        </tr>
                                    ))}
                                </tbody>  
                            </table>
                        </div>
                    )}
                </div>
                <div className='bpm-container'>
                    <h1>BPM</h1>
                    <h1>{transitionBpm}</h1>
                    <div className='bpm-selector'>
                        <button onClick={() => setTransitionBpm(transitionBpm - 1)}>-</button>
                        <input type="number" value={transitionBpm} onChange={(e) => setTransitionBpm(Number(e.target.value))} />
                        <button onClick={() => setTransitionBpm(transitionBpm + 1)}>+</button>
                    </div>
                    <button onClick={() => setTransitionBpm(trackB?.bpm || 0)}>Set BPM to Track B</button>
                </div>
                <div className='transition-type-container'>
                    <h1>Transition Effect</h1>
                    {transitionType && (
                        <div className='transition-type-info'>
                            <h2>{transitionType}</h2>
                        </div>
                    )}
                    <div className='transition-type-selector'>
                        {transitionTypes.map((type) => (
                            <button key={type} onClick={() => setTransitionType(type)}>{type}</button>
                        ))}
                    </div>
                </div>
                <button style={trackB && transitionBpm && transitionType ? { display: 'block' } : { display: 'none' }} onClick={submitTransition}>Submit Transition</button>
            </div>
            {score && transition && (
                <ScoreCard score={score} transition={transition} />
            )}
        </div>
    );
}

const BREAKDOWN_LABELS: Record<keyof TransitionScore['breakdown'], string> = {
    trackBpmMatch: 'Track BPM match',
    transitionBpmFit: 'Transition BPM fit',
    genreCloseness: 'Genre closeness',
    transitionQuality: 'Transition quality',
};

function ratingColor(total: number): string {
    if (total >= 85) return '#4caf50';
    if (total >= 70) return '#8bc34a';
    if (total >= 50) return '#ffc107';
    if (total >= 30) return '#ff9800';
    return '#f44336';
}

function ScoreCard({ score, transition }: { score: TransitionScore; transition: Transition }) {
    const color = ratingColor(score.total);
    return (
        <div className="score-card" style={{ marginTop: 24, maxWidth: 420 }}>
            <h2>Transition Score</h2>
            <p style={{ margin: '4px 0', opacity: 0.8 }}>
                {transition.track_a.name} → {transition.track_b.name} · {transition.transition_type} · {transition.transition_bpm} BPM
            </p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
                <span style={{ fontSize: 48, fontWeight: 'bold', color }}>{score.total}</span>
                <span style={{ fontSize: 20, color }}>{score.rating}</span>
            </div>
            <div className="score-breakdown" style={{ marginTop: 12 }}>
                {(Object.keys(score.breakdown) as (keyof TransitionScore['breakdown'])[]).map((key) => (
                    <div key={key} style={{ marginBottom: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                            <span>{BREAKDOWN_LABELS[key]}</span>
                            <span>{Math.round(score.breakdown[key] * 100)}</span>
                        </div>
                        <div style={{ height: 8, background: 'rgba(255,255,255,0.15)', borderRadius: 4 }}>
                            <div
                                style={{
                                    height: '100%',
                                    width: `${score.breakdown[key] * 100}%`,
                                    background: color,
                                    borderRadius: 4,
                                }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default Deck;
