import Link from 'next/link';
import { ChapterMotion, MaskedWords } from '@psicoiris/motion';
import type { Journey } from '@/lib/journey';

/** Cierre: el iris del inicio vuelve, y en la pupila está la invitación. */
export function CtaBanner({ scene }: { scene: Journey['closing'] }) {
  return (
    <section
      id={scene.id}
      className="journey-scene journey-chapter"
      style={{ '--scene-bg': scene.bg, color: scene.ink } as React.CSSProperties}
    >
      <div data-pin className="journey-pin-center px-margin">
        <div
          data-focus
          className="flex aspect-square w-[min(78vw,64svh,560px)] items-center justify-center"
        >
          <ChapterMotion className="flex w-[86%] flex-col items-center text-center">
            <h2 className="mb-5 text-balance font-serif text-[1.6rem] font-normal leading-[1.12] tracking-[-0.015em] md:mb-8 md:text-[2.75rem]">
              <MaskedWords text="Dar el primer paso también es una forma de cuidarte" />
            </h2>
            <div data-line-in>
              <Link
                href="/#contacto"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#FBECFD] px-6 py-3 text-sm font-semibold text-plum-ink transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBECFD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#3A2146] md:px-8 md:text-base"
              >
                Solicitar una primera consulta
              </Link>
            </div>
          </ChapterMotion>
        </div>
      </div>
    </section>
  );
}
