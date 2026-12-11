# Web Developer Portfolio — with Secure Admin Dashboard

A polished, responsive portfolio website for a web developer, with a login-protected admin dashboard so you can edit all content (text, services, skills, projects, images, contact details and social links) **without touching code**.

## Features

**Public website**
- **Home** — editable name, headline, bio, availability badge, and buttons to your work & contact
- **About** — editable background, approach and areas of interest
- **Services** — fully editable list of frontend & backend development services (add / edit / remove / reorder)
- **Skills** — editable categories: languages, frameworks, platforms, tools
- **Projects** — editable project cards with image, description, technologies, demo & code links
- **Contact** — editable email/location, social links, and a validated contact form (messages stored in the dashboard)
- Modern design, responsive on phones / tablets / desktops, accessible (skip link, focus styles, ARIA labels, reduced-motion support)

**Admin dashboard (`/admin`)**
- Secure username + password login (bcrypt-hashed password, server-side sessions, rate-limited login)
- Edit every piece of content in forms — no code editing needed
- **Save Draft → Preview Draft → Publish** workflow (visitors only ever see published content)
- Manage contact-form messages (read / reply / delete)
- Change your password anytime
- All validation happens **server-side**; secrets never reach the frontend

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
#    → edit .env and set SESSION_SECRET to a long random string
#      (generate one with:  openssl rand -hex 32)

# 3. Create your admin account
npm run create-admin
#    → choose a username and a password of at least 10 characters

# 4. Run the website
npm start
```

- Website: http://localhost:3000
- Admin dashboard: http://localhost:3000/admin

For development with auto-restart: `npm run dev`

## First-time setup checklist

1. Log in at `/admin` — your name, phone, email and DANQEL DIGITAL INSTITUTE certification are already filled in. Review them and adjust the headline or bio if you like.
2. Open **Contact & Socials** — your phone (08153485954) and email are set; add your profile links (GitHub, LinkedIn, X…) when ready.
3. Open **Services** — edit or delete any service that doesn't match what you offer.
4. Open **Skills** — the site currently shows **no claimed skills** on purpose. Add only the technologies you actually know.
5. Open **Projects** — replace the clearly-marked placeholder projects with your own (title, description, image URL, technologies, links).
6. Click **Save Draft**, then **Preview Draft** to review, then **Publish** to go live.

## Project images

Project images can be:
- any **public image URL** (e.g. a screenshot hosted online), or
- a **local file**: put it in `public/uploads/` (create the folder) and use the path `/uploads/your-image.png` in the project's Image URL field.

## Data & security notes

- Content is stored in `data/content.json` (published), `data/draft.json` (unpublished edits) and `data/messages.json` (contact form).
- The admin password is stored **only as a bcrypt hash** in `data/admin.json` — never in plain text.
- `SESSION_SECRET` lives in `.env`, which is **git-ignored** and never served to the browser.
- All admin routes (`/api/draft`, `/api/publish`, `/api/messages`, …) require a logged-in session; login attempts are rate-limited.
- Form inputs are validated and sanitised on the server before being saved.
- Never commit `.env` or `data/admin.json` to version control.

## Email delivery (optional)

By default, contact-form messages are **stored in the admin dashboard** (Messages tab) — no email service required. If you'd like email notifications as well, plug your provider (e.g. Nodemailer + SMTP) into the `/api/contact` handler in `server.js` using the optional `SMTP_*` variables in `.env`.

## Changing or resetting your password

- **While logged in:** use the **Settings** tab in the dashboard.
- **Forgot password:** run `npm run create-admin` again — it overwrites the old credentials.

## Putting this on GitHub

The project is a ready-to-push Git repository (commit `568f9dc`, branch `main`).

**Step 1 — Create an empty repository on GitHub**
1. Go to [github.com/new](https://github.com/new)
2. Repository name: e.g. `portfolio`
3. Choose Public or Private
4. **Do NOT** add a README, .gitignore or license (the project already has them)
5. Click **Create repository**

**Step 2 — Push the code**

From a terminal in the project folder (on your computer, or here in the workspace):

```bash
./push-to-github.sh https://github.com/YOUR-USERNAME/portfolio.git
```

Or manually:

```bash
git remote add origin https://github.com/YOUR-USERNAME/portfolio.git
git branch -M main
git push -u origin main
```

**Authentication:** GitHub will ask for your username and a **Personal Access Token** (not your password):
1. GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**
2. Select only the new `portfolio` repository, grant **Contents: Read and write**
3. Copy the token and use it as the password when pushing

> Tip: if you have the GitHub CLI (`gh`) installed, `gh repo create portfolio --public --source=. --push` does everything in one command.

**Note:** `data/admin.json` (your login), `.env` and `data/messages.json` are intentionally excluded from Git — never commit them. After cloning on a server, run `npm run create-admin` to set up login there.

## Deployment — Render.com (recommended, step-by-step)

This app needs a Node.js server (admin dashboard, contact form), so **Render** is a great free host. Follow these exact steps:

### Step 1 — Create the service
1. Go to **https://render.com** → **Get Started for Free** → **Sign up with GitHub**
2. In the dashboard: **New +** → **Web Service**
3. Choose **Build and deploy from a git repository** → **Next**
4. Find **my-frontend-portfolio** → **Connect**
   *(If it's not listed, click **Configure account** and give Render access to that repository)*

### Step 2 — Settings
- **Name:** `my-frontend-portfolio`
- **Region:** Frankfurt (EU) *(closest to Lagos — any region works)*
- **Branch:** `main`
- **Runtime:** Node
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Instance Type:** **Free**

### Step 3 — Environment variables (click + Add)
| Key | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `SESSION_SECRET` | `7ba4502f67238756cea475d0c3c66cc2bb1e2eb30ee20183a04d6e8429a3b80d` |
| `ADMIN_USERNAME` | `admin` *(or another username)* |
| `ADMIN_PASSWORD` | *(choose a strong password and type it here — 10+ characters)* |
| `GIT_TOKEN` | *(see Step 3a)* |
| `GIT_REPO` | `smilesakinkunmi-1/my-frontend-portfolio` |

**Step 3a — GIT_TOKEN (keeps your edits safe):** Render's free tier erases saved files on every re-deploy. With this token, clicking **Publish** in your admin dashboard backs up your content to GitHub automatically. Create a token at **https://github.com/settings/personal-access-tokens/new**:
- Repository access: **Only select repositories** → **my-frontend-portfolio**
- Permissions → **Contents** → **Read and write** ← *the important one!*
- Generate and paste the value here

### Step 4 — Deploy
1. Click **Create Web Service** and wait ~3 minutes for "Live"
2. Your website: `https://my-frontend-portfolio.onrender.com`
3. Your admin dashboard: `https://my-frontend-portfolio.onrender.com/admin` (log in with the ADMIN_USERNAME / ADMIN_PASSWORD you set)

### Notes
- **Netlify:** remove/unlink this repo from Netlify — it can only serve static files and would show a broken page. Render runs the full app.
- **Contact messages:** they appear in the admin dashboard. For reliable delivery to your inbox, add Gmail SMTP (below). Recommended, since the free tier can clear stored messages on re-deploys.
- **Cold starts:** free instances sleep after inactivity — the first visit of the day can take ~30 seconds. Render's paid plan ($7/mo) removes this.
- **After every Publish:** the site updates on GitHub and Render re-deploys automatically (~1–2 minutes).

### Gmail SMTP (optional, recommended)
1. Google Account → Security → 2-Step Verification → **App passwords** → create one for "Mail"
2. Add these env vars on Render: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=your@gmail.com`, `SMTP_PASS=the-app-password`, `MAIL_TO=your@gmail.com`

## Deployment

Works on any Node.js host (Railway, Render, Fly.io, a VPS, etc.):

1. Upload the project (excluding `node_modules`).
2. Set `NODE_ENV=production` and a strong `SESSION_SECRET` in the host's environment variables.
3. Run `npm run create-admin` once on the server (or set `ADMIN_USERNAME` / `ADMIN_PASSWORD` env vars and run it non-interactively).
4. Start with `npm start`. Remember to serve over **HTTPS** in production so the secure session cookie works.

## Tech stack

- **Backend:** Node.js + Express, express-session, bcryptjs, helmet, express-rate-limit
- **Storage:** flat JSON files (no database needed — easy to back up and edit)
- **Frontend:** plain HTML / CSS / JavaScript — fast, no build step
