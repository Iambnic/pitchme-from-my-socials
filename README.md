# Pitch Me: turn your Instagram or TikTok into your own personal website

**[Pitch Me](https://pitchme.club) is your personal pitch, as a website.** It gives you a free one-page site at `yourname.pitchme.page` that shows who you are, what you're like and why people would want to know you, for dating, making friends, or just saying hello. This repo has an AI agent skill that builds that page for you from your own socials: your captions, your photos, your humour.

Install the skill in your AI agent (Claude, Claude Code, or any agent that supports Agent Skills), connect it to Pitch Me, and say *"make my Pitch Me page from my Instagram"*. Your agent reads your posts, writes the page in your voice, draws an illustrated world around your photos, gives it a little game made from your interests and a soundtrack, and shows you a preview. Nothing goes live until you say so.

## What you get

- **A page that sounds like you.** The words come from how you actually write, with your slang and your jokes, kept short and readable.
- **A game made from your life.** Not a template: a small game built from what you post about, like plating your favourite dish, catching your costume pieces or dodging trees on your favourite run.
- **Your photos in an illustrated world.** A polaroid on a gondola, a plate on a candlelit table, a postcard on the fridge. It moves as you scroll and is designed for both phone and desktop.
- **A soundtrack** that fits each scene, off until a visitor turns it on.
- **Only true things.** Every fact comes from your posts or from what you tell your agent.

## How it works

1. **Sign up** at [pitchme.club](https://pitchme.club) and pick your username.
2. **Connect your AI** to Pitch Me: open [Connect your AI](https://pitchme.club/app/connect) and follow the steps for your app.
3. **Install this skill** in your agent (below).
4. **Ask:** *"Make my Pitch Me page from my Instagram."* Paste some captions and attach your favourite photos, or send your Instagram or TikTok data download. Your agent asks a few questions, pitches three ideas, builds the one you pick and shares a preview.
5. **Publish** when you're happy. Your page is live at `yourname.pitchme.page`.

## Install

### Claude (claude.ai and the Claude desktop app)

1. Download **[pitchme-from-my-socials.zip](https://github.com/Iambnic/pitchme-from-my-socials/releases/latest/download/pitchme-from-my-socials.zip)**.
2. In Settings → Capabilities, turn on **Code execution and file creation**.
3. Go to Customize → Skills → **+** → Create skill → **Upload a skill**, and choose the zip.
4. Connect Pitch Me: go to [claude.ai/customize/connectors](https://claude.ai/customize/connectors) → **+ Add** → Add custom connector, enter `https://pitchme.club/mcp`, and sign in to Pitch Me when asked.

Uploading your own skills needs a Pro, Max, Team or Enterprise plan. On Team and Enterprise, an admin may need to allow skills first.

### Claude Code

```bash
git clone https://github.com/Iambnic/pitchme-from-my-socials
mkdir -p ~/.claude/skills
cp -R pitchme-from-my-socials/pitchme-from-my-socials ~/.claude/skills/
```

Then connect Pitch Me with the token from [Connect your AI](https://pitchme.club/app/connect):

```bash
claude mcp add --transport http pitchme https://pitchme.club/mcp --header "Authorization: Bearer YOUR_TOKEN"
```

### Other agents (Codex, Cursor, GitHub Copilot, Antigravity and others)

Any agent that supports Agent Skills can use it. Copy the `pitchme-from-my-socials` folder into your agent's skills folder (`~/.agents/skills/` works for most of them), then connect your agent to `https://pitchme.club/mcp` by following the steps for it on [Connect your AI](https://pitchme.club/app/connect).

## Your data

- The skill only uses **your own** accounts and what you choose to give it. It never scrapes a profile or logs in to your accounts, and it won't build a page about someone else.
- It leaves out photos where other people can be identified (unless you say they're happy to appear), never includes children, and keeps out anything that gives away where you live, work or study.
- Your agent shows you a preview and publishes only when you say so. You can keep the page link-only or list it publicly.
- Pitch Me's [terms](https://pitchme.club/legal/terms) and [privacy policy](https://pitchme.club/legal/privacy) apply to your page.

## What's in this repo

```
pitchme-from-my-socials/
  SKILL.md           the skill: steps your agent follows
  references/        how to gather your posts, read your voice, invent your game, build and check the page
  kit/               small plain-JavaScript helpers your agent copies into your page:
                     play.js (game loop and controls), scene.js (illustrated scenes), music.js (generated music)
```

## Links

- Pitch Me: [pitchme.club](https://pitchme.club)
- The guide Pitch Me gives every AI agent: [pitchme.club/agents.md](https://pitchme.club/agents.md)
- Questions: support@pitchme.club

## License

[MIT](LICENSE). Pitch Me and the Pitch Me logo are not covered by the license.
