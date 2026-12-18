import * as THREE from "three";

// The auth-route ambient backdrop: a slow, low-frequency warm ink-wash on a full-stage plane.
// Loaded ONLY through a dynamic import from AuthBackdrop (after the auth form is interactive),
// so three.js never enters the entry chunk or any non-auth route (contract §6.1, §8).
// Budget guards live in AuthBackdrop and below: DPR <= 1.5, paused when hidden/offscreen,
// full disposal on unmount. The palette is read from the CSS tokens so light/dark both work.

export interface InkWashHandle {
  dispose: () => void;
}

const VERTEX_SHADER = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform vec2 uResolution;
  uniform float uTime;
  uniform vec3 uBase;
  uniform vec3 uInk;
  uniform vec3 uEmber;

  float pool(vec2 p, vec2 center, float radius) {
    return smoothstep(radius, 0.0, length(p - center));
  }

  void main() {
    // Centred coordinates; three slow pools drifting at different low frequencies.
    vec2 p = (gl_FragCoord.xy * 2.0 - uResolution) / min(uResolution.x, uResolution.y);
    float t = uTime;

    float a = pool(p, vec2(-0.62 + 0.10 * sin(t * 0.07), 0.34 + 0.06 * cos(t * 0.05)), 0.92);
    float b = pool(p, vec2(0.64 + 0.08 * cos(t * 0.06), -0.28 + 0.08 * sin(t * 0.045)), 1.02);
    float c = pool(p, vec2(0.12 * sin(t * 0.04 + 1.7), -0.58 + 0.07 * cos(t * 0.05)), 0.78);

    vec3 col = uBase;
    col = mix(col, uEmber, 0.075 * a);
    col = mix(col, uInk, 0.065 * b);
    col = mix(col, uEmber, 0.040 * c);

    gl_FragColor = vec4(col, 1.0);
  }
`;

/** Reads a plain hex colour token from :root / [data-theme="dark"] (never a color-mix token). */
function readColor(token: string): THREE.Color {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const color = new THREE.Color();
  if (raw) color.setStyle(raw);
  return color;
}

export function mountInkWash(host: HTMLElement): InkWashHandle {
  // Throws when WebGL is unavailable; AuthBackdrop catches and keeps the static poster.
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.position = "absolute";
  canvas.style.inset = "0";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.display = "block";
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new THREE.PlaneGeometry(2, 2);

  const uniforms = {
    uResolution: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uBase: { value: readColor("--bg") },
    uInk: { value: readColor("--surface-raised") },
    uEmber: { value: readColor("--accent") },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  let disposed = false;
  let running = false;
  let rafId = 0;
  let elapsed = 0;
  let lastFrame = 0;
  let onScreen = true;
  let hidden = document.hidden;
  const bufferSize = new THREE.Vector2();

  const resize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height, false);
    renderer.getDrawingBufferSize(bufferSize);
    uniforms.uResolution.value.set(bufferSize.x, bufferSize.y);
    renderer.render(scene, camera);
  };

  const frame = (now: number) => {
    if (!running) return;
    // Clamp dt so a long pause never jumps the wash forward.
    elapsed += Math.min((now - lastFrame) / 1000, 0.1);
    lastFrame = now;
    uniforms.uTime.value = elapsed;
    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(frame);
  };

  const syncLoop = () => {
    const shouldRun = !disposed && onScreen && !hidden;
    if (shouldRun && !running) {
      running = true;
      lastFrame = performance.now();
      rafId = window.requestAnimationFrame(frame);
    } else if (!shouldRun && running) {
      running = false;
      window.cancelAnimationFrame(rafId);
    }
  };

  const onVisibility = () => {
    hidden = document.hidden;
    syncLoop();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const resizeObserver = new ResizeObserver(() => {
    if (!disposed) resize();
  });
  resizeObserver.observe(host);

  const intersectionObserver = new IntersectionObserver((entries) => {
    onScreen = entries.some((entry) => entry.isIntersecting);
    syncLoop();
  });
  intersectionObserver.observe(host);

  // Follow live theme switches without remounting the canvas.
  const themeObserver = new MutationObserver(() => {
    uniforms.uBase.value.copy(readColor("--bg"));
    uniforms.uInk.value.copy(readColor("--surface-raised"));
    uniforms.uEmber.value.copy(readColor("--accent"));
    if (!running) renderer.render(scene, camera);
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    running = false;
    window.cancelAnimationFrame(rafId);
    document.removeEventListener("visibilitychange", onVisibility);
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    themeObserver.disconnect();
    scene.remove(mesh);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };

  try {
    resize();
    syncLoop();
  } catch (error) {
    dispose();
    throw error;
  }

  return { dispose };
}
