# Craft: the quality bar

The page has one job: the person opens it and thinks "that's so me", and a visitor remembers it. "Nice for an AI" fails. Two pages made on Pitch Me show the bar:

- **"2026 Wrapped".** A cover that offers a choice: play (five retro games) or scroll (two minutes). The scroll version is one continuous illustrated world that turns from snowy slopes into a night city, a starry rooftop, a stadium and an old town. Photos ride a ski lift and paper planes. Ambient snow, stars and lanterns are always moving. There's a soundtrack with a "Music on" button.
- **"In parts".** One level per side of the person: a fly-through-the-skyline game, a day-in-the-life sim with shaded, detailed interiors, and a cartridge shelf you drag into a console that boots each of their projects on a CRT.

Learn the level of craft, never copy content: every person gets their own world.

**Start with a complete small version, then grow it.** One world with three to five scenes, one game, one song, working on phone and desktop, is a finished page. Add scenes, stages and a second song only once that works. Keep it smooth on a mid-range phone: no more than two animated canvases running at once (`scene.js` pauses scenes that are off screen).

## What makes a page work

### 1. One world, not a stack of cards
The whole page is one place with one art direction: one palette family, one rendering style (pixel, painterly, paper cut-out, risograph, claymation-ish, whatever suits the person) and one or two fonts. Each section is a full-bleed scene in that world. Text sits on small panels inside the scene. A dark background with rounded cards on it is the look to avoid.

### 2. Scenes with depth and life
- **Layers:** a sky gradient, a sun or moon with glow, at least two ridge or skyline layers in different tones, foreground details (trees, railings, rooftops, waves), light falling on one side.
- **Something always moving:** weather (snow, rain, petals, fireflies), twinkling stars, drifting clouds, a lift going up, a lantern rising, water shimmering. Slow and calm, never busy.
- **Change as you scroll:** time of day (morning to dusk to night), season, or a place turning into the next place. A transition between sections is a blend, not a hard cut.
- **Detail that rewards a closer look:** lit windows, a cat on a roof, their car parked outside, a small easter egg that responds to a tap.
- `kit/scene.js` gives you skies, glows, ridges with snow caps, skylines with lit windows, trees, clouds, water and ambient particles, all in their palette. Build on top of it and add your own drawing. Its defaults are a starting point, not a finished scene.
- **Finished means no visible glitches at any width:** no stair-stepped or jagged edges on smooth shapes, no flat placeholder bands with hard edges, no empty outlines that look like placeholders, no seams where layers meet, no repeating stamp patterns that ignore the shape beneath (snow follows each peak), and nothing important half off the screen unless it's clearly on its way in.

### 3. Their photos live in the world
Photos are objects in the scene: a polaroid on a gondola, a postcard on a pinboard, a frame on a gallery wall, a photo slipped into a passport, a plate on a table. A light tilt, a shadow, a short caption that sounds like them ("totally natural pose"). Don't lay photos out in a plain grid or carousel, and keep the person looking good.

Every photo is placed precisely, at every width. A selfie cropped to the top of someone's head inside a tiny window, sitting out of line with what holds it, ruins a whole cover.
- **The subject is whole and centred.** Their face (or the dish, or the dog) sits fully inside the frame with some room around it, never cut by an edge. Set each crop by hand (`object-position`, or the source rect in `drawImage`); never trust the default centre crop.
- **It reads at a glance.** At least about 110 px on its short side on a phone and 200 px on desktop; the desktop target is in §7. If the object holding it (a gondola window, a tiny frame) can't give it that, put the photo somewhere that can.
- **The frame matches its holder.** A photo in a window, a plate, a frame or a cabin is drawn from the same coordinates as that object, so it never floats off it or slides out of line as the screen resizes. Things that hang (a gondola on a cable, a frame on a nail) meet their support exactly.
- **Nothing covers or clips it.** No panel, button or screen edge cuts into a photo unless it's a deliberate overlap that still shows the face.

### 4. A little version of them
A small, cute, flattering character: chibi proportions, big friendly eyes, their real hair (parting, length, colour), their real signature outfit or gear. Detailed close-up faces look worse, not better: people hate them. The small cute sprite, scaled up, is what works. A pet or mascot from their posts is the second-best touch, and it must be cute. Never make anyone look heavier, older or sillier than their photos.

### 5. Games that are real games
- **Built to last a while.** A short, well-made game is better than three thin ones. Aim for one main game of 1–3 minutes, with stages that change the scene. Two or three small interactions elsewhere are enough.
- **Readable first.** What to collect glows, sparkles or is gold. What to avoid is outlined in red and looks angry. The player is always the most visible thing on screen. A game where you can't tell what anything is gets called unplayable.
- **Real genre mechanics with original art.** If it's a runner, it should feel like a good runner; if it's a lane racer, real perspective and lane markers. Never copy a specific game's look, characters or levels.
- **Game feel:** squash and stretch, particles on every hit or pickup, screen shake on a crash (off with reduced motion), a satisfying sound for each action (through `music.sfx`; it plays once the visitor has turned sound on with the Music button, so nobody gets surprise audio), speed that ramps up.
- **Its own screen:** a title screen in the world, a short "how to play" (one line per mechanic, three at most) with keyboard and touch hints, a pause or skip, an end card that pays off with a real fact or photo, "Play again".
- **Easter eggs:** something hidden for curious players (tap the moon three times, find the cat).
- **A way past it.** Most visitors won't play. Offer a choice on the cover (buttons "Play" and "Scroll down") and make sure scrolling past the game still tells the whole story. On one page, 14 of 22 visitors left at the game before that choice was added.

### 6. Music and sound
Every page has a soundtrack, made with `kit/music.js`, and it matches the vibe of the page: the world you drew, the time of day and the feeling of each scene, not a genre loosely tied to a hobby. A candlelit fine-dining page with a lo-fi hip-hop study beat under it feels wrong straight away.

- **Ask what that place would actually play.** Name the real-world music a visitor would hear in the scene (a small restaurant at night plays soft bossa or jazz piano; a beach bar plays warm surf guitar; an arcade plays chiptune; a theatre plays swung pit-band jazz), then write that with the kit's instruments. Decide the genre, bpm, instruments and chord colour with the concept, and build exactly that.
- **Don't default to beats.** A drum-machine kick and snare in busy 16ths reads as a study beat or a club. Use it only when the world really is a club, gym or street. Gentle worlds get gentle percussion (a rim click, a shaker, brushes) or none.
- **Follow the page's arc.** If the scenes change mood (a sunny cover, night cities, a morning kitchen), the soundtrack changes with them: a song per mood, chosen by an IntersectionObserver on the sections. Switch softly, and never restart the song that's already playing:
  ```js
  function setSong(next) {
    if (next === current) return;
    current = next;
    if (!music.isPlaying()) { music.song(next); return; }
    music.duck(true);
    setTimeout(() => { music.song(current); music.duck(false); }, 600);
  }
  ```
- **Make it musical.** Check the melody against the chords bar by bar so nothing clashes. Write 8–16 bars that loop without getting annoying, and keep it quiet under the page.
- **Check it.** If you can run a browser, render each song offline with `Music.render` (bottom of `kit/music.js`) to confirm there's no clipping and no gaps. Scroll the page with music on to hear every switch, or ask the person to.
- A floating "Music on" button that stays reachable (fixed bottom corner, out of the way of text and controls). Off until pressed: browsers block autoplay, and that's fine. Hide it while the last section is in view (an IntersectionObserver on the final `data-pm-section`), because Pitch Me adds its own card and links after your content and nothing may cover them.
- Game sound effects through `music.sfx`. Duck the music while a photo card or modal is open.
- Never use real songs or audio from their posts.

### 7. Desktop and phone are both first-class
Design both on purpose, and check both every time you change the layout, at 390, 900, 1440 and 1920 px wide.
- **Phone (375–430 px):** most visitors arrive from Instagram, so it has to be great here. Panels stack over the scene, photos are smaller, and the game fills the width with on-screen controls that are at least 52 px. No landscape-only layouts.
- **Desktop (1280–1920 px) is its own composition, not the phone layout scaled up.** Scenes go full width with the panel on one side and photos on the other. A 430 px panel with 17 px text and small photos sitting low in a wide scene, with the top half empty, reads as unoptimised. At 1440 px aim for body text around 19–20 px and headings 48 px or more; main photos around 400–550 px on their short side, placed into the scene (on the table, in the window, on the wall) and spread through the height, not lined up along the bottom. The game sits in a landscape or near-square frame that uses the width (a console, a TV, a counter, a window in the world), with its instructions and keyboard controls beside it. Nothing is a phone-width column floating in the middle of a wide screen.
- Look at each section at a time, screen-sized, and ask whether a designer would have composed it for that screen.

### 8. Words: few, theirs, and clear
The world does the talking, so the copy stays small. See `voice.md`: one concept, used lightly; a short label, a title and two or three plain sentences per panel; their own words where possible. When a theme starts naming everything (every heading a film term, every button a pun), cut it back. Don't force the metaphor.

Few words still have to make sense. Lifting captions word for word isn't enough: a page stitched from in-jokes reads as nonsense to anyone who doesn't follow them. Their jargon is welcome, but every line has to make sense and read well. Say what a series or character is before quoting it, set up a joke before the punchline, and make sure every game label and message matches what the game actually does.

## Before you call it done

Answer honestly, and fix every "no". If you can't check an item yourself (no browser, no sound), don't answer yes: list it for the person to check when they look at the preview.

- Would this sit next to the two example pages without looking cheaper?
- Is every section a scene, or are some still cards on a flat background? Is something moving in every screen?
- Is the art free of jagged edges, placeholder bands, empty outlines and things cut off at the edge?
- Can someone who has never seen the game tell what to collect and what to avoid within two seconds?
- Does the little character look like them, and look good?
- Is every photo's subject whole, centred and big enough to read, and lined up with the object holding it, on phone and desktop?
- Is desktop composed for desktop at 1440, and does it hold together at 900 and 1920? Is the phone layout great at 390?
- Read every string, game text included, as a stranger who has never seen their feed: does each line make sense on its own, is every in-joke set up, and do the game's words match how it plays? Any labels or puns that make you wince?
- Does the music sound like the place on screen in each scene, and would you leave it on while reading?
