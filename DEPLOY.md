# Deploying Grove

You run **3 commands total** in your Mac Terminal. After that, future updates = 1 command.

---

## 🚀 First-time setup (run these 3 in order)

Open Terminal (Cmd+Space → "Terminal"), then:

### 1. Install + auth (run once, ever)

```bash
cd ~/workspace/projects/pomodoro
./install.sh
```

This:
- Installs `gh` (GitHub CLI) and `vercel` (Vercel CLI) via Homebrew + npm
- Walks you through Google SSO login for both — two browser tabs will open, sign in with `theikbhal@gmail.com`
- Skips anything already installed/authed

### 2. First deploy (run once)

```bash
./deploy.sh
```

This:
- Wipes the broken `.git` (cross-mount sandbox quirk) and reinits cleanly
- Creates the GitHub repo `pomodoro` and pushes
- Deploys to Vercel as a production build
- Prints your **live URL** at the end

### 3. Done!

Paste the live URL back into Cowork and we keep evolving.

---

## 🔁 Future updates (every time after)

When I edit the app from Cowork (e.g. "add a heatmap"), you just run:

```bash
./push.sh "added heatmap"
```

That commits + pushes. Vercel auto-rebuilds in ~30 sec.

---

## 🐛 If something fails

| Problem | Fix |
|---|---|
| `brew: command not found` | The install script will install Homebrew first — just say yes to its prompts |
| `gh auth login` opens but doesn't return | Cancel with Ctrl+C, retry. Some firewalls block the device-flow port |
| `vercel login` doesn't open browser | Run `vercel login --github` instead |
| `gh repo create` says repo exists | The script handles this — it just pushes to the existing repo |
| Anything else | Paste the error back to me and I'll patch it |

---

## What's in this folder

- `install.sh` — one-time tool install + auth
- `deploy.sh` — first-time deploy (creates repo, pushes, deploys)
- `push.sh` — incremental updates (run after every change)
- `index.html` / `styles.css` / `app.js` — the actual app
- `vercel.json` — Vercel build config (just two lines)
- `.gitignore` — standard ignores
- `README.md` — features + roadmap
