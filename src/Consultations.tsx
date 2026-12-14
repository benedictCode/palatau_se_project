import { useState, type FormEvent } from 'react';
import { ArrowRight, Clock3, ExternalLink, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { decisionForm, type Activity, type Appointment, type Decision } from '../shared/contracts.js';
import { api, message, useResource } from './api.js';
import { usePortal } from './App.js';
import { Badge, CardHead, ClockLine, DateTile, Dialog, Empty, ErrorNotice, Loading, ModeLabel, PageHead, formatDate, shortDate } from './ui.js';

const terminalStatuses = ['Completed', 'Rejected', 'Cancelled'];
const filters = { all: 'All requests', pending: 'Pending', upcoming: 'Upcoming', history: 'History' } as const;
type Filter = keyof typeof filters;

export function Consultations() {
  const { profile, appointments } = usePortal();
  const student = profile.role === 'Student';
  const [query, setQuery] = useState('');
  const [params, update] = useSearchParams();
  const preference = params.get('view') ?? '';
  const view: Filter = Object.hasOwn(filters, preference) ? preference as Filter : 'all';
  const id = Number(params.get('appointment'));
  const selected = appointments.data?.find((item) => item.id === id);
  const now = new Date().toISOString();
  const groups = {
    all: appointments.data ?? [],
    pending: appointments.data?.filter((item) => item.status === 'Pending') ?? [],
    upcoming: appointments.data?.filter((item) => item.status === 'Approved' && item.startsAt > now) ?? [],
    history: appointments.data?.filter((item) => terminalStatuses.includes(item.status) || item.endsAt <= now) ?? [],
  };
  const rows = (view === 'history' ? [...groups.history].reverse() : groups[view])
    .filter((item) => `${item.topic} ${student ? item.lecturer : item.student} ${item.status} ${item.mode}`.toLowerCase().includes(query.trim().toLowerCase()));
  const setParam = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    update(next, { replace: true });
  };

  return <>
    <PageHead title={student ? 'My consultations' : 'Consultation requests'} description={student
      ? 'Track your requests, view confirmed details and revisit past consultations.'
      : 'Review incoming requests, confirmed appointments and consultation history.'}
      action={student ? <Link className="button primary" to="/find">Find a slot <ArrowRight size={16} /></Link> : undefined} />
    <section className="card consultation-list">
      <CardHead title={student ? 'Your requests' : 'Student requests'}
        action={<label className="search-input"><Search size={16} /><input aria-label="Search consultations" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search consultations" /></label>} />
      <div className="tabs" aria-label="Filter requests">
        {Object.entries(filters).map(([key, label]) => <button type="button" key={key} aria-pressed={view === key} onClick={() => setParam('view', key)}>
          {label} <span>{groups[key as Filter].length}</span></button>)}
      </div>
      <ErrorNotice error={appointments.error} retry={appointments.refresh} />
      {appointments.loading && !appointments.data && <Loading />}
      {appointments.data && !rows.length && <Empty title="No consultations in this view" detail={query ? 'Try a different search term.' : 'Requests will appear here as their status changes.'} />}
      {rows.map((item) => <article className="slot-row consultation-row" key={item.id}>
        <DateTile date={item.startsAt} /><div><h3>{item.topic}</h3><p>{student ? item.lecturer : item.student}</p>
          <span className="preview-meta"><ClockLine start={item.startsAt} end={item.endsAt} /><ModeLabel mode={item.mode} /></span></div>
        <div className="slot-actions"><Badge status={item.status} /><button className="button secondary" onClick={() => setParam('appointment', String(item.id))}>View details</button></div>
      </article>)}
    </section>
    {id > 0 && appointments.data && !selected && !appointments.loading && <ErrorNotice error="This consultation is unavailable." />}
    {selected && <ConsultationDialog key={selected.id} item={selected} onClose={() => setParam('appointment')} />}
  </>;
}

function ConsultationDialog({ item, onClose }: { item: Appointment; onClose: () => void }) {
  const { profile, appointments, inbox, announce } = usePortal();
  const student = profile.role === 'Student';
  const timeline = useResource<Activity[]>(`/appointments/${item.id}/activity`);
  const [action, setAction] = useState<Decision['status'] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const now = new Date().toISOString();
  const canCancel = student && ['Pending', 'Approved'].includes(item.status) && item.startsAt > now;
  const canReview = !student && item.status === 'Pending';
  const canComplete = !student && item.status === 'Approved' && item.endsAt <= now;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = decisionForm.safeParse(action === 'Rejected' ? { status: action, reason: form.get('reason') } : { status: action });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setBusy(true);
    setError('');
    try {
      await api(`/appointments/${item.id}/status`, 'PATCH', parsed.data);
      appointments.refresh(); timeline.refresh(); inbox.refresh();
      announce(`Consultation ${parsed.data.status.toLowerCase()}.`);
      onClose();
    } catch (problem) { setError(message(problem)); appointments.refresh(); timeline.refresh(); }
    finally { setBusy(false); }
  }

  const labels = { Approved: 'Approve request', Rejected: 'Reject request', Cancelled: 'Cancel request', Completed: 'Mark completed' };
  return <Dialog title={item.topic} detail={`${student ? item.lecturer : item.student} · ${shortDate(item.startsAt)}`} onClose={onClose} busy={busy}>
    <div className="detail-top"><Badge status={item.status} /><ModeLabel mode={item.mode} /><ClockLine start={item.startsAt} end={item.endsAt} /></div>
    <dl className="details detail-modal">
      {!student && <div><dt>Student ID</dt><dd>{item.studentCode}</dd></div>}
      <div><dt>Preparation notes</dt><dd>{item.notes || 'No notes provided.'}</dd></div>
      {item.location && <div><dt>Consultation venue</dt><dd>{item.location}</dd></div>}
      {item.meetingLink && <div><dt>Meeting URL</dt><dd><a className="text-link" href={item.meetingLink} target="_blank" rel="noreferrer">Open meeting link <ExternalLink size={14} /></a></dd></div>}
      {student && item.status === 'Pending' && <div><dt>Session details</dt><dd>The venue or meeting link will appear after approval.</dd></div>}
      {item.reason && <div><dt>Rejection reason</dt><dd>{item.reason}</dd></div>}
    </dl>
    <section className="timeline"><h3><Clock3 size={17} /> Activity timeline</h3>
      <ErrorNotice error={timeline.error} retry={timeline.refresh} />
      {timeline.loading && !timeline.data && <Loading />}
      <ol>{timeline.data?.map((entry) => <li key={entry.id}>
        <strong>{entry.previousStatus ? `${entry.previousStatus} → ${entry.status}` : 'Request submitted'}</strong>
        <small>{entry.actor} · {formatDate(entry.at, { dateStyle: 'medium', timeStyle: 'short' })}</small></li>)}</ol>
    </section>
    {!action && <div className="dialog-actions">
      {canCancel && <button className="button danger-outline" onClick={() => setAction('Cancelled')}>Cancel request</button>}
      {canReview && <><button className="button danger-outline" onClick={() => setAction('Rejected')}>Reject request</button>
        {item.startsAt > now && <button className="button primary" onClick={() => setAction('Approved')}>Approve request</button>}</>}
      {canComplete && <button className="button primary" onClick={() => setAction('Completed')}>Mark completed</button>}
    </div>}
    {action && <form className="form-stack action-confirm" onSubmit={submit}>
      {action === 'Rejected' ? <label>Rejection reason<textarea name="reason" required minLength={3} maxLength={500} rows={3} /></label>
        : <p>{action === 'Cancelled' ? 'Cancel this consultation and release the slot?' : action === 'Approved' ? 'Approve this request and share the session details with the student?' : 'Mark this consultation as completed?'}</p>}
      <ErrorNotice error={error} />
      <div className="dialog-actions"><button className="button secondary" type="button" onClick={() => { setAction(null); setError(''); }} disabled={busy}>Go back</button>
        <button className={`button ${['Rejected', 'Cancelled'].includes(action) ? 'danger' : 'primary'}`} disabled={busy}>{busy ? 'Saving…' : `Confirm ${labels[action].toLowerCase()}`}</button></div>
    </form>}
  </Dialog>;
}
