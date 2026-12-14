/** «X de N días»: días distintos con al menos un registro. */
export function DiaryProgress({ days, minDays }: { days: number; minDays: number }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-plum-ink">
        {days} de {minDays} días
      </p>
      <div
        role="progressbar"
        aria-label="Días registrados"
        aria-valuenow={Math.min(days, minDays)}
        aria-valuetext={`${days} de ${minDays} días`}
        aria-valuemin={0}
        aria-valuemax={minDays}
        className="h-2 overflow-hidden rounded-full bg-lavender-soft"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (days / minDays) * 100)}%` }} />
      </div>
    </div>
  );
}
