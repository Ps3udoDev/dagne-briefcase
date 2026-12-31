'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import anime from 'animejs';
import type { ThreadFrame, ThreadLook } from './thread-scene';

export interface JourneyScene extends ThreadLook {
  /** id de la sección del DOM que activa la escena. */
  id: string;
  label: string;
  /** Palabra gigante detrás del objeto (decorativa). */
  word?: string;
  wordColor?: string;
  ink: string;
}

const MOTION_OK = '(prefers-reduced-motion: no-preference)';
/** Sin interacción, el movimiento ambiental se detiene (WCAG 2.2.2 y batería). */
const IDLE_MS = 4500;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Ejecuta `setup` solo mientras el usuario acepte movimiento. */
function whileMotionOk(setup: () => () => void) {
  const mq = window.matchMedia(MOTION_OK);
  let cleanup: (() => void) | undefined;
  const sync = () => {
    cleanup?.();
    cleanup = mq.matches ? setup() : undefined;
  };
  sync();
  mq.addEventListener('change', sync);
  return () => {
    mq.removeEventListener('change', sync);
    cleanup?.();
  };
}

/** El radio y centro del objeto 3D los decide el layout: el elemento `data-focus`. */
function readFocus(section: HTMLElement) {
  const el = section.querySelector<HTMLElement>('[data-focus]') ?? section;
  const box = el.getBoundingClientRect();
  const size = el.dataset.focus === 'width' ? box.width : Math.min(box.width, box.height);
  return { x: box.left + box.width / 2, y: box.top + box.height / 2, radius: size / 2 };
}

/**
 * Escenario fijo de la página: fondo + palabra gigante + hilos 3D, y la línea de
 * tiempo lateral. El scroll es nativo; aquí solo se lee la posición de cada sección.
 */
export function JourneyStage({ scenes }: { scenes: JourneyScene[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLElement>(null);

  useEffect(
    () =>
      whileMotionOk(() => {
        const stage = stageRef.current;
        const canvasHost = canvasRef.current;
        const rail = railRef.current;
        if (!stage || !canvasHost || !rail) return () => {};

        const sections = scenes.map((s) => document.getElementById(s.id));
        const layers = Array.from(stage.querySelectorAll<HTMLElement>('[data-layer]'));
        const words = layers.map((l) => l.querySelector<HTMLElement>('[data-word]'));
        const ticks = Array.from(rail.querySelectorAll<HTMLElement>('a'));

        let gl: ReturnType<typeof import('./thread-scene').createThreadScene> | undefined;
        let disposed = false;
        let raf = 0;
        let last = 0;
        let time = 0;
        let awakeUntil = performance.now() + IDLE_MS;
        let active = -1;
        const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
        const intro = { v: 0 };
        let introAnim: anime.AnimeInstance | undefined;

        const frame = (now: number) => {
          raf = 0;
          const vh = window.innerHeight;
          const tops = sections.map((s) => s?.getBoundingClientRect().top ?? Infinity);
          let cur = 0;
          tops.forEach((top, i) => {
            if (top < vh - 1) cur = i;
          });
          const lastBox = sections[sections.length - 1]?.getBoundingClientRect();
          const gone = !lastBox || lastBox.bottom <= 0;
          stage.style.visibility = gone ? 'hidden' : 'visible';
          rail.style.visibility = !lastBox || lastBox.bottom < vh * 0.6 ? 'hidden' : 'visible';
          if (gone) {
            last = 0;
            return;
          }

          const prev = Math.max(0, cur - 1);
          const raw = cur === 0 ? 1 : clamp((vh - tops[cur]!) / (vh * 0.9));
          const mix = smooth(raw);
          const to = readFocus(sections[cur]!);
          const from = cur === 0 ? to : readFocus(sections[prev]!);
          const x = lerp(from.x, to.x, mix);
          const y = lerp(from.y, to.y, mix);

          // El fondo nuevo se abre como un iris desde el objeto.
          const open = smooth(clamp((raw - 0.18) / 0.28));
          layers.forEach((layer, i) => {
            const shown = i === cur || (i === prev && open < 1);
            layer.style.visibility = shown ? 'inherit' : 'hidden';
            layer.style.clipPath =
              i === cur && open < 1
                ? `circle(${open * Math.hypot(window.innerWidth, vh)}px at ${x}px ${y}px)`
                : 'none';
          });
          const wordCur = words[cur];
          const wordPrev = words[prev];
          if (wordPrev && prev !== cur) wordPrev.style.transform = `translateX(${-raw * 22}vw)`;
          if (wordCur) wordCur.style.transform = `translateX(${(1 - raw) * 22}vw)`;

          const nextActive = raw > 0.5 ? cur : prev;
          if (nextActive !== active) {
            active = nextActive;
            rail.style.color = scenes[active]!.ink;
            ticks.forEach((t, i) => {
              if (i === active) t.setAttribute('aria-current', 'step');
              else t.removeAttribute('aria-current');
            });
          }

          const awake = now < awakeUntil;
          const dt = last ? Math.min(now - last, 50) / 1000 : 0;
          last = now;
          // desacelera en el último segundo en lugar de congelarse
          time += dt * clamp((awakeUntil - now) / 1000);
          pointer.x = lerp(pointer.x, pointer.tx, 1 - Math.exp(-dt * 5));
          pointer.y = lerp(pointer.y, pointer.ty, 1 - Math.exp(-dt * 5));

          if (gl) {
            const first = scenes[0]!;
            const data: ThreadFrame = {
              from: cur === 0 ? { ...first, form: 'madeja' } : scenes[prev]!,
              to: scenes[cur]!,
              mix: cur === 0 ? intro.v : mix,
              x,
              y,
              radius: lerp(from.radius, to.radius, mix),
              time,
              tiltX: pointer.x,
              tiltY: pointer.y,
            };
            gl.render(data);
          }
          if (awake || (introAnim && !introAnim.completed)) schedule();
          else last = 0;
        };
        const schedule = () => {
          if (!raf && !disposed) raf = requestAnimationFrame(frame);
        };
        const wake = () => {
          awakeUntil = performance.now() + IDLE_MS;
          schedule();
        };
        const onPointer = (e: PointerEvent) => {
          if (e.pointerType !== 'mouse') return;
          pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
          pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
          wake();
        };
        const onResize = () => {
          gl?.resize();
          wake();
        };

        window.addEventListener('scroll', wake, { passive: true });
        window.addEventListener('pointermove', onPointer, { passive: true });
        window.addEventListener('resize', onResize);
        schedule();

        import('./thread-scene')
          .then(({ createThreadScene }) => {
            if (disposed) return;
            gl = createThreadScene(canvasHost, window.innerWidth < 768 ? 180 : 360);
            gl.resize();
            introAnim = anime({ targets: intro, v: 1, duration: 2400, easing: 'easeInOutCubic' });
            wake();
          })
          // Sin WebGL quedan los fondos, las palabras y todo el contenido.
          .catch((error) => console.warn('[journey] WebGL no disponible', error));

        return () => {
          disposed = true;
          cancelAnimationFrame(raf);
          introAnim?.pause();
          window.removeEventListener('scroll', wake);
          window.removeEventListener('pointermove', onPointer);
          window.removeEventListener('resize', onResize);
          gl?.dispose();
        };
      }),
    [scenes]
  );

  return (
    <>
      <div ref={stageRef} aria-hidden="true" className="journey-stage">
        {scenes.map((s, i) => (
          <div
            key={s.id}
            data-layer
            className="journey-layer"
            style={{ background: s.bg, visibility: i === 0 ? 'inherit' : 'hidden' }}
          >
            {s.word && (
              <span
                data-word
                className="journey-word"
                style={{ color: s.wordColor, fontSize: `min(${Math.round(190 / s.word.length)}vw, 72vh)` }}
              >
                {s.word}
              </span>
            )}
          </div>
        ))}
        <div ref={canvasRef} className="journey-canvas" />
      </div>

      <nav ref={railRef} aria-label="Recorrido de la página" className="journey-rail">
        <ol>
          {scenes.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`}>
                <span>{s.label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}

/** Parte un texto en palabras enmascaradas que `ChapterMotion` puede animar. */
export function MaskedWords({ text }: { text: string }) {
  return text.split(/\s+/).map((word, i) => (
    <span key={i}>
      {i > 0 && ' '}
      <span className="masked-word">
        <span data-word-in>{word}</span>
      </span>
    </span>
  ));
}

/**
 * Línea de tiempo anime.js controlada por el scroll de la sección que la contiene:
 * entra con `data-word-in` / `data-line-in` y sale desvaneciendo el bloque.
 */
export function ChapterMotion({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(
    () =>
      whileMotionOk(() => {
        const root = ref.current;
        const section = root?.closest('section, article');
        if (!root || !section) return () => {};
        const wordEls = root.querySelectorAll('[data-word-in]');
        const lineEls = root.querySelectorAll('[data-line-in]');

        const enter = anime.timeline({ autoplay: false, easing: 'easeOutCubic' });
        if (wordEls.length > 0) {
          enter.add({
            targets: wordEls,
            translateY: ['110%', '0%'],
            duration: 520,
            delay: anime.stagger(45),
          });
        }
        if (lineEls.length > 0) {
          enter.add(
            {
              targets: lineEls,
              opacity: [0, 1],
              translateY: [28, 0],
              duration: 480,
              delay: anime.stagger(110),
            },
            220
          );
        }
        const leave = anime({
          targets: root,
          opacity: [1, 0],
          translateY: [0, -40],
          duration: 1000,
          easing: 'linear',
          autoplay: false,
        });

        // Si el bloque fijo es más alto que la pantalla, se ancla por abajo: primero se
        // recorre entero y solo entonces queda quieto.
        const pin = root.closest<HTMLElement>('[data-pin]');
        const fitPin = () => {
          if (pin) pin.style.top = `${Math.min(0, window.innerHeight - pin.offsetHeight)}px`;
        };

        let raf = 0;
        const update = () => {
          raf = 0;
          const vh = window.innerHeight;
          const box = section.getBoundingClientRect();
          enter.seek(clamp((vh * 0.63 - box.top) / (vh * 0.4)) * enter.duration);
          leave.seek(clamp((vh * 0.86 - box.bottom) / (vh * 0.16)) * 1000);
        };
        const schedule = () => {
          if (!raf) raf = requestAnimationFrame(update);
        };
        const onResize = () => {
          fitPin();
          schedule();
        };
        // Con teclado se puede llegar a un enlace aún transparente: lleva la escena a su sitio.
        const onFocus = (e: FocusEvent) => {
          if (pin && (e.target as HTMLElement).matches(':focus-visible')) {
            requestAnimationFrame(() => section.scrollIntoView({ block: 'start' }));
          }
        };
        root.addEventListener('focusin', onFocus);
        fitPin();
        update();
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', onResize);
        return () => {
          cancelAnimationFrame(raf);
          window.removeEventListener('scroll', schedule);
          window.removeEventListener('resize', onResize);
          root.removeEventListener('focusin', onFocus);
          pin?.style.removeProperty('top');
          root.removeAttribute('style');
          [...wordEls, ...lineEls].forEach((el) => el.removeAttribute('style'));
        };
      }),
    []
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
