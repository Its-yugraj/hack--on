import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Award,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  Lock,
  LogOut,
  QrCode,
  Search,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import { apiRequest, clearSession, downloadFile, getSession, saveSession } from '../lib/api';
import type {
  AdminAnalytics,
  AuthSession,
  EventSummary,
  PaymentRecord,
  PublicBootstrap,
  TeamRegistration,
} from '../types/api';
import { AdminCmsPanel } from '../components/admin/AdminCmsPanel';

type AdminTab = 'analytics' | 'cms' | 'registrations' | 'payments' | 'checkin' | 'security';

export function AdminDashboardPage() {
  const [session, setSession] = useState<AuthSession | null>(() => getSession('ADMIN'));
  const [email, setEmail] = useState('superadmin@itinfinitum.in');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [previewData, setPreviewData] = useState<PublicBootstrap | null>(null);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [teams, setTeams] = useState<TeamRegistration[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [adminUsers, setAdminUsers] = useState<any[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedTeamModal, setSelectedTeamModal] = useState<TeamRegistration | null>(null);
  const [qrInput, setQrInput] = useState('');
  const [checkInMsg, setCheckInMsg] = useState('');
  const [scoreEdits, setScoreEdits] = useState<Record<number, string>>({});
  const [newAdmin, setNewAdmin] = useState({ email: '', fullName: '', password: '', roleKey: 'EVENT_COORDINATOR' });

  const loadAdminWorkspace = useCallback(async () => {
    if (!getSession('ADMIN')) return;
    try {
      const evList = await apiRequest<EventSummary[]>('/admin/events', { authType: 'ADMIN' });
      setEvents(evList);
      const activeEvent = evList.find((e) => e.slug === selectedSlug) || evList.find((e) => e.isDefault) || evList[0];
      if (!activeEvent) return;
      if (!selectedSlug) setSelectedSlug(activeEvent.slug);

      const [prev, ana, teamList, payList, logs] = await Promise.all([
        apiRequest<PublicBootstrap>(`/admin/events/${activeEvent.slug}/preview`, { authType: 'ADMIN' }),
        apiRequest<AdminAnalytics>(`/admin/analytics?eventId=${activeEvent.id}`, { authType: 'ADMIN' }),
        apiRequest<TeamRegistration[]>(
          `/admin/registrations?eventId=${activeEvent.id}&status=${statusFilter}&search=${encodeURIComponent(searchQuery)}`,
          { authType: 'ADMIN' }
        ),
        apiRequest<PaymentRecord[]>(`/admin/payments?eventId=${activeEvent.id}`, { authType: 'ADMIN' }),
        apiRequest<any[]>(`/admin/audit-logs?eventId=${activeEvent.id}`, { authType: 'ADMIN' }),
      ]);
      setPreviewData(prev);
      setAnalytics(ana);
      setTeams(teamList);
      setPayments(payList);
      setAuditLogs(logs);

      if (getSession('ADMIN')?.roleKey === 'SUPER_ADMIN') {
        const users = await apiRequest<any[]>('/admin/users', { authType: 'ADMIN' });
        setAdminUsers(users);
      }
    } catch {
      clearSession('ADMIN');
      setSession(null);
    }
  }, [selectedSlug, statusFilter, searchQuery]);

  useEffect(() => {
    if (session) loadAdminWorkspace();
  }, [session, loadAdminWorkspace]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const auth = await apiRequest<AuthSession>('/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      saveSession(auth);
      setSession(auth);
    } catch (err: any) {
      setLoginError(err.message || 'Authentication failed');
    }
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-[#030504] cyber-grid flex items-center justify-center p-4">
        <div className="glass-panel doomsday-border w-full max-w-md rounded-2xl p-8 shadow-doom-glow">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-doom-400">
            <ArrowLeft className="h-3.5 w-3.5" /> Return to Public Website
          </Link>
          <div className="mt-4 flex items-center gap-3">
            <img src="/crest.png" alt="IT INFINITUM" className="h-11 w-11 object-contain" />
            <h1 className="font-display text-2xl font-extrabold text-doomsday-titanium">INTERNAL ADMIN</h1>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Role-based access control for IT INFINITUM Platform &amp; Centralized CMS.
          </p>

          {loginError && (
            <div className="mt-4 rounded-xl border border-crimson-500/50 bg-crimson-950/50 p-3 text-xs text-crimson-200">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Admin Email</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Password</label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold-500"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-doom-600 via-emerald-500 to-gold-500 py-3 font-display text-xs font-extrabold tracking-widest text-black shadow-doom-glow"
            >
              AUTHENTICATE TO COMMAND CENTER
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-[11px] text-zinc-400 space-y-1">
            <div className="font-bold text-gold-400">Seeded Role Accounts (Dev Default):</div>
            <div>• superadmin@itinfinitum.in (SUPER_ADMIN)</div>
            <div>• coordinator@itinfinitum.in (EVENT_COORDINATOR)</div>
            <div>• finance@itinfinitum.in (FINANCE_MANAGER)</div>
            <div>• registrations@itinfinitum.in (REGISTRATION_MANAGER)</div>
            <div>• viewer@itinfinitum.in (VIEWER)</div>
          </div>
        </div>
      </div>
    );
  }

  if (!previewData || !analytics) {
    return (
      <div className="min-h-screen bg-[#050507] flex items-center justify-center font-display text-sm text-gold-400">
        INITIALIZING ADMIN COMMAND CENTER...
      </div>
    );
  }

  const role = session.roleKey;
  const canEditCms = role === 'SUPER_ADMIN' || role === 'EVENT_COORDINATOR';
  const canManageReg = role === 'SUPER_ADMIN' || role === 'REGISTRATION_MANAGER';
  const canVerifyPay = role === 'SUPER_ADMIN' || role === 'FINANCE_MANAGER';
  const canCheckIn = role === 'SUPER_ADMIN' || role === 'REGISTRATION_MANAGER' || role === 'EVENT_COORDINATOR';
  const activeEvent = previewData.event;

  return (
    <div className="min-h-screen bg-[#030504] text-zinc-100 pb-16">
      <header className="sticky top-0 z-30 border-b border-doom-500/20 bg-[#050907]/95 backdrop-blur-xl px-4 py-3.5 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/" className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-doom-400">
              <ArrowLeft className="h-3.5 w-3.5" /> Public Site
            </Link>
            <img src="/crest.png" alt="Crest" className="h-9 w-9 object-contain" />
            <div>
              <div className="font-display text-base font-extrabold text-doomsday-titanium">
                IT INFINITUM — ADMIN &amp; CMS
              </div>
              <div className="text-[11px] text-zinc-400">
                {session.displayName} • <span className="font-bold text-doom-400">{role}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={activeEvent.slug}
              onChange={(e) => setSelectedSlug(e.target.value)}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-white"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.slug}>
                  {ev.name} ({ev.editionYear})
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                clearSession('ADMIN');
                setSession(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-300 hover:border-crimson-500"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-8 space-y-6">
        {/* Main Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
          {[
            { id: 'analytics', label: 'Analytics Overview', icon: BarChart3 },
            { id: 'cms', label: 'Dynamic CMS', icon: Layers },
            { id: 'registrations', label: `Registrations (${analytics.totalTeams})`, icon: Users },
            { id: 'payments', label: `Payments (${payments.length})`, icon: CreditCard },
            { id: 'checkin', label: 'QR Check-In, Leaderboard & Certs', icon: QrCode },
            { id: 'security', label: 'Admins & Audit Logs', icon: Shield },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as AdminTab)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  tab === t.id
                    ? 'bg-gradient-to-r from-doom-600 via-emerald-500 to-gold-500 text-black shadow-doom-glow'
                    : 'border border-zinc-800 bg-[#050a08] text-zinc-300 hover:border-doom-500/40'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* ANALYTICS OVERVIEW */}
        {tab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Total Teams', value: analytics.totalTeams, sub: `${analytics.capacityPercent}% of ${analytics.maxCapacity} cap` },
                { label: 'Total Participants', value: analytics.totalParticipants, sub: `${analytics.checkedInTeams} teams checked in` },
                { label: 'Paid / Pending / Failed', value: `${analytics.paidRegistrations} / ${analytics.pendingPayments} / ${analytics.failedPayments}`, sub: 'Registration funnel' },
                { label: 'Total Verified Revenue', value: `₹${analytics.totalRevenueInr}`, sub: 'Razorpay verified funds' },
              ].map((kpi, i) => (
                <div key={i} className="glass-panel crimson-gold-border rounded-2xl p-5">
                  <div className="text-xs uppercase tracking-wider text-zinc-400">{kpi.label}</div>
                  <div className="mt-2 font-display text-2xl font-extrabold text-metallic-gold">{kpi.value}</div>
                  <div className="mt-1 text-xs text-zinc-400">{kpi.sub}</div>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {[
                { title: 'Track-Wise Registrations', rows: analytics.trackWise },
                { title: 'Team Size Distribution', rows: analytics.teamSizeDistribution },
                { title: 'College-Wise Participants', rows: analytics.collegeWise },
              ].map((box, i) => (
                <div key={i} className="glass-panel rounded-2xl p-5 space-y-3">
                  <h3 className="font-display text-sm font-bold text-gold-400">{box.title}</h3>
                  {box.rows.length === 0 ? (
                    <p className="text-xs text-zinc-500">No data recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {box.rows.map((r, j) => (
                        <div key={j} className="flex items-center justify-between text-xs border-b border-zinc-900 pb-1.5">
                          <span className="truncate text-zinc-300 pr-2">{r.label}</span>
                          <span className="font-display font-bold text-white">{r.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CENTRALIZED DYNAMIC CMS */}
        {tab === 'cms' && (
          <AdminCmsPanel previewData={previewData} onChanged={loadAdminWorkspace} canEdit={canEditCms} />
        )}

        {/* REGISTRATIONS MANAGEMENT */}
        {tab === 'registrations' && (
          <div className="glass-panel rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Team ID, name, email..."
                    className="rounded-xl border border-zinc-800 bg-zinc-950 pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-gold-500"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="CONFIRMED">CONFIRMED</option>
                  <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                  <option value="CHECKED_IN">CHECKED_IN</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>

              {(canManageReg || canVerifyPay) && (
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      downloadFile(`/admin/exports/teams.csv?eventId=${activeEvent.id}`, 'teams.csv', 'ADMIN')
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3.5 py-2 text-xs font-bold text-zinc-200 hover:border-gold-500"
                  >
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </button>
                  <button
                    onClick={() =>
                      downloadFile(`/admin/exports/teams.xlsx?eventId=${activeEvent.id}`, 'teams.xlsx', 'ADMIN')
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/40 bg-gold-500/10 px-3.5 py-2 text-xs font-bold text-gold-300"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel (.xlsx)
                  </button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase">
                    <th className="py-3 pr-3">Team ID</th>
                    <th className="py-3 pr-3">Team Name</th>
                    <th className="py-3 pr-3">Track</th>
                    <th className="py-3 pr-3">Size / Fee</th>
                    <th className="py-3 pr-3">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {teams.map((t) => (
                    <tr key={t.teamId} className="border-b border-zinc-900 text-zinc-200">
                      <td className="py-3 pr-3 font-mono font-bold text-gold-400">{t.teamCode}</td>
                      <td className="py-3 pr-3 font-semibold">{t.teamName}</td>
                      <td className="py-3 pr-3">{t.trackName}</td>
                      <td className="py-3 pr-3">{t.teamSize} • ₹{t.calculatedAmountInr}</td>
                      <td className="py-3 pr-3">
                        <span className="rounded bg-zinc-900 px-2 py-0.5 font-bold text-emerald-300">
                          {t.registrationStatus}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-2">
                        <button
                          onClick={() => setSelectedTeamModal(t)}
                          className="rounded-lg border border-zinc-700 px-2.5 py-1 hover:border-gold-400"
                        >
                          View Details
                        </button>
                        <button
                          onClick={() =>
                            downloadFile(`/admin/registrations/${t.teamId}/pdf`, `${t.teamCode}-record.pdf`, 'ADMIN')
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-gold-500/40 px-2.5 py-1 text-gold-300"
                        >
                          <FileText className="h-3 w-3" /> PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PAYMENTS */}
        {tab === 'payments' && (
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-white">Razorpay Transactions</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase">
                    <th className="py-3 pr-3">Receipt</th>
                    <th className="py-3 pr-3">Team</th>
                    <th className="py-3 pr-3">Order ID</th>
                    <th className="py-3 pr-3">Amount</th>
                    <th className="py-3 pr-3">Status</th>
                    <th className="py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-b border-zinc-900 text-zinc-200">
                      <td className="py-3 pr-3 font-mono">{p.receiptNumber}</td>
                      <td className="py-3 pr-3">{p.teamName} ({p.teamCode})</td>
                      <td className="py-3 pr-3 font-mono text-zinc-400">{p.razorpayOrderId}</td>
                      <td className="py-3 pr-3 font-bold text-gold-400">{p.currency} {p.amountInr}</td>
                      <td className="py-3 pr-3 font-bold">{p.status}</td>
                      <td className="py-3 text-right">
                        {canVerifyPay && p.status !== 'CAPTURED' && (
                          <button
                            onClick={async () => {
                              if (!window.confirm(`Manually mark payment ${p.razorpayOrderId} as CAPTURED?`)) return;
                              await apiRequest(`/admin/payments/${p.id}/verify`, { method: 'POST', authType: 'ADMIN' });
                              loadAdminWorkspace();
                            }}
                            className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white"
                          >
                            Verify Payment
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* QR CHECK-IN, LEADERBOARD & CERTIFICATES */}
        {tab === 'checkin' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                <QrCode className="h-4 w-4 text-gold-400" /> QR-Based On-Campus Check-In
              </h3>
              <div className="flex gap-2">
                <input
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  placeholder="Scan QR payload or enter Team ID (e.g., ITI27-1024)"
                  className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs text-white"
                />
                {canCheckIn && (
                  <button
                    onClick={async () => {
                      setCheckInMsg('');
                      try {
                        const res = await apiRequest<any>('/admin/checkin', {
                          method: 'POST',
                          authType: 'ADMIN',
                          body: JSON.stringify({ qrToken: qrInput }),
                        });
                        setCheckInMsg(`✓ ${res.teamName} (${res.teamCode}) — ${res.message}`);
                        setQrInput('');
                        loadAdminWorkspace();
                      } catch (e: any) {
                        setCheckInMsg('✗ ' + e.message);
                      }
                    }}
                    className="rounded-xl bg-crimson-600 px-4 py-2.5 text-xs font-bold text-white"
                  >
                    Verify &amp; Check In
                  </button>
                )}
              </div>
              {checkInMsg && <div className="text-xs font-semibold text-gold-300">{checkInMsg}</div>}

              <div className="border-t border-zinc-800 pt-4 space-y-3">
                <h4 className="font-display text-sm font-bold text-gold-400 flex items-center gap-2">
                  <Award className="h-4 w-4" /> Automatic Participation Certificates
                </h4>
                <p className="text-xs text-zinc-400">
                  Issues unique verifiable PDF certificates to all confirmed/checked-in participants in their Participant Dashboard.
                </p>
                {canCheckIn && (
                  <button
                    onClick={async () => {
                      const res = await apiRequest<any>(`/admin/certificates/${activeEvent.id}/issue`, {
                        method: 'POST',
                        authType: 'ADMIN',
                      });
                      setCheckInMsg(`Issued ${res.newlyIssued} new participation certificates!`);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-gold-500/40 bg-gold-500/10 px-4 py-2 text-xs font-bold text-gold-300"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Issue All Participation Certificates
                  </button>
                )}
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                <Trophy className="h-4 w-4 text-gold-400" /> Live Leaderboard Scoring
              </h3>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {teams
                  .filter((t) => t.registrationStatus === 'CONFIRMED' || t.registrationStatus === 'CHECKED_IN')
                  .map((t) => (
                    <div key={t.teamId} className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-xs">
                      <div>
                        <div className="font-bold text-white">{t.teamName}</div>
                        <div className="text-zinc-400">{t.teamCode} • {t.trackName}</div>
                      </div>
                      {canEditCms && (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            placeholder="Score"
                            value={scoreEdits[t.teamId] ?? ''}
                            onChange={(e) => setScoreEdits({ ...scoreEdits, [t.teamId]: e.target.value })}
                            className="w-20 rounded-lg border border-zinc-700 bg-black px-2 py-1 text-white"
                          />
                          <button
                            onClick={async () => {
                              await apiRequest(`/admin/leaderboard/${t.teamId}`, {
                                method: 'PUT',
                                authType: 'ADMIN',
                                body: JSON.stringify({ score: Number(scoreEdits[t.teamId] || 0) }),
                              });
                              loadAdminWorkspace();
                            }}
                            className="rounded-lg bg-crimson-600 px-2.5 py-1 font-bold text-white"
                          >
                            Save
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* ADMINS & AUDIT LOGS */}
        {tab === 'security' && (
          <div className="grid gap-6 lg:grid-cols-12">
            {role === 'SUPER_ADMIN' && (
              <div className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
                <h3 className="font-display text-base font-bold text-white">Manage Admin Accounts</h3>
                <div className="space-y-2.5">
                  <input placeholder="Email" value={newAdmin.email} onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })} className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
                  <input placeholder="Full Name" value={newAdmin.fullName} onChange={(e) => setNewAdmin({ ...newAdmin, fullName: e.target.value })} className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
                  <input type="password" placeholder="Password" value={newAdmin.password} onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })} className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
                  <select value={newAdmin.roleKey} onChange={(e) => setNewAdmin({ ...newAdmin, roleKey: e.target.value })} className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white">
                    <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                    <option value="REGISTRATION_MANAGER">REGISTRATION_MANAGER</option>
                    <option value="FINANCE_MANAGER">FINANCE_MANAGER</option>
                    <option value="EVENT_COORDINATOR">EVENT_COORDINATOR</option>
                    <option value="VIEWER">VIEWER</option>
                  </select>
                  <button
                    onClick={async () => {
                      await apiRequest('/admin/users', { method: 'POST', authType: 'ADMIN', body: JSON.stringify(newAdmin) });
                      setNewAdmin({ email: '', fullName: '', password: '', roleKey: 'EVENT_COORDINATOR' });
                      loadAdminWorkspace();
                    }}
                    className="w-full rounded-xl bg-crimson-600 py-2 text-xs font-bold text-white"
                  >
                    + Create Admin User
                  </button>
                </div>
                <div className="space-y-2 pt-2">
                  {adminUsers.map((u) => (
                    <div key={u.id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs">
                      <div>
                        <div className="font-bold text-white">{u.fullName}</div>
                        <div className="text-zinc-400">{u.email} • {u.roleKey}</div>
                      </div>
                      <button
                        onClick={async () => {
                          await apiRequest(`/admin/users/${u.id}/toggle`, { method: 'PATCH', authType: 'ADMIN' });
                          loadAdminWorkspace();
                        }}
                        className={`rounded px-2 py-1 font-bold ${u.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-crimson-500/20 text-crimson-300'}`}
                      >
                        {u.active ? 'ACTIVE' : 'DISABLED'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className={`${role === 'SUPER_ADMIN' ? 'lg:col-span-7' : 'lg:col-span-12'} glass-panel rounded-2xl p-6 space-y-4`}>
              <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                <Activity className="h-4 w-4 text-crimson-400" /> Admin Activity &amp; Audit Logs
              </h3>
              <div className="space-y-2 max-h-[460px] overflow-y-auto">
                {auditLogs.map((log) => (
                  <div key={log.id} className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-xs">
                    <div className="flex justify-between font-bold">
                      <span className="text-gold-400">{log.action} ({log.entityType})</span>
                      <span className="text-zinc-500">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                    <div className="text-zinc-300 mt-0.5">
                      Actor: {log.actorEmail} ({log.actorRole}) • Target: {log.entityId}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Team Detail Modal */}
      {selectedTeamModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="glass-panel crimson-gold-border w-full max-w-2xl rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">{selectedTeamModal.teamName}</h3>
                <p className="text-xs font-mono text-gold-400">
                  {selectedTeamModal.teamCode} • {selectedTeamModal.registrationNumber}
                </p>
              </div>
              <button onClick={() => setSelectedTeamModal(null)} className="text-xs text-zinc-400 hover:text-white">
                Close
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              {selectedTeamModal.participants.map((p) => (
                <div key={p.id} className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-1">
                  <div className="font-bold text-white">{p.fullName} {p.isLeader ? '(Leader)' : ''}</div>
                  <div className="text-zinc-400">{p.email} • {p.mobile}</div>
                  <div className="text-zinc-300">{p.college} ({p.department}, {p.yearOfStudy})</div>
                </div>
              ))}
            </div>
            {canManageReg && (
              <div className="flex flex-wrap gap-2 border-t border-zinc-800 pt-3">
                {['CONFIRMED', 'PENDING_PAYMENT', 'CANCELLED'].map((st) => (
                  <button
                    key={st}
                    onClick={async () => {
                      await apiRequest(`/admin/registrations/${selectedTeamModal.teamId}/status`, {
                        method: 'PUT',
                        authType: 'ADMIN',
                        body: JSON.stringify({ registrationStatus: st }),
                      });
                      setSelectedTeamModal(null);
                      loadAdminWorkspace();
                    }}
                    className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-bold hover:border-gold-500"
                  >
                    Set {st}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
