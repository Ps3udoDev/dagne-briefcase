import type { ProcessStep, ServiceItem, SiteProfile } from '@psicoiris/database';
import type { JourneyScene } from '@psicoiris/motion';

type SceneLook = Omit<JourneyScene, 'id' | 'label'>;

const DARK_INK = '#2D2531';
const LIGHT_INK = '#FBECFD';

/** Cada área tiene su forma, su color y su palabra. El orden va de la noche al amanecer. */
const AREA_LOOKS: { match: RegExp; look: SceneLook }[] = [
  {
    match: /duelo|ruptura|p[eé]rdida/i,
    look: {
      form: 'separacion',
      word: 'Duelo',
      bg: '#3A2146',
      wordColor: '#4E3060',
      threads: ['#F2A9A0', '#FBE3DF', '#C99BE0'],
      ink: LIGHT_INK,
    },
  },
  {
    match: /depresi|[aá]nimo/i,
    look: {
      form: 'elevacion',
      word: 'Ánimo',
      bg: '#23305C',
      wordColor: '#33437A',
      threads: ['#7F9BF2', '#CFC4F7', '#FFDDAE'],
      ink: LIGHT_INK,
    },
  },
  {
    match: /ansiedad|estr[eé]s/i,
    look: {
      form: 'calma',
      word: 'Calma',
      bg: '#1D4F56',
      wordColor: '#2A6570',
      threads: ['#6CC7BC', '#D3F2EA', '#F7D9B4'],
      ink: LIGHT_INK,
    },
  },
  {
    match: /autoestima|v[ií]nculo/i,
    look: {
      form: 'vinculo',
      word: 'Vínculos',
      bg: '#8E3B5B',
      wordColor: '#A54E71',
      threads: ['#FFB59E', '#FFE7DC', '#F0A0CB'],
      ink: LIGHT_INK,
    },
  },
  {
    match: /emoci/i,
    look: {
      form: 'flor',
      word: 'Emoción',
      bg: '#F4B59A',
      wordColor: '#FACBB7',
      threads: ['#8E3B5B', '#D9583F', '#FFF1E6'],
      ink: DARK_INK,
    },
  },
  {
    match: /diversidad|g[eé]nero|identidad/i,
    look: {
      form: 'arcos',
      word: 'Identidad',
      bg: '#D3E0F7',
      wordColor: '#E4ECFB',
      threads: ['#4F6FD0', '#EFA02F', '#D8487A'],
      ink: DARK_INK,
    },
  },
];

const STEP_BGS = [
  { bg: '#F4E6E5', wordColor: '#FBF3F2' },
  { bg: '#EEDCF1', wordColor: '#F7ECF9' },
  { bg: '#F9DCC9', wordColor: '#FDECE1' },
] as const;

const firstWord = (title: string) => title.split(/\s+/)[0] ?? title;

/** Las áreas vienen de la base: si la clienta crea una nueva, hereda un aspecto libre por orden. */
function areaScenes(services: ServiceItem[]): JourneyScene[] {
  return services.map((service, i) => {
    const known = AREA_LOOKS.find((a) => a.match.test(service.title));
    const look = known?.look ?? {
      ...AREA_LOOKS[i % AREA_LOOKS.length]!.look,
      word: firstWord(service.title),
    };
    return { ...look, id: `area-${i + 1}`, label: service.title };
  });
}

function stepScenes(steps: ProcessStep[]): JourneyScene[] {
  return steps.map((step, i) => ({
    ...STEP_BGS[i % STEP_BGS.length]!,
    id: `paso-${i + 1}`,
    label: step.title,
    form: 'sendero',
    word: String(i + 1),
    threads: ['#754D82', '#C0607F', '#E59A5C'],
    ink: DARK_INK,
    progress: (i + 1) / steps.length,
  }));
}

export function buildJourney(profile: SiteProfile) {
  const hero: JourneyScene = {
    id: 'inicio',
    label: 'Inicio',
    form: 'iris',
    bg: '#FFF7FC',
    threads: ['#754D82', '#D69AC0', '#9F73AB'],
    ink: DARK_INK,
  };
  const intro: JourneyScene = {
    id: 'acompanamiento',
    label: 'Acompañamiento',
    form: 'madeja',
    bg: '#E8D3EC',
    threads: ['#754D82', '#C0607F', '#3A2146'],
    ink: DARK_INK,
  };
  const about: JourneyScene = {
    id: 'sobre-mi',
    label: 'Sobre mí',
    form: 'horizonte',
    bg: '#FFF7FC',
    threads: ['#9F73AB', '#E3B5CF', '#754D82'],
    ink: DARK_INK,
  };
  const closing: JourneyScene = {
    id: 'primer-paso',
    label: 'Dar el primer paso',
    form: 'iris',
    bg: '#3A2146',
    threads: ['#E7B6F2', '#F2A9A0', '#FFDDAE'],
    ink: LIGHT_INK,
  };
  const areas = areaScenes(profile.services);
  const steps = stepScenes(profile.process_steps);

  return { hero, intro, areas, about, steps, closing, all: [hero, intro, ...areas, about, ...steps, closing] };
}

export type Journey = ReturnType<typeof buildJourney>;
