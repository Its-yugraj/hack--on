import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  FileText,
  LogOut,
  Megaphone,
  QrCode,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest, clearSession, downloadFile, getSession, saveSession } from '../lib/api';
import type { AuthSession, ParticipantDashboard } from '../types/api';
import { RazorpayCheckoutModal, type OrderInfo } from '../components/RazorpayCheckoutModal';

export function ParticipantDashboardPage() {
  const [session, setSession] = useState<AuthSession | null>(() => getSession('PARTICIPANT'));
  const [teamCode, setTeamCode] = useState('');
  const [leaderEmail, setLeaderEmail] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [loginError, setLoginError] = useState('');

  const [dashboard, setDashboard] = useState<ParticipantDashboard | null>(null);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editMembers, setEditMembers] = useState<any[]>([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [activeOrder, setActiveOrder] = useState<OrderInfo | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!getSession('PARTICIPANT')) return;
    setLoading(true);
    try {
      const data = await apiRequest<ParticipantDashboard>('/participant/dashboard', {
        authType: 'PARTICIPANT',
      });
      setDashboard(data);
      setEditMembers(
        data.team.participants.map((p) => ({
          participantId: p.id,
          fullName: p.fullName,
          college: p.college,
          department: p.department,
          yearOfStudy: p.yearOfStudy,
        }))
      );
    } catch {
      clearSession('PARTICIPANT');
      setSession(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) loadDashboard();
  }, [session, loadDashboard]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await apiRequest<AuthSession>('/auth/participant/login', {
        method: 'POST',
        body: JSON.stringify({ teamCode, leaderEmail, accessCode }),
      });
      saveSession(res);
      setSession(res);
    } catch (err: any) {
      setLoginError(err.message || 'Invalid credentials');
    }
  };

  const handleSaveEdits = async () => {
    setStatusMsg('');
    try {
      const updated = await apiRequest<ParticipantDashboard>('/participant/team', {
        method: 'PUT',
        authType: 'PARTICIPANT',
        body: JSON.stringify({ members: editMembers }),
      });
      setDashboard(updated);
      setEditing(false);
      setStatusMsg('Squad details updated successfully.');
    } catch (err: any) {
      setStatusMsg(err.message || 'Failed to update details.');
    }
  };

  const handleRetryPayment = async () => {
    if (!dashboard) return;
    try {
      const order = await apiRequest<OrderInfo>('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({ teamId: dashboard.team.teamId }),
      });
      setActiveOrder(order);
    } catch (err: any) {
      setStatusMsg(err.message || 'Unable to initiate payment.');
    }
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-[#030504] cyber-grid flex items-center justify-center p-4">
        <div className="glass-panel doomsday-border w-full max-w-md rounded-2xl p-8 shadow-doom-glow">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-doom-400">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Hackathon Website
          </Link>
          <div className="mt-4 flex items-center gap-3">
            <img src="/crest.png" alt="IT INFINITUM" className="h-11 w-11 object-contain" />
            <h1 className="font-display text-2xl font-extrabold text-doomsday-titanium">PARTICIPANT PORTAL</h1>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Log in with your generated Team ID, Leader Email, and Dashboard Passcode.
          </p>

          {loginError && (
            <div className="mt-4 rounded-xl border border-crimson-500/50 bg-crimson-950/50 p-3 text-xs text-crimson-200">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Team ID</label>
              <input
                required
                value={teamCode}
                onChange={(e) => setTeamCode(e.target.value)}
                placeholder="e.g., ITI27-4821"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Leader Email</label>
              <input
                required
                type="email"
                value={leaderEmail}
                onChange={(e) => setLeaderEmail(e.target.value)}
                placeholder="leader@college.edu"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Access Passcode</label>
              <input
                required
                type="password"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                placeholder="Passcode set during registration"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold-500"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-doom-600 via-emerald-500 to-gold-500 py-3 font-display text-xs font-extrabold tracking-widest text-black shadow-doom-glow"
            >
              ACCESS SQUAD DASHBOARD
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (loading || !dashboard) {
    return (
      <div className="min-h-screen bg-[#050507] flex items-center justify-center text-gold-400 font-display text-sm">
        LOADING SQUAD TELEMETRY...
      </div>
    );
  }

  const { team, event, settings, qrCodeBase64, payments, timeline, announcements, certificates } = dashboard;
  const isPaid = team.registrationStatus === 'CONFIRMED' || team.registrationStatus === 'CHECKED_IN';

  return (
    <div className="min-h-screen bg-[#030504] text-zinc-100 pb-16">
      <header className="border-b border-doom-500/20 bg-[#050907]/90 px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-xs text-zinc-400 hover:text-doom-400 inline-flex items-center gap-1">
              <ArrowLeft className="h-3.5 w-3.5" /> Public Site
            </Link>
            <img src="/crest.png" alt="Crest" className="h-9 w-9 object-contain" />
            <div>
              <div className="font-display text-lg font-extrabold text-white">{team.teamName}</div>
              <div className="text-xs text-doom-400 font-mono">
                {team.teamCode} • {event.name}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              clearSession('PARTICIPANT');
              setSession(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:border-crimson-500 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" /> Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-8 sm:px-8 space-y-6">
        {statusMsg && (
          <div className="rounded-xl border border-gold-500/40 bg-gold-500/10 px-4 py-3 text-sm text-gold-300">
            {statusMsg}
          </div>
        )}

        {/* Top Summary + QR Pass */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 glass-panel crimson-gold-border rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs uppercase tracking-widest text-zinc-400">Registration Status</div>
                <div className="mt-1 flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      isPaid
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    {team.registrationStatus}
                  </span>
                  <span className="text-xs text-zinc-400">Reg No: {team.registrationNumber}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {!isPaid && (
                  <button
                    onClick={handleRetryPayment}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-crimson-600 to-gold-600 px-4 py-2 text-xs font-bold text-white shadow-crimson-glow"
                  >
                    <CreditCard className="h-4 w-4" /> Complete Payment (₹{team.calculatedAmountInr})
                  </button>
                )}
                <button
                  onClick={() =>
                    downloadFile('/participant/confirmation/pdf', `${team.teamCode}-confirmation.pdf`, 'PARTICIPANT')
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/40 bg-gold-500/10 px-4 py-2 text-xs font-bold text-gold-300 hover:bg-gold-500/20"
                >
                  <FileText className="h-4 w-4" /> Confirmation PDF
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 rounded-xl border border-zinc-800 bg-zinc-950/75 p-4 text-sm">
              <div>
                <div className="text-xs text-zinc-400">Track</div>
                <div className="font-semibold text-white">{team.trackName}</div>
              </div>
              <div>
                <div className="text-xs text-zinc-400">Problem Statement</div>
                <div className="font-semibold text-white">
                  {team.problemStatementCode ? `${team.problemStatementCode}` : 'Open Innovation'}
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-400">Fee &amp; Size</div>
                <div className="font-semibold text-gold-400">
                  {team.currency} {team.calculatedAmountInr} ({team.teamSize} members)
                </div>
              </div>
            </div>

            {/* Members + Permitted Edit */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-gold-400">SQUAD MEMBERS</h3>
                {settings.allowParticipantEdits && (
                  <button
                    onClick={() => (editing ? handleSaveEdits() : setEditing(true))}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-gold-500"
                  >
                    {editing ? (
                      <>
                        <Save className="h-3.5 w-3.5 text-emerald-400" /> Save Changes
                      </>
                    ) : (
                      <>
                        <Edit3 className="h-3.5 w-3.5 text-gold-400" /> Edit Permitted Details
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {team.participants.map((p, idx) => (
                  <div key={p.id} className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{p.fullName}</span>
                      {p.isLeader && (
                        <span className="rounded bg-crimson-600/20 px-2 py-0.5 text-[10px] font-bold text-crimson-300">
                          LEADER
                        </span>
                      )}
                    </div>
                    <div className="text-zinc-400">
                      {p.email} • {p.mobile}
                    </div>
                    {editing ? (
                      <div className="grid gap-1.5 pt-1">
                        <input
                          value={editMembers[idx]?.fullName || ''}
                          onChange={(e) =>
                            setEditMembers((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, fullName: e.target.value } : m))
                            )
                          }
                          className="rounded border border-zinc-700 bg-black px-2 py-1 text-white"
                          placeholder="Full Name"
                        />
                        <input
                          value={editMembers[idx]?.college || ''}
                          onChange={(e) =>
                            setEditMembers((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, college: e.target.value } : m))
                            )
                          }
                          className="rounded border border-zinc-700 bg-black px-2 py-1 text-white"
                          placeholder="College"
                        />
                        <input
                          value={editMembers[idx]?.department || ''}
                          onChange={(e) =>
                            setEditMembers((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, department: e.target.value } : m))
                            )
                          }
                          className="rounded border border-zinc-700 bg-black px-2 py-1 text-white"
                          placeholder="Department"
                        />
                      </div>
                    ) : (
                      <div className="text-zinc-300">
                        {p.college} • {p.department} ({p.yearOfStudy})
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* QR Check-In Pass */}
          <div className="lg:col-span-4 glass-panel rounded-2xl p-6 flex flex-col items-center justify-center text-center">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-gold-400">
              <QrCode className="h-4 w-4" /> ON-CAMPUS CHECK-IN PASS
            </div>
            <div className="mt-4 rounded-2xl border-2 border-gold-500/40 bg-white p-3">
              <img src={qrCodeBase64} alt="Team Check-in QR" className="h-44 w-44" />
            </div>
            <div className="mt-3 font-display text-lg font-bold text-white">{team.teamCode}</div>
            <p className="mt-1 text-xs text-zinc-400">
              Present this QR code at GHRCE Nagpur check-in desk.
            </p>
            {team.participants.every((p) => p.checkedIn) && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" /> CHECKED IN ON CAMPUS
              </div>
            )}
          </div>
        </div>

        {/* Payments & Receipts + Certificates */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-gold-400" /> TRANSACTION HISTORY &amp; RECEIPTS
            </h3>
            {payments.length === 0 ? (
              <p className="text-xs text-zinc-400">No payment orders created yet.</p>
            ) : (
              <div className="space-y-3">
                {payments.map((pay) => (
                  <div
                    key={pay.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-white">{pay.receiptNumber}</div>
                      <div className="text-zinc-400">
                        Order: {pay.razorpayOrderId} • {pay.currency} {pay.amountInr}
                      </div>
                      <div
                        className={`mt-1 font-bold ${
                          pay.status === 'CAPTURED' ? 'text-emerald-400' : 'text-crimson-400'
                        }`}
                      >
                        {pay.status} {pay.failureReason ? `— ${pay.failureReason}` : ''}
                      </div>
                    </div>
                    {pay.status === 'CAPTURED' && (
                      <button
                        onClick={() =>
                          downloadFile(
                            `/participant/receipt/${pay.id}/pdf`,
                            `${pay.receiptNumber}.pdf`,
                            'PARTICIPANT'
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-gold-500/40 bg-gold-500/10 px-3 py-1.5 font-bold text-gold-300"
                      >
                        <Download className="h-3.5 w-3.5" /> Receipt PDF
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Certificates */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Award className="h-4 w-4 text-gold-400" /> PARTICIPATION CERTIFICATES
            </h3>
            {certificates.length === 0 ? (
              <p className="text-xs text-zinc-400">
                Certificates will appear here automatically once issued by the organizers.
              </p>
            ) : (
              <div className="space-y-3">
                {certificates.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">{c.participantName}</div>
                      <div className="font-mono text-zinc-400">{c.certificateCode}</div>
                    </div>
                    <button
                      onClick={() =>
                        downloadFile(
                          `/participant/certificate/${c.participantId}/pdf`,
                          `${c.certificateCode}.pdf`,
                          'PARTICIPANT'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-crimson-600 px-3 py-1.5 font-bold text-white"
                    >
                      <Download className="h-3.5 w-3.5" /> Certificate PDF
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Announcements & Schedule */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-crimson-400" /> LIVE ANNOUNCEMENTS
            </h3>
            {announcements.map((a) => (
              <div key={a.id} className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5 text-xs">
                <div className="font-bold text-gold-400">{a.title}</div>
                <p className="mt-1 text-zinc-300">{a.message}</p>
              </div>
            ))}
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-base font-bold text-white">EVENT SCHEDULE</h3>
            {timeline.map((t) => (
              <div key={t.id} className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5 text-xs">
                <div className="flex justify-between font-bold text-crimson-300">
                  <span>{t.phaseLabel}</span>
                  <span>{new Date(t.startsAt).toLocaleString()}</span>
                </div>
                <div className="mt-1 font-semibold text-white">{t.title}</div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {activeOrder && (
        <RazorpayCheckoutModal
          order={activeOrder}
          onSuccess={() => {
            setActiveOrder(null);
            setStatusMsg('Payment verified! Your registration is now CONFIRMED.');
            loadDashboard();
          }}
          onFailure={(msg) => {
            setActiveOrder(null);
            setStatusMsg('Payment failed: ' + msg);
            loadDashboard();
          }}
          onClose={() => setActiveOrder(null)}
        />
      )}
    </div>
  );
}
