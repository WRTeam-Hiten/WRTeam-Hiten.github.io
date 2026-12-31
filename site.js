// Animations follow the device's "reduce motion" setting until the visitor chooses.
let saved = null;
try { saved = localStorage.getItem("anim"); } catch {}
const on = window.anime && window.Motion && (saved ? saved === "on" : !matchMedia("(prefers-reduced-motion: reduce)").matches);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

// Back to top button, shown after scrolling down.
const up = Object.assign(document.createElement("button"), { id: "up", type: "button", textContent: "\u2191", hidden: true });
up.setAttribute("aria-label", "Back to top");
up.onclick = () => scrollTo({ top: 0, behavior: on ? "smooth" : "auto" });
document.body.append(up);
addEventListener("scroll", () => up.hidden = scrollY < 600, { passive: true });

$("#toggle").textContent = on ? "Turn animations off" : "Turn animations on";
$("#toggle").onclick = () => {
  try { localStorage.setItem("anim", on ? "off" : "on"); } catch {}
  location.reload();
};
if (!on) document.documentElement.style.scrollBehavior = "auto";

if (on) {
  Motion.scroll(Motion.animate("#progress", { scaleX: [0, 1] }, { ease: "linear" }));
  if ($(".split")) {
    const { chars } = anime.splitText(".split", { chars: true });
    anime.animate(chars, { opacity: [0, 1], delay: anime.stagger(25), ease: "outQuad", duration: 500 });
  }
  Motion.inView("footer", () => { Motion.animate("footer > *", { opacity: [0, 1], scale: [0.6, 1] }, { delay: Motion.stagger(0.1), type: "spring", bounce: 0.5 }); });
  Motion.hover(".button", el => { Motion.animate(el, { scale: 1.08 }, { type: "spring" }); return () => Motion.animate(el, { scale: 1 }, { type: "spring" }); });
  Motion.press(".button", el => { Motion.animate(el, { scale: 0.92 }); return () => Motion.animate(el, { scale: 1 }, { type: "spring", bounce: 0.6 }); });
}

// The hero picture breaks into pieces and rebuilds as the next one.
const COLS = 8, ROWS = 6;
let breaking = false;
const scatter = () => anime.random(-280, 280);
function paint(img) {
  const box = $("#render"), W = box.clientWidth, H = box.clientHeight;
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
  $$("#tiles i").forEach((t, i) => Object.assign(t.style, {
    backgroundImage: `url("${img.src}")`,
    backgroundSize: `${w}px ${h}px`,
    backgroundPosition: `${(W - w) / 2 - (i % COLS) * W / COLS}px ${(H - h) / 2 - Math.floor(i / COLS) * H / ROWS}px`
  }));
}
function rebuild(done) {
  anime.animate("#tiles i", { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, duration: 800,
    delay: anime.stagger(30, { grid: [COLS, ROWS], from: "center" }), ease: "outBack", onComplete: done });
}
function finish() {
  $("#shot").style.visibility = "";
  anime.utils.set("#tiles i", { opacity: 0 });
  breaking = false;
}
async function renderShot(src) {
  const shot = $("#shot");
  if (!on) { shot.src = src; return; }
  breaking = true;
  const next = Object.assign(new Image(), { src });
  try { await shot.decode(); await next.decode(); } catch { shot.src = src; breaking = false; return; }
  paint(shot);
  anime.utils.set("#tiles i", { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 });
  shot.style.visibility = "hidden";
  anime.animate("#tiles i", { x: scatter, y: scatter, rotate: scatter, scale: 0.3, opacity: 0, duration: 550, delay: anime.stagger(8), ease: "inQuad",
    onComplete: () => { shot.src = next.src; paint(next); rebuild(finish); } });
}

// Best projects on a stage: big middle card, two peeking on each side.
function ring(projects) {
  const best = [...projects.filter(p => p.best).map(p => p.title), "Castle Village", "Game Map", "Rocket", "Castle Video", "Floating Island", "Bowling", "Robot Walk"];
  const list = best.map(t => projects.findIndex(p => p.title === t)).filter(n => n >= 0);
  const box = $("#ring"), rot = $("#rot"), dots = $("#dots");
  const open = n => $$("#grid .card")[n].click();
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  let cur = 0, seen = false, glow = 0;
  const sec = $("#best"), backs = $$("#glow img");
  sec.classList.toggle("live", !!on);
  const cards = list.map((n, i) => {
    const p = projects[n], b = make("button", { type: "button", ariaLabel: p.title });
    const t = make("span", { className: "tilt" });
    b.append(t);
    t.append(make("img", { src: p.image, alt: "", draggable: false, decoding: "async" }));
    if (p.video) t.append(make("video", { src: p.video, muted: true, loop: true, playsInline: true, preload: "none" }), make("em", { textContent: "Video" }));
    b.onclick = e => { if (e.detail === 0) i === cur ? open(n) : go(i); };
    rot.append(b);
    const d = make("button", { type: "button", ariaLabel: "Show " + p.title });
    d.onclick = () => go(i);
    d.append(make("img", { src: p.image, alt: "", loading: "lazy" }), make("i", {}));
    d.lastChild.onanimationend = () => go(cur + 1);   // the bar is the timer
    dots.append(d);
    return b;
  });
  function show() {
    const len = cards.length;
    cards.forEach((b, i) => {
      let d = ((i - cur) % len + len) % len;
      if (d > len / 2) d -= len;
      const a = Math.abs(d), s = Math.sign(d);
      b.style.transform = `perspective(1400px) translateX(${s * (a > 1 ? 84 : a * 56)}%) rotateY(${-s * Math.min(a, 2) * 24}deg) scale(${1 - Math.min(a, 3) * 0.17})`;
      b.style.zIndex = 10 - a;
      b.style.opacity = a > 2 ? 0 : 1;
      b.style.pointerEvents = a > 2 ? "none" : "";
      b.tabIndex = a ? -1 : 0;
      b.classList.toggle("front", !a);
      const v = b.querySelector("video");
      if (v) {
        clearTimeout(b.later);
        if (!a && seen && on) b.later = setTimeout(() => v.play().then(() => b.classList.add("playing")).catch(() => {}), 900);
        else { v.pause(); b.classList.remove("playing"); }
      }
    });
    const p = projects[list[cur]];
    if (backs[glow].getAttribute("src") !== p.image) {
      glow ^= 1; backs[glow].src = p.image;
      backs.forEach((g, i) => g.classList.toggle("lit", i === glow));
    }
    const now = $(".now"); now.classList.remove("in"); void now.offsetWidth; now.classList.add("in");
    $("#bt").textContent = p.title;
    $("#bx").textContent = p.text;
    [...dots.children].forEach((d, i) => d.setAttribute("aria-current", i === cur));
    const d = dots.children[cur];
    dots.scrollTo({ left: d.offsetLeft - (dots.clientWidth - d.clientWidth) / 2, behavior: "smooth" });
  }
  function go(i) { cur = (i + cards.length) % cards.length; show(); }
  $("#prev").onclick = () => go(cur - 1);
  $("#next").onclick = () => go(cur + 1);
  $("#bo").onclick = () => open(list[cur]);
  sec.onkeydown = e => { if (e.key === "ArrowLeft") go(cur - 1); if (e.key === "ArrowRight") go(cur + 1); };
  // Waits while the mouse is on the picture, and the front picture leans toward it.
  const lean = (x, y) => { rot.style.setProperty("--x", x); rot.style.setProperty("--y", y); };
  box.onpointerenter = e => { if (e.pointerType === "mouse") sec.classList.add("held"); };
  box.onpointerleave = () => { sec.classList.remove("held"); lean(0, 0); };
  box.onpointermove = e => {
    if (e.pointerType !== "mouse" || !on) return;
    const r = rot.getBoundingClientRect(), c = v => Math.max(-0.5, Math.min(0.5, v));
    lean(c((e.clientX - r.left) / r.width - 0.5), c((e.clientY - r.top) / r.height - 0.5));
  };
  let x = null, hit = null;
  box.onpointerdown = e => { x = e.clientX; hit = e.target.closest("#rot button"); };
  box.onpointerup = e => {
    if (x === null) return;
    const dx = e.clientX - x; x = null;
    if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
    else if (hit) { const i = cards.indexOf(hit); i === cur ? open(list[i]) : go(i); }
  };
  box.onpointercancel = () => x = null;
  new IntersectionObserver(([e]) => { if (e.isIntersecting !== seen) { seen = e.isIntersecting; sec.classList.toggle("seen", seen); show(); } }, { threshold: 0.4 }).observe(box);
  show();
}

// Confetti after a message is sent.
function party(from) {
  if (!on) return;
  const r = from.getBoundingClientRect();
  for (let i = 0; i < 80; i++) {
    const bit = Object.assign(document.createElement("i"), { className: "bit" });
    bit.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top}px;background:${["#e8470c", "#ff7a2f", "#3b4bff", "#ffc400"][i % 4]}`;
    document.body.append(bit);
    const x = anime.random(-320, 320), y = anime.random(-280, -40);
    Motion.animate(bit, { x: [0, x * 0.7, x], y: [0, y, y + 260], rotate: [0, anime.random(-500, 500)], opacity: [1, 1, 0] },
      { duration: 1.8, ease: "easeOut" }).then(() => bit.remove());
  }
}

function home(projects) {
  $(".num b").textContent = projects.length;
  $("#tiles").innerHTML = "<i></i>".repeat(COLS * ROWS);
  let n = 0;
  $("#render").onclick = () => {
    if (breaking) return;
    n = (n + 1) % projects.length;
    renderShot(projects[n].image);
    $("#shot").alt = projects[n].title;
    $("#caption").textContent = projects[n].title + ". Click to render the next one.";
  };

  const grid = $("#grid"), viewer = $("#viewer");
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const cards = projects.map(p => {
    const card = make("button", { className: "card", type: "button" });
    card.dataset.kind = p.video ? "video" : "still";
    const label = make("span", { className: "label" });
    label.append(make("b", { textContent: (p.video ? "\u25B6 " : "") + p.title }), make("small", { textContent: p.text }));
    const img = make("img", { src: p.image, alt: p.title, loading: "lazy" });
    card.append(img, label);
    grid.append(card);

    // Videos play while the mouse is over the card.
    if (p.video) {
      let video;
      card.onpointerenter = e => {
        if (e.pointerType !== "mouse") return;
        video = make("video", { src: p.video, muted: true, loop: true, playsInline: true });
        img.after(video);
        video.play().catch(() => {});
      };
      card.onpointerleave = () => video?.remove();
    }
    card.onclick = () => {
      const media = p.video
        ? make("video", { src: p.video, poster: p.image, controls: true, autoplay: true, muted: true, loop: true, playsInline: true })
        : make("img", { src: p.image, alt: p.title });
      $("#big").replaceChildren(media);
      $("#bigTitle").textContent = p.title;
      $("#bigText").textContent = p.text;
      viewer.showModal();
      if (on) Motion.animate(viewer, { opacity: [0, 1], scale: [0.6, 1], rotateX: [30, 0] }, { type: "spring", bounce: 0.35, duration: 0.6 });
    };
    return card;
  });
  viewer.onclose = () => $("#big").replaceChildren();

  const layout = on ? anime.createLayout(grid) : null;
  $$(".filters button").forEach(button => button.onclick = () => {
    $$(".filters button").forEach(b => b.setAttribute("aria-pressed", b === button));
    const apply = () => cards.forEach(c => c.hidden = button.dataset.f !== "all" && c.dataset.kind !== button.dataset.f);
    layout ? layout.update(apply, { duration: 700, ease: "inOutQuart" }) : apply();
  });

  ring(projects);
  if (!on) return;
  // Calm start: a soft fade only, nothing jumps or bounces.
  Motion.animate(".tile", { opacity: [0, 1] }, { duration: 0.5 });
  anime.animate(".floor", { backgroundPositionY: ["0px, 0px", "60px, 0px"], duration: 1600, loop: true, ease: "linear" });
  Motion.inView(".phones", () => {
    anime.animate(".phones figure", { y: [120, 0], rotate: [(el, i) => (i % 2 ? 8 : -8), 0], opacity: [0, 1], delay: anime.stagger(130), ease: "outBack", duration: 900 });
  });
  cards.forEach(card => {
    card.style.opacity = 0;
    const stop = Motion.inView(card, () => {
      Motion.animate(card, { opacity: [0, 1], y: [90, 0], rotateX: [-35, 0] }, { type: "spring", bounce: 0.3, duration: 0.9 });
      stop();
    }, { amount: 0.15 });
    card.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const r = card.getBoundingClientRect();
      Motion.animate(card, { rotateY: ((e.clientX - r.left) / r.width - 0.5) * 14, rotateX: (0.5 - (e.clientY - r.top) / r.height) * 14 }, { duration: 0.2 });
    });
    card.addEventListener("pointerleave", () => Motion.animate(card, { rotateX: 0, rotateY: 0 }, { type: "spring" }));
  });
}

function about() {
  if (!on) return;
  anime.animate(anime.createDrawable(".wire path"), { draw: ["0 0", "0 1"], duration: 1600, delay: anime.stagger(250), ease: "inOutQuad", loop: true, alternate: true, loopDelay: 800 });
  anime.animate(".wire", { y: [-10, 10], duration: 2400, loop: true, alternate: true, ease: "inOutSine" });
  anime.animate(".tags span", { scale: [0, 1], delay: anime.stagger(90, { start: 500 }), ease: "outBack" });
  $$(".services li").forEach((li, i) => {
    li.style.opacity = 0;
    const stop = Motion.inView(li, () => { Motion.animate(li, { opacity: [0, 1], y: [60, 0], rotate: [-6, 0] }, { delay: i * 0.08, type: "spring", bounce: 0.4 }); stop(); });
  });
  $$(".stats b").forEach(el => Motion.inView(el, () => {
    Motion.animate(0, Number(el.dataset.n), { duration: 1.5, onUpdate: v => el.textContent = Math.round(v) + (el.dataset.s || "") });
  }));
  $$(".path li").forEach((li, i) => anime.animate(li, {
    x: [i % 2 ? 160 : -160, 0], opacity: [0, 1], ease: "linear",
    autoplay: anime.onScroll({ target: li, sync: 0.6, enter: "bottom top", leave: "center top+=30" })
  }));
}
