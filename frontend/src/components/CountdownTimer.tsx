import { useEffect, useState } from 'react';

interface Props {
  targetIso: string;
}

function getTimeLeft(targetIso: string) {
  const target = new Date(targetIso).getTime();
  const diff = Math.max(0, target - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export function CountdownTimer({ targetIso }: Props) {
  const [time, setTime] = useState(() => getTimeLeft(targetIso));

  useEffect(() => {
    setTime(getTimeLeft(targetIso));
    const id = setInterval(() => setTime(getTimeLeft(targetIso)), 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  const units = [
    { label: 'DAYS', value: time.days },
    { label: 'HOURS', value: time.hours },
    { label: 'MINUTES', value: time.minutes },
    { label: 'SECONDS', value: time.seconds },
  ];

  return (
    <div className="space-y-2">
      <div className="text-[10px] font-display font-bold tracking-[0.35em] text-doom-400">
        DOOMSDAY INCURSION COUNTDOWN
      </div>
      <div className="grid grid-cols-4 gap-3 sm:gap-5 max-w-xl mx-auto">
        {units.map((u) => (
          <div
            key={u.label}
            className="glass-panel doomsday-border rounded-xl px-3 py-4 sm:px-5 sm:py-5 text-center shadow-doom-glow"
          >
            <div className="font-display text-2xl sm:text-4xl font-extrabold tracking-wider text-doomsday-titanium">
              {String(u.value).padStart(2, '0')}
            </div>
            <div className="mt-1 text-[10px] sm:text-xs font-semibold tracking-[0.22em] text-doom-300/80">
              {u.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
