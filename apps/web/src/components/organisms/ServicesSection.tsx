import Link from 'next/link';
import type { ServiceItem } from '@psicoiris/database';
import type { Journey } from '@/lib/journey';
import { Chapter } from './Chapter';

export interface ServicesSectionProps {
  services: ServiceItem[];
  journey: Pick<Journey, 'intro' | 'areas'>;
}

export function ServicesSection({ services, journey }: ServicesSectionProps) {
  return (
    <>
      <Chapter
        scene={journey.intro}
        headingLevel="h2"
        title="Un camino compartido hacia tu bienestar"
        description="Trabajamos sobre lo que te ocurre hoy, dotando de sentido tu historia para abrir posibilidades de acción más conscientes y equilibradas."
      >
        <p className="text-sm leading-relaxed">
          Práctica basada en la evidencia clínica: sin diagnósticos reduccionistas ni promesas
          de soluciones milagrosas instantáneas.
        </p>
      </Chapter>

      {services.map((service, i) => (
        <Chapter
          key={service.title}
          scene={journey.areas[i]!}
          title={service.title}
          description={service.description}
          textSide={i % 2 === 0 ? 'right' : 'left'}
        >
          <Link
            href="/#contacto"
            aria-label={`Consultar sobre ${service.title}`}
            className="inline-flex min-h-[48px] items-center rounded-full border border-current px-6 text-sm font-semibold transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
          >
            Hablemos de esto
          </Link>
        </Chapter>
      ))}
    </>
  );
}
