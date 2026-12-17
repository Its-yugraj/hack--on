import { useCallback, useEffect, useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
  useSearchParams,
} from 'react-router-dom';
import {
  ArrowLeft,
  LayoutDashboard,
  Lock,
  Megaphone,
  Menu,
  Radio,
  X,
} from 'lucide-react';
import { apiRequest, subscribeToCmsUpdates } from '../../lib/api';
import type { EventSummary, PublicBootstrap } from '../../types/api';
import { MultiverseCanvas } from '../../components/MultiverseCanvas';

export interface PublicSiteContext {
  bootstrap: PublicBootstrap;
  fetchData: () => Promise<void>;
  isSectionEnabled: (key: string) => boolean;
  secContent: (key: string) => Record<string, any>;
  buildPublicPath: (pathname: string, hash?: string) => string;
}

export function usePublicSite() {
  return useOutletContext<PublicSiteContext>();
}

interface NavItem {
  key: string;
  label: string;
  type: 'route' | 'section';
  to: string;
  sectionId?: string;
}

export function DisabledSectionNotice({ title }: { title: string }) {
  const { buildPublicPath } = usePublicSite();
  return (
    <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6 text-center">
      <div className="glass-panel doomsday-border rounded-3xl p-8 sm:p-12 space-y-4">
        <div className="text-xs font-bold uppercase tracking-[0.25em] text-gold-400">
          Sector Offline
        </div>
        <h1 className="font-display text-2xl font-extrabold text-white">{title}</h1>
        <p className="text-sm text-zinc-400">
          This section is currently disabled in the event CMS configuration.
        </p>
        <div className="pt-2">
          <Link
            to={buildPublicPath('/')}
            className="inline-flex items-center gap-2 rounded-xl border border-doom-500/40 bg-doom-500/15 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-doom-300 transition hover:bg-doom-500/25"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Home
          </Link>
        </div>
      </div>
    </section>
  );
}

export function PublicLayout() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const eventSlug = searchParams.get('event') || '';
  const isPreview = searchParams.get('preview') === 'true';

  const [bootstrap, setBootstrap] = useState<PublicBootstrap | null>(null);
  const [editions, setEditions] = useState<EventSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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

  // Close mobile drawer on route or hash navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  // Scroll to target section on Home when hash is present, or scroll to top on dedicated routes
  useEffect(() => {
    if (loading || !bootstrap) return;

    if (location.pathname === '/' && location.hash) {
      const targetId = location.hash.replace('#', '');
      const timer = window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname, location.hash, loading, bootstrap]);

  const buildPublicPath = useCallback(
    (pathname: string, hash?: string) => {
      const qs = new URLSearchParams();
      if (eventSlug) qs.set('event', eventSlug);
      if (isPreview) qs.set('preview', 'true');
      const queryStr = qs.toString();
      const base = queryStr ? `${pathname}?${queryStr}` : pathname;
      return hash ? `${base}#${hash}` : base;
    },
    [eventSlug, isPreview]
  );

  const handleHomeSectionNav = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (location.pathname === '/') {
      if (sectionId === 'home') {
        if (location.hash) {
          navigate(buildPublicPath('/'), { replace: true });
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      navigate(buildPublicPath('/', sectionId), { replace: true });
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    navigate(buildPublicPath('/', sectionId === 'home' ? undefined : sectionId));
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#030504] text-zinc-200">
        <img
          src="/crest.png"
          alt="IT INFINITUM"
          className="h-20 w-20 animate-pulse drop-shadow-[0_0_24px_rgba(34,197,94,0.6)]"
        />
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

  const { event, sections, announcements } = bootstrap;
  const isSectionEnabled = (key: string) => Boolean(sections[key]?.isEnabled);
  const secContent = (key: string) => sections[key]?.content || {};
  const footer = secContent('footer');

  const allNavItems: NavItem[] = [
    { key: 'about_hackathon', label: 'About', type: 'section', to: '/', sectionId: 'about' },
    { key: 'tracks', label: 'Tracks', type: 'route', to: '/tracks' },
    { key: 'problems', label: 'Problems', type: 'route', to: '/problems' },
    { key: 'timeline', label: 'Timeline', type: 'route', to: '/timeline' },
    { key: 'prizes', label: 'Prizes', type: 'section', to: '/', sectionId: 'prizes' },
    { key: 'sponsors', label: 'Sponsors', type: 'section', to: '/', sectionId: 'sponsors' },
    { key: 'registration', label: 'Register', type: 'route', to: '/register' },
    { key: 'faqs', label: 'FAQs', type: 'route', to: '/faqs' },
    { key: 'contact', label: 'Contact', type: 'section', to: '/', sectionId: 'contact' },
  ];

  const navItems = allNavItems.filter((n) =>
    n.key === 'faqs' ? isSectionEnabled('faqs') || isSectionEnabled('rules') : isSectionEnabled(n.key)
  );

  const routeItems = navItems.filter((n) => n.type === 'route');
  const sectionItems = navItems.filter((n) => n.type === 'section');

  const handleEditionChange = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('event', slug);
    setSearchParams(next);
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-[#030504] text-zinc-100">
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
          <button
            type="button"
            onClick={() => handleHomeSectionNav('home')}
            className="flex items-center gap-3 group text-left"
          >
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
          </button>

          <nav className="hidden lg:flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-zinc-300">
            {navItems.map((item) =>
              item.type === 'route' ? (
                <NavLink
                  key={item.key}
                  to={buildPublicPath(item.to)}
                  className={({ isActive }) =>
                    `relative rounded-lg px-2.5 py-1.5 transition ${
                      isActive
                        ? 'bg-doom-500/15 text-doom-400 shadow-[inset_0_0_0_1px_rgba(34,197,94,0.35)]'
                        : 'text-zinc-300 hover:text-doom-400'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>{item.label}</span>
                      {isActive && (
                        <span className="absolute inset-x-2 -bottom-[13px] h-[2px] rounded-full bg-doom-400 shadow-[0_0_10px_rgba(34,197,94,0.9)]" />
                      )}
                    </>
                  )}
                </NavLink>
              ) : (
                <a
                  key={item.key}
                  href={buildPublicPath('/', item.sectionId)}
                  onClick={(e) => {
                    e.preventDefault();
                    if (item.sectionId) handleHomeSectionNav(item.sectionId);
                  }}
                  className={`rounded-lg px-2.5 py-1.5 transition hover:text-doom-400 ${
                    location.pathname === '/' && location.hash === `#${item.sectionId}`
                      ? 'text-doom-400'
                      : 'text-zinc-300'
                  }`}
                >
                  {item.label}
                </a>
              )
            )}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            {editions.length > 1 && (
              <select
                value={event.slug}
                onChange={(e) => handleEditionChange(e.target.value)}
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
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden rounded-lg border border-doom-500/30 p-2 text-zinc-300 transition hover:border-doom-400 hover:text-doom-300"
            aria-label="Toggle Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden max-h-[calc(100vh-76px)] overflow-y-auto border-t border-doom-500/20 bg-[#050907]/95 px-4 py-4 space-y-4 backdrop-blur-xl">
            <div>
              <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-doom-400/90">
                Pages
              </div>
              <div className="grid grid-cols-2 gap-2">
                <NavLink
                  to={buildPublicPath('/')}
                  end
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center justify-center rounded-xl border px-3 py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                      isActive
                        ? 'border-doom-400/70 bg-doom-500/20 text-doom-300 shadow-doom-glow'
                        : 'border-zinc-800/90 bg-[#080d0a] text-zinc-300 hover:border-doom-500/40'
                    }`
                  }
                >
                  Home
                </NavLink>
                {routeItems.map((item) => (
                  <NavLink
                    key={item.key}
                    to={buildPublicPath(item.to)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center justify-center rounded-xl border px-3 py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                        isActive
                          ? 'border-doom-400/70 bg-doom-500/20 text-doom-300 shadow-doom-glow'
                          : 'border-zinc-800/90 bg-[#080d0a] text-zinc-300 hover:border-doom-500/40'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </div>

            {sectionItems.length > 0 && (
              <div>
                <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-400/90">
                  Home Sections
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {sectionItems.map((item) => (
                    <a
                      key={item.key}
                      href={buildPublicPath('/', item.sectionId)}
                      onClick={(e) => {
                        e.preventDefault();
                        if (item.sectionId) handleHomeSectionNav(item.sectionId);
                      }}
                      className="flex min-h-[44px] items-center justify-center rounded-xl border border-zinc-800/80 bg-[#060a08] px-3 py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-doom-500/40 hover:text-doom-300"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {editions.length > 1 && (
              <div>
                <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                  Event Edition
                </label>
                <select
                  value={event.slug}
                  onChange={(e) => {
                    handleEditionChange(e.target.value);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-doom-500/30 bg-[#060b09] px-3 py-2 text-xs text-zinc-200"
                >
                  {editions.map((ed) => (
                    <option key={ed.id} value={ed.slug}>
                      {ed.editionYear} Edition
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-doom-500/40 bg-doom-500/20 py-2.5 text-xs font-bold text-doom-300"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Team Portal
              </Link>
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 py-2.5 text-xs font-semibold text-zinc-300"
              >
                <Lock className="h-3.5 w-3.5 text-gold-400" />
                Admin CMS
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10 flex-1">
        <Outlet
          context={
            {
              bootstrap,
              fetchData,
              isSectionEnabled,
              secContent,
              buildPublicPath,
            } satisfies PublicSiteContext
          }
        />
      </main>

      {/* FOOTER */}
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
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-zinc-400">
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
