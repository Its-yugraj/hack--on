import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import DOMPurify from 'dompurify';
import {
  Bot,
  Brain,
  Blocks,
  Calendar,
  ChevronDown,
  Cloud,
  Cpu,
  ExternalLink,
  Globe,
  HeartPulse,
  HelpCircle,
  LayoutDashboard,
  Lock,
  Mail,
  MapPin,
  Megaphone,
  Menu,
  Phone,
  Radio,
  ShieldAlert,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { apiRequest, subscribeToCmsUpdates } from '../lib/api';
import type { EventSummary, PublicBootstrap } from '../types/api';
import { MultiverseCanvas } from '../components/MultiverseCanvas';
import { CountdownTimer } from '../components/CountdownTimer';
import { RegistrationPortal } from '../components/RegistrationPortal';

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

export function PublicSite() {
  const [searchParams, setSearchParams] = useSearchParams();
  const eventSlug = searchParams.get('event') || '';
  const isPreview = searchParams.get('preview') === 'true';

  const [bootstrap, setBootstrap] = useState<PublicBootstrap | null>(null);
  const [editions, setEditions] = useState<EventSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedTrackFilter, setSelectedTrackFilter] = useState<number | 'ALL'>('ALL');
  const [openFaqId, setOpenFaqId] = useState<number | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');

  const fetchData = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (eventSlug) qs.set('eventSlug', eventSlug);
      if (isPreview) qs.set('preview', 'true');
      const [boot, allEvents] = await Promise.all([
        apiRequest<PublicBootstrap>(`/public/bootstrap?${qs.toString()}`, {
          authType: isPreview ? 'ADMIN' : undefined,
        }),
        apiRequest<EventSummary[]>('/public/events'),
      ]);
      setBootstrap(boot);
      setEditions(allEvents);
      setLastSyncedAt(new Date().toLocaleTimeString());
      setError('');
    } catch (err: any) {
      setError(err.message || 'Unable to connect to IT INFINITUM backend.');
    } finally {
      setLoading(false);
    }
  }, [eventSlug, isPreview]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Automatic Real-Time Public Website Synchronization via SSE when Admin publishes
  useEffect(() => {
    const slug = bootstrap?.event.slug || eventSlug || 'default';
    return subscribeToCmsUpdates(slug, () => {
      fetchData();
    });
  }, [bootstrap?.event.slug, eventSlug, fetchData]);

  const filteredProblems = useMemo(() => {
    if (!bootstrap) return [];
    if (selectedTrackFilter === 'ALL') return bootstrap.problemStatements;
    return bootstrap.problemStatements.filter((p) => p.trackId === selectedTrackFilter);
  }, [bootstrap, selectedTrackFilter]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#030504] text-zinc-200">
        <img src="/crest.png" alt="IT INFINITUM" className="h-20 w-20 animate-pulse drop-shadow-[0_0_24px_rgba(34,197,94,0.6)]" />
        <p className="mt-4 font-display text-xs tracking-[0.3em] text-doom-400">
          INITIATING DOOMSDAY PROTOCOL...
        </p>
      </div>
    );
  }

  if (error || !bootstrap) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#030504] p-6 text-center">
        <img src="/crest.png" alt="IT INFINITUM" className="h-16 w-16 opacity-80 mb-4" />
        <h1 className="font-display text-2xl font-bold text-crimson-500">INCURSION LINK OFFLINE</h1>
        <p className="mt-2 max-w-md text-sm text-zinc-400">{error}</p>
        <button
          onClick={fetchData}
          className="mt-5 rounded-xl bg-doom-600 px-5 py-2.5 text-sm font-semibold text-black"
        >
          Reconnect Gateway
        </button>
      </div>
    );
  }

  const { event, settings, sections, tracks, timeline, prizes, sponsors, faqs, announcements, leaderboard } = bootstrap;
  const isSectionEnabled = (key: string) => Boolean(sections[key]?.isEnabled);
  const secContent = (key: string) => sections[key]?.content || {};

  const navItems = [
    { key: 'about_hackathon', label: 'About', href: '#about' },
    { key: 'tracks', label: 'Tracks', href: '#tracks' },
    { key: 'problems', label: 'Problems', href: '#problems' },
    { key: 'timeline', label: 'Timeline', href: '#timeline' },
    { key: 'prizes', label: 'Prizes', href: '#prizes' },
    { key: 'sponsors', label: 'Sponsors', href: '#sponsors' },
    { key: 'registration', label: 'Register', href: '#register' },
    { key: 'faqs', label: 'FAQs', href: '#faqs' },
    { key: 'contact', label: 'Contact', href: '#contact' },
  ].filter((n) => isSectionEnabled(n.key));

  const hero = secContent('hero');
  const aboutHack = secContent('about_hackathon');
  const aboutCollege = secContent('about_college');
  const organizers = secContent('organizers');
  const rulesSec = secContent('rules');
  const contact = secContent('contact');
  const footer = secContent('footer');

  return (
    <div className="relative min-h-screen bg-[#030504] text-zinc-100">
      <div className="doomsday-vignette pointer-events-none fixed inset-0 z-0" />
      <MultiverseCanvas />
      <div className="cyber-grid pointer-events-none fixed inset-0 z-0 opacity-45" />

      {/* Admin Draft Preview Banner */}
      {bootstrap.previewMode && (
        <div className="relative z-40 bg-gradient-to-r from-doom-600 via-gold-400 to-doom-600 px-4 py-2 text-center text-xs font-extrabold text-black">
          DOOMSDAY CMS DRAFT PREVIEW — Inspecting unpublished changes (CMS v{event.cmsVersion})
        </div>
      )}

      {/* Live Announcements Bar */}
      {announcements.length > 0 && (
        <div className="relative z-30 border-b border-doom-500/25 bg-gradient-to-r from-[#02120b] via-[#071a11] to-[#17060b] px-4 py-2">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-xs text-zinc-200">
            <Megaphone className="h-3.5 w-3.5 shrink-0 text-doom-400" />
            <span className="font-bold uppercase tracking-wider text-doom-400">
              {announcements[0].title}:
            </span>
            <span className="truncate">{announcements[0].message}</span>
          </div>
        </div>
      )}

      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-doom-500/20 bg-[#030504]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="#home" className="flex items-center gap-3 group">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-doom-500/40 bg-[#050a08] p-1 shadow-doom-glow transition group-hover:scale-105">
              <img src="/crest.png" alt="IT INFINITUM Crest" className="h-full w-full object-contain" />
            </div>
            <div>
              <div className="font-display text-sm font-extrabold tracking-wider text-doomsday-titanium sm:text-base">
                {event.name}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] tracking-widest text-doom-400/90">
                <Radio className="h-2.5 w-2.5 text-doom-400 animate-pulse" />
                <span>DOOMSDAY SYNC v{event.cmsVersion}</span>
              </div>
            </div>
          </a>

          <nav className="hidden lg:flex items-center gap-5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
            {navItems.map((item) => (
              <a key={item.key} href={item.href} className="transition hover:text-doom-400">
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            {editions.length > 1 && (
              <select
                value={event.slug}
                onChange={(e) => setSearchParams({ event: e.target.value })}
                className="rounded-lg border border-doom-500/30 bg-[#060b09] px-2.5 py-1.5 text-xs text-zinc-200"
              >
                {editions.map((ed) => (
                  <option key={ed.id} value={ed.slug}>
                    {ed.editionYear} Edition
                  </option>
                ))}
              </select>
            )}
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-doom-500/40 bg-doom-500/10 px-3.5 py-2 text-xs font-bold text-doom-300 transition hover:bg-doom-500/20"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Team Portal
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-gold-500/50 hover:text-white"
            >
              <Lock className="h-3.5 w-3.5 text-gold-400" />
              Admin
            </Link>
          </div>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden rounded-lg border border-doom-500/30 p-2 text-zinc-300"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-doom-500/20 bg-[#050907] px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <a
                  key={item.key}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg border border-zinc-800/80 px-3 py-2 text-xs font-semibold text-zinc-300"
                >
                  {item.label}
                </a>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <Link
                to="/dashboard"
                className="flex-1 rounded-xl bg-doom-500/20 py-2.5 text-center text-xs font-bold text-doom-300"
              >
                Team Portal
              </Link>
              <Link
                to="/admin"
                className="flex-1 rounded-xl border border-zinc-800 py-2.5 text-center text-xs font-semibold text-zinc-300"
              >
                Admin CMS
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10">
        {/* 1. HOME / HERO — DOOMSDAY CENTERPIECE */}
        {isSectionEnabled('hero') && (
          <section id="home" className="relative overflow-hidden px-4 pt-12 pb-20 sm:px-6 lg:pt-16 lg:pb-24">
            <div className="mx-auto max-w-6xl text-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7 }}
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-doom-500/40 bg-doom-950/60 px-4 py-1.5 text-[11px] font-bold tracking-[0.24em] text-doom-300 shadow-doom-glow">
                  <span className="h-2 w-2 rounded-full bg-doom-400 animate-ping" />
                  {hero.badge || `${event.name} • DOOMSDAY EDITION`}
                </span>

                {/* Hero PNG Logo Centerpiece */}
                <div className="relative mx-auto mt-6 mb-4 flex justify-center">
                  <div className="pointer-events-none absolute inset-0 mx-auto h-64 w-64 sm:h-80 sm:w-80 rounded-full bg-doom-500/20 blur-3xl" />
                  <motion.img
                    src="/logo.png"
                    alt={event.name}
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                    className="relative z-10 max-h-56 sm:max-h-72 w-auto object-contain drop-shadow-[0_0_32px_rgba(34,197,94,0.45)]"
                  />
                </div>

                <h1 className="sr-only">{hero.headline || event.name}</h1>

                <p className="font-display text-sm font-bold tracking-[0.28em] text-doomsday-emerald sm:text-lg">
                  {hero.subheadline || event.tagline}
                </p>

                <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                  {hero.summary || event.description}
                </p>

                <div className="mt-3 text-xs font-semibold tracking-[0.2em] text-gold-400/90">
                  {hero.organizersLabel}
                </div>

                <div className="mt-9">
                  <CountdownTimer targetIso={event.countdownAt} />
                </div>

                <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                  <a
                    href="#register"
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-doom-600 via-emerald-500 to-gold-500 px-8 py-4 font-display text-xs font-extrabold tracking-widest text-black shadow-doom-glow transition hover:scale-[1.03] hover:brightness-110 sm:text-sm"
                  >
                    <Sparkles className="h-4 w-4" />
                    {hero.primaryCta || 'INITIATE REGISTRATION'}
                  </a>
                  <a
                    href="#tracks"
                    className="inline-flex items-center gap-2 rounded-xl border border-doom-500/45 bg-[#070d0a]/85 px-7 py-4 font-display text-xs font-bold tracking-widest text-doom-300 transition hover:bg-doom-500/15 sm:text-sm"
                  >
                    {hero.secondaryCta || 'EXPLORE TRACKS'}
                  </a>
                </div>

                {Array.isArray(hero.highlights) && (
                  <div className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
                    {hero.highlights.map((h: string, i: number) => (
                      <div
                        key={i}
                        className="glass-panel doomsday-border rounded-xl px-3 py-3 text-xs font-semibold text-zinc-200"
                      >
                        {h}
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            </div>
          </section>
        )}

        {/* 2. ABOUT THE HACKATHON */}
        {isSectionEnabled('about_hackathon') && (
          <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <div className="glass-panel doomsday-border rounded-3xl p-8 sm:p-12">
              <div className="grid gap-10 lg:grid-cols-12 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <div className="text-xs font-bold uppercase tracking-[0.25em] text-doom-400">
                    Multiverse Briefing
                  </div>
                  <h2 className="font-display text-2xl font-extrabold text-doomsday-titanium sm:text-4xl">
                    {aboutHack.heading}
                  </h2>
                  <p className="text-base font-medium text-gold-300/95">{aboutHack.lead}</p>
                  <div
                    className="space-y-3 text-sm leading-relaxed text-zinc-300"
                    dangerouslySetInnerHTML={{
                      __html: DOMPurify.sanitize(aboutHack.bodyHtml || ''),
                    }}
                  />
                </div>
                <div className="lg:col-span-5 grid grid-cols-2 gap-4">
                  {(aboutHack.stats || []).map((st: any, idx: number) => (
                    <div key={idx} className="rounded-2xl border border-doom-500/20 bg-[#040806]/90 p-5 text-center">
                      <div className="font-display text-xl font-extrabold text-doomsday-emerald sm:text-2xl">
                        {st.value}
                      </div>
                      <div className="mt-1 text-xs font-medium text-zinc-400">{st.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 3. ABOUT COLLEGE & DEPARTMENT */}
        {isSectionEnabled('about_college') && (
          <section id="college" className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="glass-panel rounded-3xl p-8 space-y-4">
                <div className="text-xs font-bold uppercase tracking-[0.25em] text-gold-400">
                  Host Fortress &amp; Department
                </div>
                <h2 className="font-display text-2xl font-bold text-white">{aboutCollege.institution}</h2>
                <div className="text-sm font-semibold text-doom-400">{aboutCollege.department}</div>
                <div className="text-xs text-zinc-400">{aboutCollege.accreditation}</div>
                <div
                  className="space-y-2.5 text-sm leading-relaxed text-zinc-300"
                  dangerouslySetInnerHTML={{
                    __html: DOMPurify.sanitize(aboutCollege.bodyHtml || ''),
                  }}
                />
                <div className="flex flex-wrap gap-2 pt-2">
                  {(aboutCollege.highlights || []).map((hl: string, i: number) => (
                    <span
                      key={i}
                      className="rounded-full border border-doom-500/30 bg-doom-500/10 px-3 py-1 text-xs font-medium text-doom-300"
                    >
                      {hl}
                    </span>
                  ))}
                </div>
              </div>

              {/* 4. BITS FORUM & ACM FORUM */}
              {isSectionEnabled('organizers') && (
                <div id="organizers" className="glass-panel rounded-3xl p-8 space-y-5">
                  <div className="text-xs font-bold uppercase tracking-[0.25em] text-doom-400">
                    Organizing Command
                  </div>
                  <h2 className="font-display text-2xl font-bold text-white">{organizers.heading}</h2>
                  <p className="text-sm text-zinc-400">{organizers.subheading}</p>
                  <div className="space-y-4">
                    {(organizers.cards || []).map((c: any, idx: number) => (
                      <div key={idx} className="rounded-2xl border border-doom-500/20 bg-[#050907]/85 p-5">
                        <div className="flex items-center justify-between">
                          <h3 className="font-display text-base font-bold text-gold-400">{c.name}</h3>
                          <Users className="h-4 w-4 text-doom-400" />
                        </div>
                        <div className="text-xs font-semibold text-doom-300 mt-0.5">{c.role}</div>
                        <p className="mt-2 text-xs leading-relaxed text-zinc-300">{c.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 5. HACKATHON TRACKS */}
        {isSectionEnabled('tracks') && (
          <section id="tracks" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <div className="text-xs font-bold uppercase tracking-[0.25em] text-doom-400">
                Incursion Sectors
              </div>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-doomsday-titanium sm:text-4xl">
                {secContent('tracks').heading || 'HACKATHON TRACKS'}
              </h2>
              <p className="mt-2 text-sm text-zinc-400">{secContent('tracks').subheading}</p>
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
                    <h3 className="font-display text-lg font-bold text-white">{track.name}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-300">{track.shortDescription}</p>
                  </motion.div>
                );
              })}
            </div>
          </section>
        )}

        {/* 6. PROBLEM STATEMENTS */}
        {isSectionEnabled('problems') && (
          <section id="problems" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.25em] text-gold-400">
                  Challenge Directives
                </div>
                <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
                  {secContent('problems').heading || 'PROBLEM STATEMENTS'}
                </h2>
                <p className="mt-1 text-sm text-zinc-400">{secContent('problems').subheading}</p>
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
                  <h3 className="font-display text-base font-bold text-white">{ps.title}</h3>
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
        )}

        {/* 7. EVENT TIMELINE */}
        {isSectionEnabled('timeline') && (
          <section id="timeline" className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
            <div className="text-center mb-12">
              <div className="text-xs font-bold uppercase tracking-[0.25em] text-doom-400">
                Chronology Sequence
              </div>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-white">
                {secContent('timeline').heading || 'EVENT TIMELINE'}
              </h2>
              <p className="mt-2 text-sm text-zinc-400">{secContent('timeline').subheading}</p>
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
                  <h3 className="mt-2 font-display text-lg font-bold text-white">{item.title}</h3>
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
        )}

        {/* 8. PRIZE POOL */}
        {isSectionEnabled('prizes') && (
          <section id="prizes" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <div className="text-center mb-10">
              <div className="text-xs font-bold uppercase tracking-[0.25em] text-gold-400">
                Total Prize Vault
              </div>
              <div className="mt-2 font-cinematic text-4xl font-black text-metallic-gold sm:text-6xl">
                {event.totalPrizePool}
              </div>
              <h2 className="mt-2 font-display text-xl font-bold text-white">
                {secContent('prizes').heading || 'PRIZE VAULT'}
              </h2>
              <p className="mt-1 text-sm text-zinc-400">{secContent('prizes').subheading}</p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {prizes.map((pr) => (
                <div
                  key={pr.id}
                  className="glass-panel doomsday-border rounded-2xl p-6 flex flex-col justify-between shadow-doom-glow"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-lg bg-gold-500/15 px-2.5 py-1 text-[10px] font-bold tracking-widest text-gold-300">
                        {pr.category === 'MAIN' ? `RANK #${pr.rankOrder}` : 'SPECIAL AWARD'}
                      </span>
                      <Trophy className="h-5 w-5 text-gold-400" />
                    </div>
                    <h3 className="mt-4 font-display text-xl font-bold text-white">{pr.title}</h3>
                    <div className="mt-1 font-display text-2xl font-extrabold text-doomsday-emerald">
                      {pr.amountDisplay}
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-zinc-300">{pr.description}</p>
                  </div>
                  {pr.perks && (
                    <div className="mt-4 border-t border-zinc-800 pt-3 text-[11px] font-medium text-gold-300">
                      {pr.perks}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* OPTIONAL LIVE LEADERBOARD */}
        {settings.leaderboardEnabled && leaderboard.length > 0 && (
          <section id="leaderboard" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <div className="glass-panel rounded-3xl p-6 sm:p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-doom-400">
                    Real-Time Standings
                  </div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    {secContent('leaderboard').heading || 'LIVE LEADERBOARD'}
                  </h2>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-zinc-800 text-xs uppercase text-zinc-400">
                      <th className="py-3 pr-4">Rank</th>
                      <th className="py-3 pr-4">Team ID</th>
                      <th className="py-3 pr-4">Team Name</th>
                      <th className="py-3 pr-4">Track</th>
                      <th className="py-3 text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.slice(0, 10).map((row) => (
                      <tr key={row.teamCode} className="border-b border-zinc-900 text-zinc-200">
                        <td className="py-3 pr-4 font-display font-bold text-gold-400">#{row.rank}</td>
                        <td className="py-3 pr-4 font-mono text-xs">{row.teamCode}</td>
                        <td className="py-3 pr-4 font-semibold">{row.teamName}</td>
                        <td className="py-3 pr-4 text-xs text-zinc-400">{row.trackName}</td>
                        <td className="py-3 text-right font-display font-bold text-doom-400">
                          {row.score}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* 9. SPONSORS & PARTNERS */}
        {isSectionEnabled('sponsors') && (
          <section id="sponsors" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <div className="text-center mb-10">
              <div className="text-xs font-bold uppercase tracking-[0.25em] text-doom-400">
                Allied Syndicates
              </div>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-white">
                {secContent('sponsors').heading || 'SPONSORS & PARTNERS'}
              </h2>
              <p className="mt-1 text-sm text-zinc-400">{secContent('sponsors').subheading}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sponsors.map((sp) => (
                <div key={sp.id} className="glass-panel rounded-2xl p-6 flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-doom-500/30 bg-[#050a08]">
                    {sp.logoUrl ? (
                      <img src={sp.logoUrl} alt={sp.name} className="h-full w-full object-contain p-1.5" />
                    ) : (
                      <span className="font-display text-lg font-bold text-doom-400">
                        {sp.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded bg-doom-500/15 px-2 py-0.5 text-[10px] font-bold tracking-widest text-doom-300">
                      {sp.tier}
                    </span>
                    <h3 className="mt-1 truncate font-display text-base font-bold text-white">
                      {sp.name}
                    </h3>
                    {sp.benefits && <p className="text-xs text-zinc-400 truncate">{sp.benefits}</p>}
                    {sp.websiteUrl && (
                      <a
                        href={sp.websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-gold-400 hover:underline"
                      >
                        Visit <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 10. REGISTRATION */}
        {isSectionEnabled('registration') && (
          <section id="register" className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
            <div className="text-center mb-10">
              <div className="text-xs font-bold uppercase tracking-[0.25em] text-doom-400">
                Squad Deployment
              </div>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-doomsday-titanium">
                {secContent('registration').heading || 'TEAM REGISTRATION'}
              </h2>
              <p className="mt-2 text-sm text-zinc-400">{secContent('registration').subheading}</p>
            </div>

            <RegistrationPortal bootstrap={bootstrap} onRegistered={fetchData} />
          </section>
        )}

        {/* 11. RULES & GUIDELINES */}
        {isSectionEnabled('rules') && (
          <section id="rules" className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
            <div className="glass-panel rounded-3xl p-8">
              <div className="text-xs font-bold uppercase tracking-[0.25em] text-doom-400">
                Doomsday Directive &amp; Code of Conduct
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                {rulesSec.heading || 'RULES & GUIDELINES'}
              </h2>
              <ul className="mt-5 space-y-3 text-sm text-zinc-300">
                {(rulesSec.rules || []).map((rule: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-doom-500/40 bg-doom-500/15 font-display text-xs font-bold text-doom-300">
                      {idx + 1}
                    </span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* 12. FAQS */}
        {isSectionEnabled('faqs') && (
          <section id="faqs" className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
            <div className="text-center mb-8">
              <div className="text-xs font-bold uppercase tracking-[0.25em] text-gold-400">
                Knowledge Base
              </div>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
                {secContent('faqs').heading || 'FAQS'}
              </h2>
            </div>

            <div className="space-y-3">
              {faqs.map((faq) => {
                const open = openFaqId === faq.id;
                return (
                  <div key={faq.id} className="glass-panel rounded-2xl overflow-hidden">
                    <button
                      onClick={() => setOpenFaqId(open ? null : faq.id)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                    >
                      <span className="flex items-center gap-2.5 text-sm font-semibold text-white">
                        <HelpCircle className="h-4 w-4 shrink-0 text-doom-400" />
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-gold-400 transition-transform ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="border-t border-zinc-800/80 px-6 py-4 text-sm text-zinc-300">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 13. CONTACT */}
        {isSectionEnabled('contact') && (
          <section id="contact" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="glass-panel doomsday-border rounded-3xl p-8 sm:p-10">
              <div className="grid gap-8 md:grid-cols-2">
                <div className="space-y-4">
                  <div className="text-xs font-bold uppercase tracking-[0.25em] text-doom-400">
                    Communications
                  </div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    {contact.heading || 'CONTACT COMMAND'}
                  </h2>
                  <div className="space-y-2.5 text-sm text-zinc-300">
                    <div className="flex items-center gap-2.5">
                      <Mail className="h-4 w-4 text-doom-400" />
                      <span>{contact.email}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Phone className="h-4 w-4 text-doom-400" />
                      <span>{contact.phone}</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                      <span>{contact.address || `${event.venue}, ${event.location}`}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-display text-sm font-bold tracking-wider text-gold-400">
                    STUDENT COORDINATORS
                  </h3>
                  {(contact.coordinators || []).map((c: any, idx: number) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-doom-500/20 bg-[#050a08]/85 p-4 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-semibold text-white">{c.name}</div>
                        <div className="text-xs text-zinc-400">{c.role}</div>
                      </div>
                      <div className="font-mono text-xs text-doom-300">{c.phone}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* 14. FOOTER */}
      {isSectionEnabled('footer') && (
        <footer className="relative z-10 border-t border-doom-500/20 bg-[#020403] px-4 py-10 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 text-center md:flex-row md:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <img src="/logo.png" alt={event.name} className="h-14 w-auto object-contain" />
              <div>
                <div className="font-display text-sm font-bold text-white">{event.name}</div>
                <p className="mt-1 text-xs text-zinc-400">{footer.copyright}</p>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  {footer.note} • Last CMS sync: {lastSyncedAt}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-zinc-400">
              {(footer.socialLinks || []).map((s: any, idx: number) => (
                <a
                  key={idx}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-doom-400"
                >
                  {s.label}
                </a>
              ))}
              <Link to="/dashboard" className="text-doom-400 hover:underline">
                Participant Portal
              </Link>
              <Link to="/admin" className="text-gold-400 hover:underline">
                Admin Console
              </Link>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
