import { Award, Download } from 'lucide-react';
import { AsyncContent, Button, Card, DataTable, EmptyState, PageHeader, StatusBadge } from '@/components';
import { gradeText, RESULT_LABEL, resultTone } from '@/features/shared/results/results';
import { useApiAction } from '@/hooks/useApiAction';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useFetch } from '@/hooks/useFetch';
import { download } from '@/services/api';
import { formatDate } from '@/utils/format';

/** The student's grades (mark sheet): per course, each module's latest attempt, with the grade key. */
export default function ResultsPage() {
  useDocumentTitle('My Grades');
  const state = useFetch('/student/results');
  const { run, busy } = useApiAction();

  return (
    <>
      <PageHeader
        title="My Grades"
        subtitle="Your grade in each module, as recorded by your professors. A module may be retaken after a fail; the latest attempt counts."
        actions={
          <Button icon={Download} loading={busy === 'all'} onClick={() => run(() => download('/student/transcript'), { key: 'all' })}>
            Download transcript
          </Button>
        }
      />
      <AsyncContent state={state}>
        {({ grades, courses }) => (
          <div className="stack">
            {courses.length === 0 && (
              <Card>
                <EmptyState icon={Award} title="No courses yet" message="Your grades appear here once you are enrolled in a course." />
              </Card>
            )}
            {courses.map((c) => (
              <Card
                key={c.courseId}
                title={c.courseTitle}
                subtitle={`${c.courseCode} · ${c.summary.graded} of ${c.summary.modules} modules graded · ${c.summary.passed} passed${c.summary.failed ? ` · ${c.summary.failed} failed` : ''}`}
                action={
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Download}
                    loading={busy === c.courseId}
                    onClick={() => run(() => download('/student/transcript', { courseId: c.courseId }), { key: c.courseId })}
                  >
                    Transcript
                  </Button>
                }
                flush
              >
                <DataTable
                  compact
                  rows={c.modules}
                  caption={`Grades — ${c.courseTitle}`}
                  columns={[
                    { key: 'number', header: 'No.', render: (m) => <span className="num">{m.number}</span> },
                    { key: 'title', header: 'Module', render: (m) => <strong style={{ color: 'var(--ink)' }}>{m.title}</strong> },
                    { key: 'attempt', header: 'Attempt', align: 'right', render: (m) => <span className="num">{m.attemptNo ?? '—'}</span> },
                    {
                      key: 'grade',
                      header: 'Grade',
                      render: (m) => (m.grade ? gradeText(m.grade, grades) : <span className="muted">Not graded yet</span>),
                    },
                    {
                      key: 'result',
                      header: 'Result',
                      render: (m) =>
                        m.result ? <StatusBadge status={m.result} label={RESULT_LABEL[m.result]} tone={resultTone(m.result)} /> : '—',
                    },
                    {
                      key: 'recorded',
                      header: 'Recorded',
                      render: (m) => <span className="nowrap">{m.recordedAt ? formatDate(m.recordedAt) : '—'}</span>,
                    },
                  ]}
                  empty={<EmptyState icon={Award} title="No modules yet" />}
                />
              </Card>
            ))}
            {courses.length > 0 && (
              <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
                Grade key: {grades.map((g) => `${g.grade} ${g.label}`).join(' · ')}. Grades A–D are a pass, E–F a fail.
              </p>
            )}
          </div>
        )}
      </AsyncContent>
    </>
  );
}
