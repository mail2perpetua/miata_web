import { useState } from 'react';
import { Award, CircleCheck, Download, FileText, Pencil } from 'lucide-react';
import { Button, Card, EmptyState, Spinner, StatusBadge } from '@/components';
import { CertificateRequirements } from '@/features/shared/CertificateRequirements';
import { useApiAction } from '@/hooks/useApiAction';
import { useFetch } from '@/hooks/useFetch';
import { download } from '@/services/api';
import { formatDate } from '@/utils/format';
import { CertificateDetailsModal } from './CertificateDetailsModal';
import { CompleteCourseModal } from './EnrolmentModals';
import { TranscriptDetailsModal } from './TranscriptDetailsModal';

/**
 * A student's documents for admins: each course's certificate with the conditions the student must meet to download it
 * (course and payment completed; admins may download it while fees are owed), its details (number, name, course title,
 * dates) editable for this student, the transcript (mark sheet) — its printed name, course titles and grades editable —
 * and the clinical log book.
 */
export function StudentDocumentsCard({ student, onChange }) {
  const state = useFetch(`/admin/students/${student.id}/documents`);
  const { run, busy } = useApiAction();
  const [editing, setEditing] = useState(null);
  const [editingTranscript, setEditingTranscript] = useState(false);
  const [completing, setCompleting] = useState(null);
  // The page's enrolment (with its joining day) for the completion dialog's date check.
  const enrolmentOf = (c) => student.enrolments?.find((e) => e.enrolmentId === c.enrolmentId) ?? c;
  const get = (key, path, query) => run(() => download(path, query), { key });
  const d = state.data;

  return (
    <Card title="Documents & grades" icon={Award} subtitle="Certificates, transcript (mark sheet) and clinical log book as PDF files.">
      {!d ? (
        <Spinner />
      ) : (
        <div className="stack" style={{ gap: 14 }}>
          {d.certificates.length ? (
            <ul className="list" style={{ margin: 0 }}>
              {d.certificates.map((c) => (
                <li key={c.courseId} className="list__item" style={{ paddingLeft: 0, paddingRight: 0, alignItems: 'flex-start' }}>
                  <div className="list__main">
                    <div className="list__title" style={{ whiteSpace: 'normal' }}>
                      Certificate — {c.courseTitle}
                    </div>
                    <div className="list__sub" style={{ whiteSpace: 'normal' }}>
                      {c.certificateNumber
                        ? `No. ${c.certificateNumber} · issued ${formatDate(c.issuedOn)}`
                        : c.available
                          ? 'Not issued yet: numbered and dated on the first download'
                          : 'The student can download it once the course and the payment are both completed.'}
                      {c.enrolmentStatus === 'completed' && !c.available && c.feeBalance > 0 && ' Admins can still download it.'}
                    </div>
                    {!c.available && <CertificateRequirements certificate={c} />}
                    {c.enrolmentStatus === 'active' && (
                      <Button variant="secondary" size="sm" icon={CircleCheck} onClick={() => setCompleting(c)} style={{ marginTop: 10 }}>
                        Mark course as completed
                      </Button>
                    )}
                  </div>
                  <StatusBadge status={c.enrolmentStatus} />
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Pencil}
                    onClick={() => setEditing(c)}
                    tooltip="Edit certificate details"
                    aria-label={`Edit the certificate details for ${c.courseTitle}`}
                  />
                  {c.enrolmentStatus === 'completed' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Download}
                      loading={busy === `cert-${c.courseId}`}
                      onClick={() => get(`cert-${c.courseId}`, `/admin/students/${student.id}/certificates/${c.courseId}`)}
                      tooltip="Download certificate"
                      aria-label={`Download the certificate for ${c.courseTitle}`}
                    />
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={FileText} title="No enrolments" message="Documents are available once the student is enrolled." />
          )}
          <div className="row row--wrap" style={{ gap: 8 }}>
            <Button
              variant="secondary"
              size="sm"
              icon={Download}
              disabled={!d.transcript.available}
              loading={busy === 'transcript'}
              onClick={() => get('transcript', `/admin/students/${student.id}/transcript`)}
            >
              Transcript{d.transcript.interim ? ' (interim)' : ''}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={Pencil}
              disabled={!d.transcript.available}
              onClick={() => setEditingTranscript(true)}
            >
              Edit transcript
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={Download}
              disabled={!d.logbooks.length}
              loading={busy === 'logbook'}
              onClick={() => get('logbook', `/admin/students/${student.id}/logbook`)}
            >
              Clinical log book ({d.logbooks.length})
            </Button>
          </div>
        </div>
      )}
      {editing && (
        <CertificateDetailsModal student={student} certificate={editing} onClose={() => setEditing(null)} onSaved={state.reload} />
      )}
      {editingTranscript && <TranscriptDetailsModal student={student} onClose={() => setEditingTranscript(false)} onSaved={state.reload} />}
      {completing && (
        <CompleteCourseModal
          enrolment={enrolmentOf(completing)}
          studentName={student.fullName}
          onClose={() => setCompleting(null)}
          onSaved={() => (onChange ? onChange() : state.reload())}
        />
      )}
    </Card>
  );
}
