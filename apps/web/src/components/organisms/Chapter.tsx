import type { ReactNode } from 'react';
import { ChapterMotion, MaskedWords, type JourneyScene } from '@psicoiris/motion';

export interface ChapterProps {
  scene: JourneyScene;
  title: string;
  description: string;
  /** Lado del texto en escritorio; el objeto 3D ocupa el otro. */
  textSide?: 'left' | 'right';
  headingLevel?: 'h2' | 'h3';
  children?: ReactNode;
}

/** Una escena a pantalla completa: el texto queda fijo mientras el objeto se transforma. */
export function Chapter({
  scene,
  title,
  description,
  textSide = 'left',
  headingLevel: Heading = 'h3',
  children,
}: ChapterProps) {
  const right = textSide === 'right';
  return (
    <section
      id={scene.id}
      className="journey-scene journey-chapter"
      style={{ '--scene-bg': scene.bg, color: scene.ink } as React.CSSProperties}
    >
      <div data-pin className="journey-pin mx-auto w-full max-w-[1200px] px-margin md:px-gutter-desktop lg:px-margin-desktop">
        <div
          data-focus
          aria-hidden="true"
          className={`journey-focus ${right ? 'lg:order-1' : 'lg:order-2'}`}
        />
        <ChapterMotion className={`max-w-xl pb-8 lg:pb-0 ${right ? 'lg:order-2' : 'lg:order-1'}`}>
          <Heading className="mb-4 text-balance font-serif text-[2rem] font-normal leading-[1.1] tracking-[-0.015em] md:text-[2.75rem] lg:mb-6 lg:text-[3.75rem] lg:leading-[1.04]">
            <MaskedWords text={title} />
          </Heading>
          <p data-line-in className="text-base leading-[1.6] lg:text-lg lg:leading-[1.7]">
            {description}
          </p>
          {children && (
            <div data-line-in className="mt-5 lg:mt-8">
              {children}
            </div>
          )}
        </ChapterMotion>
      </div>
    </section>
  );
}
