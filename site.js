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
    anime.animate(chars, { y: ["1em", 0], rotate: [-25, 0], opacity: [0, 1], delay: anime.stagger(50), ease: "outBack", duration: 700 });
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

// Best projects in a ring that can be dragged. A click opens the project.
function ring(projects) {
  const best = ["Castle Village", "Game Map", "Floating Island", "Rocket", "Robot", "Donut", "Car", "Mini Room"];
  const rot = $("#rot"), box = $("#ring");
  best.forEach((title, i) => {
    const n = projects.findIndex(p => p.title === title);
    if (n < 0) return;
    const b = Object.assign(document.createElement("button"), { type: "button" });
    b.dataset.n = n;
    b.style.transform = `rotateY(${i * 360 / best.length}deg) translateZ(var(--r))`;
    b.append(Object.assign(document.createElement("img"), { src: projects[n].image, alt: title, draggable: false, loading: "lazy" }));
    b.onclick = e => { if (e.detail === 0) $$("#grid .card")[n].click(); };
    rot.append(b);
  });
  const idle = on ? 0.15 : 0;
  let angle = 0, speed = idle, x = null, moved = 0, hit = null;
  const draw = () => rot.style.transform = `translateZ(calc(var(--r) * -1)) rotateY(${angle}deg)`;
  box.onpointerdown = e => { x = e.clientX; moved = 0; speed = 0; hit = e.target.closest("button"); box.setPointerCapture(e.pointerId); };
  box.onpointermove = e => {
    if (x === null) return;
    speed = (e.clientX - x) * 0.3; angle += speed; moved += Math.abs(e.clientX - x); x = e.clientX; draw();
  };
  box.onpointerup = () => { if (x !== null && moved < 6 && hit) $$("#grid .card")[hit.dataset.n].click(); x = null; };
  box.onpointercancel = () => x = null;
  const spin = () => {
    if (x === null) { speed = on ? speed + (idle - speed) * 0.03 : 0; angle += speed; draw(); }
    requestAnimationFrame(spin);
  };
  draw();
  spin();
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
  const { chars } = anime.splitText("#name", { chars: true });
  anime.createTimeline()
    .add(chars, { y: [-120, 0], rotate: [() => anime.random(-90, 90), 0], opacity: [0, 1], ease: "outElastic(1, .6)", duration: 1200, delay: anime.stagger(45) })
    .add("#role", { innerHTML: anime.scrambleText(), duration: 1400 }, 500);
  Motion.animate(".tile", { opacity: [0, 1], y: [40, 0], scale: [0.94, 1] }, { delay: Motion.stagger(0.1), type: "spring", bounce: 0.35 });
  anime.animate(".floor", { backgroundPositionY: ["0px, 0px", "60px, 0px"], duration: 1600, loop: true, ease: "linear" });
  // Build the first picture from pieces.
  const shot = $("#shot");
  breaking = true;
  shot.style.visibility = "hidden";
  shot.decode().then(() => {
    paint(shot);
    anime.utils.set("#tiles i", { x: scatter, y: scatter, rotate: scatter, scale: 0.3, opacity: 0 });
    rebuild(finish);
  }).catch(finish);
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
