import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserPlus,
  Trash2,
  Shield,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Lock,
  Loader2,
} from 'lucide-react';
import { apiRequest, saveSession } from '../lib/api';
import type {
  AuthSession,
  PaymentRecord,
  PublicBootstrap,
  TeamRegistration,
} from '../types/api';
import { RazorpayCheckoutModal, type OrderInfo } from './RazorpayCheckoutModal';

interface MemberForm {
  fullName: string;
  email: string;
  mobile: string;
  college: string;
  department: string;
  yearOfStudy: string;
}

const emptyMember = (): MemberForm => ({
  fullName: '',
  email: '',
  mobile: '',
  college: '',
  department: '',
  yearOfStudy: '3rd Year',
});

declare global {
  interface Window {
    Razorpay?: any;
  }
}

export function RegistrationPortal({
  bootstrap,
  onRegistered,
}: {
  bootstrap: PublicBootstrap;
  onRegistered: () => void;
}) {
  const { event, settings, tracks, problemStatements, confirmedTeamsCount } = bootstrap;
  const minSize = settings.minTeamSize || 1;
  const maxSize = settings.maxTeamSize || 4;

  const [teamName, setTeamName] = useState('');
  const [trackId, setTrackId] = useState<number>(tracks[0]?.id || 0);
  const [problemStatementId, setProblemStatementId] = useState<number | ''>('');
  const [accessCode, setAccessCode] = useState('');
  const [members, setMembers] = useState<MemberForm[]>(() =>
    Array.from({ length: minSize }, () => emptyMember())
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdTeam, setCreatedTeam] = useState<TeamRegistration | null>(null);
  const [activeOrder, setActiveOrder] = useState<OrderInfo | null>(null);
  const [confirmedPayment, setConfirmedPayment] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    if (tracks.length > 0 && !tracks.some((t) => t.id === trackId)) {
      setTrackId(tracks[0].id);
    }
  }, [tracks, trackId]);

  const filteredProblems = problemStatements.filter(
    (p) => !trackId || p.trackId === trackId || p.trackId === null
  );

  useEffect(() => {
    if (filteredProblems.length > 0 && !filteredProblems.some((p) => p.id === problemStatementId)) {
      setProblemStatementId(filteredProblems[0].id);
    }
  }, [trackId, problemStatements]);

  const totalFeeInr = members.length * settings.feePerParticipant;
  const capacityPct = Math.min(100, Math.round((confirmedTeamsCount / Math.max(1, settings.maxTeamsCapacity)) * 100));

  const addMember = () => {
    if (members.length < maxSize) {
      setMembers([...members, emptyMember()]);
    }
  };

  const removeMember = (idx: number) => {
    if (members.length > minSize && idx > 0) {
      setMembers(members.filter((_, i) => i !== idx));
    }
  };

  const updateMember = (idx: number, field: keyof MemberForm, value: string) => {
    setMembers((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m)));
  };

  const startPayment = async (team: TeamRegistration, rawAccessCode: string) => {
    const order = await apiRequest<OrderInfo>('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({ teamId: team.teamId }),
    });

    // Auto-authenticate participant session for seamless dashboard transition
    try {
      const session = await apiRequest<AuthSession>('/auth/participant/login', {
        method: 'POST',
        body: JSON.stringify({
          teamCode: team.teamCode,
          leaderEmail: team.participants[0]?.email,
          accessCode: rawAccessCode,
        }),
      });
      saveSession(session);
    } catch {
      // user can still log in manually
    }

    if (!order.mockMode && window.Razorpay) {
      const rzp = new window.Razorpay({
        key: order.razorpayKeyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: event.name,
        description: `Team Registration (${team.teamCode})`,
        order_id: order.razorpayOrderId,
        prefill: {
          name: order.leaderName,
          email: order.leaderEmail,
          contact: order.leaderMobile,
        },
        theme: { color: '#DC143C' },
        handler: async (resp: any) => {
          try {
            const verified = await apiRequest<PaymentRecord>('/payments/verify', {
              method: 'POST',
              body: JSON.stringify({
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              }),
            });
            setConfirmedPayment(verified);
            onRegistered();
          } catch (e: any) {
            setError(e.message || 'Signature verification failed');
          }
        },
      });
      rzp.on('payment.failed', async (resp: any) => {
        await apiRequest('/payments/failure', {
          method: 'POST',
          body: JSON.stringify({
            razorpayOrderId: order.razorpayOrderId,
            reason: resp?.error?.description || 'Payment failed',
          }),
        });
        setError(resp?.error?.description || 'Payment failed at Razorpay gateway.');
      });
      rzp.open();
    } else {
      setActiveOrder(order);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const team = await apiRequest<TeamRegistration>('/registrations', {
        method: 'POST',
        body: JSON.stringify({
          eventSlug: event.slug,
          teamName,
          trackId,
          problemStatementId: problemStatementId === '' ? null : problemStatementId,
          accessCode,
          members: members.map((m, i) => ({ ...m, isLeader: i === 0 })),
        }),
      });
      setCreatedTeam(team);
      await startPayment(team, accessCode);
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedPayment && createdTeam) {
    return (
      <div className="glass-panel crimson-gold-border rounded-2xl p-8 text-center shadow-gold-glow">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h3 className="font-display text-2xl font-bold text-white">SQUAD CONFIRMED IN THE MULTIVERSE</h3>
        <p className="mt-2 text-sm text-zinc-300">
          Payment verified &amp; official slot locked for <strong className="text-gold-400">{createdTeam.teamName}</strong>.
        </p>
        <div className="mx-auto mt-6 grid max-w-lg grid-cols-2 gap-4 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-left text-sm">
          <div>
            <div className="text-xs text-zinc-400">TEAM ID</div>
            <div className="font-display text-lg font-bold text-gold-400">{createdTeam.teamCode}</div>
          </div>
          <div>
            <div className="text-xs text-zinc-400">RECEIPT NO.</div>
            <div className="font-mono text-sm font-semibold text-white">{confirmedPayment.receiptNumber}</div>
          </div>
          <div>
            <div className="text-xs text-zinc-400">PAID AMOUNT</div>
            <div className="font-semibold text-emerald-400">
              {confirmedPayment.currency} {confirmedPayment.amountInr}.00
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-400">STATUS</div>
            <div className="font-semibold text-emerald-400">PAID &amp; CONFIRMED</div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-crimson-600 to-gold-600 px-6 py-3 text-sm font-bold text-white shadow-crimson-glow transition hover:brightness-110"
          >
            Open Participant Dashboard &amp; Download Pass PDF
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Live Capacity Progress */}
      <div className="glass-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-zinc-200">
            Confirmed Squad Capacity: {confirmedTeamsCount} / {settings.maxTeamsCapacity} Teams
          </span>
          <span className="font-display text-xs font-bold tracking-wider text-gold-400">
            ₹{settings.feePerParticipant} PER PARTICIPANT • {minSize}–{maxSize} MEMBERS
          </span>
        </div>
        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-zinc-900">
          <div
            className="h-full rounded-full bg-gradient-to-r from-doom-600 via-emerald-400 to-gold-400 transition-all duration-500"
            style={{ width: `${capacityPct}%` }}
          />
        </div>
      </div>

      {!settings.registrationOpen ? (
        <div className="glass-panel rounded-2xl border border-crimson-600/40 p-10 text-center">
          <Lock className="mx-auto mb-3 h-10 w-10 text-crimson-500" />
          <h3 className="font-display text-xl font-bold text-white">REGISTRATIONS ARE CURRENTLY CLOSED</h3>
          <p className="mt-2 text-sm text-zinc-400">
            Organizers have paused or closed new squad registrations for {event.name}. Existing teams can still access the Participant Dashboard.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="glass-panel crimson-gold-border rounded-2xl p-6 sm:p-8 space-y-6">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-crimson-500/50 bg-crimson-950/50 p-4 text-sm text-crimson-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-crimson-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Squad Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Squad / Team Name *
              </label>
              <input
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g., Quantum Sentinels"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/90 px-4 py-2.5 text-sm text-white outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Dashboard Access Passcode * (min 4 chars)
              </label>
              <input
                required
                minLength={4}
                type="password"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                placeholder="Create a team dashboard passcode"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/90 px-4 py-2.5 text-sm text-white outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Hackathon Track *
              </label>
              <select
                value={trackId}
                onChange={(e) => setTrackId(Number(e.target.value))}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/90 px-4 py-2.5 text-sm text-white outline-none focus:border-gold-500"
              >
                {tracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Problem Statement {settings.requireProblemStatement ? '*' : '(Optional)'}
              </label>
              <select
                required={settings.requireProblemStatement}
                value={problemStatementId}
                onChange={(e) => setProblemStatementId(e.target.value ? Number(e.target.value) : '')}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/90 px-4 py-2.5 text-sm text-white outline-none focus:border-gold-500"
              >
                {!settings.requireProblemStatement && <option value="">Open Innovation / Decide Later</option>}
                {filteredProblems.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dynamic Members */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-sm font-bold tracking-wider text-gold-400">
                  SQUAD ROSTER ({members.length} / {maxSize} PARTICIPANTS)
                </h4>
                <p className="text-xs text-zinc-400">Team Leader counts as Participant #1.</p>
              </div>
              {members.length < maxSize && (
                <button
                  type="button"
                  onClick={addMember}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/40 bg-gold-500/10 px-3.5 py-2 text-xs font-bold text-gold-300 transition hover:bg-gold-500/20"
                >
                  <UserPlus className="h-4 w-4" />
                  Add Member (+₹{settings.feePerParticipant})
                </button>
              )}
            </div>

            {members.map((m, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-zinc-800/90 bg-zinc-950/75 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-crimson-400">
                    <Shield className="h-3.5 w-3.5" />
                    {idx === 0 ? 'Participant #1 (Team Leader)' : `Participant #${idx + 1}`}
                  </span>
                  {idx > 0 && members.length > minSize && (
                    <button
                      type="button"
                      onClick={() => removeMember(idx)}
                      className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-crimson-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <input
                    required
                    placeholder="Full Name *"
                    value={m.fullName}
                    onChange={(e) => updateMember(idx, 'fullName', e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-black/70 px-3 py-2 text-sm text-white outline-none focus:border-gold-500"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email Address *"
                    value={m.email}
                    onChange={(e) => updateMember(idx, 'email', e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-black/70 px-3 py-2 text-sm text-white outline-none focus:border-gold-500"
                  />
                  <input
                    required
                    pattern="[0-9]{10}"
                    title="Enter 10-digit mobile number"
                    placeholder="10-Digit Mobile *"
                    value={m.mobile}
                    onChange={(e) => updateMember(idx, 'mobile', e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-black/70 px-3 py-2 text-sm text-white outline-none focus:border-gold-500"
                  />
                  <input
                    required
                    placeholder="College / University *"
                    value={m.college}
                    onChange={(e) => updateMember(idx, 'college', e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-black/70 px-3 py-2 text-sm text-white outline-none focus:border-gold-500"
                  />
                  <input
                    required
                    placeholder="Department (e.g., IT / CSE) *"
                    value={m.department}
                    onChange={(e) => updateMember(idx, 'department', e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-black/70 px-3 py-2 text-sm text-white outline-none focus:border-gold-500"
                  />
                  <select
                    value={m.yearOfStudy}
                    onChange={(e) => updateMember(idx, 'yearOfStudy', e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-black/70 px-3 py-2 text-sm text-white outline-none focus:border-gold-500"
                  >
                    <option>1st Year</option>
                    <option>2nd Year</option>
                    <option>3rd Year</option>
                    <option>4th Year</option>
                    <option>Postgraduate</option>
                  </select>
                </div>
              </div>
            ))}
          </div>

          {/* Fee Summary & Submit */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-gold-500/30 bg-gradient-to-r from-crimson-950/35 to-zinc-950 p-5">
            <div>
              <div className="text-xs uppercase tracking-wider text-zinc-400">
                Dynamic Server-Verified Fee ({members.length} × ₹{settings.feePerParticipant})
              </div>
              <div className="font-display text-2xl font-extrabold text-metallic-gold">
                {settings.currency} {totalFeeInr}.00
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-doom-600 via-emerald-500 to-gold-500 px-7 py-3.5 font-display text-sm font-extrabold tracking-wider text-black shadow-doom-glow transition hover:brightness-110 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> INITIATING...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> REGISTER &amp; PAY ₹{totalFeeInr}
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {activeOrder && (
        <RazorpayCheckoutModal
          order={activeOrder}
          onSuccess={(pay) => {
            setActiveOrder(null);
            setConfirmedPayment(pay);
            onRegistered();
          }}
          onFailure={(msg) => {
            setActiveOrder(null);
            setError(msg + ' You can retry payment anytime from your Participant Dashboard.');
          }}
          onClose={() => setActiveOrder(null)}
        />
      )}
    </div>
  );
}
