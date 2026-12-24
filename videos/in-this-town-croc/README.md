# In This Town: the croc who couldn't hug

A 69-second vertical (1080x1920) blocky 3D short. Everything is drawn in code (three.js); the story, music and sound effects are original.

- `in_this_town_croc.mp4`: the finished video
- `story.json`: narration, one entry per shot
- `audio.py`: voice (edge-tts), word timings, synthesised music and sound effects
- `scene.js`: characters, town and every shot
- `render.cjs`: renders frames in headless Chromium and encodes the MP4

Rebuild (needs Python with `edge-tts` and `numpy`, Node with `playwright`, FFmpeg):

    npm install
    python3 audio.py
    node render.cjs                # full video, in build/
    node render.cjs stills 2.8 39  # check single moments (seconds)
