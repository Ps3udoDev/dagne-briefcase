import * as THREE from 'three';

/** Formas que pueden tomar los hilos. El índice es el id que recibe el shader. */
export const THREAD_FORMS = [
  'iris',
  'madeja',
  'separacion',
  'elevacion',
  'calma',
  'vinculo',
  'flor',
  'arcos',
  'sendero',
  'horizonte',
] as const;
export type ThreadForm = (typeof THREAD_FORMS)[number];

export interface ThreadLook {
  form: ThreadForm;
  bg: string;
  threads: readonly [string, string, string];
  /** 0..1, porción iluminada del recorrido (solo `sendero`). */
  progress?: number;
}

export interface ThreadFrame {
  from: ThreadLook;
  to: ThreadLook;
  mix: number;
  /** Centro y radio del objeto en píxeles CSS del viewport. */
  x: number;
  y: number;
  radius: number;
  time: number;
  tiltX: number;
  tiltY: number;
}

const POINTS = 96;
const FOV = 30;
const CAMERA_Z = 10;

const vertexShader = /* glsl */ `
attribute float aU;
attribute float aSide;
attribute float aR;
attribute vec3 aRnd;

uniform int uFormA;
uniform int uFormB;
uniform float uMix;
uniform float uTime;
uniform float uWidth;
uniform mat3 uRotA;
uniform mat3 uRotB;
uniform float uProgressA;
uniform float uProgressB;
uniform vec3 uColA[3];
uniform vec3 uColB[3];
uniform vec3 uBgA;
uniform vec3 uBgB;
uniform float uRadius;

varying vec3 vColor;
varying float vSide;

const float PI = 3.14159265;
const float TAU = 6.2831853;

vec3 form(int id, float u, float r, vec3 rnd, float t, float progress) {
  float side = r < 0.5 ? -1.0 : 1.0;

  if (id == 0) { // iris: filamentos radiales; radio 1 = borde de la pupila
    float fold = sin(r * TAU * 9.0);
    float reach = 0.36 + 0.13 * fold + 0.1 * rnd.x + 0.03 * sin(t * 0.8 + r * TAU * 3.0);
    float a = r * TAU + 0.62 * u * u + 0.05 * fold * sin(u * PI);
    float R = 1.02 + reach * u;
    return vec3(cos(a) * R, sin(a) * R, 0.3 * sin(u * PI) * fold);
  }
  if (id == 1) { // madeja enredada
    float th = u * TAU;
    vec3 ph = rnd * TAU;
    vec3 p = vec3(
      sin(th + ph.x) + 0.35 * sin(th * 3.0 + ph.y),
      cos(th + ph.y) + 0.35 * cos(th * 2.0 + ph.z),
      sin(th + ph.z) + 0.35 * cos(th * 3.0 + ph.x));
    return normalize(p + 0.001) * (0.72 + 0.28 * sin(th * 2.0 + ph.z + t * 0.4));
  }
  if (id == 2) { // separacion: dos cuerdas trenzadas que se sueltan
    float y = mix(-1.25, 1.25, u);
    float open = smoothstep(0.38, 1.0, u);
    float tw = u * 11.0 + (side > 0.0 ? PI : 0.0) + t * 0.15;
    vec2 core = vec2(cos(tw), sin(tw)) * 0.2 * (1.0 - open);
    core.x += side * open * open * 0.95;
    float fray = 0.09 + 0.24 * open * open;
    float a = rnd.x * TAU + u * 5.0;
    return 0.8 * vec3(core.x + cos(a) * fray * rnd.y, y - 0.12 * open * rnd.z, core.y + sin(a) * fray * rnd.y);
  }
  if (id == 3) { // elevacion: un tejido con peso que vuelve a subir
    float x = (u - 0.5) * 2.7;
    float sag = exp(-pow((x + 0.35) * 1.5, 2.0));
    float y = (r - 0.5) * 0.75 + 0.2 - (0.95 + 0.08 * sin(t * 0.6)) * sag * (1.0 - 0.45 * r);
    y += 0.45 * smoothstep(0.1, 1.4, x);
    return 0.74 * vec3(x, y + 0.1, 0.4 * cos(x * 2.2 + r * 3.0) + (rnd.x - 0.5) * 0.12);
  }
  if (id == 4) { // calma: del ruido a la línea serena
    float x = (u - 0.5) * 2.9;
    float n = 1.0 - smoothstep(-0.85, 0.5, x);
    float y = (r - 0.5) * 0.8;
    y += n * 0.42 * (sin(x * 9.0 + rnd.x * 20.0 + t) + sin(x * 15.0 + rnd.y * 20.0 - t));
    y += (1.0 - n) * 0.07 * sin(x * 3.0 + t * 0.6);
    return 0.7 * vec3(x, y, n * 0.6 * sin(x * 11.0 + rnd.z * 20.0) + (1.0 - n) * 0.2 * sin(r * 6.0));
  }
  if (id == 5) { // vinculo: dos anillos enlazados
    float th = u * TAU;
    float ph = rnd.x * TAU + th * 3.0 + t * 0.2;
    float tube = 0.17 * sqrt(rnd.y);
    float R = 0.72 + cos(ph) * tube;
    vec3 p = vec3(cos(th) * R, sin(th) * R, sin(ph) * tube);
    if (side > 0.0) p = vec3(p.x, p.z, p.y);
    p.x += side * 0.38;
    return p * 0.88;
  }
  if (id == 6) { // flor
    float a = floor(r * 9.0) / 9.0 * TAU;
    float inner = fract(r * 9.0);
    float layer = 0.45 + 0.75 * inner;
    float spread = (u - 0.5) * 1.15;
    float reach = pow(sin(u * PI), 0.75) * layer;
    float ang = a + spread * (0.7 + 0.3 * inner) + inner * 0.25;
    return 0.86 * vec3(cos(ang) * reach, sin(ang) * reach,
      0.75 * (1.0 - inner) * sin(u * PI) + 0.1 * sin(t * 0.7 + a));
  }
  if (id == 7) { // arcos concéntricos (arcoíris)
    float R = 0.36 + 0.66 * r;
    float a = PI * (1.0 - u);
    return vec3(cos(a) * R, sin(a) * R - 0.5, 0.16 * sin(a * 2.0 + r * 4.0 + t * 0.5) + (rnd.x - 0.5) * 0.1);
  }
  if (id == 8) { // sendero que se pierde en la distancia
    float w = sin(u * 7.0 + 0.6 + progress * 4.2); // cada paso es otra curva del camino
    float across = (r - 0.5) * 0.62 + (rnd.x - 0.5) * 0.03;
    return vec3(w * 0.62 + across, -1.0 + 1.75 * u + 0.03 * sin(u * 20.0 + r * 9.0 + t), 1.1 - 6.0 * u);
  }
  // horizonte: oleaje bajo; radio 1 = medio ancho
  float hx = (u - 0.5) * 2.3;
  return vec3(hx, (r - 0.5) * 0.14 + 0.07 * sin(hx * 4.0 + r * 3.0 + t * 0.5) + 0.03 * sin(hx * 9.0 - r * 5.0), (r - 0.5) * 0.7);
}

vec3 place(float u, float m) {
  vec3 a = uRotA * form(uFormA, u, aR, aRnd, uTime, uProgressA);
  vec3 b = uRotB * form(uFormB, u, aR, aRnd, uTime, uProgressB);
  vec3 p = mix(a, b, m);
  // a mitad del cambio los hilos se expanden en vez de colapsar al centro
  float burst = uFormA == uFormB ? 0.0 : 0.35;
  return p * (1.0 + burst * sin(m * PI) * aRnd.y);
}

vec3 ramp(vec3 c[3], float r) {
  return r < 0.5 ? mix(c[0], c[1], r * 2.0) : mix(c[1], c[2], r * 2.0 - 1.0);
}

// el iris cierra el círculo: el degradado va y vuelve para no dejar costura
float tone(int id) {
  return id == 0 ? abs(aR * 2.0 - 1.0) : aR;
}

vec3 lit(int id, vec3 col, vec3 bg, float progress) {
  if (id != 8) return col;
  return mix(mix(bg, col, 0.3), col, 1.0 - smoothstep(progress - 0.02, progress + 0.05, aU));
}

void main() {
  float m = smoothstep(0.0, 1.0, clamp(uMix * 1.5 - aRnd.x * 0.5, 0.0, 1.0));
  float e = 0.006;
  float dir = aU > 0.99 ? -1.0 : 1.0;
  vec4 mv = modelViewMatrix * vec4(place(aU, m), 1.0);
  vec4 mvNext = modelViewMatrix * vec4(place(aU + e * dir, m), 1.0);

  // la cinta siempre mira a cámara
  vec2 d = (mvNext.xy / -mvNext.z - mv.xy / -mv.z) * dir;
  vec2 n = normalize(vec2(-d.y, d.x) + 1e-6);
  float taper = pow(max(sin(aU * PI), 0.0), 0.45) * 0.7 + 0.3;
  mv.xy += n * aSide * uWidth * taper * (0.55 + 0.9 * aRnd.z);

  vec3 bg = mix(uBgA, uBgB, m);
  vec3 ca = lit(uFormA, ramp(uColA, tone(uFormA)), uBgA, uProgressA);
  vec3 cb = lit(uFormB, ramp(uColB, tone(uFormB)), uBgB, uProgressB);
  float depth = clamp((-mv.z - ${CAMERA_Z.toFixed(1)}) / (uRadius * 5.0) + 0.22, 0.0, 0.8);
  vColor = mix(mix(ca, cb, m), bg, depth);
  vSide = aSide;
  gl_Position = projectionMatrix * mv;
}
`;

const fragmentShader = /* glsl */ `
varying vec3 vColor;
varying float vSide;
void main() {
  gl_FragColor = vec4(vColor * (1.06 - 0.22 * vSide * vSide), 1.0);
}
`;

// Los colores CSS van directos al framebuffer, sin conversión lineal.
function setHex(target: THREE.Vector3, hex: string) {
  const n = parseInt(hex.slice(1), 16);
  target.set((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

const vec3s = () => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

export function createThreadScene(container: HTMLElement, strands: number) {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.z = CAMERA_Z;

  const geometry = new THREE.InstancedBufferGeometry();
  geometry.instanceCount = strands;
  const u = new Float32Array(POINTS * 2);
  const side = new Float32Array(POINTS * 2);
  const index: number[] = [];
  for (let i = 0; i < POINTS; i++) {
    u[i * 2] = u[i * 2 + 1] = i / (POINTS - 1);
    side[i * 2] = -1;
    side[i * 2 + 1] = 1;
    if (i < POINTS - 1) {
      const k = i * 2;
      index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const r = new Float32Array(strands);
  const rnd = new Float32Array(strands * 3);
  for (let i = 0; i < strands; i++) {
    r[i] = i / strands;
    for (let k = 0; k < 3; k++) rnd[i * 3 + k] = Math.random();
  }
  geometry.setIndex(index);
  geometry.setAttribute('aU', new THREE.BufferAttribute(u, 1));
  geometry.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
  geometry.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 1));
  geometry.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 3));

  const uniforms = {
    uFormA: { value: 0 },
    uFormB: { value: 0 },
    uMix: { value: 0 },
    uTime: { value: 0 },
    uWidth: { value: 0.01 },
    uRadius: { value: 1 },
    uRotA: { value: new THREE.Matrix3() },
    uRotB: { value: new THREE.Matrix3() },
    uProgressA: { value: 1 },
    uProgressB: { value: 1 },
    uColA: { value: vec3s() },
    uColB: { value: vec3s() },
    uBgA: { value: new THREE.Vector3() },
    uBgB: { value: new THREE.Vector3() },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false; // las posiciones viven en el shader
  scene.add(mesh);

  const euler = new THREE.Euler();
  const m4 = new THREE.Matrix4();
  const rotate = (target: THREE.Matrix3, form: ThreadForm, f: ThreadFrame, turn: number) => {
    // las formas frontales apenas se inclinan: deben coincidir con el DOM
    const flat = form === 'iris' || form === 'horizonte' || form === 'sendero';
    const sway = flat ? 0.04 : 0.32;
    const base = form === 'vinculo' ? 0.5 : form === 'horizonte' ? 0.25 : 0;
    euler.set(
      base + f.tiltY * (flat ? 0.06 : 0.25),
      Math.sin(f.time * 0.35) * sway + f.tiltX * (flat ? 0.08 : 0.4) + turn,
      0
    );
    target.setFromMatrix4(m4.makeRotationFromEuler(euler));
  };

  let width = 1;
  let height = 1;

  return {
    resize() {
      width = container.clientWidth || 1;
      height = container.clientHeight || 1;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    render(f: ThreadFrame) {
      const unit = (2 * CAMERA_Z * Math.tan((FOV * Math.PI) / 360)) / height;
      const radius = f.radius * unit;
      mesh.position.set((f.x - width / 2) * unit, (height / 2 - f.y) * unit, 0);
      mesh.scale.setScalar(radius);

      uniforms.uFormA.value = THREAD_FORMS.indexOf(f.from.form);
      uniforms.uFormB.value = THREAD_FORMS.indexOf(f.to.form);
      uniforms.uMix.value = f.mix;
      uniforms.uTime.value = f.time;
      uniforms.uRadius.value = radius;
      uniforms.uWidth.value = Math.min(1.7, 0.7 + f.radius / 300) * unit;
      uniforms.uProgressA.value = f.from.progress ?? 1;
      uniforms.uProgressB.value = f.to.progress ?? 1;
      const turn = f.from.form === f.to.form ? 0 : Math.PI;
      rotate(uniforms.uRotA.value, f.from.form, f, f.mix * turn);
      rotate(uniforms.uRotB.value, f.to.form, f, (f.mix - 1) * turn);
      for (let i = 0; i < 3; i++) {
        setHex(uniforms.uColA.value[i]!, f.from.threads[i]!);
        setHex(uniforms.uColB.value[i]!, f.to.threads[i]!);
      }
      setHex(uniforms.uBgA.value, f.from.bg);
      setHex(uniforms.uBgB.value, f.to.bg);
      renderer.render(scene, camera);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
