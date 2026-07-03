// React Component with DJ Deck for song selection
import { useEffect, useState } from 'react';
import { CurrentTrack, Track, Transition, sampleTracks } from './djLogic';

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
    const [transitionType, setTransitionType] = useState<string | null>(null);
    const [search, setSearch] = useState<string>("");
    const [filteredTracks, setFilteredTracks] = useState<Track[]>(sampleTracks);
    const [transitionBpm, setTransitionBpm] = useState<number>(trackB?.bpm || 0);

    useEffect(() => {
        setFilteredTracks(sampleTracks.filter((track) => track.name.toLowerCase().includes(search.toLowerCase())));
    }, [search]);

    function submitTransition() {
        setTransition({
            track_a: currentTrack?.track as Track,
            track_b: trackB as Track,
            current_track: currentTrack as CurrentTrack,
            transition_bpm: transitionBpm,
            transition_type: transitionType as string
        });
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
        </div>
    );
}

export default Deck;
