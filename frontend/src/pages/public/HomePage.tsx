import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import DOMPurify from 'dompurify';
import { ExternalLink, Mail, MapPin, Phone, Sparkles, Trophy, Users } from 'lucide-react';
import { CountdownTimer } from '../../components/CountdownTimer';
import { usePublicSite } from './PublicLayout';

export function HomePage() {
  const { bootstrap, isSectionEnabled, secContent, buildPublicPath } = usePublicSite();
  const { event, settings, prizes, sponsors, leaderboard } = bootstrap;

  const hero = secContent('hero');
  const aboutHack = secContent('about_hackathon');
  const aboutCollege = secContent('about_college');
  const organizers = secContent('organizers');
  const contact = secContent('contact');

  return (
    <>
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
                {isSectionEnabled('registration') && (
                  <Link
                    to={buildPublicPath('/register')}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-doom-600 via-emerald-500 to-gold-500 px-8 py-4 font-display text-xs font-extrabold tracking-widest text-black shadow-doom-glow transition hover:scale-[1.03] hover:brightness-110 sm:text-sm"
                  >
                    <Sparkles className="h-4 w-4" />
                    {hero.primaryCta || 'INITIATE REGISTRATION'}
                  </Link>
                )}
                {isSectionEnabled('tracks') && (
                  <Link
                    to={buildPublicPath('/tracks')}
                    className="inline-flex items-center gap-2 rounded-xl border border-doom-500/45 bg-[#070d0a]/85 px-7 py-4 font-display text-xs font-bold tracking-widest text-doom-300 transition hover:bg-doom-500/15 sm:text-sm"
                  >
                    {hero.secondaryCta || 'EXPLORE TRACKS'}
                  </Link>
                )}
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
        <section id="about" className="scroll-mt-24 mx-auto max-w-7xl px-4 py-16 sm:px-6">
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
        <section id="college" className="scroll-mt-24 mx-auto max-w-7xl px-4 py-12 sm:px-6">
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

      {/* 5. PRIZE POOL */}
      {isSectionEnabled('prizes') && (
        <section id="prizes" className="scroll-mt-24 mx-auto max-w-7xl px-4 py-16 sm:px-6">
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
        <section id="leaderboard" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-12 sm:px-6">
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

      {/* 6. SPONSORS & PARTNERS */}
      {isSectionEnabled('sponsors') && (
        <section id="sponsors" className="scroll-mt-24 mx-auto max-w-7xl px-4 py-16 sm:px-6">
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

      {/* 7. CONTACT */}
      {isSectionEnabled('contact') && (
        <section id="contact" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-16 sm:px-6">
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
    </>
  );
}
