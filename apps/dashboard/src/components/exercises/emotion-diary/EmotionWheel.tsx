'use client';

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { EMOTION_WHEEL } from '@psicoiris/exercises';
import { cn } from '@psicoiris/ui';

export interface EmotionPath {
  basic?: string;
  secondary?: string;
  tertiary?: string;
}

/* Tonos suaves derivados de la paleta Serenidad Editorial; el texto plum-ink (#2D2531) supera 4.5:1 sobre todos. */
const HUES: Record<string, { base: string; soft: string }> = {
  Miedo: { base: '#D9D3F0', soft: '#ECE8F8' },
  Ira: { base: '#F2CACB', soft: '#F9E4E4' },
  Disgusto: { base: '#D5E3CF', soft: '#EAF2E6' },
  Tristeza: { base: '#CCDCEE', soft: '#E6EEF7' },
  Felicidad: { base: '#F5E2B8', soft: '#FAF0DA' },
  Sorpresa: { base: '#E8D3EC', soft: '#F4E6F6' },
};
const SELECTED = '#754d82';
const C = 200; // centro del viewBox 400×400
const R_IN = 66;
const R_OUT = 168;
const HALO_IN = 180;
const HALO_OUT = 192;

const pt = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(C + r * Math.sin(a)).toFixed(2)} ${(C - r * Math.cos(a)).toFixed(2)}`;
};

/** Sector de anillo entre a0 y a1 (grados, sentido horario desde arriba). */
function arc(r0: number, r1: number, a0: number, a1: number) {
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${pt(r1, a0)} A ${r1} ${r1} 0 ${large} 1 ${pt(r1, a1)} L ${pt(r0, a1)} A ${r0} ${r0} 0 ${large} 0 ${pt(r0, a0)} Z`;
}

/** Sector i de n, centrado en i·360/n (el 0 mira arriba). */
const span = (i: number, n: number, gap = 1.2) => {
  const w = 360 / n;
  return [i * w - w / 2 + gap, i * w + w / 2 - gap] as const;
};

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Ring {
  options: string[];
  selected?: string;
  /** El anillo padre, en el halo exterior, para no perder el contexto. */
  parent?: { options: string[]; active: string };
  title: string;
  describe: (o: string) => string;
  pick: (o: string) => EmotionPath;
}

function ringFor(value: EmotionPath): Ring {
  const basic = EMOTION_WHEEL.find((b) => b.basic === value.basic);
  const secondary = basic?.secondaries.find((s) => s.name === value.secondary);
  if (basic && secondary) {
    return {
      options: [...secondary.tertiaries],
      selected: value.tertiary,
      parent: { options: basic.secondaries.map((s) => s.name), active: secondary.name },
      title: secondary.name,
      describe: (o) => `${o} (${secondary.name}, ${basic.basic})`,
      pick: (o) =>
        o === value.tertiary
          ? { basic: basic.basic, secondary: secondary.name }
          : { basic: basic.basic, secondary: secondary.name, tertiary: o },
    };
  }
  if (basic) {
    return {
      options: basic.secondaries.map((s) => s.name),
      parent: { options: EMOTION_WHEEL.map((b) => b.basic), active: basic.basic },
      title: basic.basic,
      describe: (o) => `${o} (${basic.basic})`,
      pick: (o) => ({ basic: basic.basic, secondary: o }),
    };
  }
  return {
    options: EMOTION_WHEEL.map((b) => b.basic),
    title: '¿Qué sientes?',
    describe: (o) => o,
    pick: (o) => ({ basic: o }),
  };
}

/** El anillo anterior: desde las terciarias vuelve a las secundarias, desde éstas a las básicas. */
const parentOf = (v: EmotionPath): EmotionPath => (v.secondary ? { basic: v.basic } : {});

/**
 * Rueda de emociones interactiva: el anillo muestra un nivel cada vez; al elegir un sector la rueda gira
 * hasta ponerlo arriba y hace zoom hacia sus subemociones. Se puede parar en cualquier nivel.
 */
export function EmotionWheel({ value, onChange }: { value: EmotionPath; onChange: (value: EmotionPath) => void }) {
  const ring = ringFor(value);
  const n = ring.options.length;
  const hue = HUES[value.basic ?? ''];
  const levelKey = `${value.basic ?? ''}/${value.secondary ?? ''}`;

  const ringRef = useRef<SVGGElement>(null);
  const segRefs = useRef<(SVGGElement | null)[]>([]);
  const busy = useRef(false);
  const direction = useRef<'in' | 'out' | null>(null);
  const [focusIdx, setFocusIdx] = useState(0);
  const focusAfter = useRef(false);

  // Entrada del nuevo anillo tras cambiar de nivel.
  useLayoutEffect(() => {
    setFocusIdx(0);
    const dir = direction.current;
    direction.current = null;
    if (focusAfter.current) {
      focusAfter.current = false;
      segRefs.current[0]?.focus({ preventScroll: true });
    }
    const el = ringRef.current;
    if (!dir || !el || prefersReduced()) return;
    el.animate(
      dir === 'in'
        ? [
            { transform: 'rotate(-35deg) scale(0.55)', opacity: 0 },
            { transform: 'rotate(0deg) scale(1)', opacity: 1 },
          ]
        : [
            { transform: 'rotate(35deg) scale(1.3)', opacity: 0 },
            { transform: 'rotate(0deg) scale(1)', opacity: 1 },
          ],
      { duration: 520, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)' }
    );
    segRefs.current.forEach((seg, i) =>
      seg?.firstElementChild?.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 260,
        delay: 80 + i * 45,
        fill: 'backwards',
        easing: 'ease-out',
      })
    );
  }, [levelKey]);

  /** Gira el sector i hacia arriba y amplía antes de cambiar de nivel. */
  function go(next: EmotionPath, i: number | null, viaKeyboard = false) {
    const changesLevel = `${next.basic ?? ''}/${next.secondary ?? ''}` !== levelKey;
    const el = ringRef.current;
    if (!changesLevel || !el || prefersReduced()) {
      if (changesLevel) {
        direction.current = i === null ? 'out' : 'in';
        focusAfter.current = viaKeyboard;
      }
      onChange(next);
      return;
    }
    if (busy.current) return;
    busy.current = true;
    let mid = i === null ? 0 : (i * 360) / n;
    if (mid > 180) mid -= 360; // giro por el camino corto
    const anim = el.animate(
      i === null
        ? [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0.6)', opacity: 0 }]
        : [
            { transform: 'rotate(0deg) scale(1)', opacity: 1 },
            { transform: `rotate(${-mid}deg) scale(1.08)`, opacity: 1, offset: 0.6 },
            { transform: `rotate(${-mid}deg) scale(1.6)`, opacity: 0 },
          ],
      { duration: 420, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' }
    );
    anim.onfinish = () => {
      direction.current = i === null ? 'out' : 'in';
      focusAfter.current = viaKeyboard;
      busy.current = false;
      onChange(next);
      anim.cancel();
    };
  }

  const back = (viaKeyboard = false) => {
    if (value.basic) go(parentOf(value), null, viaKeyboard);
  };

  function onSegKey(e: KeyboardEvent, i: number) {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (move) {
      e.preventDefault();
      const j = (i + move + n) % n;
      setFocusIdx(j);
      segRefs.current[j]?.focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      go(ring.pick(ring.options[i]!), i, true);
    } else if (e.key === 'Escape' && value.basic) {
      e.preventDefault();
      back(true);
    }
  }

  const fill = (o: string, i: number) => {
    if (o === ring.selected) return SELECTED;
    if (!hue) return HUES[o]?.base ?? '#E8D3EC';
    return i % 2 === 0 ? hue.base : hue.soft;
  };

  const crumbs: { label: string; path: EmotionPath }[] = value.basic ? [{ label: 'Inicio', path: {} }] : [];
  if (value.basic) crumbs.push({ label: value.basic, path: { basic: value.basic } });
  if (value.secondary) crumbs.push({ label: value.secondary, path: { basic: value.basic, secondary: value.secondary } });
  if (value.tertiary) crumbs.push({ label: value.tertiary, path: value });
  const chosen = value.tertiary ?? value.secondary ?? value.basic;

  return (
    <div className="space-y-4">
      <nav aria-label="Ruta de la emoción" className="min-h-[44px]">
        <ol className="flex flex-wrap items-center gap-x-1 text-sm">
          {crumbs.map((c, k) => (
            <li key={c.label + k} className="flex items-center gap-1">
              {k > 0 && <span aria-hidden="true" className="text-outline">›</span>}
              {k === crumbs.length - 1 ? (
                <span aria-current="step" className="px-1 font-semibold text-plum-ink">
                  {c.label}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => go(c.path, null)}
                  className="min-h-[44px] rounded-lg px-1 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {c.label}
                </button>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <svg
        viewBox="0 0 400 400"
        className="mx-auto block aspect-square w-full max-w-[24rem] touch-manipulation select-none overflow-hidden"
        role="group"
        aria-label={value.basic ? `Rueda de emociones: ${ring.title}` : 'Rueda de emociones'}
      >
        {ring.parent && (
          <g aria-hidden="true">
            {ring.parent.options.map((o, i) => {
              const [a0, a1] = span(i, ring.parent!.options.length, 0.8);
              const active = o === ring.parent!.active;
              return (
                <path
                  key={o}
                  d={arc(HALO_IN, HALO_OUT, a0, a1)}
                  fill={active ? SELECTED : (HUES[o]?.base ?? hue?.base ?? '#E8D3EC')}
                  opacity={active ? 1 : 0.55}
                />
              );
            })}
          </g>
        )}

        <g ref={ringRef} className="[transform-box:view-box] [transform-origin:200px_200px]">
          {ring.options.map((o, i) => {
            const [a0, a1] = span(i, n);
            const mid = (a0 + a1) / 2;
            const selected = o === ring.selected;
            const [lx, ly] = pt((R_IN + R_OUT) / 2 + 4, mid).split(' ');
            return (
              <g
                key={o}
                ref={(el) => {
                  segRefs.current[i] = el;
                }}
                role="button"
                tabIndex={i === focusIdx ? 0 : -1}
                aria-label={ring.describe(o)}
                aria-pressed={selected}
                onClick={() => go(ring.pick(o), i)}
                onKeyDown={(e) => onSegKey(e, i)}
                onFocus={() => setFocusIdx(i)}
                className={cn(
                  'group cursor-pointer outline-none [transform-box:view-box] [transform-origin:200px_200px]',
                  'transition-transform duration-200 ease-out motion-reduce:transition-none',
                  '[@media(hover:hover)]:hover:scale-[1.06] focus-visible:scale-[1.06]'
                )}
              >
                <g>
                  <path
                    d={arc(R_IN, R_OUT, a0, a1)}
                    fill={fill(o, i)}
                    stroke="#ffffff"
                    strokeWidth={2}
                    className="transition-[fill] duration-200 group-hover:brightness-[0.97] group-focus-visible:stroke-primary group-focus-visible:[stroke-width:4]"
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={cn(
                      'pointer-events-none font-sans font-semibold',
                      n === 2 ? 'text-[22px]' : 'text-[16px]',
                      selected ? 'fill-white' : 'fill-plum-ink'
                    )}
                  >
                    {o}
                  </text>
                </g>
              </g>
            );
          })}
        </g>

        {value.basic ? (
          <g
            role="button"
            tabIndex={0}
            aria-label={`Volver (ahora en ${ring.title})`}
            onClick={() => back()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
                e.preventDefault();
                back(true);
              }
            }}
            className="group cursor-pointer outline-none"
          >
            <circle
              cx={C}
              cy={C}
              r={R_IN - 6}
              fill="#fff7fc"
              stroke="#D4B2D8"
              strokeWidth={1.5}
              className="group-hover:fill-[#F4E6E5] group-focus-visible:stroke-primary group-focus-visible:[stroke-width:3]"
            />
            <text x={C} y={C - 6} textAnchor="middle" className="pointer-events-none fill-plum-ink font-serif text-[19px]">
              {ring.title}
            </text>
            <text x={C} y={C + 18} textAnchor="middle" className="pointer-events-none fill-primary font-sans text-[12px] font-semibold">
              ‹ volver
            </text>
          </g>
        ) : (
          <g aria-hidden="true">
            <circle cx={C} cy={C} r={R_IN - 6} fill="#fff7fc" stroke="#D4B2D8" strokeWidth={1.5} />
            <text x={C} y={C} textAnchor="middle" dominantBaseline="central" className="fill-plum-ink font-serif text-[17px] italic">
              {ring.title}
            </text>
          </g>
        )}
      </svg>

      <p aria-live="polite" className="text-center text-sm text-on-surface-variant">
        {chosen ? (
          <>
            Elegiste <strong className="font-semibold text-plum-ink">«{chosen}»</strong>.{' '}
            {value.tertiary
              ? 'Puedes continuar.'
              : 'Puedes quedarte aquí y continuar, o precisarla más en la rueda.'}
          </>
        ) : (
          'Toca la emoción que más se acerque a lo que sientes.'
        )}
      </p>
    </div>
  );
}
