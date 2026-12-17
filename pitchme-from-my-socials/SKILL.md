---
name: pitchme-from-my-socials
description: Build the user's own Pitch Me page (pitchme.club, a one-page personal pitch site at yourname.pitchme.page) from their own Instagram or TikTok. Reads the captions and photos they share, writes the page in their own voice, draws an illustrated world around their photos, gives it a custom mini-game from their interests and a soundtrack, and publishes it through the Pitch Me MCP server when they approve. Use when someone asks to "make my Pitch Me page from my Instagram", "turn my socials into a page", "build my pitch page from my posts", or similar.
license: MIT
---

# Your Pitch Me page, from your socials

You're building the person's own Pitch Me page: a one-page site at `<username>.pitchme.page` that pitches *them*. Their posts already say who they are, so the page is made from them. Four things make it work:

1. **It sounds like them, and it makes sense.** The copy comes from how they actually write their captions, and still reads clearly to someone who has never seen their feed.
2. **It plays like them.** At least one custom game or interactive piece made from *their* world: their sport, their dog, their café, their running joke.
3. **It's true.** Every fact traces back to something they posted or told you. Nothing gets made up.
4. **It looks and sounds finished.** A living, illustrated world with their photos placed precisely inside it, a game that plays well, a soundtrack that fits the scenes, and a layout designed for both phone and desktop.

There's no template. The kit and references are raw material, not a menu. Less copy, more world: the art carries the page, and the words stay few and plain.

## What's in this skill

| File | Read it |
|---|---|
| `references/gather.md` | at step 2: getting their posts and photos without scraping |
| `references/dossier.md`, `references/voice.md` | at step 3: who they are, and how they write |
| `references/play.md` | at step 4: inventing their game |
| `references/build.md`, `references/craft.md` | before step 5: how to build, and the quality bar |
| `kit/play.js`, `kit/scene.js`, `kit/music.js` | at step 5: game loop and input, illustrated scenes, generated music. Copy them into the site's `js/`. `kit/example/` shows the play.js API. |

## Steps

### 1. Connect and look around
You need the Pitch Me MCP tools (`get_account`, `write_file`, `get_preview_url`, `publish`…). If they aren't available, tell the person to sign up at https://pitchme.club, open **Connect your AI** in their account (https://pitchme.club/app/connect), and follow the steps for this app. The MCP endpoint is `https://pitchme.club/mcp`. Then continue.

Call `get_guide` and follow it: its build rules (§5) and content policy (§6) always win over this skill. Then do its "start every session" steps: `get_account` (plan and limits), `get_site` and `list_files`. If their site already has real content, ask whether to rebuild it or keep parts. Never overwrite their work without asking.

### 2. Gather their material
Follow `references/gather.md`. Only their own accounts, only what they give you: pasted captions and attached photos, or their data download. Never scrape or log in. Along the way, ask these, one at a time like the guide's interview:
- **Who's the page for?** Dating, new friends, or a general "here's me".
- **Anything off limits?** Topics, people or places they'd rather leave out.
- **Where should people reach them?** Their handles for `<pm-socials>`.

### 3. Read them
Read everything they gave you: every caption, every photo, actually looked at. Write the dossier (`references/dossier.md`) and the voice profile (`references/voice.md` §1). Weight interests by evidence: something in 30 posts matters more than something in 1.

Then show them a short summary (what they're into, two or three stories, how they write, and the photos you'd use) and ask what's wrong or missing. They know themselves better than their feed does.

### 4. Pitch three ideas
Follow `references/play.md`. Write three concepts that really are different: different mechanics, page shapes and interests. For each, give the person a few lines: the world and how it changes as you scroll, the main game (what you do, what you collect and avoid, what it reveals at the end), the look (rendering style, palette, fonts, their little character) and the music (what that place would actually play). Recommend one and let them choose or mix.

### 5. Build
Follow `references/build.md` and `references/craft.md`, in this order:
1. **The world:** the cover and every scene, full-bleed, layered and moving, composed separately for phone and for desktop. Their photos placed in the scenes, each crop set by hand.
2. **Their little character,** then the game: title screen, stages, touch and keyboard controls, readable pickups and hazards, sound effects, an end card that pays off with a real fact or photo, "Play again".
3. **The soundtrack** and the Music button, matched to each scene.
4. **The words, last,** few and in their voice.

Write files with `write_file`: copy the kit files the page uses into `js/` exactly as they are (and check them, `build.md` "Files"), and send photos as base64 after resizing them. If you can't read the photo files, use the app-upload route in `build.md`.

### 6. Check it before they see it
- **Voice:** the swap test and the AI-habit check in `voice.md` §4–5. If you have a "humanizer" skill, run it on the copy with 5–10 of their captions as the writing sample.
- **Stranger read** (`craft.md` §8): every line, game text included, makes sense to someone who has never seen their feed, and the game's words match how it plays.
- **Facts:** everything traces to their posts or to what they told you. Cut the rest.
- **Look:** get a preview with `get_preview_url`. If you can drive a browser, check it at 390, 900, 1440 and 1920 px wide, play the game through on a phone-sized touch screen and on desktop with the keyboard, and scroll with the music on. Then answer the checklist at the end of `craft.md` and fix every "no". Anything you couldn't check goes on a short list for the person to check in step 7.

### 7. Preview, iterate, publish
Share the preview link (it lasts about an hour, so get a fresh one each time). Ask them to open it **on their phone and on a computer**, play the game, turn the music on, and go through anything on your list from step 6. Make the changes they ask for. Publish only when they explicitly say so, then handle the result the way the guide describes (§4). Set the title, one-line description, tags and visibility with `update_site_settings` (they become the link preview when it's shared), and suggest tagged links for where they'll share it (§7).

## Rules that hold for every page

- **The Pitch Me content policy (`get_guide` §6) applies in full.** The page is about an adult, its owner. Nothing sexual, even if their feed is spicy.
- **Only their own accounts and material.** Never scrape, never log in for them, never build a page about someone else.
- **Only what they posted or told you.** Don't guess their age, relationship status, job, religion, health or politics, and don't pull facts from the wider web. When something's missing, ask.
- **Their photos, not other people.** Leave out photos where someone else can be identified unless they say that adult is happy to appear, and never include an identifiable child. When quoting captions, take out other people's names and @handles unless they agreed. Skip sponsored and brand-heavy posts. Don't fill gaps with stock or AI images; draw original art instead.
- **No precise locations.** No home, school, workplace or live-location hints, and no places they go regularly (their usual café, gym, running route). A city or "the alps" is fine, and so is a venue they publicly reviewed once. Never pair a named business with criticism on the page.
- **Original art and games.** Take ideas from genres freely, but never copy a specific existing game, character or brand look. Make your own.
- **Plain JS, no build step, no network.** The Pitch Site sandbox (`get_guide` §5) silently breaks anything else.
- **Publish only with their explicit OK.**
