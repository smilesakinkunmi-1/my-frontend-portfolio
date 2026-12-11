require('dotenv').config();
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, 'data');
const CONTENT_FILE = path.join(DATA_DIR, 'content.json');
const DRAFT_FILE = path.join(DATA_DIR, 'draft.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');
const MESSAGES_FILE = path.join(DATA_DIR, 'messages.json');

// ---------- helpers ----------
function readJSON(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    console.error('Failed to read', file, e.message);
    return fallback;
  }
}
function writeJSON(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}
function ensureDataFiles() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(CONTENT_FILE)) {
    writeJSON(CONTENT_FILE, { site: {}, services: [], skills: [], projects: [], socials: [] });
  }
  if (!fs.existsSync(DRAFT_FILE)) {
    writeJSON(DRAFT_FILE, readJSON(CONTENT_FILE, {}));
  }
  if (!fs.existsSync(MESSAGES_FILE)) writeJSON(MESSAGES_FILE, []);
}
ensureDataFiles();

// Create the admin account from environment variables on first start.
// Useful on hosts without a terminal (e.g. Railway / Render free tier).
// Logs loudly when the configuration is incomplete so it can be fixed in the host's Variables tab.
async function ensureAdminFromEnv() {
  if (fs.existsSync(ADMIN_FILE)) return;
  const u = String(process.env.ADMIN_USERNAME || '').trim().slice(0, 80);
  const p = String(process.env.ADMIN_PASSWORD || '');
  if (!u && !p) {
    console.warn('[setup] No admin account yet and ADMIN_USERNAME / ADMIN_PASSWORD env vars are not set.');
    console.warn('[setup] → Add them in your host\'s Variables tab (password must be at least 10 characters), or run: npm run create-admin');
    return;
  }
  if (!u || !p) {
    console.warn(`[setup] ADMIN_USERNAME and ADMIN_PASSWORD must BOTH be set (got ${u ? 'username' : 'no username'}, ${p ? 'password' : 'no password'}) — admin account NOT created.`);
    return;
  }
  if (p.length < 10) {
    console.warn(`[setup] ADMIN_PASSWORD is too short (${p.length} characters) — it must be at least 10 characters. Admin account NOT created.`);
    return;
  }
  writeJSON(ADMIN_FILE, { username: u, passwordHash: await bcrypt.hash(p, 12), createdAt: new Date().toISOString() });
  console.log(`[setup] ✓ Admin account "${u}" created from environment variables.`);
}

// Commit data/content.json to GitHub so published content survives redeploys
// on hosts with ephemeral storage (e.g. Railway / Render free tiers).
async function syncContentToGitHub() {
  const token = process.env.GIT_TOKEN;
  const repo = process.env.GIT_REPO;
  if (!token || !repo) return false;
  const [owner, name] = repo.split('/');
  if (!owner || !name) return false;
  const base = `https://api.github.com/repos/${owner}/${name}/contents/data/content.json`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'portfolio-website',
    'Content-Type': 'application/json',
  };
  const contentB64 = Buffer.from(fs.readFileSync(CONTENT_FILE, 'utf8')).toString('base64');
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const metaRes = await fetch(base, { headers });
      let sha;
      if (metaRes.ok) sha = (await metaRes.json()).sha;
      const res = await fetch(base, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: `content: publish ${new Date().toISOString()}`,
          content: contentB64,
          branch: process.env.GIT_BRANCH || 'main',
          ...(sha ? { sha } : {}),
        }),
      });
      if (res.ok) {
        console.log('[github-sync] content.json committed to GitHub.');
        return true;
      }
      console.error('[github-sync] attempt failed:', res.status, (await res.text()).slice(0, 300));
    } catch (e) {
      console.error('[github-sync] error:', e.message);
    }
  }
  return false;
}

// Optional SMTP mailer for contact-form notifications (configured via env vars).
function getMailer() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  try {
    const nodemailer = require('nodemailer');
    const port = Number(process.env.SMTP_PORT || 587);
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  } catch (e) {
    console.error('[mail] nodemailer not available:', e.message);
    return null;
  }
}

const uid = () => crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2, 8);
const clean = (v, max = 2000) => String(v ?? '').trim().slice(0, max);
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
function isSafeUrl(v) {
  if (!v) return true;
  if (v.startsWith('mailto:')) return true;
  try {
    const u = new URL(v);
    return ['http:', 'https:'].includes(u.protocol);
  } catch { return false; }
}

// Validate + normalise incoming content payload (used for draft save)
function validateContent(input) {
  const errors = [];
  if (!input || typeof input !== 'object') return { errors: ['Invalid payload.'], data: null };
  const site = input.site || {};
  const data = {
    site: {
      name: clean(site.name, 120),
      headline: clean(site.headline, 300),
      bio: clean(site.bio, 2000),
      aboutBackground: clean(site.aboutBackground, 3000),
      aboutApproach: clean(site.aboutApproach, 3000),
      aboutInterests: Array.isArray(site.aboutInterests) ? site.aboutInterests.map(x => clean(x, 200)).filter(Boolean).slice(0, 30) : [],
      email: clean(site.email, 160),
      phone: clean(site.phone, 30),
      whatsapp: clean(site.whatsapp, 30),
      certification: clean(site.certification, 300),
      location: clean(site.location, 160),
      availability: clean(site.availability, 300),
    },
    services: Array.isArray(input.services) ? input.services.map(s => ({
      id: clean(s.id, 80) || uid(),
      title: clean(s.title, 160),
      description: clean(s.description, 800),
    })).filter(s => s.title).slice(0, 50) : [],
    skills: Array.isArray(input.skills) ? input.skills.map(g => ({
      id: clean(g.id, 80) || uid(),
      category: clean(g.category, 120),
      items: Array.isArray(g.items) ? g.items.map(x => clean(x, 80)).filter(Boolean).slice(0, 60) : [],
    })).filter(g => g.category).slice(0, 20) : [],
    projects: Array.isArray(input.projects) ? input.projects.map(p => ({
      id: clean(p.id, 80) || uid(),
      title: clean(p.title, 200),
      description: clean(p.description, 1200),
      image: clean(p.image, 2000),
      technologies: Array.isArray(p.technologies) ? p.technologies.map(x => clean(x, 60)).filter(Boolean).slice(0, 20) : [],
      demoUrl: clean(p.demoUrl, 2000),
      codeUrl: clean(p.codeUrl, 2000),
    })).filter(p => p.title).slice(0, 30) : [],
    socials: Array.isArray(input.socials) ? input.socials.map(s => ({
      id: clean(s.id, 80) || uid(),
      platform: clean(s.platform, 80),
      url: clean(s.url, 2000),
      icon: clean(s.icon, 40) || 'link',
    })).filter(s => s.platform && s.url).slice(0, 20) : [],
    process: Array.isArray(input.process) ? input.process.map(s => ({
      id: clean(s.id, 80) || uid(),
      title: clean(s.title, 160),
      description: clean(s.description, 600),
    })).filter(s => s.title).slice(0, 12) : [],
    faq: Array.isArray(input.faq) ? input.faq.map(q => ({
      id: clean(q.id, 80) || uid(),
      question: clean(q.question, 300),
      answer: clean(q.answer, 1200),
    })).filter(q => q.question).slice(0, 30) : [],
    testimonials: Array.isArray(input.testimonials) ? input.testimonials.map(t => ({
      id: clean(t.id, 80) || uid(),
      quote: clean(t.quote, 800),
      name: clean(t.name, 120),
      role: clean(t.role, 160),
    })).filter(t => t.quote && t.name).slice(0, 30) : [],
    stats: Array.isArray(input.stats) ? input.stats.map(st => ({
      id: clean(st.id, 80) || uid(),
      value: Math.max(0, Math.min(999999, parseInt(st.value, 10) || 0)),
      label: clean(st.label, 120),
    })).filter(st => st.label).slice(0, 8) : [],
  };
  if (!data.site.name) errors.push('Name is required.');
  if (data.site.email && !isEmail(data.site.email)) errors.push('Contact email is not a valid email address.');
  if (data.site.phone && !/^[+()\d.\s-]{5,25}$/.test(data.site.phone)) errors.push('Phone number contains invalid characters.');
  if (data.site.whatsapp && !/^[+\d.\s-]{5,25}$/.test(data.site.whatsapp)) errors.push('WhatsApp number contains invalid characters.');
  for (const p of data.projects) {
    if (p.image && !isSafeUrl(p.image)) errors.push(`Project "${p.title}" has an invalid image URL.`);
    if (p.demoUrl && !isSafeUrl(p.demoUrl)) errors.push(`Project "${p.title}" has an invalid demo URL.`);
    if (p.codeUrl && !isSafeUrl(p.codeUrl)) errors.push(`Project "${p.title}" has an invalid code URL.`);
  }
  for (const s of data.socials) {
    if (!isSafeUrl(s.url)) errors.push(`Social link "${s.platform}" has an invalid URL.`);
  }
  return { errors, data: errors.length ? null : data };
}

// ---------- middleware ----------
// Trust the first proxy hop (Railway / Render / nginx) so express-rate-limit
// sees real client IPs behind the platform's reverse proxy.
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (!process.env.SESSION_SECRET) {
  console.warn('[warn] SESSION_SECRET is not set in .env — using an insecure dev secret. Set it before deploying.');
}
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-only-insecure-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 1000 * 60 * 60 * 8 },
}));

function requireAuth(req, res, next) {
  if (req.session && req.session.admin) return next();
  return res.status(401).json({ success: false, error: 'Not logged in. Please log in to the admin dashboard.' });
}

// ---------- public API ----------
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    adminConfigured: fs.existsSync(ADMIN_FILE),
    adminEnvSet: !!(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD),
    gitSync: !!(process.env.GIT_TOKEN && process.env.GIT_REPO),
  });
});

app.get('/api/content', (req, res) => {
  res.json({ success: true, data: readJSON(CONTENT_FILE, {}) });
});

// Draft preview: only for logged-in admin (used by ?draft=1 on the public site)
app.get('/api/draft', requireAuth, (req, res) => {
  res.json({ success: true, data: readJSON(DRAFT_FILE, readJSON(CONTENT_FILE, {})) });
});

// ---------- auth ----------
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false, message: { success: false, error: 'Too many login attempts. Please try again in 15 minutes.' } });

app.post('/api/auth/login', loginLimiter, async (req, res) => {
  const username = clean(req.body?.username, 80);
  const password = String(req.body?.password || '');
  if (!username || !password) return res.status(400).json({ success: false, error: 'Username and password are required.' });
  const admin = readJSON(ADMIN_FILE, null);
  if (!admin) return res.status(500).json({ success: false, error: 'Admin account not set up yet. Site owner: set ADMIN_USERNAME and ADMIN_PASSWORD (password ≥ 10 characters) in your host\'s Variables tab and redeploy — then check the deploy logs for "[setup] ✓ Admin account created".' });
  if (admin.username !== username) return res.status(401).json({ success: false, error: 'Invalid username or password.' });
  const ok = await bcrypt.compare(password, admin.passwordHash);
  if (!ok) return res.status(401).json({ success: false, error: 'Invalid username or password.' });
  req.session.admin = { username: admin.username, at: Date.now() };
  res.json({ success: true, message: 'Logged in successfully.' });
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => res.json({ success: true, message: 'Logged out.' }));
});

app.get('/api/auth/me', (req, res) => {
  res.json({ success: true, loggedIn: !!(req.session && req.session.admin), username: req.session?.admin?.username || null });
});

app.post('/api/change-password', requireAuth, async (req, res) => {
  const current = String(req.body?.currentPassword || '');
  const next = String(req.body?.newPassword || '');
  const confirm = String(req.body?.confirmPassword || '');
  if (next.length < 10) return res.status(400).json({ success: false, error: 'New password must be at least 10 characters.' });
  if (next !== confirm) return res.status(400).json({ success: false, error: 'New passwords do not match.' });
  const admin = readJSON(ADMIN_FILE, null);
  if (!admin) return res.status(500).json({ success: false, error: 'Admin account not found.' });
  const ok = await bcrypt.compare(current, admin.passwordHash);
  if (!ok) return res.status(401).json({ success: false, error: 'Current password is incorrect.' });
  admin.passwordHash = await bcrypt.hash(next, 12);
  writeJSON(ADMIN_FILE, admin);
  res.json({ success: true, message: 'Password changed successfully.' });
});

// ---------- admin content ----------
app.put('/api/draft', requireAuth, (req, res) => {
  const { errors, data } = validateContent(req.body);
  if (errors.length) return res.status(400).json({ success: false, error: errors.join(' '), errors });
  writeJSON(DRAFT_FILE, data);
  res.json({ success: true, message: 'Draft saved.' });
});

app.post('/api/publish', requireAuth, async (req, res) => {
  const draft = readJSON(DRAFT_FILE, null);
  if (!draft) return res.status(400).json({ success: false, error: 'No draft to publish.' });
  const { errors } = validateContent(draft);
  if (errors.length) return res.status(400).json({ success: false, error: 'Draft has errors: ' + errors.join(' '), errors });
  writeJSON(CONTENT_FILE, draft);
  let msg = 'Published! Your changes are now live on the website.';
  if (process.env.GIT_TOKEN && process.env.GIT_REPO) {
    const synced = await syncContentToGitHub();
    msg += synced
      ? ' Also saved to GitHub — your host will auto-deploy the update.'
      : ' (Warning: GitHub sync failed — check the server logs.)';
  } else {
    msg += ' (Tip: set GIT_TOKEN & GIT_REPO so published content survives redeploys on hosts like Railway.)';
  }
  res.json({ success: true, message: msg });
});

app.post('/api/reset-draft', requireAuth, (req, res) => {
  writeJSON(DRAFT_FILE, readJSON(CONTENT_FILE, {}));
  res.json({ success: true, message: 'Draft reset to the currently published content.' });
});

// ---------- messages ----------
app.get('/api/messages', requireAuth, (req, res) => {
  const msgs = readJSON(MESSAGES_FILE, []).slice().reverse();
  res.json({ success: true, data: msgs });
});
app.patch('/api/messages/:id/read', requireAuth, (req, res) => {
  const msgs = readJSON(MESSAGES_FILE, []);
  const m = msgs.find(x => x.id === req.params.id);
  if (!m) return res.status(404).json({ success: false, error: 'Message not found.' });
  m.read = true;
  writeJSON(MESSAGES_FILE, msgs);
  res.json({ success: true, message: 'Marked as read.' });
});
app.delete('/api/messages/:id', requireAuth, (req, res) => {
  const msgs = readJSON(MESSAGES_FILE, []).filter(x => x.id !== req.params.id);
  writeJSON(MESSAGES_FILE, msgs);
  res.json({ success: true, message: 'Message deleted.' });
});

// ---------- contact form (public) ----------
const contactLimiter = rateLimit({ windowMs: 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { success: false, error: 'Too many messages sent. Please wait a minute and try again.' } });
app.post('/api/contact', contactLimiter, (req, res) => {
  const name = clean(req.body?.name, 120);
  const email = clean(req.body?.email, 160);
  const subject = clean(req.body?.subject, 200);
  const message = clean(req.body?.message, 5000);
  if (!name) return res.status(400).json({ success: false, error: 'Please enter your name.' });
  if (!isEmail(email)) return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
  if (!message || message.length < 5) return res.status(400).json({ success: false, error: 'Please write a message (at least 5 characters).' });
  const msgs = readJSON(MESSAGES_FILE, []);
  msgs.push({ id: uid(), name, email, subject, message, read: false, createdAt: new Date().toISOString() });
  writeJSON(MESSAGES_FILE, msgs);

  // Optional: forward the message to your inbox (configure SMTP_* + MAIL_TO env vars)
  const mailer = getMailer();
  if (mailer) {
    mailer.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to: process.env.MAIL_TO || process.env.SMTP_USER,
      subject: `Portfolio contact${subject ? ': ' + subject : ''}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
    }).then(() => console.log('[mail] contact message forwarded by email.'))
      .catch((e) => console.error('[mail] send failed:', e.message));
  }

  res.json({ success: true, message: 'Thank you! Your message has been sent. I will get back to you soon.' });
});

// ---------- static files ----------
app.use(express.static(path.join(__dirname, 'public')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ success: false, error: 'Not found.' });
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---------- start ----------
(async () => {
  await ensureAdminFromEnv();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Portfolio website running at http://localhost:${PORT}`);
    console.log(`Admin dashboard: http://localhost:${PORT}/admin`);
    if (!process.env.GIT_TOKEN) {
      console.log('[tip] GIT_TOKEN not set — published content will not be backed up to GitHub.');
    }
  });
})();
