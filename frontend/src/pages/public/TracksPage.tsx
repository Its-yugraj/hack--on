import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Bot, Blocks, Brain, Cloud, Cpu, Globe, HeartPulse, ShieldAlert, Sparkles } from 'lucide-react';
import { DisabledSectionNotice, usePublicSite } from './PublicLayout';

const TRACK_ICONS: Record<string, any> = {
  Brain,
  ShieldAlert,
  Blocks,
  HeartPulse,
  Cpu,
  Globe,
  Cloud,
  Bot,
};

export function TracksPage() {
  const { bootstrap, isSectionEnabled, secContent, buildPublicPath } = usePublicSite();

  if (!isSectionEnabled('tracks')) {
    return <DisabledSectionNotice title="HACKATHON TRACKS" />;
  }

  const { tracks } = bootstrap;
  const tracksContent = secContent('tracks');

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="text-xs font-bold uppercase tracking-[0.25em] text-doom-400">
          Incursion Sectors
        </div>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-doomsday-titanium sm:text-4xl">
          {tracksContent.heading || 'HACKATHON TRACKS'}
        </h1>
        <p className="mt-2 text-sm text-zinc-400">{tracksContent.subheading}</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {tracks.map((track) => {
          const Icon = TRACK_ICONS[track.icon] || Cpu;
          return (
            <motion.div
              key={track.id}
              whileHover={{ y: -5 }}
              className="glass-panel doomsday-border rounded-2xl p-6 transition hover:shadow-doom-glow"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-doom-500/30 bg-[#050b08] text-doom-400">
                <Icon className="h-6 w-6" />
              </div>
              <h2 className="font-display text-lg font-bold text-white">{track.name}</h2>
              <p className="mt-2 text-xs leading-relaxed text-zinc-300">{track.shortDescription}</p>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
        {isSectionEnabled('problems') && (
          <Link
            to={buildPublicPath('/problems')}
            className="inline-flex items-center gap-2 rounded-xl border border-doom-500/45 bg-[#070d0a]/85 px-6 py-3.5 font-display text-xs font-bold tracking-widest text-doom-300 transition hover:bg-doom-500/15"
          >
            View Problem Statements <ArrowRight className="h-4 w-4" />
          </Link>
        )}
        {isSectionEnabled('registration') && (
          <Link
            to={buildPublicPath('/register')}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-doom-600 via-emerald-500 to-gold-500 px-7 py-3.5 font-display text-xs font-extrabold tracking-widest text-black shadow-doom-glow transition hover:scale-[1.02]"
          >
            <Sparkles className="h-4 w-4" />
            Register Your Squad
          </Link>
        )}
      </div>
    </section>
  );
}
