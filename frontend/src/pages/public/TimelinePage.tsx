import { Calendar, MapPin } from 'lucide-react';
import { DisabledSectionNotice, usePublicSite } from './PublicLayout';

export function TimelinePage() {
  const { bootstrap, isSectionEnabled, secContent } = usePublicSite();

  if (!isSectionEnabled('timeline')) {
    return <DisabledSectionNotice title="EVENT TIMELINE" />;
  }

  const { timeline } = bootstrap;
  const timelineContent = secContent('timeline');

  return (
    <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:py-16">
      <div className="text-center mb-12">
        <div className="text-xs font-bold uppercase tracking-[0.25em] text-doom-400">
          Chronology Sequence
        </div>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-white">
          {timelineContent.heading || 'EVENT TIMELINE'}
        </h1>
        <p className="mt-2 text-sm text-zinc-400">{timelineContent.subheading}</p>
      </div>

      <div className="relative space-y-6 border-l-2 border-doom-500/45 pl-6 sm:pl-8">
        {timeline.map((item) => (
          <div key={item.id} className="relative glass-panel rounded-2xl p-5 sm:p-6">
            <span className="absolute -left-[33px] sm:-left-[41px] top-6 h-4 w-4 rounded-full border-2 border-gold-400 bg-doom-500 shadow-doom-glow" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full border border-doom-500/40 bg-doom-500/15 px-3 py-0.5 text-[10px] font-bold tracking-widest text-doom-300">
                {item.phaseLabel}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                <Calendar className="h-3.5 w-3.5 text-gold-400" />
                {new Date(item.startsAt).toLocaleString()}
              </span>
            </div>
            <h2 className="mt-2 font-display text-lg font-bold text-white">{item.title}</h2>
            <p className="mt-1.5 text-sm text-zinc-300">{item.description}</p>
            {item.location && (
              <div className="mt-2 inline-flex items-center gap-1 text-xs text-zinc-400">
                <MapPin className="h-3.5 w-3.5 text-doom-400" />
                {item.location}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
