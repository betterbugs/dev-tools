'use client';
import { useEffect, useState } from 'react';
import { FOOTER } from '@/app/libs/siteNavConstants';

const timeFormat = (tz: string, now: Date): string =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
  }).format(now);

const offsetLabel = (tz: string, now: Date): string =>
  new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset' })
    .formatToParts(now)
    .find(p => p.type === 'timeZoneName')?.value ?? '';

/** Live local times for the team's cities; the viewer's own zone is highlighted. */
const FooterClocks = () => {
  const [now, setNow] = useState<Date | null>(null);
  const [myTz, setMyTz] = useState('');

  useEffect(() => {
    setMyTz(Intl.DateTimeFormat().resolvedOptions().timeZone);
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className="mt-8 grid max-w-[760px] gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 tabular-nums min-[900px]:col-start-4 min-[900px]:row-[1/span_3] min-[900px]:justify-self-end min-[900px]:mt-0 min-[900px]:gap-2 min-[900px]:rounded-none min-[900px]:border-0 min-[900px]:bg-transparent min-[900px]:p-0 [&>div]:grid [&>div]:grid-cols-[20px_1fr_auto_auto] [&>div]:items-center [&>div]:gap-x-3 [&>div]:text-[15px] [&>div]:text-[color:var(--muted)] min-[900px]:[&>div]:grid-cols-[22px_120px_48px_96px] min-[900px]:[&>div]:justify-start min-[900px]:[&>div]:gap-x-0"
      role="group"
      aria-label={FOOTER.clocksLabel}
    >
      {FOOTER.cities.map(({ name, tz }) => {
        const hour = now ? Number(timeFormat(tz, now).slice(0, 2)) : 12;
        return (
          <div
            key={tz}
            className={
              tz === myTz ? 'font-medium !text-[color:var(--paper)]' : undefined
            }
          >
            <span aria-hidden="true">{hour >= 7 && hour < 19 ? '☀' : '☾'}</span>
            <span>{name}</span>
            <span>{now ? timeFormat(tz, now) : '--:--'}</span>
            <span className="text-right">{now ? offsetLabel(tz, now) : ''}</span>
          </div>
        );
      })}
    </div>
  );
};

export default FooterClocks;
