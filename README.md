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
