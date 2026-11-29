import { Award, BookOpenCheck, ClipboardPen, Download, FileText } from 'lucide-react';
import { Alert, AsyncContent, Button, Card, EmptyState, PageHeader, StatusBadge } from '@/components';
import { CertificateRequirements } from '@/features/shared/CertificateRequirements';
import { LogbookStatus } from '@/features/shared/worksheets/LogbookViews';
import { useApiAction } from '@/hooks/useApiAction';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useFetch } from '@/hooks/useFetch';
import { download } from '@/services/api';
import { formatDate } from '@/utils/format';

/**
 * The student's documents as PDFs: the Professional Certificate of Course Completion of each course (its Download is
 * enabled once the course and the payment are both completed and every graded module is passed; until then the open
 * conditions are listed), the academic transcript (mark sheet) and the Clinical Supervision Log Book.
 */
export default function DocumentsPage() {
  useDocumentTitle('My Documents');
  const state = useFetch('/student/documents');
  const { run, busy } = useApiAction();
  const get = (key, path, query) => run(() => download(path, query), { key });

  return (
    <>
      <PageHeader
        title="My Documents"
        subtitle="Download your certificates, academic transcript and clinical supervision log book as PDF files."
      />
      <AsyncContent state={state}>
        {(d) => (
          <div className="stack">
            <Card title="Professional Certificate of Course Completion" icon={Award} flush>
              {d.certificates.length ? (
                <ul className="list">
                  {d.certificates.map((c) => (
                    <li key={c.courseId} className="list__item" style={{ alignItems: 'flex-start' }}>
                      <div className="list__main">
                        <div className="list__title" style={{ whiteSpace: 'normal' }}>
                          {c.courseTitle}
                        </div>
                        <div className="list__sub" style={{ whiteSpace: 'normal' }}>
                          {c.available
                            ? c.certificateNumber
                              ? `Certificate No. ${c.certificateNumber} · issued ${formatDate(c.issuedOn)}`
                              : `Completed ${formatDate(c.completedAt)} · your certificate is numbered and dated when you first download it`
                            : 'You can download your certificate once your course and your payment are both completed.'}
                        </div>
                        {!c.available && <CertificateRequirements certificate={c} feesLink="/student/fees" />}
                      </div>
                      <StatusBadge status={c.enrolmentStatus} />
                      <Button
                        size="sm"
                        icon={Download}
                        disabled={!c.available}
                        loading={busy === `cert-${c.courseId}`}
                        onClick={() => get(`cert-${c.courseId}`, `/student/courses/${c.courseId}/certificate`)}
                        aria-label={c.available ? undefined : `Download (not available yet) — ${c.reason}`}
                      >
                        Download
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState icon={Award} title="No courses yet" message="Your certificate appears here once you complete a course." />
              )}
            </Card>

            <Card title="Academic transcript" icon={FileText} subtitle="Your grades in every module (mark sheet), with the grade key.">
              {d.transcript.available ? (
                <div className="stack" style={{ gap: 12 }}>
                  {d.transcript.interim && (
                    <Alert tone="info">A course is still in progress, so the transcript is marked as interim until you complete it.</Alert>
                  )}
                  <div className="row row--wrap" style={{ gap: 8 }}>
                    <Button icon={Download} loading={busy === 'transcript'} onClick={() => get('transcript', '/student/transcript')}>
                      Full transcript
                    </Button>
                    {d.transcript.courses.length > 1 &&
                      d.transcript.courses.map((c) => (
                        <Button
                          key={c.courseId}
                          variant="secondary"
                          icon={Download}
                          loading={busy === `transcript-${c.courseId}`}
                          onClick={() => get(`transcript-${c.courseId}`, '/student/transcript', { courseId: c.courseId })}
                        >
                          {c.courseTitle}
                        </Button>
                      ))}
                    <Button variant="ghost" icon={BookOpenCheck} to="/student/results">
                      View my grades
                    </Button>
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={FileText}
                  title="No transcript yet"
                  message="Your transcript is available once you are enrolled in a course."
                />
              )}
            </Card>

            <Card
              title="Clinical Supervision Log Book"
              icon={ClipboardPen}
              subtitle="Your clinical scan logs, verifications and sign-offs."
              flush
            >
              {d.logbooks.length ? (
                <>
                  <ul className="list">
                    {d.logbooks.map((l) => (
                      <li key={l.worksheetId} className="list__item">
                        <div className="list__main">
                          <div className="list__title">{l.title}</div>
                          <div className="list__sub">
                            {l.courseTitle}
                            {l.reviewedAt ? ` · reviewed ${formatDate(l.reviewedAt)}` : ''}
                          </div>
                        </div>
                        <LogbookStatus status={l.status} />
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Download}
                          loading={busy === `logbook-${l.worksheetId}`}
                          onClick={() => get(`logbook-${l.worksheetId}`, '/student/logbook', { worksheetId: l.worksheetId })}
                          aria-label={`Download the log book of ${l.title}`}
                        />
                      </li>
                    ))}
                  </ul>
                  <div style={{ padding: '8px 22px 14px' }}>
                    <Button icon={Download} loading={busy === 'logbook'} onClick={() => get('logbook', '/student/logbook')}>
                      Complete log book
                    </Button>
                  </div>
                </>
              ) : (
                <EmptyState
                  icon={ClipboardPen}
                  title="No logbook yet"
                  message="Your log book is available once you start a practical worksheet."
                />
              )}
            </Card>
          </div>
        )}
      </AsyncContent>
    </>
  );
}
