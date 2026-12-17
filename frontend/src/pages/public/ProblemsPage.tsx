import { useMemo, useState } from 'react';
import { DisabledSectionNotice, usePublicSite } from './PublicLayout';

export function ProblemsPage() {
  const { bootstrap, isSectionEnabled, secContent } = usePublicSite();
  const [selectedTrackFilter, setSelectedTrackFilter] = useState<number | 'ALL'>('ALL');

  const filteredProblems = useMemo(() => {
    if (selectedTrackFilter === 'ALL') return bootstrap.problemStatements;
    return bootstrap.problemStatements.filter((p) => p.trackId === selectedTrackFilter);
  }, [bootstrap.problemStatements, selectedTrackFilter]);

  if (!isSectionEnabled('problems')) {
    return <DisabledSectionNotice title="PROBLEM STATEMENTS" />;
  }

  const { tracks } = bootstrap;
  const problemsContent = secContent('problems');

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.25em] text-gold-400">
            Challenge Directives
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
            {problemsContent.heading || 'PROBLEM STATEMENTS'}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">{problemsContent.subheading}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedTrackFilter('ALL')}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              selectedTrackFilter === 'ALL'
                ? 'bg-doom-600 text-black'
                : 'border border-zinc-800 bg-[#060b09] text-zinc-400 hover:text-white'
            }`}
          >
            All Tracks
          </button>
          {tracks.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedTrackFilter(t.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                selectedTrackFilter === t.id
                  ? 'bg-doom-600 text-black'
                  : 'border border-zinc-800 bg-[#060b09] text-zinc-400 hover:text-white'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {filteredProblems.map((ps) => (
          <div key={ps.id} className="glass-panel rounded-2xl p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-lg bg-doom-500/15 border border-doom-500/30 px-2.5 py-1 font-mono text-xs font-bold text-doom-300">
                {ps.code}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gold-400">{ps.trackName}</span>
                <span className="rounded-full border border-crimson-500/40 bg-crimson-950/30 px-2.5 py-0.5 text-[10px] font-bold text-crimson-300">
                  {ps.difficulty}
                </span>
              </div>
            </div>
            <h2 className="font-display text-base font-bold text-white">{ps.title}</h2>
            <p className="text-xs leading-relaxed text-zinc-300">{ps.description}</p>
            {ps.deliverables && (
              <div className="border-t border-zinc-800/80 pt-2.5 text-[11px] text-zinc-400">
                <strong className="text-doom-400">Deliverables:</strong> {ps.deliverables}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
