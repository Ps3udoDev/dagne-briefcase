import Link from 'next/link';
import { ArrowDown, Lock, ShieldCheck } from 'lucide-react';
import type { SiteProfile } from '@psicoiris/database';
import { ChapterMotion } from '@psicoiris/motion';
import { BrandMark } from '@psicoiris/ui';
import { ResilientImage } from '@/components/atoms/ResilientImage';
import type { Journey } from '@/lib/journey';

export interface HeroSectionProps {
  profile: SiteProfile;
  scene: Journey['hero'];
}

export function HeroSection({ profile, scene }: HeroSectionProps) {
  const placeholder = (
    <div className="flex h-full w-full flex-col items-center justify-center bg-lavender-soft p-8 text-center">
      <BrandMark size={84} showWordmark={false} idPrefix="web-hero" className="mb-4" />
      <p className="font-serif text-xl italic text-plum-ink">{profile.clinician_name}</p>
    </div>
  );

  return (
    <section
      id={scene.id}
      className="journey-scene journey-hero"
      style={{ '--scene-bg': scene.bg } as React.CSSProperties}
    >
      <div className="mx-auto grid w-full max-w-[1200px] items-center gap-16 px-margin pb-12 pt-12 md:px-gutter-desktop lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[1.15fr_1fr] lg:gap-12 lg:px-margin-desktop lg:py-8">
        {/* La pupila: el iris 3D se dibuja alrededor de este círculo */}
        <div className="flex justify-center lg:order-2">
          <div
            data-focus
            className="aspect-square w-[min(52vw,15rem)] overflow-hidden rounded-full lg:w-[min(24vw,50svh,21.5rem)]"
          >
            {profile.hero_image_url ? (
              <ResilientImage
                src={profile.hero_image_url}
                alt={`${profile.clinician_name} - ${profile.clinician_title}`}
                width={1672}
                height={941}
                priority
                className="hero-portrait h-full w-full object-cover"
                fallback={placeholder}
              />
            ) : (
              placeholder
            )}
          </div>
        </div>

        <ChapterMotion className="flex flex-col items-start lg:order-1">
          <p className="mb-4 text-sm font-medium text-primary">{profile.hero_badge}</p>
          <h1 className="mb-5 text-balance font-serif text-[2.6rem] font-normal leading-[1.05] tracking-[-0.02em] text-plum-ink md:text-6xl lg:text-[min(4vw,4rem)] lg:leading-[1.02]">
            {profile.hero_title}
          </h1>
          <p className="mb-7 max-w-xl text-base leading-[1.65] text-on-surface-variant md:text-lg">
            {profile.hero_subtitle}
          </p>

          <div className="flex w-full flex-col items-stretch gap-space-sm sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href="/#contacto"
              className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-7 py-3.5 text-base font-medium text-on-primary transition-colors hover:bg-plum-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              Solicitar una primera consulta
            </Link>
            <Link
              href="/#acompanamiento"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-5 py-3.5 text-base font-medium text-plum-ink underline decoration-mauve-border underline-offset-8 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span>Empezar el recorrido</span>
              <ArrowDown aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>

          <p className="mt-6 max-w-xl text-sm leading-relaxed text-on-surface-variant">
            {profile.modality_summary}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-space-md gap-y-2 text-xs font-semibold text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck aria-hidden="true" className="h-4 w-4 text-primary" />
              <span>{profile.professional_license || 'Colegiada Oficial'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock aria-hidden="true" className="h-4 w-4 text-primary" />
              <span>100% Confidencial</span>
            </span>
          </div>
        </ChapterMotion>
      </div>
    </section>
  );
}
