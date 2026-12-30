// Animations follow the device's "reduce motion" setting until the visitor chooses.
let saved = null;
try { saved = localStorage.getItem("anim"); } catch {}
const on = window.anime && window.Motion && (saved ? saved === "on" : !matchMedia("(prefers-reduced-motion: reduce)").matches);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

// Colour palettes: the visitor's choice is remembered.
const palettes = { sunset: ["Sunset", "#ff6b8b", "#ffc145"], ocean: ["Ocean", "#2fd6e8", "#7cf5a8"], blender: ["Blender", "#ff8a1f", "#4d9bff"], candy: ["Candy", "#ff77d4", "#b69cff"] };
const bar = Object.assign(document.createElement("div"), { id: "palette" });
function paint(key) {
  document.documentElement.dataset.palette = key;
  [...bar.children].forEach(b => b.setAttribute("aria-pressed", b.dataset.key === key));
  try { localStorage.setItem("palette", key); } catch {}
}
for (const [key, [name, a, b]] of Object.entries(palettes)) {
  const button = Object.assign(document.createElement("button"), { type: "button", title: name + " colours" });
  button.setAttribute("aria-label", name + " colours");
  button.dataset.key = key;
  button.style.background = `linear-gradient(135deg, ${a} 50%, ${b} 50%)`;
  button.onclick = () => { paint(key); if (on) Motion.animate(button, { scale: [1.6, 1] }, { type: "spring", bounce: 0.6 }); };
  bar.append(button);
}
document.body.append(bar);
let choice = "sunset";
try { choice = localStorage.getItem("palette") || choice; } catch {}
paint(palettes[choice] ? choice : "sunset");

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

// Render the hero picture tile by tile, from the middle out, like Blender does.
function renderShot(src) {
  if (!on) { $("#shot").src = src; return; }
  anime.animate("#tiles i", {
    opacity: [{ to: 1, duration: 180 }],
    delay: anime.stagger(18, { grid: [12, 7], from: "center" }),
    onComplete: () => {
      $("#shot").src = src;
      $("#shot").decode().catch(() => {}).then(() => anime.animate("#tiles i", {
        opacity: 0, duration: 120, delay: anime.stagger(28, { grid: [12, 7], from: "center" })
      }));
    }
  });
}

function home(projects) {
  $("#tiles").innerHTML = "<i></i>".repeat(84);
  let n = 0;
  $("#render").onclick = () => {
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

  if (!on) return;
  const { chars } = anime.splitText("#name", { chars: true });
  anime.createTimeline()
    .add(chars, { y: [-120, 0], rotate: [() => anime.random(-90, 90), 0], opacity: [0, 1], ease: "outElastic(1, .6)", duration: 1200, delay: anime.stagger(45) })
    .add("#role", { innerHTML: anime.scrambleText(), duration: 1400 }, 500);
  anime.animate(".floor", { backgroundPositionY: ["0px, 0px", "60px, 0px"], duration: 1600, loop: true, ease: "linear" });
  const first = $("#shot").getAttribute("src");
  $$("#tiles i").forEach(t => t.style.opacity = 1);
  anime.animate("#tiles i", { opacity: 0, duration: 150, delay: anime.stagger(40, { grid: [12, 7], from: "center", start: 300 }) });
  Motion.scroll(Motion.animate("#render", { y: [0, 120], rotate: [0, 3] }, { ease: "linear" }), { target: $(".hero"), offset: ["start start", "end start"] });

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
