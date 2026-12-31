import type { ProcessStep } from '@psicoiris/database';
import type { Journey } from '@/lib/journey';
import { Chapter } from './Chapter';

export interface ProcessSectionProps {
  steps: ProcessStep[];
  scenes: Journey['steps'];
}

export function ProcessSection({ steps, scenes }: ProcessSectionProps) {
  return (
    <div id="proceso">
      <h2 className="sr-only">Un proceso claro y transparente</h2>
      {steps.map((step, i) => (
        <Chapter
          key={step.step}
          scene={scenes[i]!}
          title={step.title}
          description={step.description}
        />
      ))}
    </div>
  );
}
