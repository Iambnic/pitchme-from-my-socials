# Building the site

Read the Pitch Me guide (`get_guide`) §5 (build rules) and §6 (content policy) before writing anything. They're the platform's rules and they win over anything here. `craft.md` is the bar the page is judged against. This file adds how to build a page made from someone's socials.

## Files

The site's files, written with the Pitch Me `write_file` tool (or into a local `site/` folder first):

```
index.html        one page; the entry point
style.css         optional; inline <style> is fine for small pages
js/play.js        a copy of kit/play.js: game loop, input, game feel
js/scene.js       a copy of kit/scene.js: skies, ridges, skylines, trees, water, weather, scroll-driven palettes
js/music.js       a copy of kit/music.js: generated soundtrack, sound effects, the Music button
js/<name>.js      one file per game or interactive piece
img/              resized photos and any SVG or PNG art
```

Copy the kit files the page uses exactly as they are. After writing each one, `read_file` it back and check its length and its first and last lines match the original. Relative paths only. No external URLs except Google Fonts and the allowed embeds; the sandbox silently blocks anything else.

**Photos:** resize to about 1600 px on the long side and compress to under about 400 KB each (JPEG quality around 72). On a Mac, `sips -Z 1600 -s format jpeg -s formatOptions 72 in.jpg --out img/name.jpg`; anything else that resizes works too. Binary files go through `write_file` as base64. Ask for JPEG or PNG, not HEIC (on an iPhone, share photos as "Most Compatible", or screenshot them). If you can't read the image files they attached (some chat apps show you the picture but not the file), ask them to upload the photos in the Pitch Me app instead: Code mode → Upload puts them in `media/`. Find them with `list_files` and use `media/<name>`.


## Page structure

- **A cover that's unmistakably them in the first screen,** on a phone and on desktop: an illustrated scene of their world with their little character in it (or their best photo inside it), their name, and one line in their voice. If there's a main game, the cover offers the choice with two plain buttons, "Play" and "Scroll down".
- **Every section is a full-bleed scene** in the same world, with a small text panel and their photos placed inside it (`craft.md` §1–3). Sections blend into each other as you scroll.
- **The signature piece early,** in the first two or three screens, because that's where the "oh this is me" moment lands. Don't bury it under an about section.
- **Real content in between:** stories, facts and photos from their posts, shaped by the page's concept (a menu has dishes; a passport has stamps).
- **A way to reach them at the end:** `<pm-socials>` with their real handles, and `<pm-like>` with a short label that sounds like them. `<pm-form>` only when the owner is on Pro and asks for one.
- **Every major section gets `data-pm-section` and `data-pm-label`; every game or interaction gets `data-pm-interactive`;** every important link gets `data-pm-link`.
- Set the `--pm-*` style tokens on `:root` from the page's own palette and fonts, so components and the editor follow the page's look.

## Games and interactions

- **Desktop and phone layouts are both designed,** not one stretched into the other (`craft.md` §7). Canvas games scale to their frame, with on-screen controls on touch devices and keyboard hints on desktop.
- **A soundtrack** with `music.js`, a fixed "Music on" button, and sound effects in the game (`craft.md` §6).
- **DOM or canvas, whichever suits the piece.** Sticker books, chat sims, menus, quizzes, card flips and drag-and-drop are usually better as DOM: real buttons, readable text, accessible for free. Action games use canvas with `kit/play.js`.
- **With `play.js`:** read the header comment in `kit/play.js` for the API, and `kit/example/` for a working page. The example only shows how the API fits together. Don't copy its game, layout or look.
- **The game sits in the page.** No full-screen takeover, no scroll lock. `play.js` keeps the page scrollable until the game starts.
- **Start and end screens are DOM overlays** with real `<button>`s, the end screen moves focus to "play again", and the result goes to `Play.announce`.
- **Keyboard works too:** arrows or space for action games, tab and enter for DOM ones.
- **Reduced motion:** check `g.reduced` (or the media query) and tone down shake, parallax and particles.
- **Easy first stage, then a ramp; the payoff on every ending.**
- **Sound:** `music.sfx()` for jumps, pickups, hits and wins (it follows the Music button: no sound until the visitor turns it on); `music.duck(true)` while a photo card or modal is open. Never real songs or audio from their posts. The soundtrack itself follows `craft.md` §6. (`kit/example/` uses `Play.tone` because it has no `music.js`; on a real page, use `music.sfx`.)
- **Analytics:** `play.js` tracks start and end on its own. For DOM pieces, call `window.Pitch Me?.track("<name>", {...})` on the meaningful moment. Never send personal data.

## Art

- **Draw everything yourself:** canvas scenes (`scene.js` plus your own drawing), SVG, or pixel sprites (`Play.sprite`). Their photos are the only raster images from outside.
- **Pixel art:** draw at a low logical resolution (320–480 wide) with `pixel: true`, and let CSS scale it up crisply. Shade with three tones per material, use soft dark outlines (a deep purple or brown, not black) and drop shadows where things touch the ground.
- **Match their aesthetic, not ours.** The palette comes from their grid. Type pairing: Google Fonts, two families at most, chosen for the concept (check the characters render clearly at small sizes, especially pixel fonts).
- **Put in the effort.** Shading, a few frames of animation, small idle motion and a background with depth are what make a page feel custom instead of templated. Flat grey rectangles read as a prototype, and any glitch in the art reads as unfinished (`craft.md` §2).
- **Make a little version of them:** a cute chibi character with their real hair, signature outfit or gear, plus their pet if they have one. It's the single most "made for me" touch. Keep it small and cute rather than a detailed face (detailed faces look worse, not better), and keep it flattering.

## Quality bar

`references/craft.md` sets the visual and game bar. The basics: designed for 375–430 px and for 1280–1920 px. Tap targets 44 px or bigger, body text 16 px or bigger, AA contrast, visible focus, a single `<h1>`, meaningful `alt`, `lang` set. Photos under about 400 KB, each crop set by hand (`craft.md` §3), `loading="lazy"` below the fold. A good `<title>` and `<meta name="description">`, in their voice. The page has to scroll to its end with nothing fixed over the last screen, because the platform adds its footer there.
