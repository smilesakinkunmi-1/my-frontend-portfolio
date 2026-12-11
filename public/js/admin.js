/* Admin dashboard logic */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const uid = () => 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let state = { site: {}, services: [], process: [], skills: [], projects: [], testimonials: [], faq: [], stats: [], socials: [] };
  let dirty = false;

  /* ---------- UI helpers ---------- */
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 3200);
  }
  function banner(msg, type = 'ok') {
    const el = $('#statusBanner');
    el.textContent = msg;
    el.className = `status-banner ${type}`;
    el.hidden = false;
    if (type === 'ok') setTimeout(() => { el.hidden = true; }, 5000);
  }
  const api = async (url, options = {}) => {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      ...options,
    });
    let data = {};
    try { data = await res.json(); } catch { /* empty body */ }
    return { ok: res.ok, status: res.status, data };
  };

  /* ---------- auth ---------- */
  async function checkAuth() {
    const { data } = await api('/api/auth/me');
    if (data.success && data.loggedIn) {
      $('#loginView').hidden = true;
      $('#dashView').hidden = false;
      $('#whoami').textContent = `Logged in as ${data.username}`;
      await loadDraft();
      loadMessages();
    } else {
      $('#loginView').hidden = false;
      $('#dashView').hidden = true;
    }
  }

  function initLogin() {
    $('#loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = $('#loginStatus');
      status.className = 'form-status';
      status.textContent = '';
      const username = $('#loginUser').value.trim();
      const password = $('#loginPass').value;
      if (!username || !password) { status.className = 'form-status err'; status.textContent = 'Please enter your username and password.'; return; }
      $('#loginBtn').disabled = true;
      $('#loginBtn').textContent = 'Logging in…';
      try {
        const { data } = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
        if (data.success) {
          status.className = 'form-status ok';
          status.textContent = data.message || 'Logged in.';
          await checkAuth();
        } else {
          status.className = 'form-status err';
          status.textContent = data.error || 'Login failed.';
        }
      } catch {
        status.className = 'form-status err';
        status.textContent = 'Network error — please try again.';
      } finally {
        $('#loginBtn').disabled = false;
        $('#loginBtn').textContent = 'Log In';
      }
    });

    $('#logoutBtn').addEventListener('click', async () => {
      await api('/api/auth/logout', { method: 'POST' });
      window.location.reload();
    });
  }

  /* ---------- content loading & binding ---------- */
  async function loadDraft() {
    const { data } = await api('/api/draft');
    if (!data.success) { banner(data.error || 'Failed to load content.', 'err'); return; }
    state = Object.assign({
      site: {}, services: [], process: [], skills: [], projects: [],
      testimonials: [], faq: [], stats: [], socials: [],
    }, data.data || {});

    // Fill site fields
    $$('[data-site]').forEach((el) => {
      el.value = state.site[el.dataset.site] || '';
    });
    $('#fInterests').value = (state.site.aboutInterests || []).join('\n');

    renderServices();
    renderProcess();
    renderStats();
    renderSkills();
    renderProjects();
    renderTestimonials();
    renderFaq();
    renderSocials();
    dirty = false;
    updateBadge();
  }

  function collectSite() {
    $$('[data-site]').forEach((el) => {
      state.site[el.dataset.site] = el.value.trim();
    });
    state.site.aboutInterests = $('#fInterests').value.split('\n').map((s) => s.trim()).filter(Boolean);
  }

  /* ---------- services editor ---------- */
  function renderServices() {
    const wrap = $('#servicesList');
    wrap.innerHTML = state.services.map((s, i) => `
      <div class="item-card" data-idx="${i}">
        <div class="item-head">
          <span class="drag" title="Service ${i + 1}">☰</span>
          <strong>Service ${i + 1}</strong>
          <span class="spacer"></span>
          <button class="move-btn" data-move="up" title="Move up">↑</button>
          <button class="move-btn" data-move="down" title="Move down">↓</button>
          <button class="btn btn-danger btn-sm" data-del>Remove</button>
        </div>
        <div class="item-grid">
          <div class="full">
            <label class="mini-label">Title</label>
            <input data-f="title" value="${esc(s.title)}" maxlength="160" placeholder="e.g. Responsive Website Development" />
          </div>
          <div class="full">
            <label class="mini-label">Description</label>
            <textarea data-f="description" rows="2" maxlength="800" placeholder="A short description of this service…">${esc(s.description)}</textarea>
          </div>
        </div>
      </div>`).join('') || '<p class="hint">No services yet. Click "Add Service" to create one.</p>';
  }

  /* ---------- process editor ---------- */
  function renderProcess() {
    const wrap = $('#processList');
    wrap.innerHTML = state.process.map((s, i) => `
      <div class="item-card" data-idx="${i}">
        <div class="item-head">
          <span class="drag">☰</span>
          <strong>Step ${i + 1}</strong>
          <span class="spacer"></span>
          <button class="move-btn" data-move="up" title="Move up">↑</button>
          <button class="move-btn" data-move="down" title="Move down">↓</button>
          <button class="btn btn-danger btn-sm" data-del>Remove</button>
        </div>
        <div class="item-grid">
          <div class="full">
            <label class="mini-label">Step title</label>
            <input data-f="title" value="${esc(s.title)}" maxlength="160" placeholder="e.g. Discovery & Planning" />
          </div>
          <div class="full">
            <label class="mini-label">Description</label>
            <textarea data-f="description" rows="2" maxlength="600" placeholder="What happens in this step…">${esc(s.description)}</textarea>
          </div>
        </div>
      </div>`).join('') || '<p class="hint">No process steps yet. Click "Add Step" to create one (or leave empty to hide the section).</p>';
  }

  /* ---------- stats editor ---------- */
  function renderStats() {
    const wrap = $('#statsList');
    wrap.innerHTML = state.stats.map((st, i) => `
      <div class="item-card" data-idx="${i}">
        <div class="item-head">
          <strong>Stat ${i + 1}</strong>
          <span class="spacer"></span>
          <button class="btn btn-danger btn-sm" data-del>Remove</button>
        </div>
        <div class="item-grid">
          <div>
            <label class="mini-label">Number (0 = hidden)</label>
            <input data-f="value" type="number" min="0" max="999999" value="${Number(st.value) || 0}" />
          </div>
          <div>
            <label class="mini-label">Label</label>
            <input data-f="label" value="${esc(st.label)}" maxlength="120" placeholder="e.g. Projects Completed" />
          </div>
        </div>
      </div>`).join('') || '<p class="hint">No stats yet. Click "Add Stat" to create one.</p>';
  }

  /* ---------- skills editor ---------- */
  function renderSkills() {
    const wrap = $('#skillsList');
    wrap.innerHTML = state.skills.map((g, i) => `
      <div class="item-card" data-idx="${i}">
        <div class="item-head">
          <span class="drag">☰</span>
          <strong>Category ${i + 1}</strong>
          <span class="spacer"></span>
          <button class="move-btn" data-move="up" title="Move up">↑</button>
          <button class="move-btn" data-move="down" title="Move down">↓</button>
          <button class="btn btn-danger btn-sm" data-del>Remove</button>
        </div>
        <div class="item-grid">
          <div class="full">
            <label class="mini-label">Category name</label>
            <input data-f="category" value="${esc(g.category)}" maxlength="120" placeholder="e.g. Programming Languages" />
          </div>
          <div class="full">
            <label class="mini-label">Skills (comma separated)</label>
            <input data-f="items" value="${esc((g.items || []).join(', '))}" placeholder="JavaScript, TypeScript, Python" />
          </div>
        </div>
      </div>`).join('') || '<p class="hint">No skill categories yet. Click "Add Category" to create one.</p>';
  }

  /* ---------- projects editor ---------- */
  function renderProjects() {
    const wrap = $('#projectsList');
    wrap.innerHTML = state.projects.map((p, i) => `
      <div class="item-card" data-idx="${i}">
        <div class="item-head">
          <span class="drag">☰</span>
          <strong>Project ${i + 1}</strong>
          <span class="spacer"></span>
          <button class="move-btn" data-move="up" title="Move up">↑</button>
          <button class="move-btn" data-move="down" title="Move down">↓</button>
          <button class="btn btn-danger btn-sm" data-del>Remove</button>
        </div>
        <div class="item-grid">
          <div>
            <label class="mini-label">Title</label>
            <input data-f="title" value="${esc(p.title)}" maxlength="200" placeholder="Project name" />
          </div>
          <div>
            <label class="mini-label">Technologies (comma separated)</label>
            <input data-f="technologies" value="${esc((p.technologies || []).join(', '))}" placeholder="React, Node.js, PostgreSQL" />
          </div>
          <div class="full">
            <label class="mini-label">Description</label>
            <textarea data-f="description" rows="3" maxlength="1200" placeholder="What this project does and what you built…">${esc(p.description)}</textarea>
          </div>
          <div class="full">
            <label class="mini-label">Image URL (or upload a file to /public/uploads and paste the path)</label>
            <input data-f="image" value="${esc(p.image)}" maxlength="2000" placeholder="https://… or /uploads/project.png" />
            ${p.image ? `<img class="image-preview" src="${esc(p.image)}" alt="Preview" onerror="this.style.display='none'"/>` : ''}
          </div>
          <div>
            <label class="mini-label">Live demo URL</label>
            <input data-f="demoUrl" value="${esc(p.demoUrl)}" maxlength="2000" placeholder="https://…" />
          </div>
          <div>
            <label class="mini-label">Source code URL</label>
            <input data-f="codeUrl" value="${esc(p.codeUrl)}" maxlength="2000" placeholder="https://github.com/…" />
          </div>
        </div>
      </div>`).join('') || '<p class="hint">No projects yet. Click "Add Project" to create one.</p>';
  }

  /* ---------- testimonials editor ---------- */
  function renderTestimonials() {
    const wrap = $('#testimonialsList');
    wrap.innerHTML = state.testimonials.map((t, i) => `
      <div class="item-card" data-idx="${i}">
        <div class="item-head">
          <span class="drag">☰</span>
          <strong>Testimonial ${i + 1}</strong>
          <span class="spacer"></span>
          <button class="move-btn" data-move="up" title="Move up">↑</button>
          <button class="move-btn" data-move="down" title="Move down">↓</button>
          <button class="btn btn-danger btn-sm" data-del>Remove</button>
        </div>
        <div class="item-grid">
          <div class="full">
            <label class="mini-label">What the client said</label>
            <textarea data-f="quote" rows="3" maxlength="800" placeholder="The client's own words…">${esc(t.quote)}</textarea>
          </div>
          <div>
            <label class="mini-label">Client name</label>
            <input data-f="name" value="${esc(t.name)}" maxlength="120" placeholder="e.g. Jane Doe" />
          </div>
          <div>
            <label class="mini-label">Role / Company (optional)</label>
            <input data-f="role" value="${esc(t.role)}" maxlength="160" placeholder="e.g. CEO, Acme Ltd" />
          </div>
        </div>
      </div>`).join('') || '<p class="hint">No testimonials yet — and that\'s fine! The section stays hidden on your website until you add a real one.</p>';
  }

  /* ---------- faq editor ---------- */
  function renderFaq() {
    const wrap = $('#faqList');
    wrap.innerHTML = state.faq.map((q, i) => `
      <div class="item-card" data-idx="${i}">
        <div class="item-head">
          <span class="drag">☰</span>
          <strong>Question ${i + 1}</strong>
          <span class="spacer"></span>
          <button class="move-btn" data-move="up" title="Move up">↑</button>
          <button class="move-btn" data-move="down" title="Move down">↓</button>
          <button class="btn btn-danger btn-sm" data-del>Remove</button>
        </div>
        <div class="item-grid">
          <div class="full">
            <label class="mini-label">Question</label>
            <input data-f="question" value="${esc(q.question)}" maxlength="300" placeholder="e.g. What services do you offer?" />
          </div>
          <div class="full">
            <label class="mini-label">Answer</label>
            <textarea data-f="answer" rows="3" maxlength="1200" placeholder="Your answer…">${esc(q.answer)}</textarea>
          </div>
        </div>
      </div>`).join('') || '<p class="hint">No questions yet. Click "Add Question" to create one.</p>';
  }

  /* ---------- socials editor ---------- */
  function renderSocials() {
    const wrap = $('#socialsList');
    wrap.innerHTML = state.socials.map((s, i) => `
      <div class="item-card" data-idx="${i}">
        <div class="item-head">
          <span class="drag">☰</span>
          <strong>Link ${i + 1}</strong>
          <span class="spacer"></span>
          <button class="btn btn-danger btn-sm" data-del>Remove</button>
        </div>
        <div class="item-grid">
          <div>
            <label class="mini-label">Platform</label>
            <input data-f="platform" value="${esc(s.platform)}" maxlength="80" placeholder="GitHub, LinkedIn, X, Email…" />
          </div>
          <div>
            <label class="mini-label">Icon</label>
            <select data-f="icon">
              ${['github', 'linkedin', 'x', 'whatsapp', 'mail', 'link'].map((ic) => `<option value="${ic}" ${s.icon === ic ? 'selected' : ''}>${ic}</option>`).join('')}
            </select>
          </div>
          <div class="full">
            <label class="mini-label">URL</label>
            <input data-f="url" value="${esc(s.url)}" maxlength="2000" placeholder="https://github.com/yourusername or mailto:you@example.com" />
          </div>
        </div>
      </div>`).join('') || '<p class="hint">No social links yet. Click "Add Link" to create one.</p>';
  }

  /* ---------- collect editors ---------- */
  function collectServices() {
    state.services = $$('#servicesList .item-card').map((card) => ({
      id: state.services[+card.dataset.idx]?.id || uid(),
      title: $('[data-f="title"]', card).value.trim(),
      description: $('[data-f="description"]', card).value.trim(),
    }));
  }
  function collectProcess() {
    state.process = $$('#processList .item-card').map((card) => ({
      id: state.process[+card.dataset.idx]?.id || uid(),
      title: $('[data-f="title"]', card).value.trim(),
      description: $('[data-f="description"]', card).value.trim(),
    }));
  }
  function collectStats() {
    state.stats = $$('#statsList .item-card').map((card) => ({
      id: state.stats[+card.dataset.idx]?.id || uid(),
      value: Math.max(0, Math.min(999999, parseInt($('[data-f="value"]', card).value, 10) || 0)),
      label: $('[data-f="label"]', card).value.trim(),
    }));
  }
  function collectSkills() {
    state.skills = $$('#skillsList .item-card').map((card) => ({
      id: state.skills[+card.dataset.idx]?.id || uid(),
      category: $('[data-f="category"]', card).value.trim(),
      items: $('[data-f="items"]', card).value.split(',').map((x) => x.trim()).filter(Boolean),
    }));
  }
  function collectProjects() {
    state.projects = $$('#projectsList .item-card').map((card) => ({
      id: state.projects[+card.dataset.idx]?.id || uid(),
      title: $('[data-f="title"]', card).value.trim(),
      description: $('[data-f="description"]', card).value.trim(),
      image: $('[data-f="image"]', card).value.trim(),
      technologies: $('[data-f="technologies"]', card).value.split(',').map((x) => x.trim()).filter(Boolean),
      demoUrl: $('[data-f="demoUrl"]', card).value.trim(),
      codeUrl: $('[data-f="codeUrl"]', card).value.trim(),
    }));
  }
  function collectTestimonials() {
    state.testimonials = $$('#testimonialsList .item-card').map((card) => ({
      id: state.testimonials[+card.dataset.idx]?.id || uid(),
      quote: $('[data-f="quote"]', card).value.trim(),
      name: $('[data-f="name"]', card).value.trim(),
      role: $('[data-f="role"]', card).value.trim(),
    }));
  }
  function collectFaq() {
    state.faq = $$('#faqList .item-card').map((card) => ({
      id: state.faq[+card.dataset.idx]?.id || uid(),
      question: $('[data-f="question"]', card).value.trim(),
      answer: $('[data-f="answer"]', card).value.trim(),
    }));
  }
  function collectSocials() {
    state.socials = $$('#socialsList .item-card').map((card) => ({
      id: state.socials[+card.dataset.idx]?.id || uid(),
      platform: $('[data-f="platform"]', card).value.trim(),
      icon: $('[data-f="icon"]', card).value,
      url: $('[data-f="url"]', card).value.trim(),
    }));
  }
  function collectAll() {
    collectSite();
    collectServices();
    collectProcess();
    collectStats();
    collectSkills();
    collectProjects();
    collectTestimonials();
    collectFaq();
    collectSocials();
    return state;
  }

  /* ---------- list interactions (delete / move) ---------- */
  function bindListEditor(wrapSel, collect, render) {
    const wrap = $(wrapSel);
    wrap.addEventListener('click', (e) => {
      const card = e.target.closest('.item-card');
      if (!card) return;
      const idx = +card.dataset.idx;
      if (e.target.matches('[data-del]')) {
        collect();
        const arr = listFor(wrapSel);
        arr.splice(idx, 1);
        render();
        dirty = true;
      } else if (e.target.matches('[data-move]')) {
        collect();
        const arr = listFor(wrapSel);
        const dir = e.target.dataset.move === 'up' ? -1 : 1;
        const j = idx + dir;
        if (j >= 0 && j < arr.length) {
          [arr[idx], arr[j]] = [arr[j], arr[idx]];
          render();
          dirty = true;
        }
      }
    });
    wrap.addEventListener('input', () => { dirty = true; });
    wrap.addEventListener('change', () => { dirty = true; });
  }
  function listFor(wrapSel) {
    return {
      '#servicesList': state.services,
      '#processList': state.process,
      '#statsList': state.stats,
      '#skillsList': state.skills,
      '#projectsList': state.projects,
      '#testimonialsList': state.testimonials,
      '#faqList': state.faq,
      '#socialsList': state.socials,
    }[wrapSel];
  }

  /* ---------- add buttons ---------- */
  function initEditors() {
    bindListEditor('#servicesList', collectServices, renderServices);
    bindListEditor('#processList', collectProcess, renderProcess);
    bindListEditor('#statsList', collectStats, renderStats);
    bindListEditor('#skillsList', collectSkills, renderSkills);
    bindListEditor('#projectsList', collectProjects, renderProjects);
    bindListEditor('#testimonialsList', collectTestimonials, renderTestimonials);
    bindListEditor('#faqList', collectFaq, renderFaq);
    bindListEditor('#socialsList', collectSocials, renderSocials);

    $('#addServiceBtn').addEventListener('click', () => {
      collectServices();
      state.services.push({ id: uid(), title: '', description: '' });
      renderServices();
      dirty = true;
    });
    $('#addProcessBtn').addEventListener('click', () => {
      collectProcess();
      state.process.push({ id: uid(), title: '', description: '' });
      renderProcess();
      dirty = true;
    });
    $('#addStatBtn').addEventListener('click', () => {
      collectStats();
      state.stats.push({ id: uid(), value: 0, label: '' });
      renderStats();
      dirty = true;
    });
    $('#addSkillGroupBtn').addEventListener('click', () => {
      collectSkills();
      state.skills.push({ id: uid(), category: '', items: [] });
      renderSkills();
      dirty = true;
    });
    $('#addProjectBtn').addEventListener('click', () => {
      collectProjects();
      state.projects.push({ id: uid(), title: '', description: '', image: '', technologies: [], demoUrl: '', codeUrl: '' });
      renderProjects();
      dirty = true;
    });
    $('#addTestimonialBtn').addEventListener('click', () => {
      collectTestimonials();
      state.testimonials.push({ id: uid(), quote: '', name: '', role: '' });
      renderTestimonials();
      dirty = true;
    });
    $('#addFaqBtn').addEventListener('click', () => {
      collectFaq();
      state.faq.push({ id: uid(), question: '', answer: '' });
      renderFaq();
      dirty = true;
    });
    $('#addSocialBtn').addEventListener('click', () => {
      collectSocials();
      state.socials.push({ id: uid(), platform: '', url: '', icon: 'link' });
      renderSocials();
      dirty = true;
    });

    // Site fields mark dirty
    $$('[data-site], #fInterests').forEach((el) => {
      el.addEventListener('input', () => { dirty = true; });
    });
  }

  /* ---------- tabs ---------- */
  const TITLES = {
    content: 'Home & About',
    services: 'Services',
    process: 'How I Work & Stats',
    skills: 'Skills',
    projects: 'Projects',
    faq: 'Testimonials & FAQ',
    contact: 'Contact & Socials',
    messages: 'Messages',
    settings: 'Settings',
  };
  function initTabs() {
    $$('.side-link').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        $$('.side-link').forEach((b) => b.classList.toggle('active', b === btn));
        $$('.tab-panel').forEach((p) => { p.hidden = p.id !== `tab-${tab}`; });
        $('#tabTitle').textContent = TITLES[tab] || tab;
        $('#sidebar').classList.remove('open');
        if (tab === 'messages') loadMessages();
      });
    });
    $('#menuToggle').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  }

  /* ---------- save / publish / preview / reset ---------- */
  function initActions() {
    $('#saveBtn').addEventListener('click', async () => {
      collectAll();
      $('#saveBtn').disabled = true;
      try {
        const { data } = await api('/api/draft', { method: 'PUT', body: JSON.stringify(state) });
        if (data.success) {
          dirty = false;
          banner(data.message || 'Draft saved.', 'ok');
          toast('Draft saved.');
        } else {
          banner(data.error || 'Failed to save draft.', 'err');
        }
      } catch {
        banner('Network error while saving.', 'err');
      } finally {
        $('#saveBtn').disabled = false;
      }
    });

    $('#publishBtn').addEventListener('click', async () => {
      collectAll();
      $('#publishBtn').disabled = true;
      try {
        // Save first, then publish
        const saveRes = await api('/api/draft', { method: 'PUT', body: JSON.stringify(state) });
        if (!saveRes.data.success) {
          banner(saveRes.data.error || 'Failed to save draft before publishing.', 'err');
          return;
        }
        const { data } = await api('/api/publish', { method: 'POST' });
        if (data.success) {
          dirty = false;
          banner(data.message || 'Published!', 'ok');
          toast('Published — your changes are live!');
        } else {
          banner(data.error || 'Failed to publish.', 'err');
        }
      } catch {
        banner('Network error while publishing.', 'err');
      } finally {
        $('#publishBtn').disabled = false;
      }
    });

    $('#previewBtn').addEventListener('click', () => {
      window.open('/?draft=1', '_blank', 'noopener');
    });

    $('#resetBtn').addEventListener('click', async () => {
      if (!confirm('Discard all unpublished changes and reload the published content?')) return;
      const { data } = await api('/api/reset-draft', { method: 'POST' });
      if (data.success) {
        await loadDraft();
        banner(data.message || 'Draft reset.', 'ok');
      } else {
        banner(data.error || 'Failed to reset draft.', 'err');
      }
    });

    window.addEventListener('beforeunload', (e) => {
      if (dirty) { e.preventDefault(); e.returnValue = ''; }
    });
  }

  /* ---------- messages ---------- */
  async function loadMessages() {
    const wrap = $('#messagesList');
    wrap.innerHTML = '<p class="hint">Loading messages…</p>';
    const { data } = await api('/api/messages');
    if (!data.success) { wrap.innerHTML = `<p class="hint">${esc(data.error || 'Failed to load messages.')}</p>`; return; }
    const msgs = data.data || [];
    updateBadge(msgs.filter((m) => !m.read).length);
    if (!msgs.length) {
      wrap.innerHTML = '<p class="hint">No messages yet. Messages from the contact form on your website will appear here.</p>';
      return;
    }
    wrap.innerHTML = msgs.map((m) => `
      <div class="message-item ${m.read ? '' : 'unread'}" data-id="${esc(m.id)}">
        <div class="message-meta">
          <strong>${esc(m.name)}</strong>
          <span class="em">${esc(m.email)}</span>
          <span class="dt">${new Date(m.createdAt).toLocaleString()}</span>
        </div>
        ${m.subject ? `<div class="hint" style="margin:.2rem 0 0"><strong>Subject:</strong> ${esc(m.subject)}</div>` : ''}
        <div class="message-body">${esc(m.message)}</div>
        <div class="message-actions">
          ${m.read ? '' : '<button class="btn btn-outline btn-sm" data-read>Mark as read</button>'}
          <a class="btn btn-outline btn-sm" href="mailto:${encodeURIComponent(m.email)}?subject=Re:%20${encodeURIComponent(m.subject || 'Your message')}">Reply by email</a>
          <button class="btn btn-danger btn-sm" data-delete>Delete</button>
        </div>
      </div>`).join('');
  }

  function updateBadge(forceCount) {
    const badge = $('#msgBadge');
    if (typeof forceCount === 'number') {
      badge.textContent = forceCount;
      badge.hidden = forceCount === 0;
      return;
    }
    api('/api/messages').then(({ data }) => {
      if (data.success) {
        const n = (data.data || []).filter((m) => !m.read).length;
        badge.textContent = n;
        badge.hidden = n === 0;
      }
    });
  }

  function initMessages() {
    $('#refreshMsgsBtn').addEventListener('click', loadMessages);
    $('#messagesList').addEventListener('click', async (e) => {
      const item = e.target.closest('.message-item');
      if (!item) return;
      const id = item.dataset.id;
      if (e.target.matches('[data-read]')) {
        const { data } = await api(`/api/messages/${id}/read`, { method: 'PATCH' });
        if (data.success) { toast('Marked as read.'); loadMessages(); }
      } else if (e.target.matches('[data-delete]')) {
        if (!confirm('Delete this message permanently?')) return;
        const { data } = await api(`/api/messages/${id}`, { method: 'DELETE' });
        if (data.success) { toast('Message deleted.'); loadMessages(); }
      }
    });
  }

  /* ---------- settings: change password ---------- */
  function initSettings() {
    $('#changePwBtn').addEventListener('click', async () => {
      const status = $('#pwStatus');
      status.className = 'form-status';
      status.textContent = '';
      const currentPassword = $('#curPass').value;
      const newPassword = $('#newPass').value;
      const confirmPassword = $('#confPass').value;
      if (newPassword.length < 10) { status.className = 'form-status err'; status.textContent = 'New password must be at least 10 characters.'; return; }
      if (newPassword !== confirmPassword) { status.className = 'form-status err'; status.textContent = 'New passwords do not match.'; return; }
      const { data } = await api('/api/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword, confirmPassword }) });
      if (data.success) {
        status.className = 'form-status ok';
        status.textContent = data.message || 'Password changed.';
        $('#curPass').value = $('#newPass').value = $('#confPass').value = '';
        toast('Password changed successfully.');
      } else {
        status.className = 'form-status err';
        status.textContent = data.error || 'Failed to change password.';
      }
    });
  }

  /* ---------- boot ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initLogin();
    initTabs();
    initEditors();
    initActions();
    initMessages();
    initSettings();
    checkAuth();
  });
})();
