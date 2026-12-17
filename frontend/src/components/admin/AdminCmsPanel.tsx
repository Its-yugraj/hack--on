import { useEffect, useState } from 'react';
import {
  CalendarClock,
  Check,
  Eye,
  GripVertical,
  History,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type {
  Announcement,
  CmsSection,
  EventSettings,
  EventSummary,
  Faq,
  Prize,
  ProblemStatement,
  PublicBootstrap,
  Sponsor,
  TimelineEvent,
  Track,
} from '../../types/api';
import { RichTextEditor } from './RichTextEditor';

interface Props {
  previewData: PublicBootstrap;
  onChanged: () => void;
  canEdit: boolean;
}

type CmsSubTab =
  | 'event'
  | 'settings'
  | 'sections'
  | 'tracks'
  | 'problems'
  | 'timeline'
  | 'prizes'
  | 'sponsors'
  | 'faqs'
  | 'announcements'
  | 'versions';

export function AdminCmsPanel({ previewData, onChanged, canEdit }: Props) {
  const { event, settings, orderedSections, tracks, problemStatements, timeline, prizes, sponsors, faqs, announcements } =
    previewData;

  const [subTab, setSubTab] = useState<CmsSubTab>('event');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Event Metadata Form
  const [evForm, setEvForm] = useState<EventSummary>(event);
  const [newEditionModal, setNewEditionModal] = useState(false);
  const [newEdition, setNewEdition] = useState({
    slug: 'it-infinitum-2028',
    editionYear: 2028,
    name: 'IT INFINITUM 2028',
    tagline: 'CODE BEYOND LIMITS. BUILD THE IMPOSSIBLE.',
    description: 'Next national edition of IT INFINITUM at GHRCE Nagpur.',
    eventStartAt: '2028-02-18T09:00:00',
    eventEndAt: '2028-02-19T21:00:00',
    countdownAt: '2028-02-18T09:00:00',
    venue: event.venue,
    location: event.location,
    totalPrizePool: '₹75,000',
    cloneFromDefault: true,
  });

  // Settings Form
  const [setForm, setSetForm] = useState<EventSettings>(settings);

  // Sections Editor
  const [selectedSectionKey, setSelectedSectionKey] = useState<string>(orderedSections[0]?.sectionKey || 'hero');
  const [secDraft, setSecDraft] = useState<Record<string, any>>({});
  const [secTitle, setSecTitle] = useState('');
  const [secEnabled, setSecEnabled] = useState(true);
  const [secOrder, setSecOrder] = useState(1);
  const [secScheduleAt, setSecScheduleAt] = useState('');

  // Versions
  const [versions, setVersions] = useState<any[]>([]);

  // Drag state for Timeline
  const [draggedTlId, setDraggedTlId] = useState<number | null>(null);
  const [tlItems, setTlItems] = useState<TimelineEvent[]>(timeline);

  // Quick Add Forms
  const [newTrack, setNewTrack] = useState({ name: '', slug: '', icon: 'Cpu', shortDescription: '', colorAccent: '#E11D48' });
  const [newPs, setNewPs] = useState({ trackId: tracks[0]?.id || 0, code: '', title: '', description: '', difficulty: 'INTERMEDIATE', deliverables: '' });
  const [newTl, setNewTl] = useState({ title: '', phaseLabel: 'PHASE', description: '', startsAt: '2027-02-19T12:00:00', location: 'GHRCE Nagpur' });
  const [newPrize, setNewPrize] = useState({ title: '', rankOrder: 1, amountDisplay: '₹5,000', amountValue: 5000, category: 'SPECIAL', description: '', perks: '' });
  const [newSponsor, setNewSponsor] = useState({ name: '', tier: 'GOLD', logoUrl: '', websiteUrl: '', benefits: '' });
  const [newFaq, setNewFaq] = useState({ question: '', answer: '', category: 'General' });
  const [newAnn, setNewAnn] = useState({ title: '', message: '', priority: 'INFO', targetAudience: 'ALL', scheduledPublishAt: '' });

  useEffect(() => {
    setEvForm(event);
    setSetForm(settings);
    setTlItems(timeline);
  }, [event, settings, timeline]);

  useEffect(() => {
    const found = orderedSections.find((s) => s.sectionKey === selectedSectionKey) || orderedSections[0];
    if (found) {
      setSelectedSectionKey(found.sectionKey);
      setSecTitle(found.title);
      setSecEnabled(found.isEnabled);
      setSecOrder(found.displayOrder);
      setSecDraft(found.draftContent || found.content || {});
      setSecScheduleAt(found.scheduledPublishAt ? found.scheduledPublishAt.slice(0, 16) : '');
    }
  }, [selectedSectionKey, orderedSections]);

  useEffect(() => {
    if (subTab === 'versions') {
      apiRequest<any[]>(`/admin/events/${event.id}/cms/versions`, { authType: 'ADMIN' })
        .then(setVersions)
        .catch(() => {});
    }
  }, [subTab, event.id]);

  const notify = (msg: string) => {
    setNotice(msg);
    setError('');
    onChanged();
  };

  const fail = (err: any) => {
    setError(err.message || 'Operation failed');
    setNotice('');
  };

  const confirmDelete = (label: string, action: () => Promise<void>) => {
    if (!window.confirm(`Confirm deletion of "${label}"? This immediately updates the platform.`)) return;
    action().catch(fail);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest(`/admin/events/${event.id}`, {
        method: 'PUT',
        authType: 'ADMIN',
        body: JSON.stringify({
          name: evForm.name,
          tagline: evForm.tagline,
          description: evForm.description,
          eventStartAt: evForm.eventStartAt,
          eventEndAt: evForm.eventEndAt,
          countdownAt: evForm.countdownAt,
          venue: evForm.venue,
          location: evForm.location,
          totalPrizePool: evForm.totalPrizePool,
          status: evForm.status,
          isDefault: evForm.isDefault,
        }),
      });
      notify('Event configuration published and synced to public website!');
    } catch (err) {
      fail(err);
    }
  };

  const handleCreateEdition = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/events', {
        method: 'POST',
        authType: 'ADMIN',
        body: JSON.stringify(newEdition),
      });
      setNewEditionModal(false);
      notify(`Created new edition "${newEdition.name}"! Switch editions at the top bar.`);
    } catch (err) {
      fail(err);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest(`/admin/events/${event.id}/settings`, {
        method: 'PUT',
        authType: 'ADMIN',
        body: JSON.stringify(setForm),
      });
      notify('Registration & platform settings updated and synced live!');
    } catch (err) {
      fail(err);
    }
  };

  const handleSaveSection = async (publishNow: boolean) => {
    try {
      await apiRequest(`/admin/events/${event.id}/cms/sections/${selectedSectionKey}`, {
        method: 'PUT',
        authType: 'ADMIN',
        body: JSON.stringify({
          title: secTitle,
          displayOrder: secOrder,
          isEnabled: secEnabled,
          draftContent: secDraft,
          publishNow,
          scheduledPublishAt: !publishNow && secScheduleAt ? secScheduleAt : null,
        }),
      });
      notify(
        publishNow
          ? `Published section "${secTitle}" — public site synchronized!`
          : secScheduleAt
          ? `Scheduled "${secTitle}" for ${secScheduleAt}`
          : `Saved draft for "${secTitle}" (use Preview to inspect).`
      );
    } catch (err) {
      fail(err);
    }
  };

  const handlePublishAll = async () => {
    try {
      await apiRequest(`/admin/events/${event.id}/cms/publish-all`, {
        method: 'POST',
        authType: 'ADMIN',
        body: JSON.stringify({ summary: 'Manual Publish All from Admin CMS' }),
      });
      notify('All draft CMS changes published & broadcasted to connected browsers!');
    } catch (err) {
      fail(err);
    }
  };

  const handleUploadSponsorLogo = async (file: File) => {
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('eventId', String(event.id));
      fd.append('category', 'SPONSOR_LOGO');
      const asset = await apiRequest<{ publicUrl: string }>('/admin/media/upload', {
        method: 'POST',
        authType: 'ADMIN',
        body: fd,
      });
      setNewSponsor((prev) => ({ ...prev, logoUrl: asset.publicUrl }));
      notify('Logo uploaded securely to media storage.');
    } catch (err) {
      fail(err);
    }
  };

  const handleTimelineDrop = async (targetId: number) => {
    if (draggedTlId === null || draggedTlId === targetId) return;
    const items = [...tlItems];
    const fromIdx = items.findIndex((i) => i.id === draggedTlId);
    const toIdx = items.findIndex((i) => i.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = items.splice(fromIdx, 1);
    items.splice(toIdx, 0, moved);
    setTlItems(items);
    setDraggedTlId(null);
    try {
      await apiRequest(`/admin/events/${event.id}/timeline/reorder`, {
        method: 'PUT',
        authType: 'ADMIN',
        body: JSON.stringify({ orderedIds: items.map((i) => i.id) }),
      });
      notify('Timeline order saved & synced to public schedule.');
    } catch (err) {
      fail(err);
    }
  };

  const tabs: { id: CmsSubTab; label: string }[] = [
    { id: 'event', label: 'Event & Editions' },
    { id: 'settings', label: 'Registration Config' },
    { id: 'sections', label: 'Sections & Rich Text' },
    { id: 'tracks', label: `Tracks (${tracks.length})` },
    { id: 'problems', label: `Problems (${problemStatements.length})` },
    { id: 'timeline', label: `Timeline (${tlItems.length})` },
    { id: 'prizes', label: `Prizes (${prizes.length})` },
    { id: 'sponsors', label: `Sponsors (${sponsors.length})` },
    { id: 'faqs', label: `FAQs (${faqs.length})` },
    { id: 'announcements', label: `Announcements (${announcements.length})` },
    { id: 'versions', label: 'Versions & Rollback' },
  ];

  return (
    <div className="space-y-6">
      {/* Top CMS Action Bar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-gold-400">
            Centralized Dynamic CMS • Version v{event.cmsVersion}
          </div>
          <div className="text-xs text-zinc-400">
            Changes published here automatically update the public website in real time.
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`/?event=${event.slug}&preview=true`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/40 bg-gold-500/10 px-4 py-2 text-xs font-bold text-gold-300 hover:bg-gold-500/20"
          >
            <Eye className="h-3.5 w-3.5" /> Preview Draft Site
          </a>
          {canEdit && (
            <button
              onClick={handlePublishAll}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-crimson-600 to-gold-600 px-4 py-2 text-xs font-bold text-white shadow-crimson-glow"
            >
              <Send className="h-3.5 w-3.5" /> Publish All &amp; Sync
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-xs font-medium text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-crimson-500/40 bg-crimson-950/40 px-4 py-3 text-xs font-medium text-crimson-300">
          {error}
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              subTab === t.id
                ? 'bg-crimson-600 text-white shadow-crimson-glow'
                : 'border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. EVENT & EDITIONS */}
      {subTab === 'event' && (
        <div className="glass-panel rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-white">Event &amp; Countdown Configuration</h3>
            {canEdit && (
              <button
                onClick={() => setNewEditionModal(!newEditionModal)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/40 bg-gold-500/10 px-3.5 py-2 text-xs font-bold text-gold-300"
              >
                <Plus className="h-3.5 w-3.5" /> Launch New Edition (2028+)
              </button>
            )}
          </div>

          {newEditionModal && (
            <form onSubmit={handleCreateEdition} className="rounded-xl border border-gold-500/40 bg-zinc-950 p-4 space-y-3">
              <div className="text-xs font-bold text-gold-400">CREATE NEW HACKATHON EDITION</div>
              <div className="grid gap-3 sm:grid-cols-3">
                <input required placeholder="Slug (it-infinitum-2028)" value={newEdition.slug} onChange={(e) => setNewEdition({ ...newEdition, slug: e.target.value })} className="rounded-lg border border-zinc-800 bg-black px-3 py-2 text-xs text-white" />
                <input required type="number" placeholder="Year" value={newEdition.editionYear} onChange={(e) => setNewEdition({ ...newEdition, editionYear: Number(e.target.value) })} className="rounded-lg border border-zinc-800 bg-black px-3 py-2 text-xs text-white" />
                <input required placeholder="Name" value={newEdition.name} onChange={(e) => setNewEdition({ ...newEdition, name: e.target.value })} className="rounded-lg border border-zinc-800 bg-black px-3 py-2 text-xs text-white" />
              </div>
              <button type="submit" className="rounded-lg bg-crimson-600 px-4 py-2 text-xs font-bold text-white">
                Create Edition (Clone CMS Structure)
              </button>
            </form>
          )}

          <form onSubmit={handleSaveEvent} className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs text-zinc-400">Event Name</label>
              <input value={evForm.name} onChange={(e) => setEvForm({ ...evForm, name: e.target.value })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Tagline</label>
              <input value={evForm.tagline} onChange={(e) => setEvForm({ ...evForm, tagline: e.target.value })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Total Prize Pool Display (e.g. ₹50,000 or ₹1,00,000)</label>
              <input value={evForm.totalPrizePool} onChange={(e) => setEvForm({ ...evForm, totalPrizePool: e.target.value })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-gold-400 font-bold" />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Countdown Target Date &amp; Time</label>
              <input type="datetime-local" value={evForm.countdownAt?.slice(0, 16)} onChange={(e) => setEvForm({ ...evForm, countdownAt: e.target.value + ':00' })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Event Start</label>
              <input type="datetime-local" value={evForm.eventStartAt?.slice(0, 16)} onChange={(e) => setEvForm({ ...evForm, eventStartAt: e.target.value + ':00' })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Event End</label>
              <input type="datetime-local" value={evForm.eventEndAt?.slice(0, 16)} onChange={(e) => setEvForm({ ...evForm, eventEndAt: e.target.value + ':00' })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Venue</label>
              <input value={evForm.venue} onChange={(e) => setEvForm({ ...evForm, venue: e.target.value })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Location</label>
              <input value={evForm.location} onChange={(e) => setEvForm({ ...evForm, location: e.target.value })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs text-zinc-400">Event Description</label>
              <textarea rows={3} value={evForm.description} onChange={(e) => setEvForm({ ...evForm, description: e.target.value })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
            </div>
            {canEdit && (
              <div className="md:col-span-2 flex justify-end">
                <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-crimson-600 px-5 py-2.5 text-xs font-bold text-white">
                  <Save className="h-4 w-4" /> Save &amp; Publish Event Info
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      {/* 2. REGISTRATION CONFIG */}
      {subTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="glass-panel rounded-2xl p-6 grid gap-4 md:grid-cols-3">
          <div>
            <label className="text-xs text-zinc-400">Fee Per Participant (INR)</label>
            <input type="number" value={setForm.feePerParticipant} onChange={(e) => setSetForm({ ...setForm, feePerParticipant: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Min Team Size</label>
            <input type="number" value={setForm.minTeamSize} onChange={(e) => setSetForm({ ...setForm, minTeamSize: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Max Team Size</label>
            <input type="number" value={setForm.maxTeamSize} onChange={(e) => setSetForm({ ...setForm, maxTeamSize: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Max Teams Capacity</label>
            <input type="number" value={setForm.maxTeamsCapacity} onChange={(e) => setSetForm({ ...setForm, maxTeamsCapacity: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Team ID Prefix</label>
            <input value={setForm.teamIdPrefix} onChange={(e) => setSetForm({ ...setForm, teamIdPrefix: e.target.value })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Registration Deadline</label>
            <input type="datetime-local" value={setForm.registrationEndAt?.slice(0, 16) || ''} onChange={(e) => setSetForm({ ...setForm, registrationEndAt: e.target.value ? e.target.value + ':00' : undefined })} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
          </div>

          <div className="md:col-span-3 grid gap-3 sm:grid-cols-3 pt-2 text-xs">
            {[
              ['registrationOpen', 'Registration Open'],
              ['requireProblemStatement', 'Require Problem Statement'],
              ['allowParticipantEdits', 'Allow Participant Edits'],
              ['leaderboardEnabled', 'Show Live Leaderboard'],
              ['certificatesEnabled', 'Certificates Enabled'],
              ['razorpayTestMode', 'Razorpay Test Mode'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean((setForm as any)[key])}
                  onChange={(e) => setSetForm({ ...setForm, [key]: e.target.checked })}
                />
                <span className="font-semibold text-zinc-200">{label}</span>
              </label>
            ))}
          </div>

          {canEdit && (
            <div className="md:col-span-3 flex justify-end">
              <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-crimson-600 px-5 py-2.5 text-xs font-bold text-white">
                <Save className="h-4 w-4" /> Save &amp; Sync Settings
              </button>
            </div>
          )}
        </form>
      )}

      {/* 3. SECTIONS & RICH TEXT */}
      {subTab === 'sections' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 glass-panel rounded-2xl p-4 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-gold-400 px-2 pb-1">
              Website Sections
            </div>
            {orderedSections.map((sec) => (
              <button
                key={sec.sectionKey}
                onClick={() => setSelectedSectionKey(sec.sectionKey)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                  selectedSectionKey === sec.sectionKey
                    ? 'bg-crimson-600 text-white'
                    : 'bg-zinc-950/70 text-zinc-300 hover:bg-zinc-900'
                }`}
              >
                <span>{sec.title}</span>
                <span className={`text-[10px] ${sec.isEnabled ? 'text-emerald-300' : 'text-zinc-500'}`}>
                  {sec.isEnabled ? sec.workflowStatus : 'DISABLED'}
                </span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-base font-bold text-white">
                Editing Section: {selectedSectionKey}
              </h3>
              <label className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                <input type="checkbox" checked={secEnabled} onChange={(e) => setSecEnabled(e.target.checked)} />
                Visible on Public Website
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs text-zinc-400">Section Title</label>
                <input value={secTitle} onChange={(e) => setSecTitle(e.target.value)} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="text-xs text-zinc-400">Scheduled Publish (Optional)</label>
                <input type="datetime-local" value={secScheduleAt} onChange={(e) => setSecScheduleAt(e.target.value)} className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white" />
              </div>
            </div>

            {/* Dynamic field editors */}
            {Object.entries(secDraft).map(([fieldKey, fieldVal]) => {
              if (fieldKey.toLowerCase().includes('html')) {
                return (
                  <div key={fieldKey} className="space-y-1">
                    <label className="text-xs font-semibold uppercase text-gold-400">{fieldKey}</label>
                    <RichTextEditor
                      value={String(fieldVal || '')}
                      onChange={(html) => setSecDraft((prev) => ({ ...prev, [fieldKey]: html }))}
                    />
                  </div>
                );
              }
              if (typeof fieldVal === 'string') {
                return (
                  <div key={fieldKey}>
                    <label className="text-xs font-semibold text-zinc-400">{fieldKey}</label>
                    <input
                      value={fieldVal}
                      onChange={(e) => setSecDraft((prev) => ({ ...prev, [fieldKey]: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                    />
                  </div>
                );
              }
              return (
                <div key={fieldKey}>
                  <label className="text-xs font-semibold text-zinc-400">{fieldKey} (JSON array/object)</label>
                  <textarea
                    rows={4}
                    defaultValue={JSON.stringify(fieldVal, null, 2)}
                    onBlur={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value);
                        setSecDraft((prev) => ({ ...prev, [fieldKey]: parsed }));
                      } catch {
                        // ignore invalid JSON until fixed
                      }
                    }}
                    className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-200"
                  />
                </div>
              );
            })}

            {canEdit && (
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleSaveSection(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-200 hover:border-gold-500"
                >
                  {secScheduleAt ? <CalendarClock className="h-3.5 w-3.5 text-gold-400" /> : <Save className="h-3.5 w-3.5" />}
                  {secScheduleAt ? 'Schedule Draft' : 'Save as Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveSection(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-crimson-600 px-5 py-2 text-xs font-bold text-white"
                >
                  <Check className="h-3.5 w-3.5" /> Publish Section Live
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. TRACKS */}
      {subTab === 'tracks' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          {canEdit && (
            <div className="grid gap-3 sm:grid-cols-4 border-b border-zinc-800 pb-5">
              <input placeholder="Track Name (e.g. FinTech)" value={newTrack.name} onChange={(e) => setNewTrack({ ...newTrack, name: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <input placeholder="Icon (Brain/Cpu/ShieldAlert/Bot)" value={newTrack.icon} onChange={(e) => setNewTrack({ ...newTrack, icon: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <input placeholder="Short Description" value={newTrack.shortDescription} onChange={(e) => setNewTrack({ ...newTrack, shortDescription: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <button
                onClick={async () => {
                  try {
                    await apiRequest(`/admin/events/${event.id}/tracks`, {
                      method: 'POST',
                      authType: 'ADMIN',
                      body: JSON.stringify({ ...newTrack, displayOrder: tracks.length + 1, isPublished: true }),
                    });
                    setNewTrack({ name: '', slug: '', icon: 'Cpu', shortDescription: '', colorAccent: '#E11D48' });
                    notify('Track added & published!');
                  } catch (e) { fail(e); }
                }}
                className="rounded-xl bg-crimson-600 px-4 py-2 text-xs font-bold text-white"
              >
                + Add Track
              </button>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {tracks.map((t: Track) => (
              <div key={t.id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
                <div>
                  <div className="font-bold text-white text-sm">{t.name}</div>
                  <div className="text-xs text-zinc-400">{t.shortDescription}</div>
                </div>
                {canEdit && (
                  <button
                    onClick={() => confirmDelete(t.name, async () => {
                      await apiRequest(`/admin/events/${event.id}/tracks/${t.id}`, { method: 'DELETE', authType: 'ADMIN' });
                      notify('Track removed.');
                    })}
                    className="text-zinc-500 hover:text-crimson-400 p-1.5"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. PROBLEM STATEMENTS */}
      {subTab === 'problems' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          {canEdit && (
            <div className="grid gap-3 sm:grid-cols-3 border-b border-zinc-800 pb-5">
              <select value={newPs.trackId} onChange={(e) => setNewPs({ ...newPs, trackId: Number(e.target.value) })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white">
                {tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <input placeholder="Code (ITI-AI-02)" value={newPs.code} onChange={(e) => setNewPs({ ...newPs, code: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <input placeholder="Problem Title" value={newPs.title} onChange={(e) => setNewPs({ ...newPs, title: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <input placeholder="Description" value={newPs.description} onChange={(e) => setNewPs({ ...newPs, description: e.target.value })} className="sm:col-span-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <button
                onClick={async () => {
                  try {
                    await apiRequest(`/admin/events/${event.id}/problems`, {
                      method: 'POST',
                      authType: 'ADMIN',
                      body: JSON.stringify({ ...newPs, isPublished: true, displayOrder: problemStatements.length + 1 }),
                    });
                    setNewPs({ ...newPs, code: '', title: '', description: '' });
                    notify('Problem statement published!');
                  } catch (e) { fail(e); }
                }}
                className="rounded-xl bg-crimson-600 px-4 py-2 text-xs font-bold text-white"
              >
                + Publish Problem Statement
              </button>
            </div>
          )}
          <div className="space-y-2.5">
            {problemStatements.map((ps: ProblemStatement) => (
              <div key={ps.id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-xs">
                <div>
                  <span className="font-mono font-bold text-crimson-400 mr-2">{ps.code}</span>
                  <span className="font-bold text-white">{ps.title}</span>
                  <span className="ml-2 text-gold-400">({ps.trackName})</span>
                  <p className="mt-1 text-zinc-400">{ps.description}</p>
                </div>
                {canEdit && (
                  <button
                    onClick={() => confirmDelete(ps.code, async () => {
                      await apiRequest(`/admin/events/${event.id}/problems/${ps.id}`, { method: 'DELETE', authType: 'ADMIN' });
                      notify('Problem statement deleted.');
                    })}
                    className="text-zinc-500 hover:text-crimson-400 p-1.5"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. DRAG-AND-DROP TIMELINE EDITOR */}
      {subTab === 'timeline' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          {canEdit && (
            <div className="grid gap-3 sm:grid-cols-3 border-b border-zinc-800 pb-5">
              <input placeholder="Title" value={newTl.title} onChange={(e) => setNewTl({ ...newTl, title: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <input placeholder="Phase Label (ROUND 2)" value={newTl.phaseLabel} onChange={(e) => setNewTl({ ...newTl, phaseLabel: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <input type="datetime-local" value={newTl.startsAt.slice(0, 16)} onChange={(e) => setNewTl({ ...newTl, startsAt: e.target.value + ':00' })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <input placeholder="Description" value={newTl.description} onChange={(e) => setNewTl({ ...newTl, description: e.target.value })} className="sm:col-span-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <button
                onClick={async () => {
                  try {
                    await apiRequest(`/admin/events/${event.id}/timeline`, {
                      method: 'POST',
                      authType: 'ADMIN',
                      body: JSON.stringify({ ...newTl, displayOrder: tlItems.length + 1, isPublished: true }),
                    });
                    setNewTl({ ...newTl, title: '', description: '' });
                    notify('Timeline round added & synced!');
                  } catch (e) { fail(e); }
                }}
                className="rounded-xl bg-crimson-600 px-4 py-2 text-xs font-bold text-white"
              >
                + Add Round
              </button>
            </div>
          )}

          <p className="text-xs text-zinc-400">Drag and drop rows below to reorder the live public schedule.</p>
          <div className="space-y-2.5">
            {tlItems.map((item) => (
              <div
                key={item.id}
                draggable={canEdit}
                onDragStart={() => setDraggedTlId(item.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleTimelineDrop(item.id)}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-xs cursor-grab"
              >
                <div className="flex items-center gap-3">
                  <GripVertical className="h-4 w-4 text-zinc-500" />
                  <div>
                    <div className="font-bold text-gold-400">{item.phaseLabel} — {item.title}</div>
                    <div className="text-zinc-400">{new Date(item.startsAt).toLocaleString()} • {item.description}</div>
                  </div>
                </div>
                {canEdit && (
                  <button
                    onClick={() => confirmDelete(item.title, async () => {
                      await apiRequest(`/admin/events/${event.id}/timeline/${item.id}`, { method: 'DELETE', authType: 'ADMIN' });
                      notify('Timeline item deleted.');
                    })}
                    className="text-zinc-500 hover:text-crimson-400 p-1.5"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. PRIZES */}
      {subTab === 'prizes' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          {canEdit && (
            <div className="grid gap-3 sm:grid-cols-4 border-b border-zinc-800 pb-5">
              <input placeholder="Prize Title" value={newPrize.title} onChange={(e) => setNewPrize({ ...newPrize, title: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <input placeholder="Amount Display (₹15,000)" value={newPrize.amountDisplay} onChange={(e) => setNewPrize({ ...newPrize, amountDisplay: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <select value={newPrize.category} onChange={(e) => setNewPrize({ ...newPrize, category: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white">
                <option value="MAIN">MAIN</option>
                <option value="SPECIAL">SPECIAL</option>
              </select>
              <button
                onClick={async () => {
                  try {
                    await apiRequest(`/admin/events/${event.id}/prizes`, {
                      method: 'POST',
                      authType: 'ADMIN',
                      body: JSON.stringify({ ...newPrize, isPublished: true }),
                    });
                    setNewPrize({ ...newPrize, title: '', description: '' });
                    notify('Prize added & synced!');
                  } catch (e) { fail(e); }
                }}
                className="rounded-xl bg-crimson-600 px-4 py-2 text-xs font-bold text-white"
              >
                + Add Prize
              </button>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {prizes.map((pr: Prize) => (
              <div key={pr.id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-xs">
                <div>
                  <div className="font-bold text-white">{pr.title}</div>
                  <div className="text-gold-400 font-bold">{pr.amountDisplay} ({pr.category})</div>
                </div>
                {canEdit && (
                  <button
                    onClick={() => confirmDelete(pr.title, async () => {
                      await apiRequest(`/admin/events/${event.id}/prizes/${pr.id}`, { method: 'DELETE', authType: 'ADMIN' });
                      notify('Prize deleted.');
                    })}
                    className="text-zinc-500 hover:text-crimson-400 p-1.5"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. SPONSORS + LOGO UPLOAD */}
      {subTab === 'sponsors' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          {canEdit && (
            <div className="grid gap-3 sm:grid-cols-3 border-b border-zinc-800 pb-5">
              <input placeholder="Sponsor Name" value={newSponsor.name} onChange={(e) => setNewSponsor({ ...newSponsor, name: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <select value={newSponsor.tier} onChange={(e) => setNewSponsor({ ...newSponsor, tier: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white">
                <option>TITLE</option>
                <option>PLATINUM</option>
                <option>GOLD</option>
                <option>SILVER</option>
                <option>PARTNER</option>
              </select>
              <label className="flex items-center justify-center gap-2 rounded-xl border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-xs font-bold text-gold-300 cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                <span>{newSponsor.logoUrl ? 'Logo Uploaded ✓' : 'Upload Logo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleUploadSponsorLogo(e.target.files[0])}
                />
              </label>
              <input placeholder="Website URL" value={newSponsor.websiteUrl} onChange={(e) => setNewSponsor({ ...newSponsor, websiteUrl: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <input placeholder="Benefits" value={newSponsor.benefits} onChange={(e) => setNewSponsor({ ...newSponsor, benefits: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <button
                onClick={async () => {
                  try {
                    await apiRequest(`/admin/events/${event.id}/sponsors`, {
                      method: 'POST',
                      authType: 'ADMIN',
                      body: JSON.stringify({ ...newSponsor, displayOrder: sponsors.length + 1, isPublished: true }),
                    });
                    setNewSponsor({ name: '', tier: 'GOLD', logoUrl: '', websiteUrl: '', benefits: '' });
                    notify('Sponsor published & synced!');
                  } catch (e) { fail(e); }
                }}
                className="rounded-xl bg-crimson-600 px-4 py-2 text-xs font-bold text-white"
              >
                + Publish Sponsor
              </button>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {sponsors.map((sp: Sponsor) => (
              <div key={sp.id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-xs">
                <div>
                  <div className="font-bold text-white">{sp.name}</div>
                  <div className="text-crimson-400">{sp.tier} • {sp.benefits}</div>
                </div>
                {canEdit && (
                  <button
                    onClick={() => confirmDelete(sp.name, async () => {
                      await apiRequest(`/admin/events/${event.id}/sponsors/${sp.id}`, { method: 'DELETE', authType: 'ADMIN' });
                      notify('Sponsor deleted.');
                    })}
                    className="text-zinc-500 hover:text-crimson-400 p-1.5"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. FAQS */}
      {subTab === 'faqs' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          {canEdit && (
            <div className="grid gap-3 sm:grid-cols-3 border-b border-zinc-800 pb-5">
              <input placeholder="Question" value={newFaq.question} onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <input placeholder="Answer" value={newFaq.answer} onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <button
                onClick={async () => {
                  try {
                    await apiRequest(`/admin/events/${event.id}/faqs`, {
                      method: 'POST',
                      authType: 'ADMIN',
                      body: JSON.stringify({ ...newFaq, displayOrder: faqs.length + 1, isPublished: true }),
                    });
                    setNewFaq({ question: '', answer: '', category: 'General' });
                    notify('FAQ published!');
                  } catch (e) { fail(e); }
                }}
                className="rounded-xl bg-crimson-600 px-4 py-2 text-xs font-bold text-white"
              >
                + Add FAQ
              </button>
            </div>
          )}
          <div className="space-y-2.5">
            {faqs.map((f: Faq) => (
              <div key={f.id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-xs">
                <div>
                  <div className="font-bold text-white">{f.question}</div>
                  <div className="text-zinc-400 mt-0.5">{f.answer}</div>
                </div>
                {canEdit && (
                  <button
                    onClick={() => confirmDelete(f.question, async () => {
                      await apiRequest(`/admin/events/${event.id}/faqs/${f.id}`, { method: 'DELETE', authType: 'ADMIN' });
                      notify('FAQ deleted.');
                    })}
                    className="text-zinc-500 hover:text-crimson-400 p-1.5"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 10. ANNOUNCEMENTS */}
      {subTab === 'announcements' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          {canEdit && (
            <div className="grid gap-3 sm:grid-cols-3 border-b border-zinc-800 pb-5">
              <input placeholder="Announcement Title" value={newAnn.title} onChange={(e) => setNewAnn({ ...newAnn, title: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <select value={newAnn.priority} onChange={(e) => setNewAnn({ ...newAnn, priority: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white">
                <option>INFO</option>
                <option>URGENT</option>
                <option>SUCCESS</option>
              </select>
              <input type="datetime-local" value={newAnn.scheduledPublishAt} onChange={(e) => setNewAnn({ ...newAnn, scheduledPublishAt: e.target.value })} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <input placeholder="Broadcast Message" value={newAnn.message} onChange={(e) => setNewAnn({ ...newAnn, message: e.target.value })} className="sm:col-span-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white" />
              <button
                onClick={async () => {
                  try {
                    await apiRequest(`/admin/events/${event.id}/announcements`, {
                      method: 'POST',
                      authType: 'ADMIN',
                      body: JSON.stringify({
                        ...newAnn,
                        scheduledPublishAt: newAnn.scheduledPublishAt ? newAnn.scheduledPublishAt + ':00' : null,
                        isPublished: !newAnn.scheduledPublishAt,
                      }),
                    });
                    setNewAnn({ title: '', message: '', priority: 'INFO', targetAudience: 'ALL', scheduledPublishAt: '' });
                    notify('Announcement saved & synced!');
                  } catch (e) { fail(e); }
                }}
                className="rounded-xl bg-crimson-600 px-4 py-2 text-xs font-bold text-white"
              >
                + Broadcast Announcement
              </button>
            </div>
          )}
          <div className="space-y-2.5">
            {announcements.map((a: Announcement) => (
              <div key={a.id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-xs">
                <div>
                  <div className="font-bold text-gold-400">[{a.priority}] {a.title}</div>
                  <div className="text-zinc-300 mt-0.5">{a.message}</div>
                </div>
                {canEdit && (
                  <button
                    onClick={() => confirmDelete(a.title, async () => {
                      await apiRequest(`/admin/events/${event.id}/announcements/${a.id}`, { method: 'DELETE', authType: 'ADMIN' });
                      notify('Announcement deleted.');
                    })}
                    className="text-zinc-500 hover:text-crimson-400 p-1.5"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 11. VERSION HISTORY & ROLLBACK */}
      {subTab === 'versions' && (
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <History className="h-4 w-4 text-gold-400" /> CMS Content Version History &amp; Rollback
          </div>
          <div className="space-y-2.5">
            {versions.map((v) => (
              <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-xs">
                <div>
                  <div className="font-display font-bold text-gold-400">Version v{v.versionNumber}</div>
                  <div className="text-zinc-200">{v.changeSummary}</div>
                  <div className="text-zinc-500">By {v.createdBy} • {new Date(v.createdAt).toLocaleString()}</div>
                </div>
                {canEdit && (
                  <button
                    onClick={() => {
                      if (!window.confirm(`Roll back live website to CMS Version v${v.versionNumber}?`)) return;
                      apiRequest(`/admin/events/${event.id}/cms/rollback/${v.versionNumber}`, {
                        method: 'POST',
                        authType: 'ADMIN',
                      })
                        .then(() => notify(`Rolled back to v${v.versionNumber} and synced live!`))
                        .catch(fail);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/10 px-3 py-1.5 font-bold text-gold-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Rollback to v{v.versionNumber}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
