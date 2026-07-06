/* ============================================================
   CONTENT — every value below is a fill-in slot.
   Swap these once, everything on the page updates.
   ============================================================ */
const CONTENT = {
  name: "YOUR NAME",
  tagline: "WHAT YOU DO — ONE LINE",
  stats: [
    { value: 100, suffix: "K+", label: "STAT ONE" },
    { value: 250, suffix: "+", label: "STAT TWO" },
    { value: 12, suffix: "", label: "STAT THREE" },
    { value: 7, suffix: "Y", label: "STAT FOUR" },
  ],
  pillars: [
    { title: "OFFER ONE", desc: "One or two lines on what this offer is and who it is for." },
    { title: "OFFER TWO", desc: "One or two lines on what this offer is and who it is for." },
    { title: "OFFER THREE", desc: "One or two lines on what this offer is and who it is for." },
  ],
  work: [
    { title: "PROJECT ONE", pitch: "One-line pitch for the project.", href: "#" },
    { title: "PROJECT TWO", pitch: "One-line pitch for the project.", href: "#" },
    { title: "PROJECT THREE", pitch: "One-line pitch for the project.", href: "#" },
  ],
  finale: {
    title: "LET'S BUILD",
    primary: { label: "GET IN TOUCH", href: "mailto:echoofprogress@gmail.com" },
    secondary: { label: "SEE MY WORK", href: "#work" },
  },
  socials: [
    { label: "YOUTUBE", href: "#" },
    { label: "X / TWITTER", href: "#" },
    { label: "INSTAGRAM", href: "#" },
    { label: "LINKEDIN", href: "#" },
  ],
};

/* ============================================================
   Populate DOM from CONTENT
   ============================================================ */
function populate() {
  document.title = `${CONTENT.name} — PORTFOLIO`;
  document.getElementById("heroTitle").textContent = CONTENT.name;
  document.getElementById("heroSub").textContent = CONTENT.tagline;
  document.getElementById("navLogo").textContent = CONTENT.name
    .split(/\s+/).map((w) => w[0] || "").join("").toUpperCase() || "◆";

  document.getElementById("statsTrack").innerHTML = CONTENT.stats
    .map(
      (s) => `<div class="stat" data-value="${s.value}" data-suffix="${s.suffix}">
        <span class="stat-num">0</span><span class="stat-label">${s.label}</span></div>`
    )
    .join("");

  document.getElementById("pillarList").innerHTML = CONTENT.pillars
    .map(
      (p, i) => `<div class="pillar">
        <span class="pillar-idx">0${i + 1}</span>
        <h3 class="pillar-title">${p.title}</h3>
        <p class="pillar-desc">${p.desc}</p></div>`
    )
    .join("");

  document.getElementById("workCards").innerHTML = CONTENT.work
    .map(
      (w, i) => `<a class="card" href="${w.href}" target="_blank" rel="noopener">
        <span class="card-idx">0${i + 1}</span>
        <h3 class="card-title">${w.title}</h3>
        <p class="card-pitch">${w.pitch}</p>
        <span class="card-arrow">→</span></a>`
    )
    .join("");

  document.getElementById("finaleTitle").textContent = CONTENT.finale.title;
  document.getElementById("finaleActions").innerHTML =
    `<a class="btn btn-primary" href="${CONTENT.finale.primary.href}">${CONTENT.finale.primary.label}</a>
     <a class="btn btn-ghost" href="${CONTENT.finale.secondary.href}">${CONTENT.finale.secondary.label}</a>`;

  document.getElementById("footerSocials").innerHTML = CONTENT.socials
    .map((s) => `<a href="${s.href}" target="_blank" rel="noopener">${s.label}</a>`)
    .join("");
  document.getElementById("footerNote").textContent =
    `© ${new Date().getFullYear()} ${CONTENT.name}`;
}

/* ============================================================
   Frame sequences — scroll-scrubbed canvas video
   Expects frames/<name>/manifest.json: {count, ext, pad, prefix}
   Falls back to a procedural placeholder until frames exist.
   ============================================================ */
class FrameSequence {
  constructor(canvas, name) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.name = name;
    this.frames = [];
    this.count = 0;
    this.ready = false;
    this.target = 0;      // set by ScrollTrigger
    this.progress = 0;    // lerped toward target for buttery scrub
    this.rendered = -1;
    this.time = 0;
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.load();
  }

  async load() {
    try {
      const res = await fetch(`frames/${this.name}/manifest.json`, { cache: "no-store" });
      if (!res.ok) throw new Error("no manifest");
      const m = await res.json();
      this.count = m.count;
      this.pad = m.pad ?? 4;
      this.ext = m.ext ?? "jpg";
      this.prefix = m.prefix ?? "frame_";
      this.frames = new Array(this.count).fill(null);
      const loadOne = (i) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => { this.frames[i] = img; resolve(); };
          img.onerror = resolve;
          img.src = `frames/${this.name}/${this.prefix}${String(i + 1).padStart(this.pad, "0")}.${this.ext}`;
        });
      await loadOne(0);
      this.ready = true;
      this.rendered = -1;
      const queue = Array.from({ length: this.count - 1 }, (_, i) => i + 1);
      await Promise.all(
        Array.from({ length: 6 }, async () => {
          while (queue.length) await loadOne(queue.shift());
        })
      );
      this.rendered = -1; // force one clean redraw at full quality
    } catch {
      this.ready = false; // placeholder mode
    }
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.canvas.clientWidth * dpr);
    this.canvas.height = Math.round(this.canvas.clientHeight * dpr);
    this.rendered = -1;
  }

  nearestLoaded(idx) {
    for (let d = 0; d < this.count; d++) {
      if (this.frames[idx - d]) return this.frames[idx - d];
      if (this.frames[idx + d]) return this.frames[idx + d];
    }
    return null;
  }

  tick(time, dt = 1 / 60) {
    this.time = time;
    // time-based exponential smoothing — identical feel at any frame rate
    this.progress += (this.target - this.progress) * (1 - Math.exp(-10 * dt));
    if (Math.abs(this.target - this.progress) < 0.0005) this.progress = this.target;
    if (this.ready && this.count) {
      const idx = Math.min(this.count - 1, Math.round(this.progress * (this.count - 1)));
      if (idx === this.rendered) return;
      const img = this.nearestLoaded(idx);
      if (!img) return;
      this.rendered = idx;
      const { ctx, canvas } = this;
      const s = Math.max(canvas.width / img.width, canvas.height / img.height);
      const w = img.width * s;
      const h = img.height * s;
      ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    } else {
      this.placeholder();
    }
  }

  /* Dark studio placeholder: emerald ring + orbiting light tied to scroll. */
  placeholder() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = "#070707";
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.55);
    glow.addColorStop(0, "rgba(43,228,155,0.10)");
    glow.addColorStop(1, "rgba(7,7,7,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const angle = this.progress * Math.PI * 2 + this.time * 0.15;
    const r = Math.min(w, h) * 0.3;

    ctx.strokeStyle = "rgba(43,228,155,0.35)";
    ctx.lineWidth = Math.max(1, w / 900);
    ctx.setLineDash([r * 0.06, r * 0.09]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const ox = cx + Math.cos(angle) * r;
    const oy = cy + Math.sin(angle) * r * 0.32;
    const dot = ctx.createRadialGradient(ox, oy, 0, ox, oy, r * 0.12);
    dot.addColorStop(0, "rgba(43,228,155,0.9)");
    dot.addColorStop(1, "rgba(43,228,155,0)");
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(ox, oy, r * 0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(239,231,216,0.28)";
    ctx.font = `${Math.max(10, w / 110)}px "Space Grotesk", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(`AWAITING FRAMES — ${this.name.toUpperCase()}`, cx, h - h * 0.06);
  }
}

/* ============================================================
   Boot
   ============================================================ */
function splitLetters(el) {
  const text = el.textContent;
  el.textContent = "";
  el.setAttribute("aria-label", text);
  return [...text].map((ch) => {
    const s = document.createElement("span");
    s.className = "ltr";
    s.setAttribute("aria-hidden", "true");
    s.textContent = ch === " " ? " " : ch;
    el.appendChild(s);
    return s;
  });
}

function init() {
  populate();
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  document.fonts.ready.then(() => ScrollTrigger.refresh());

  /* Lenis smooth scroll driven by GSAP ticker */
  const lenis = new Lenis({ smoothWheel: true, lerp: 0.09 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  /* Anchor links through Lenis */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const target = document.querySelector(a.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: 0, duration: 1.6 });
    });
  });

  /* Sequences + shared render loop */
  const sequences = {};
  document.querySelectorAll("canvas.seq").forEach((c) => {
    sequences[c.dataset.seq] = new FrameSequence(c, c.dataset.seq);
  });
  gsap.ticker.add((t, dtMs) => {
    for (const s of Object.values(sequences)) s.tick(t, Math.min(dtMs / 1000, 0.25));
  });
  window.__seq = sequences; // debug handle for scrub verification

  /* Recover if the page loaded inside a zero-size viewport (headless/preview) */
  if (!window.innerHeight) {
    const iv = setInterval(() => {
      if (window.innerHeight) {
        clearInterval(iv);
        window.dispatchEvent(new Event("resize"));
        ScrollTrigger.refresh();
      }
    }, 150);
  }

  /* Top progress bar */
  gsap.to(".progress", {
    scaleX: 1,
    ease: "none",
    scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
  });

  /* HERO — intro track-in, then pinned orbit scrub */
  const heroLtrs = splitLetters(document.getElementById("heroTitle"));
  gsap.set(heroLtrs, { yPercent: 120, opacity: 0 });
  gsap.to(heroLtrs, {
    yPercent: 0,
    opacity: 1,
    duration: 1.15,
    ease: "power4.out",
    stagger: 0.045,
    delay: 0.3,
  });
  gsap.from(".hero-eyebrow, .hero-sub, .scroll-hint", {
    opacity: 0,
    y: 26,
    duration: 1,
    ease: "power3.out",
    stagger: 0.12,
    delay: 1.0,
  });

  gsap
    .timeline({
      scrollTrigger: {
        trigger: "#hero",
        start: "top top",
        end: () => "+=" + window.innerHeight * 3,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        scrub: true,
        onUpdate: (self) => { sequences.hero.target = self.progress; },
      },
    })
    .to(".hero-title", { letterSpacing: "0.09em", ease: "none", duration: 0.55 }, 0)
    .to(".scroll-hint", { opacity: 0, ease: "none", duration: 0.08 }, 0.02)
    .to(".hero-inner", { opacity: 0, y: -90, ease: "power1.in", duration: 0.3 }, 0.62);

  /* STATS — count up on enter */
  document.querySelectorAll(".stat").forEach((el) => {
    const numEl = el.querySelector(".stat-num");
    const value = parseFloat(el.dataset.value);
    const suffix = el.dataset.suffix || "";
    const state = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: "top 85%",
      once: true,
      onEnter: () =>
        gsap.to(state, {
          v: value,
          duration: 1.8,
          ease: "power2.out",
          onUpdate: () => {
            numEl.textContent = Math.round(state.v).toLocaleString("en-US") + suffix;
          },
        }),
    });
    gsap.from(el, {
      opacity: 0,
      y: 40,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
    });
  });

  /* PILLARS — pinned, clip 2 scrub, reveals one at a time */
  const pillarTl = gsap.timeline({
    scrollTrigger: {
      trigger: "#pillars",
      start: "top top",
      end: () => "+=" + window.innerHeight * 3,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      scrub: true,
      onUpdate: (self) => { sequences.builder.target = self.progress; },
    },
  });
  pillarTl.fromTo(".pillars-inner .eyebrow",
    { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.1 }, 0.03);
  gsap.utils.toArray("#pillarList .pillar").forEach((el, i) => {
    pillarTl.fromTo(el,
      { opacity: 0, y: 90 },
      { opacity: 1, y: 0, duration: 0.17, ease: "power2.out" }, 0.16 + i * 0.26);
  });

  /* WORK — pinned, clip 3 scrub, cards stagger in */
  const workTl = gsap.timeline({
    scrollTrigger: {
      trigger: "#work",
      start: "top top",
      end: () => "+=" + window.innerHeight * 2.5,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      scrub: true,
      onUpdate: (self) => { sequences.closer.target = self.progress; },
    },
  });
  workTl.fromTo(".work-inner .eyebrow",
    { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.1 }, 0.03);
  gsap.utils.toArray("#workCards .card").forEach((el, i) => {
    workTl.fromTo(el,
      { opacity: 0, y: 110 },
      { opacity: 1, y: 0, duration: 0.2, ease: "power2.out" }, 0.18 + i * 0.2);
  });

  /* FINALE — kinetic title on enter */
  const finaleLtrs = splitLetters(document.getElementById("finaleTitle"));
  gsap.set(finaleLtrs, { yPercent: 120, opacity: 0 });
  ScrollTrigger.create({
    trigger: "#finale",
    start: "top 65%",
    once: true,
    onEnter: () => {
      gsap.to(finaleLtrs, {
        yPercent: 0,
        opacity: 1,
        duration: 1,
        ease: "power4.out",
        stagger: 0.04,
      });
      gsap.from(".finale-actions .btn, .finale-inner .eyebrow", {
        opacity: 0,
        y: 30,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.1,
        delay: 0.35,
      });
    },
  });
}

document.addEventListener("DOMContentLoaded", init);
