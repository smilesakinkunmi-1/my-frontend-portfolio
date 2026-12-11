/* Public site logic: loads content from /api/content and renders it. */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => {
    if (!u) return '';
    if (u.startsWith('mailto:') || u.startsWith('tel:') || u.startsWith('https://wa.me/')) return u;
    try { const p = new URL(u, window.location.origin); return ['http:', 'https:'].includes(p.protocol) ? p.href : ''; } catch { return ''; }
  };

  const toast = (msg) => {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 3500);
  };

  const ICONS = {
    github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.79 23.4c.6.1.82-.26.82-.58v-2.2c-3.34.73-4.04-1.6-4.04-1.6-.55-1.4-1.33-1.77-1.33-1.77-1.1-.75.08-.74.08-.74 1.2.09 1.84 1.24 1.84 1.24 1.07 1.84 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.34-5.47-5.96 0-1.32.47-2.39 1.24-3.23-.12-.3-.54-1.53.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.23 0 4.63-2.8 5.65-5.48 5.95.43.37.81 1.1.81 2.22v3.29c0 .32.22.69.83.57A12 12 0 0 0 12 .5z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 2H22l-7.58 8.66L23.3 22h-6.92l-5.43-7.1L4.7 22H1.58l8.1-9.28L.9 2h7.08l4.9 6.48L18.9 2zm-1.21 18.1h1.93L6.6 3.8H4.54l13.15 16.3z"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 13.4a1 1 0 0 0 1.4 0l4.6-4.6a3 3 0 0 1 4.2 4.2l-2.2 2.2a1 1 0 1 0 1.4 1.4l2.2-2.2a5 5 0 0 0-7.1-7.1l-4.6 4.6a1 1 0 0 0 0 1.4zm2.8-2.8a1 1 0 0 0-1.4 0l-4.6 4.6a3 3 0 0 1-4.2-4.2L5.5 8.8a1 1 0 1 0-1.4-1.4L1.9 9.6a5 5 0 0 0 7.1 7.1l4.6-4.6a1 1 0 0 0 0-1.5z"/></svg>',
  };
  const icon = (name) => ICONS[name] || ICONS.link;

  function renderSocials(target, socials) {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    const list = (socials || []).filter((s) => safeUrl(s.url));
    el.innerHTML = list.map((s) => {
      const url = safeUrl(s.url);
      return `<a class="social-chip" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(s.platform)}">${icon(s.icon)}<span>${esc(s.platform)}</span></a>`;
    }).join('');
  }

  /* ---------- animated stat counters ---------- */
  function initCounters() {
    const els = $$('.stat-number');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate = (el) => {
      const target = Number(el.dataset.target || 0);
      if (reduce || !Number.isFinite(target)) { el.textContent = target; return; }
      const duration = 1300;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          animate(e.target);
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.5 });
    els.forEach((el) => obs.observe(el));
  }

  function render(content) {
    const site = content.site || {};

    // Document title & brand (short brand from the last name when the name is long)
    const name = site.name || '[Your Name]';
    document.title = `${name} — Web Developer`;
    const parts = name.trim().split(/\s+/);
    const brandText = parts.length > 2 ? parts[parts.length - 1] : name;
    const brand = $('#brandName');
    if (brand) brand.innerHTML = `${esc(brandText)}<span class="brand-dot">.</span>`;
    const footerName = $('#footerName');
    if (footerName) footerName.textContent = name;
    const codeName = $('#codeName');
    if (codeName) codeName.textContent = `"${name}"`;

    // Hero
    const heroName = $('#heroName');
    if (heroName) heroName.textContent = `Hi, I'm ${name}`;
    const heroHeadline = $('#heroHeadline');
    if (heroHeadline) heroHeadline.textContent = site.headline || 'Web Developer';
    const heroBio = $('#heroBio');
    if (heroBio) heroBio.textContent = site.bio || '';
    const heroAvailability = $('#heroAvailability');
    if (heroAvailability) {
      heroAvailability.textContent = `● ${site.availability || 'Available for work'}`;
      heroAvailability.hidden = !site.availability;
    }
    const certBadge = $('#heroCert');
    if (certBadge) {
      if (site.certification) {
        certBadge.hidden = false;
        $('#heroCertText').textContent = site.certification;
      } else {
        certBadge.hidden = true;
      }
    }

    // About
    const bg = $('#aboutBackground');
    if (bg) bg.textContent = site.aboutBackground || '';
    const ap = $('#aboutApproach');
    if (ap) ap.textContent = site.aboutApproach || '';
    const certCard = $('#aboutCertCard');
    if (certCard) {
      if (site.certification) {
        certCard.hidden = false;
        $('#aboutCert').textContent = site.certification;
      } else {
        certCard.hidden = true;
      }
    }
    const interests = $('#aboutInterests');
    if (interests) {
      interests.innerHTML = (site.aboutInterests || []).map((i) => `<li>${esc(i)}</li>`).join('');
    }

    // Stats strip — only real numbers (value > 0) are shown
    const statsBand = $('#stats');
    const statsGrid = $('#statsGrid');
    if (statsBand && statsGrid) {
      const visible = (content.stats || []).filter((st) => Number(st.value) > 0 && st.label);
      statsBand.hidden = visible.length === 0;
      statsGrid.innerHTML = visible.map((st) => `
        <div class="stat-item">
          <div class="stat-number" data-target="${Number(st.value)}">0</div>
          <div class="stat-label">${esc(st.label)}</div>
        </div>`).join('');
      if (visible.length) initCounters();
    }

    // Contact details
    const phoneRow = $('#contactPhoneRow');
    const phoneEl = $('#contactPhone');
    const callBtn = $('#callBtn');
    const telHref = site.phone ? `tel:${String(site.phone).replace(/[^\d+]/g, '')}` : '';
    if (site.phone && phoneRow && phoneEl) {
      phoneRow.hidden = false;
      phoneEl.textContent = site.phone;
      phoneEl.href = telHref;
      if (callBtn) callBtn.href = telHref;
    } else {
      if (phoneRow) phoneRow.hidden = true;
      if (callBtn) callBtn.hidden = true;
    }

    // WhatsApp — floating button, contact button and details row
    const waDigits = String(site.whatsapp || '').replace(/\D/g, '');
    const waHref = waDigits ? `https://wa.me/${waDigits}` : '';
    const waFloat = $('#whatsappFloat');
    if (waFloat) {
      if (waHref) { waFloat.hidden = false; waFloat.href = waHref; }
      else waFloat.hidden = true;
    }
    const waBtn = $('#whatsappBtn');
    if (waBtn) {
      if (waHref) { waBtn.hidden = false; waBtn.href = waHref; }
      else waBtn.hidden = true;
    }
    const waRow = $('#contactWhatsappRow');
    const waEl = $('#contactWhatsapp');
    if (waRow && waEl) {
      if (waHref) {
        waRow.hidden = false;
        waEl.textContent = site.whatsapp;
        waEl.href = waHref;
      } else {
        waRow.hidden = true;
      }
    }

    const emailEl = $('#contactEmail');
    const email = site.email || 'hello@example.com';
    if (emailEl) {
      emailEl.textContent = email;
      emailEl.href = `mailto:${email}`;
    }
    const emailBtn = $('#emailBtn');
    if (emailBtn) emailBtn.href = `mailto:${email}`;
    const locRow = $('#contactLocationRow');
    const loc = $('#contactLocation');
    if (locRow && loc) {
      if (site.location) {
        locRow.hidden = false;
        loc.textContent = site.location;
      } else {
        locRow.hidden = true;
      }
    }
    const availRow = $('#contactAvailabilityRow');
    const avail = $('#contactAvailability');
    if (availRow && avail) {
      if (site.availability) {
        availRow.hidden = false;
        avail.textContent = site.availability;
      } else {
        availRow.hidden = true;
      }
    }

    // Socials (hidden automatically when none are configured)
    renderSocials('#heroSocials', content.socials);
    renderSocials('#contactSocials', content.socials);

    // Services
    const servicesGrid = $('#servicesGrid');
    if (servicesGrid) {
      servicesGrid.innerHTML = (content.services || []).map((s, i) => `
        <article class="service-card reveal">
          <div class="service-icon" aria-hidden="true">${i + 1}</div>
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.description)}</p>
        </article>`).join('');
    }

    // Process (How I Work) — hidden if the owner removes all steps
    const processSection = $('#process');
    const processGrid = $('#processGrid');
    if (processSection && processGrid) {
      const steps = content.process || [];
      processSection.hidden = steps.length === 0;
      processGrid.innerHTML = steps.map((s, i) => `
        <article class="process-card reveal">
          <div class="process-num" aria-hidden="true">${i + 1}</div>
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.description)}</p>
        </article>`).join('');
    }

    // Skills — only skills the owner has added are shown
    const skillsGrid = $('#skillsGrid');
    if (skillsGrid) {
      skillsGrid.innerHTML = (content.skills || []).map((g) => `
        <article class="skill-card reveal">
          <h3>${esc(g.category)}</h3>
          <ul class="skill-tags">${(g.items || []).length
            ? g.items.map((it) => `<li>${esc(it)}</li>`).join('')
            : '<li class="skill-empty">Add your skills in the admin dashboard</li>'}</ul>
        </article>`).join('');
    }

    // Projects
    const projectsGrid = $('#projectsGrid');
    if (projectsGrid) {
      projectsGrid.innerHTML = (content.projects || []).map((p) => {
        const img = safeUrl(p.image);
        const demo = safeUrl(p.demoUrl);
        const code = safeUrl(p.codeUrl);
        return `
        <article class="project-card reveal">
          ${img ? `<img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy" onerror="this.style.display='none'"/>` : ''}
          <div class="project-body">
            <h3>${esc(p.title)}</h3>
            <p>${esc(p.description)}</p>
            <ul class="project-tech">${(p.technologies || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
            <div class="project-links">
              ${demo ? `<a href="${esc(demo)}" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>` : ''}
              ${code ? `<a href="${esc(code)}" target="_blank" rel="noopener noreferrer">Source Code ↗</a>` : ''}
            </div>
          </div>
        </article>`;
      }).join('');
    }

    // Testimonials — section hidden until real testimonials are added
    const testiSection = $('#testimonials');
    const testiGrid = $('#testimonialsGrid');
    if (testiSection && testiGrid) {
      const list = (content.testimonials || []).filter((t) => t.quote && t.name);
      testiSection.hidden = list.length === 0;
      testiGrid.innerHTML = list.map((t) => `
        <article class="testimonial-card reveal">
          <div class="testimonial-mark" aria-hidden="true">“</div>
          <p class="testimonial-quote">${esc(t.quote)}</p>
          <div class="testimonial-who">
            <strong>${esc(t.name)}</strong>
            ${t.role ? `<span>${esc(t.role)}</span>` : ''}
          </div>
        </article>`).join('');
    }

    // FAQ — hidden if the owner removes all questions
    const faqSection = $('#faq');
    const faqList = $('#faqList');
    if (faqSection && faqList) {
      const qs = (content.faq || []).filter((q) => q.question);
      faqSection.hidden = qs.length === 0;
      faqList.innerHTML = qs.map((q) => `
        <details class="faq-item">
          <summary>${esc(q.question)}</summary>
          <p>${esc(q.answer || '')}</p>
        </details>`).join('');
    }

    // Re-run reveal observer for dynamically added cards
    initReveal();
  }

  /* ---------- scroll reveal ---------- */
  let observer;
  function initReveal() {
    if (observer) observer.disconnect();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $$('.reveal').forEach((el) => el.classList.add('visible'));
      return;
    }
    observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          observer.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    $$('.reveal:not(.visible)').forEach((el) => observer.observe(el));
  }

  /* ---------- nav ---------- */
  function initNav() {
    const toggle = $('#navToggle');
    const links = $('#navLinks');
    if (toggle && links) {
      toggle.addEventListener('click', () => {
        const open = links.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
      });
      links.addEventListener('click', (e) => {
        if (e.target.closest('a')) {
          links.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });
    }

    // Scroll spy
    const sections = $$('main section[id]');
    const navLinks = $$('.nav-link');
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          navLinks.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === `#${en.target.id}`));
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- contact form ---------- */
  function initContact() {
    const form = $('#contactForm');
    const status = $('#contactStatus');
    const submit = $('#contactSubmit');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.className = 'form-status';
      status.textContent = '';

      const name = $('#cfName').value.trim();
      const email = $('#cfEmail').value.trim();
      const subject = $('#cfSubject').value.trim();
      const message = $('#cfMessage').value.trim();

      // Client-side validation
      if (!name) { status.className = 'form-status err'; status.textContent = 'Please enter your name.'; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { status.className = 'form-status err'; status.textContent = 'Please enter a valid email address.'; return; }
      if (message.length < 5) { status.className = 'form-status err'; status.textContent = 'Please write a message (at least 5 characters).'; return; }

      submit.disabled = true;
      submit.textContent = 'Sending…';
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, subject, message }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          status.className = 'form-status ok';
          status.textContent = data.message || 'Message sent. Thank you!';
          form.reset();
          toast('Message sent successfully!');
        } else {
          status.className = 'form-status err';
          status.textContent = data.error || 'Something went wrong. Please try again.';
        }
      } catch (err) {
        status.className = 'form-status err';
        status.textContent = 'Network error. Please check your connection and try again.';
      } finally {
        submit.disabled = false;
        submit.textContent = 'Send Message';
      }
    });
  }

  /* ---------- boot ---------- */
  async function boot() {
    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();

    initNav();
    initContact();

    // If admin is previewing a draft (?draft=1), load draft content; otherwise load published.
    const params = new URLSearchParams(window.location.search);
    const endpoint = params.get('draft') === '1' ? '/api/draft' : '/api/content';
    try {
      const res = await fetch(endpoint);
      const data = await res.json();
      if (data.success && data.data) {
        render(data.data);
        if (endpoint === '/api/draft') toast('You are viewing a DRAFT preview — visitors see the published version.');
      }
    } catch (err) {
      console.error('Failed to load content:', err);
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
