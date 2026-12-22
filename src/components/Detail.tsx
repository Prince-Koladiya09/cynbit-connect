'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { STATUS, transitions } from '@/lib/constants';
import type { StatusKey } from '@/lib/constants';
import { api, download, ErrorBox, when } from './common';

const priorities = ['LOW', 'NORMAL', 'HIGH'] as const;

type Enquiry = {
  referenceId: string;
  category: string;
  name: string;
  email: string;
  audience: string;
  source: string;
  details: Record<string, unknown>;
  message: string;
  status: StatusKey;
  priority: (typeof priorities)[number];
  followUp: string | null;
  history: { id: string; status: StatusKey; createdAt: string; note: string }[];
  notes: { id: string; createdAt: string; body: string }[];
  messages: { id: string; sender: string; createdAt: string; body: string }[];
  appointment: { startsAt: string; status: string } | null;
  summary: string | null;
};

export default function Detail({ id }: { id: string }) {
  const path = 'admin/enquiries/' + id;
  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState<StatusKey>('NEW');
  const [priority, setPriority] = useState<Enquiry['priority']>('NORMAL');
  const [followUp, setFollowUp] = useState('');
  const [note, setNote] = useState('');
  const [internal, setInternal] = useState('');
  const [message, setMessage] = useState('');

  function showEnquiry(data: Enquiry) {
    setEnquiry(data);
    setStatus(data.status);
    setPriority(data.priority);
    const date = data.followUp ? new Date(data.followUp) : null;
    setFollowUp(date
      ? new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
      : '');
  }

  useEffect(() => {
    let active = true;
    api<Enquiry>(path).then(data => {
      if (active) showEnquiry(data);
    }).catch(err => {
      if (active) setError(err.message);
    });
    return () => { active = false; };
  }, [path]);

  async function run(save: () => Promise<void>) {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await save();
      showEnquiry(await api<Enquiry>(path));
      setNotice('Saved successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the enquiry.');
    } finally {
      setBusy(false);
    }
  }

  function saveEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      await api(path, {
        status,
        priority,
        note,
        followUp: followUp ? new Date(followUp).toISOString() : null,
      }, 'PATCH');
      setNote('');
    });
  }

  if (!enquiry) {
    return <>
      <a href="/admin">Back to overview</a>
      <ErrorBox error={error} />
      {!error && <p>Loading enquiry…</p>}
    </>;
  }

  const {
    referenceId, category, name, email, audience, source, details, history,
    notes, messages, appointment, summary,
  } = enquiry;
  const nextStatuses = transitions[enquiry.status];

  return (
    <div className="connect-detail">
      <a href="/admin">← Back to enquiries</a>
      <div className="connect-topline">
        <div>
          <span className="kicker">{referenceId}</span>
          <h1>{category}</h1>
        </div>
        <span className="status-pill">{STATUS[enquiry.status]}</span>
      </div>
      <ErrorBox error={error} />
      {notice && <div className="notice-box" role="status">{notice}</div>}

      <div className="connect-grid">
        <section className="connect-card" aria-labelledby="manage-enquiry">
          <h3 id="manage-enquiry">Manage enquiry</h3>
          <form onSubmit={saveEnquiry}>
            <div className="field">
              <label htmlFor="status">Status</label>
              <select id="status" value={status} disabled={busy || !nextStatuses.length}
                onChange={event => setStatus(event.target.value as StatusKey)}>
                {[enquiry.status, ...nextStatuses].map(option => (
                  <option key={option} value={option}>{STATUS[option]}</option>
                ))}
              </select>
              {!nextStatuses.length && <p className="small">Closed enquiries have no further status changes.</p>}
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="priority">Priority</label>
                <select id="priority" value={priority} disabled={busy}
                  onChange={event => setPriority(event.target.value as Enquiry['priority'])}>
                  {priorities.map(option => <option key={option}>{option}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="follow">Follow-up (local time)</label>
                <input id="follow" type="datetime-local" value={followUp} disabled={busy}
                  onChange={event => setFollowUp(event.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="note">Public update</label>
              <textarea id="note" maxLength={1000} value={note} disabled={busy}
                required={status === 'OVERVIEW_READY'}
                placeholder={status === 'OVERVIEW_READY' ? 'Required for Overview ready' : 'Visible to the visitor'}
                onChange={event => setNote(event.target.value)} />
            </div>
            <button className="connect-btn" disabled={busy}>Save changes</button>
          </form>

          <div className="connect-status-history">
            <h3>Status history</h3>
            <div className="timeline">
              {history.map(entry => (
                <div key={entry.id} className="line">
                  <strong>{STATUS[entry.status]}</strong>
                  <p className="small">{when(entry.createdAt)}</p>
                  <p>{entry.note}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="connect-card">
          <h3>Customer requirements</h3>
          <dl className="review">
            {Object.entries({ name, email, audience, source, ...details, message: enquiry.message })
              .filter(([, value]) => value)
              .map(([key, value]) => (
                <div key={key} style={{ display: 'contents' }}>
                  <dt>{key}</dt>
                  <dd>{String(value)}</dd>
                </div>
              ))}
          </dl>
          <div className="connect-actions">
            <button className="connect-btn secondary"
              onClick={() => download(referenceId + '.txt', category + '\n' + enquiry.message + '\n' + JSON.stringify(details, null, 2))}>
              Download summary
            </button>
            <button className="connect-btn secondary" onClick={() => window.print()}>Print / save PDF</button>
          </div>
        </section>

        <section className="connect-card">
          <h3>Internal notes</h3>
          {notes.map(entry => (
            <div key={entry.id} className="message">
              <div className="small">{when(entry.createdAt)}</div>
              {entry.body}
            </div>
          ))}
          <form onSubmit={event => {
            event.preventDefault();
            void run(async () => {
              await api(path + '/notes', { body: internal });
              setInternal('');
            });
          }}>
            <label htmlFor="internal">Private note</label>
            <textarea id="internal" value={internal} maxLength={2000}
              onChange={event => setInternal(event.target.value)} />
            <button className="connect-btn" disabled={busy || internal.trim().length < 2}>Add note</button>
          </form>
        </section>

        <section className="connect-card">
          <h3>Customer messages</h3>
          {messages.map(entry => (
            <div key={entry.id} className={entry.sender === 'Visitor' ? 'message visitor' : 'message'}>
              <strong>{entry.sender}</strong>
              <div className="small">{when(entry.createdAt)}</div>
              {entry.body}
            </div>
          ))}
          {enquiry.status !== 'CLOSED' && (
            <form onSubmit={event => {
              event.preventDefault();
              void run(async () => {
                await api(path + '/messages', { body: message });
                setMessage('');
              });
            }}>
              <label htmlFor="message">Reply or request information</label>
              <textarea id="message" value={message} maxLength={2000}
                onChange={event => setMessage(event.target.value)} />
              <button className="connect-btn" disabled={busy || message.trim().length < 2}>Send message</button>
            </form>
          )}
        </section>

        <section className="connect-card">
          <h3>Discovery call</h3>
          {appointment ? <>
            <p>{when(appointment.startsAt)} · {appointment.status}</p>
            {appointment.status !== 'CANCELLED' && <div className="connect-actions">
              <button className="connect-btn" disabled={busy} onClick={() => run(async () => {
                await api(path + '/appointment', { status: 'CONFIRMED' });
              })}>Confirm</button>
              <button className="connect-btn secondary" disabled={busy} onClick={() => run(async () => {
                await api(path + '/appointment', { status: 'CANCELLED' });
              })}>Cancel</button>
            </div>}
          </> : <p>No call requested yet.</p>}
          <h3 style={{ marginTop: 24 }}>Requirement summary</h3>
          {summary && <p className="prose-wrap">{summary}</p>}
          <div className="connect-actions">
            <button className="connect-btn secondary" disabled={busy} onClick={() => run(async () => {
              await api(path + '/summary', { useAI: false });
            })}>Generate local summary</button>
            <button className="connect-btn" disabled={busy} onClick={() => {
              if (confirm('Send enquiry text to the configured AI provider for summarization?')) {
                void run(async () => { await api(path + '/summary', { useAI: true }); });
              }
            }}>Generate AI summary</button>
          </div>
          <p className="small">AI requires a configured API key and consent to share the enquiry text. The original is retained.</p>
        </section>
      </div>
    </div>
  );
}
