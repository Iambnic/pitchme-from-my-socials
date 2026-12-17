# Gathering their material

The page is built from the person's **own** accounts, with material they give you. Never scrape a profile, log in to their accounts, or collect anyone else's posts. If the account isn't theirs, stop: a Pitch Me page is always about its owner.

Offer the options in this order and let them pick. Mixing them is fine.

## 1. Paste and attach (fastest, a few minutes)

Ask them to paste 20 or more captions they've written (newest first is easiest), and to attach photos and a few screenshots: their profile and bio, their grid, and any story highlight covers. Their replies to comments are the most natural writing there is, so a few of those help a lot.

## 2. Download their data (most complete)

Both apps can export the person's own data. It takes from a few minutes to a day to arrive, by email or in the app. Menu names shift between app versions; searching the app's settings for "Download your information" (Instagram) or "Download your data" (TikTok) finds it.

- **Instagram:** Settings → Accounts Center → Your information and permissions → Download your information → Download or transfer information → their Instagram account → Some of your information → **Content** (posts and reels) and **Your Instagram activity → Comments** (their own comments are great voice data) → Download to device → Format **JSON**, media quality **Medium**, a date range of the last year or two.
- **TikTok:** Settings and privacy → Account → Download your data → **JSON**. If it offers categories, pick only profile and posts or videos.

When they send the file (usually a ZIP), unzip it and read only what you need. The layout changes over time: look for the posts or videos JSON files (captions are usually in a `title` or `Desc` field, with timestamps), their own comments, and the media folders. Instagram's export includes their photos; TikTok's has video descriptions, not videos.

- **Never open** direct messages, other people's comments, login, device, location or ad history, even if they're in the file.
- **Garbled emoji or accents** (like `Ã°Â...`): the export stored UTF-8 as Latin-1. Re-decode the text (Latin-1 bytes → UTF-8) before quoting anything, because their exact text is the voice.
- **Too big to send, or you can't unzip it?** Ask for just the posts JSON file plus the photos they'd like on the page.

## 3. Just talk

If they don't post much, the Pitch Me guide's interview (`get_guide` §3) carries the page instead, and their photos come from what they attach.

## How much is enough

- **About 20 captions** across at least two months, and their bio.
- **About 6 photos** where they're the only identifiable person (12 or more is better).

Less is fine, but say what's thin and fill the gaps by asking them, never by guessing.

## Filing it

If you can write files, keep everything in a working folder so nothing gets lost between steps:

```
captions.md     one caption per block, newest first, separated by a line with ---, each starting with
                [ig 2026-11-30] or [tiktok 2026-11-28 · 412k views]. Keep their exact text: spelling,
                casing, emoji and hashtags. The mess is the voice. For reels and TikToks, add on-screen
                text and what they say as "> on screen: …" and "> said: …".
photos/         their photos, original files
screens/        screenshots of their profile, grid and highlights
dossier.md      who they are, with sources (references/dossier.md)
voice.md        how they write (references/voice.md §1)
```

If you can't write files, keep the dossier and voice notes in the conversation.

## Photos and other people

Go through every photo with them. Leave out any photo where someone else can be identified unless the person says that adult is happy to appear, and never include an identifiable child, even with their OK. Leave out sponsored posts and brand-heavy shots too. Point out anything that gives away where they live, work or study (a street sign, a building, a uniform, a view from a window) and ask before using it. When you quote a caption, take out other people's names and @handles unless they confirm that person agreed.
