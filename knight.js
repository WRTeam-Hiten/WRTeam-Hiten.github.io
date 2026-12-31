// "Meet my knight": a live 3D scene. Scrolling flies the camera around him.
const sec = document.getElementById("knight");
const stage = sec.querySelector(".kstage"), note = sec.querySelector(".kload"), steps = [...sec.querySelectorAll(".kstep")];
if (on) sec.classList.add("story");

// Camera stops: turn around him, distance, height looked at, camera lift, sword raised
const SHOTS = [
  { a: 0.28,  d: 6.4, y: 1.05, up: 0.25, sword: 0 },
  { a: -0.45, d: 2.2, y: 1.7,  up: 0.02, sword: 0 },
  { a: 0.62,  d: 3.0, y: 1.2,  up: 0.15, sword: 0 },
  { a: 2.75,  d: 5.4, y: 1.0,  up: 0.6,  sword: 0 },
  { a: 6.28,  d: 6.6, y: 1.2,  up: -0.45, sword: 1 }
];

new IntersectionObserver(async ([e], seen) => {
  if (!e.isIntersecting) return;
  seen.disconnect();
  try {
    const [THREE, { GLTFLoader }, { DRACOLoader }, { RoomEnvironment }, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
      "three", "three/addons/loaders/GLTFLoader.js", "three/addons/loaders/DRACOLoader.js", "three/addons/environments/RoomEnvironment.js",
      "three/addons/postprocessing/EffectComposer.js", "three/addons/postprocessing/RenderPass.js",
      "three/addons/postprocessing/UnrealBloomPass.js", "three/addons/postprocessing/OutputPass.js"].map(m => import(m)));
    const draco = new DRACOLoader().setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.179.1/examples/jsm/libs/draco/gltf/");
    const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync("media/knight.glb?v=2");

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
    const night = new THREE.Color(0x0b0a12);
    scene.background = night;
    scene.fog = new THREE.Fog(night, 7, 17);
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.4;

    const key = new THREE.SpotLight(0xffd2a1, 110, 20, 0.55, 0.7, 1.8);
    key.position.set(2.5, 5.5, 3.5); key.target.position.set(0, 0.8, 0);
    key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004;
    const moon = new THREE.DirectionalLight(0x5f78ff, 2.2); moon.position.set(-4, 3, -4);
    const fire = new THREE.PointLight(0xff6a1f, 14, 9, 2); fire.position.set(-1.8, 0.9, 1.2);
    scene.add(key, key.target, moon, fire);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: 0x15121b, roughness: 0.92, metalness: 0 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.16; floor.receiveShadow = true;
    scene.add(floor);

    // Split him into the pieces that can move on their own.
    const model = gltf.scene, head = new THREE.Group(), sword = new THREE.Group(), cloth = { value: 0 };
    head.position.set(0, 1.62, 0);
    sword.position.set(0, 1.08, 0.31);
    model.add(head, sword);
    model.updateMatrixWorld(true);
    const meshes = [];
    model.traverse(o => o.isMesh && meshes.push(o));
    for (const m of meshes) {
      const name = m.name + " " + m.parent.name;
      m.castShadow = m.receiveShadow = true;
      m.material = m.material.clone();
      m.material.side = THREE.DoubleSide;
      if (name.includes("head__")) head.attach(m);
      else if (name.includes("sword__")) sword.attach(m);
      else if (name.includes("cape__")) {
        // wind: the lower the cloth, the more it swings
        m.material.onBeforeCompile = s => {
          s.uniforms.t = cloth;
          s.vertexShader = "uniform float t;\n" + s.vertexShader.replace("#include <begin_vertex>",
            "#include <begin_vertex>\nfloat low = clamp((1.54 - position.y) / 1.5, 0.0, 1.0);\ntransformed.z += (sin(t * 2.2 + position.y * 5.0 + position.x * 7.0) * 0.09 - 0.07) * low * low;\ntransformed.x += sin(t * 1.4 + position.y * 3.0) * 0.04 * low;");
        };
      }
    }
    scene.add(model);

    // Sparks rising from the fire
    const COUNT = 260, spots = new Float32Array(COUNT * 3);
    const rand = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < COUNT; i++) spots.set([rand(-4, 4), rand(0, 4), rand(-3, 3)], i * 3);
    const dust = new THREE.BufferGeometry();
    dust.setAttribute("position", new THREE.BufferAttribute(spots, 3));
    const dot = document.createElement("canvas"); dot.width = dot.height = 32;
    const g = dot.getContext("2d"), grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, "#fff"); grad.addColorStop(1, "#fff0"); g.fillStyle = grad; g.fillRect(0, 0, 32, 32);
    const sparks = new THREE.Points(dust, new THREE.PointsMaterial({ color: 0xff8a2a, size: 0.035, map: new THREE.CanvasTexture(dot), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(sparks);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.5, 0.85));
    composer.addPass(new OutputPass());

    let wide = true;
    const fit = () => {
      const w = stage.clientWidth, h = stage.clientHeight;
      wide = w > 760;
      renderer.setSize(w, h); composer.setSize(w, h);
      camera.aspect = w / h;
      // keep him clear of the words: to the right on computers, higher up on phones
      camera.setViewOffset(w, h, wide ? -w * 0.17 : 0, wide ? 0 : h * 0.17, w, h);
    };
    stage.prepend(renderer.domElement);
    fit(); new ResizeObserver(fit).observe(stage);
    note.remove();

    let mx = 0, my = 0, drag = 0, grab = null, salute = 0, p = 0, visible = true;
    stage.onpointermove = e => {
      const r = stage.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5;
      if (grab !== null) { drag += (e.clientX - grab) * 0.008; grab = e.clientX; }
    };
    stage.onpointerdown = e => { if (!e.target.closest("a, button")) grab = e.clientX; };
    addEventListener("pointerup", () => grab = null);
    sec.querySelector("#salute").onclick = () => salute = salute ? 0 : 1;
    new IntersectionObserver(([v]) => visible = v.isIntersecting).observe(stage);

    const ease = v => v * v * (3 - 2 * v), mix = (a, b, k) => a + (b - a) * k;
    let last = 0, raised = 0;
    function frame(ms) {
      const t = ms / 1000, dt = Math.min(0.05, t - last || 0.016); last = t;
      const soft = k => 1 - Math.exp(-k * dt);
      const r = sec.getBoundingClientRect(), goal = on ? Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))) : 0;
      p += (goal - p) * soft(5);
      const at = p * (SHOTS.length - 1), i = Math.min(SHOTS.length - 2, Math.floor(at));
      const k = ease(Math.min(1, Math.max(0, (at - i - 0.2) / 0.6))), A = SHOTS[i], B = SHOTS[i + 1];
      const angle = mix(A.a, B.a, k) + drag + mx * 0.12, d = mix(A.d, B.d, k) * (wide ? 1 : 1.3), y = mix(A.y, B.y, k);
      camera.position.set(Math.sin(angle) * d, y + mix(A.up, B.up, k) - my * 0.25, Math.cos(angle) * d);
      camera.lookAt(0, y, 0);
      steps.forEach((el, n) => el.classList.toggle("show", n === Math.round(at)));

      raised += (Math.max(salute, mix(A.sword, B.sword, k)) - raised) * soft(3);
      sword.rotation.z = ease(Math.min(1, raised)) * Math.PI;
      if (on) {
        // he turns his head toward your mouse, breathes, and the cape moves
        const look = Math.atan2(camera.position.x, camera.position.z) + mx * 1.4;
        head.rotation.y += (Math.max(-0.75, Math.min(0.75, look)) - head.rotation.y) * soft(4);
        head.rotation.x += (my * 0.3 - head.rotation.x) * soft(4);
        head.position.y = 1.62 + Math.sin(t * 1.6) * 0.006;
        cloth.value = t;
        fire.intensity = 14 + Math.sin(t * 9) * 2.5 + Math.sin(t * 23) * 1.5;
        const q = dust.attributes.position;
        for (let n = 0; n < COUNT; n++) {
          let h = q.getY(n) + dt * (0.15 + (n % 7) * 0.05);
          if (h > 4) h = 0;
          q.setXYZ(n, q.getX(n) + Math.sin(t + n) * dt * 0.12, h, q.getZ(n));
        }
        q.needsUpdate = true;
      }
      composer.render();
    }
    renderer.setAnimationLoop(ms => { if (visible) frame(ms); });
  } catch (error) {
    console.error(error);
    note.textContent = "The 3D knight could not load on this device.";
  }
}, { rootMargin: "600px" }).observe(sec);
