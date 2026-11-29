import { useState } from 'react';
import { Award, CircleCheck, CircleX, PenLine, RotateCcw, Users } from 'lucide-react';
import { useParams } from 'react-router-dom';
import {
  AsyncContent,
  Button,
  Card,
  DataTable,
  EmptyState,
  FilterSelect,
  FormModal,
  PageHeader,
  PersonCell,
  SearchInput,
  Spinner,
  StatCard,
  StatusBadge,
  useToast,
} from '@/components';
import { useFetch } from '@/hooks/useFetch';
import { useListQuery } from '@/hooks/useListQuery';
import { api } from '@/services/api';
import { formatDate } from '@/utils/format';
import { gradeText, RESULT_LABEL, resultTone } from './results';

/** Every attempt of the student in the module, newest first. */
function AttemptHistory({ base, moduleId, studentId, grades }) {
  const state = useFetch(`${base}/modules/${moduleId}/results/${studentId}`);
  if (!state.data) return <Spinner />;
  const { attempts } = state.data;
  if (!attempts.length) return <p className="muted">No grade recorded yet.</p>;
  return (
    <ul className="list" style={{ border: '1px solid var(--border)', borderRadius: 10 }}>
      {attempts.map((a) => (
        <li key={a.id} className="list__item">
          <div className="list__main">
            <div className="list__title">
              Attempt {a.attemptNo}: {gradeText(a.grade, grades)}
            </div>
            <div className="list__sub">
              {formatDate(a.recordedAt)}
              {a.recordedByName ? ` · ${a.recordedByName}` : ''}
              {a.remarks ? ` · ${a.remarks}` : ''}
            </div>
          </div>
          <StatusBadge status={a.result} label={RESULT_LABEL[a.result]} tone={resultTone(a.result)} />
        </li>
      ))}
    </ul>
  );
}

/** Record or change the latest attempt's grade, or (resit) record a new attempt after a fail. */
function GradeModal({ base, moduleId, target, grades, onClose, onSaved }) {
  const toast = useToast();
  const { student, resit } = target;
  return (
    <FormModal
      open
      size="md"
      title={resit ? `Record a resit — ${student.fullName}` : `${student.grade ? 'Change grade' : 'Record grade'} — ${student.fullName}`}
      submitLabel={resit ? `Record attempt ${student.attemptNo + 1}` : 'Save grade'}
      fields={[
        {
          name: 'grade',
          label: 'Grade',
          type: 'select',
          required: true,
          options: grades.map((g) => ({ value: g.grade, label: `${g.grade} — ${g.label} (${RESULT_LABEL[g.result]})` })),
        },
        { name: 'remarks', label: 'Remarks (optional)', type: 'textarea', span: true, rows: 3 },
      ]}
      initialValues={{ grade: resit ? '' : (student.grade ?? ''), remarks: resit ? '' : (student.remarks ?? '') }}
      intro={
        <div className="stack" style={{ gap: 10, marginBottom: 6 }}>
          <p className="muted" style={{ margin: 0 }}>
            {resit
              ? `Attempt ${student.attemptNo} was a fail. The resit is recorded as attempt ${student.attemptNo + 1}; the transcript shows the latest attempt.`
              : student.grade
                ? `This changes the grade of attempt ${student.attemptNo}. The student is notified.`
                : 'The student is notified, and the grade appears on their transcript.'}
          </p>
          {student.attemptCount > 0 && <AttemptHistory base={base} moduleId={moduleId} studentId={student.studentId} grades={grades} />}
        </div>
      }
      onSubmit={async (values) => {
        const body = { grade: values.grade, remarks: values.remarks || null };
        const path = `${base}/modules/${moduleId}/results/${student.studentId}`;
        const res = resit ? await api.post(`${path}/attempts`, body) : await api.put(path, body);
        toast.success(`Grade ${values.grade} recorded for ${student.fullName}`);
        return res.data;
      }}
      onSuccess={onSaved}
      onClose={onClose}
    />
  );
}

/**
 * The grades of a module's students (the mark sheet): professors grade the students they teach in it, admins everyone.
 * `base` is the portal ('/professor' or '/admin').
 */
export default function ModuleResultsPage({ base }) {
  const { moduleId } = useParams();
  const { query, apiQuery, update } = useListQuery();
  const state = useFetch(`${base}/modules/${moduleId}/results`, { batchId: apiQuery.batchId, search: apiQuery.search });
  const [target, setTarget] = useState(null);

  return (
    <AsyncContent state={state}>
      {({ module: m, grades, summary, students }) => {
        const batches = [...new Map(students.filter((s) => s.batchId).map((s) => [s.batchId, s.batchName])).entries()];
        return (
          <>
            <PageHeader
              back={
                base === '/admin'
                  ? { to: `/admin/courses/${m.courseId}`, label: m.courseTitle }
                  : { to: `/professor/modules/${m.id}`, label: m.title }
              }
              title={`Grades — ${m.title}`}
              subtitle={`Module ${m.number} · ${m.courseTitle} (${m.courseCode}) · A–D pass, E–F fail · printed on each student’s transcript`}
            />
            <div className="dash-grid dash-grid--stats4" style={{ marginBottom: 'var(--gutter)' }}>
              <StatCard icon={Users} label="Students" value={summary.students} />
              <StatCard icon={Award} tone="purple" label="Graded" value={summary.graded} />
              <StatCard icon={CircleCheck} tone="green" label="Passed" value={summary.passed} />
              <StatCard icon={CircleX} tone="rose" label="Failed" value={summary.failed} />
            </div>
            <Card flush>
              <div className="toolbar">
                <SearchInput value={query.search} onSearch={(search) => update({ search })} placeholder="Search student or ID" />
                {batches.length > 0 && (
                  <FilterSelect
                    label="Batch"
                    allLabel="All batches"
                    value={query.batchId}
                    onChange={(batchId) => update({ batchId })}
                    options={batches.map(([id, name]) => ({ value: id, label: name }))}
                  />
                )}
              </div>
              <DataTable
                rows={students}
                loading={state.loading}
                rowKey="studentId"
                columns={[
                  {
                    key: 'student',
                    header: 'Student',
                    render: (s) => <PersonCell name={s.fullName} sub={[s.studentCode, s.batchName].filter(Boolean).join(' · ')} />,
                  },
                  {
                    key: 'grade',
                    header: 'Grade',
                    render: (s) =>
                      s.grade ? (
                        <strong style={{ color: 'var(--ink)' }}>{gradeText(s.grade, grades)}</strong>
                      ) : (
                        <span className="muted">Not graded</span>
                      ),
                  },
                  {
                    key: 'result',
                    header: 'Result',
                    render: (s) =>
                      s.result ? <StatusBadge status={s.result} label={RESULT_LABEL[s.result]} tone={resultTone(s.result)} /> : '—',
                  },
                  { key: 'attempt', header: 'Attempt', align: 'right', render: (s) => <span className="num">{s.attemptNo ?? '—'}</span> },
                  {
                    key: 'recorded',
                    header: 'Recorded',
                    render: (s) =>
                      s.recordedAt ? (
                        <span className="nowrap">
                          {formatDate(s.recordedAt)}
                          <span className="cell-person__sub" style={{ display: 'block' }}>
                            {s.recordedByName}
                          </span>
                        </span>
                      ) : (
                        '—'
                      ),
                  },
                  {
                    key: 'enrolment',
                    header: 'Course status',
                    render: (s) => <StatusBadge status={s.enrolmentStatus} />,
                  },
                  {
                    key: 'actions',
                    header: <span className="sr-only">Actions</span>,
                    align: 'right',
                    render: (s) => (
                      <span className="row" style={{ gap: 4, justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                        <Button variant="secondary" size="sm" icon={PenLine} onClick={() => setTarget({ student: s, resit: false })}>
                          {s.grade ? 'Change' : 'Grade'}
                        </Button>
                        {s.result === 'fail' && (
                          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={() => setTarget({ student: s, resit: true })}>
                            Resit
                          </Button>
                        )}
                      </span>
                    ),
                  },
                ]}
                empty={
                  <EmptyState
                    icon={Award}
                    title="No students to grade"
                    message={
                      base === '/admin'
                        ? 'No student is enrolled in this module’s course (or it is restricted to other batches).'
                        : 'Students you teach in this module appear here once they are enrolled.'
                    }
                  />
                }
              />
            </Card>
            {target && (
              <GradeModal
                base={base}
                moduleId={m.id}
                target={target}
                grades={grades}
                onClose={() => setTarget(null)}
                onSaved={state.reload}
              />
            )}
          </>
        );
      }}
    </AsyncContent>
  );
}
