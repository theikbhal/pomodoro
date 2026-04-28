# Grove — Gamified Pomodoro 🌲🌊🏝️

A nature-themed Pomodoro timer with gamification, daily + per-session notes, and a timeline view. Pure HTML/CSS/JS — no build step, no backend.

## Features

- **Customizable cycle** — defaults to 45 min focus / 15 min break
- **Three themes** — Forest 🌲, Ocean 🌊, Island 🏝️
- **Gamification** — XP, levels, daily streaks, achievements, growing garden
- **Notes** — daily journal + per-pomodoro reflection
- **Timeline** — see today's sessions with timestamps
- **Notifications** — sound chime + optional browser notifications
- **Spacebar shortcut** — start/pause without clicking
- **Offline-first** — everything saved to `localStorage`

## Run locally

Just open `index.html` in a browser, or:

```bash
python3 -m http.server 8000
# visit http://localhost:8000
```

## Deploy to Vercel

This is a static site — Vercel serves it as-is. After pushing to GitHub:

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import the repo
3. Click **Deploy** (no settings needed)

## Tech

- Vanilla JS, no framework
- CSS custom properties for theming
- LocalStorage for persistence (key: `grove.v1`)

## Roadmap

- [ ] Weekly stats / heatmap
- [ ] Task list with estimates
- [ ] Background ambient sounds
- [ ] Cloud sync (optional)
