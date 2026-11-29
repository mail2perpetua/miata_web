import { useId, useState } from 'react';
import { Alert, Button, DataTable, InfoList, Modal, SelectField, Spinner, StatusBadge, TextField, useToast } from '@/components';
import { useFetch } from '@/hooks/useFetch';
import { api } from '@/services/api';
import { formatDate } from '@/utils/format';

const RESULT = { pass: 'Pass', fail: 'Fail' };

/**
 * Edit one student's academic transcript: the name and each course title it prints (empty = the student's name, the
 * course's title) and the module grades. A grade corrects the student's result for the module (its latest attempt), as on
 * the module's Results page, so the student's grades and transcript always agree.
 */
export function TranscriptDetailsModal({ student, onClose, onSaved }) {
  const path = `/admin/students/${student.id}/transcript/details`;
  const { data, error } = useFetch(path);
  if (!data) {
    return (
      <Modal
        open
        title="Edit transcript"
        onClose={onClose}
        footer={
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        }
      >
        {error ? <Alert tone="error">{error.message}</Alert> : <Spinner />}
      </Modal>
    );
  }
  return <TranscriptForm student={student} details={data} path={path} onClose={onClose} onSaved={onSaved} />;
}

function TranscriptForm({ student, details: d, path, onClose, onSaved }) {
  const toast = useToast();
  const formId = useId();
  const [name, setName] = useState(d.studentName ?? '');
  const [titles, setTitles] = useState(() => Object.fromEntries(d.courses.map((c) => [c.courseId, c.courseTitle ?? ''])));
  const [grades, setGrades] = useState(() => Object.fromEntries(d.courses.flatMap((c) => c.modules.map((m) => [m.id, m.grade ?? '']))));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const gradeOptions = (m) => [
    { value: '', label: 'Not graded', disabled: Boolean(m.grade) },
    ...d.grades.map((g) => ({ value: g.grade, label: `${g.grade} — ${g.label} (${RESULT[g.result]})` })),
  ];
  const changedGrades = (c) => c.modules.filter((m) => grades[m.id] && grades[m.id] !== m.grade);

  const submit = async (event) => {
    event.preventDefault();
    const local = {};
    if (name.trim().length === 1) local.studentName = 'The name must be at least 2 characters';
    d.courses.forEach((c, i) => {
      if (titles[c.courseId].trim().length === 1) local[`courses.${i}.courseTitle`] = 'The course title must be at least 2 characters';
    });
    setErrors(local);
    if (Object.keys(local).length) return;
    setSaving(true);
    setFormError(null);
    try {
      const res = await api.put(path, {
        studentName: name,
        courses: d.courses.map((c) => ({
          courseId: c.courseId,
          courseTitle: titles[c.courseId],
          grades: changedGrades(c).map((m) => ({ moduleId: m.id, grade: grades[m.id] })),
        })),
      });
      toast.success('Transcript saved');
      onClose();
      onSaved?.(res.data);
    } catch (err) {
      setErrors(err.details && typeof err.details === 'object' ? err.details : {});
      setFormError(err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const regrades = d.courses.reduce((n, c) => n + changedGrades(c).length, 0);

  return (
    <Modal
      open
      size="lg"
      title="Edit transcript"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            Save transcript
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="stack" style={{ gap: 18 }}>
        <p className="muted" style={{ margin: 0, fontSize: 'var(--fs-sm)' }}>
          The name and course titles below are printed on {student.fullName}’s transcript only. A grade you change corrects the student’s
          result for that module (its latest attempt): the student is notified and sees it in their grades. Resits are recorded on the
          module’s Results page.
          {d.editedAt && ` Last edited${d.editedByName ? ` by ${d.editedByName}` : ''} on ${formatDate(d.editedAt)}.`}
        </p>
        {formError && <Alert tone="error">{formError}</Alert>}

        <div className="form-grid">
          <TextField
            label="Name on the transcript"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={d.defaults.studentName}
            hint={`Leave empty to print the student's name (${d.defaults.studentName}).`}
            error={errors.studentName}
            maxLength={120}
          />
          <InfoList
            items={[
              ['Student ID', d.studentCode],
              ['Date of birth', d.dateOfBirth ? formatDate(d.dateOfBirth) : null],
              ['Batch', d.batchName],
            ]}
          />
        </div>
        <p className="muted" style={{ margin: '-8px 0 0', fontSize: 'var(--fs-xs)' }}>
          The student ID, date of birth and batch come from the student’s profile: change them with Edit on this page.
        </p>

        {d.courses.map((c, i) => (
          <section key={c.courseId} className="stack" style={{ gap: 10 }}>
            <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
              <strong>
                {c.defaultCourseTitle}
                {c.courseCode ? ` (${c.courseCode})` : ''}
              </strong>
              <StatusBadge status={c.enrolmentStatus} />
            </div>
            <TextField
              label="Course title on the transcript"
              value={titles[c.courseId]}
              onChange={(e) => setTitles((t) => ({ ...t, [c.courseId]: e.target.value }))}
              placeholder={c.defaultCourseTitle}
              hint="Leave empty to print the course title."
              error={errors[`courses.${i}.courseTitle`]}
              maxLength={200}
            />
            <DataTable
              compact
              rows={c.modules}
              caption={`Grades in ${c.defaultCourseTitle}`}
              columns={[
                { key: 'number', header: 'No.', render: (m) => m.number },
                { key: 'title', header: 'Module', render: (m) => m.title },
                { key: 'attempt', header: 'Attempt', align: 'center', render: (m) => m.attemptNo ?? '—' },
                {
                  key: 'grade',
                  header: 'Grade',
                  render: (m) => (
                    <SelectField
                      aria-label={`Grade for ${m.title}`}
                      value={grades[m.id]}
                      onChange={(e) => setGrades((g) => ({ ...g, [m.id]: e.target.value }))}
                      options={gradeOptions(m)}
                    />
                  ),
                },
              ]}
              empty={<span className="muted">This course has no modules.</span>}
            />
          </section>
        ))}
        {!d.courses.length && <Alert tone="info">The student is not enrolled in a course yet.</Alert>}
        {regrades > 0 && (
          <Alert tone="info">{regrades === 1 ? '1 grade' : `${regrades} grades`} will be changed in the student’s results.</Alert>
        )}
      </form>
    </Modal>
  );
}
