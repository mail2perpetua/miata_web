import { useState } from 'react';
import { FileCheck, FileText, Mail, Phone, RefreshCw, Send, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert, Button, InfoList, Modal, PageLoader, SelectField, StatusBadge, TextArea, TextField } from '@/components';
import { useApiAction } from '@/hooks/useApiAction';
import { useFetch } from '@/hooks/useFetch';
import { api } from '@/services/api';
import { formatDate, formatDateTime } from '@/utils/format';
import { ENQUIRY_STATUSES } from './enquiryStatuses';
import { OFFER_TYPES, OFFER_TYPE_KEYS } from './offerLetter';
import { OfferStatusBadge } from './OfferLetterModal';

export function EnquiryDetailModal({ enquiryId, onClose, onChange, onOfferLetter, onAddStudent }) {
  const state = useFetch(`/admin/enquiries/${enquiryId}`);
  const { run, busy } = useApiAction();
  const [note, setNote] = useState('');

  const apply = (promise, success, then) =>
    run(() => promise, {
      success,
      onDone: (res) => {
        state.setData(res.data);
        onChange();
        then?.(res.data);
      },
    });

  const e = state.data;
  return (
    <Modal open title={e ? `Enquiry from ${e.name}` : 'Enquiry'} onClose={onClose} size="lg">
      {!e ? (
        <PageLoader />
      ) : (
        <div className="stack" style={{ gap: 18 }}>
          <div className="row row--wrap">
            <StatusBadge status={e.status} />
            <StatusBadge status={e.emailStatus} />
            <span className="muted">
              Received {formatDateTime(e.createdAt)} via {e.source === 'website' ? 'website form' : 'admin entry'}
            </span>
          </div>
          {e.emailStatus === 'failed' && (
            <Alert tone="error">
              The notification email could not be sent: {e.emailError}
              <div style={{ marginTop: 8 }}>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={RefreshCw}
                  loading={busy === 'retry'}
                  onClick={() =>
                    run(() => api.post(`/admin/enquiries/${e.id}/notify`), {
                      success: 'Notification retried',
                      key: 'retry',
                      onDone: (res) => state.setData(res.data),
                    })
                  }
                >
                  Retry email
                </Button>
              </div>
            </Alert>
          )}
          {e.emailStatus === 'skipped' && e.source === 'website' && (
            <Alert tone="info">No notification email was sent: {e.emailError || 'email is not configured'}.</Alert>
          )}

          {onOfferLetter && (
            <div className="stack" style={{ gap: 10 }}>
              {OFFER_TYPE_KEYS.map((type) => (
                <OfferLetterCallout key={type} type={type} offer={e.offerLetters?.[type]} onOpen={() => onOfferLetter(e.id, type)} />
              ))}
            </div>
          )}

          <InfoList
            items={[
              [
                'Email',
                <a key="e" href={`mailto:${e.email}`}>
                  <Mail size={14} style={{ display: 'inline', verticalAlign: -2 }} /> {e.email}
                </a>,
              ],
              [
                'Phone',
                e.phone ? (
                  <a key="p" href={`tel:${e.phone}`}>
                    <Phone size={14} style={{ display: 'inline', verticalAlign: -2 }} /> {e.phone}
                  </a>
                ) : null,
              ],
              ['Subject', e.subject],
              ['Course interest', e.courseInterest],
            ]}
          />
          <div>
            <div className="field__label" style={{ marginBottom: 6 }}>
              Message
            </div>
            <p className="instructions" style={{ background: 'var(--surface-2)', padding: 12, borderRadius: 10 }}>
              {e.message}
            </p>
          </div>

          <div className="form-grid">
            <SelectField
              label="Status"
              value={e.status}
              options={ENQUIRY_STATUSES}
              // Converting an enquiry goes straight on to "Add student"; the button below reopens it if it is closed.
              onChange={(ev) =>
                apply(api.patch(`/admin/enquiries/${e.id}`, { status: ev.target.value }), 'Status updated', (saved) => {
                  if (saved.status === 'converted' && !saved.student) onAddStudent(saved);
                })
              }
            />
            <TextField
              label="Follow-up date"
              type="date"
              value={e.followUpOn ?? ''}
              onChange={(ev) =>
                apply(api.patch(`/admin/enquiries/${e.id}`, { followUpOn: ev.target.value || null }), 'Follow-up date saved')
              }
              hint={e.followUpOn ? `Follow up on ${formatDate(e.followUpOn)}` : 'Optional reminder date'}
            />
          </div>

          {e.student ? (
            <Alert tone="success">
              Student record: <Link to={`/admin/students/${e.student.id}`}>{e.student.fullName}</Link> ({e.student.studentCode})
            </Alert>
          ) : (
            e.status === 'converted' && (
              <div className="form-actions">
                <Button icon={UserPlus} onClick={() => onAddStudent(e)}>
                  Add Student
                </Button>
              </div>
            )
          )}

          <div>
            <div className="field__label" style={{ marginBottom: 8 }}>
              Follow-up notes
            </div>
            <form
              className="stack"
              style={{ gap: 8 }}
              onSubmit={(ev) => {
                ev.preventDefault();
                if (!note.trim()) return;
                apply(api.post(`/admin/enquiries/${e.id}/notes`, { note: note.trim() }), 'Note added').then(() => setNote(''));
              }}
            >
              <TextArea
                label="Add a note"
                value={note}
                onChange={(ev) => setNote(ev.target.value)}
                rows={2}
                placeholder="e.g. Called the student, sent the brochure"
              />
              <div className="form-actions">
                <Button type="submit" size="sm" icon={Send} disabled={!note.trim()}>
                  Add note
                </Button>
              </div>
            </form>
            <ul className="list" style={{ marginTop: 8 }}>
              {e.notes.map((n) => (
                <li key={n.id} className="list__item" style={{ paddingLeft: 0, paddingRight: 0 }}>
                  <div className="list__main">
                    <div className="list__title" style={{ whiteSpace: 'pre-wrap', fontWeight: 500 }}>
                      {n.note}
                    </div>
                    <div className="list__sub">
                      {n.authorName ?? 'System'} · {formatDateTime(n.createdAt)}
                    </div>
                  </div>
                </li>
              ))}
              {e.notes.length === 0 && (
                <li className="muted" style={{ padding: '8px 0' }}>
                  No notes yet.
                </li>
              )}
            </ul>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** One of the enquiry's offer letters: its status and the way into preparing, previewing or sending it. */
function OfferLetterCallout({ type, offer, onOpen }) {
  const { title, contents } = OFFER_TYPES[type];
  const status = offer?.status ?? 'pending';
  let text = `${contents}. Prepare it from this enquiry, preview the PDF and e-mail it to the student.`;
  if (offer?.status === 'sent') text = `${offer.referenceNumber} · e-mailed ${formatDateTime(offer.sentAt)} to ${offer.sentTo}`;
  else if (offer) {
    const failed = offer.emailStatus === 'failed' || offer.emailStatus === 'skipped';
    text = `${offer.referenceNumber} · dated ${formatDate(offer.letterDate)} · ${failed ? 'the last e-mail attempt failed' : 'not sent yet'}`;
  }
  const Icon = type === 'unconditional' ? FileCheck : FileText;
  return (
    <div className="offer-callout">
      <span className="offer-callout__icon" aria-hidden="true">
        <Icon />
      </span>
      <div className="offer-callout__body">
        <div className="offer-callout__title">
          {title} <OfferStatusBadge status={status} />
        </div>
        <div className="offer-callout__text">{text}</div>
      </div>
      <Button
        size="sm"
        variant={status === 'sent' ? 'secondary' : 'primary'}
        icon={status === 'pending' ? FileText : Send}
        onClick={onOpen}
        aria-label={`${status === 'pending' ? 'Prepare' : status === 'sent' ? 'View' : 'Preview and send'} the ${title.toLowerCase()}`}
      >
        {status === 'pending' ? 'Prepare letter' : status === 'sent' ? 'View letter' : 'Preview & send'}
      </Button>
    </div>
  );
}
