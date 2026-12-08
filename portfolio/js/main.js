(function () {
  "use strict";
  const D = PORTFOLIO;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const ICONS = {
    github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3.1-.4 6.4-1.5 6.4-6.9A5.4 5.4 0 0 0 20 4.8 5 5 0 0 0 19.9 1S18.7.6 16 2.5a13.4 13.4 0 0 0-7 0C6.3.6 5.1 1 5.1 1A5 5 0 0 0 5 4.8a5.4 5.4 0 0 0-1.5 3.7c0 5.4 3.3 6.5 6.4 6.9a3.4 3.4 0 0 0-.9 2.6V22"/>',
    linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
    instagram: '<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".5"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>'
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;

  /* ---------- Render konten dari data ---------- */
  function render() {
    const p = D.profile;
    $$("[data-bind]").forEach((el) => { el.textContent = p[el.dataset.bind] ?? ""; });
    if (!p.available) $("#availability").hidden = true;
    $("#cvLink").href = p.cv;
    $("#emailLink").href = "mailto:" + p.email;
    $("#emailLink").textContent = p.email;
    $("#year").textContent = new Date().getFullYear();

    const socials = p.socials.map((s) =>
      `<a href="${esc(s.url)}" target="_blank" rel="noopener" aria-label="${esc(s.name)}">${svg(s.icon)}</a>`).join("");
    $("#heroSocials").innerHTML = socials;
    $("#contactSocials").innerHTML = socials;

    $("#aboutText").innerHTML = D.about.paragraphs.map((t) => `<p>${esc(t)}</p>`).join("");
    $("#aboutStats").innerHTML = D.about.stats.map((s) =>
      `<div class="stat"><strong>${esc(s.value)}</strong><span>${esc(s.label)}</span></div>`).join("");

    $("#skillGroups").innerHTML = D.skills.map((g) => `
      <div class="card skill-card reveal">
        <h3>${esc(g.group)}</h3>
        ${g.items.map((i) => `
          <div class="skill">
            <div class="skill__row"><span>${esc(i.name)}</span><span>${i.level}%</span></div>
            <div class="bar" role="progressbar" aria-valuenow="${i.level}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(i.name)}">
              <span style="--w:${i.level}%"></span></div>
          </div>`).join("")}
      </div>`).join("");
    $("#toolList").innerHTML = D.tools.map((t) => `<li>${esc(t)}</li>`).join("");

    $("#projectGrid").innerHTML = D.projects.map((pr, idx) => {
      const link = (href, label, icon) => href && href !== "#"
        ? `<a href="${esc(href)}" ${href.startsWith("http") ? 'target="_blank" rel="noopener"' : ""}>${icon}${label}</a>` : "";
      return `
      <article class="card project reveal" data-category="${esc(pr.category)}" style="--accent:${esc(pr.accent)}">
        <div class="project__thumb"><span>${String(idx + 1).padStart(2, "0")}</span>
          <div class="project__mock"><i></i><i></i><i></i></div></div>
        <div class="project__body">
          <h3>${esc(pr.title)}</h3>
          <p>${esc(pr.description)}</p>
          <ul class="tags tags--sm">${pr.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
          <div class="project__links">
            ${link(pr.demo, "Demo", svg("external"))}
            ${link(pr.repo, "Kode", svg("github"))}
          </div>
        </div>
      </article>`;
    }).join("");

    $("#timeline").innerHTML = D.timeline.map((t) => `
      <li class="reveal">
        <span class="timeline__dot"></span>
        <div class="card timeline__card">
          <span class="timeline__period">${esc(t.period)}</span>
          <h3>${esc(t.title)}</h3>
          <p class="timeline__place">${esc(t.place)}</p>
          <p>${esc(t.description)}</p>
        </div>
      </li>`).join("");
  }

  /* ---------- Efek mengetik ---------- */
  function typing() {
    const el = $("#typed"), words = D.profile.roles;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = words[0]; return; }
    let w = 0, c = 0, del = false;
    (function tick() {
      const word = words[w];
      el.textContent = word.slice(0, c += del ? -1 : 1);
      let delay = del ? 45 : 90;
      if (!del && c === word.length) { del = true; delay = 1600; }
      else if (del && c === 0) { del = false; w = (w + 1) % words.length; delay = 300; }
      setTimeout(tick, delay);
    })();
  }

  /* ---------- Tema ---------- */
  function theme() {
    $("#themeToggle").addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      localStorage.setItem("theme", next);
    });
  }

  /* ---------- Navigasi ---------- */
  function nav() {
    const header = $("#nav"), burger = $("#burger"), menu = $("#menu");
    const close = () => { menu.classList.remove("open"); burger.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); };
    burger.addEventListener("click", () => {
      const open = menu.classList.toggle("open");
      burger.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", String(open));
    });
    $$("a", menu).forEach((a) => a.addEventListener("click", close));
    addEventListener("scroll", () => header.classList.toggle("scrolled", scrollY > 20), { passive: true });

    // Sorot menu aktif sesuai section
    const links = $$("a", menu);
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) links.forEach((l) => l.classList.toggle("active", l.hash === "#" + e.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id]").forEach((s) => spy.observe(s));
  }

  /* ---------- Animasi saat scroll ---------- */
  function reveal() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    $$(".reveal").forEach((el) => io.observe(el));
  }

  /* ---------- Filter proyek ---------- */
  function filters() {
    $$(".filter").forEach((btn) => btn.addEventListener("click", () => {
      $$(".filter").forEach((b) => { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-selected", String(b === btn)); });
      const f = btn.dataset.filter;
      $$(".project").forEach((card) => { card.hidden = !(f === "all" || card.dataset.category === f); });
    }));
  }

  /* ---------- Form kontak ---------- */
  function form() {
    const f = $("#contactForm"), status = $("#formStatus");
    const rules = {
      name: (v) => v.trim().length >= 2 || "Nama minimal 2 karakter.",
      email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || "Format email tidak valid.",
      message: (v) => v.trim().length >= 10 || "Pesan minimal 10 karakter."
    };
    const check = (input) => {
      const res = rules[input.name](input.value);
      const ok = res === true;
      input.closest(".field").classList.toggle("invalid", !ok);
      input.nextElementSibling.textContent = ok ? "" : res;
      return ok;
    };
    $$("input, textarea", f).forEach((i) => i.addEventListener("blur", () => check(i)));
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const inputs = $$("input, textarea", f);
      if (!inputs.map(check).every(Boolean)) { status.textContent = "Mohon periksa kembali isian Anda."; status.className = "form__status err"; return; }
      const { name, email, message } = Object.fromEntries(new FormData(f));
      const body = `${message}\n\n— ${name} (${email})`;
      location.href = `mailto:${D.profile.email}?subject=${encodeURIComponent("Pesan dari " + name)}&body=${encodeURIComponent(body)}`;
      status.textContent = "Terima kasih! Aplikasi email Anda akan terbuka untuk mengirim pesan.";
      status.className = "form__status ok";
      f.reset();
    });
  }

  render();
  typing();
  theme();
  nav();
  reveal();
  filters();
  form();
})();
