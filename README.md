9pm deadline

music game
“gogo pachanga”

songs
DJ logic
Partiers

a fast-paced survival game

goal of the game: get to the end of the night without losing your crowd by choosing music to get the crowd going!

how do you get the crowd going?
- choose a song they like
- make sure the songs go together
- transition well between songs
- add the right effects
- read the room

Crowd Mechanisms
- Cheer
- Invite their friends
- Lights start strobing, smoke guns blow, confetti, bottle girls/boys, puppies everywhere
- Start dancing
- Buy drinks
- Stop dancing
- Move away from the dance floor
- Leave the club

What makes the game fun?
- There’s always music playing
- Easter eggs
- Discovering new music
- You get a good visual reward when you do good
- The game is easy to play

Game components:
Crowd:
-Party goers
-Club effects 
-Cheers 

DJ Booth:
-Current song
-Upcoming song list 
-Transitions 
-Noise effects 

LOGIC

System sequence:

OPENING:
Club opens
Opening track starts 
One party goer enters the club 
For 6 min: GAME LOOP (45s): 30s of the song - this is the time when the user should be picking the next song/transition 
10s of transition 
5s of enjoyment & crowd initial reaction 

30s of gameplay:
User chooses: -song from song list
-transition from transition list
-bpm
-current effects

Evaluation Logic:
Objective score:
-Distance in BPM (songs from each other)
-Distance in BPM (songs from track a)
-Distance in BPM (songs from track b)
-Genre closeness
-Transition used - audio processing 
-Time of day match
-Spotify stats?

Crowd score (per person):
-Genre match
-Age match 
-Current state (standing, dancing, sitting)


Things to implement:
Crowd
-UI
-partygoer generation logic 
-crowd evaluation logic
-distributuion of people

DJ
-Song selection logic
-Objective scoring logic 
-Song selection UI
-Sound effect selection UI 

Clurb 
-Time display 
-Dance floor display