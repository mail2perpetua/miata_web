import { Alert, Button, FormModal, Modal, Spinner, useToast } from '@/components';
import { useFetch } from '@/hooks/useFetch';
import { api } from '@/services/api';
import { formatDate } from '@/utils/format';

const NUMBER = /^[A-Z0-9][A-Z0-9-]{2,39}$/;

/**
 * Correct what one student's certificate prints: the certificate number, the name, the course title, the completion date
 * and the date of issue. An empty name, title or date of issue prints the default (the student's name, the course's title,
 * the day it was first issued). Saving a certificate that has not been issued yet issues it.
 */
export function CertificateDetailsModal({ student, certificate, onClose, onSaved }) {
  const toast = useToast();
  const path = `/admin/students/${student.id}/certificates/${certificate.courseId}/details`;
  const { data: d, error } = useFetch(path);
  const title = `Certificate details — ${certificate.courseTitle}`;

  if (!d || !d.editable) {
    return (
      <Modal
        open
        title={title}
        onClose={onClose}
        footer={
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        }
      >
        {error ? (
          <Alert tone="error">{error.message}</Alert>
        ) : !d ? (
          <Spinner />
        ) : (
          <Alert tone="info">
            {d.enrolmentStatus === 'completed'
              ? `The certificate details can be edited once the certificate can be issued. ${d.reason}`
              : `The certificate details can be edited once ${student.fullName} has completed the course (it is ${d.enrolmentStatus === 'suspended' ? 'suspended' : 'in progress'}).`}
          </Alert>
        )}
      </Modal>
    );
  }

  return (
    <FormModal
      open
      size="md"
      title={title}
      submitLabel="Save details"
      fields={[
        {
          name: 'certificateNumber',
          label: 'Certificate number',
          placeholder: d.issued ? undefined : 'Assigned when saved',
          hint: d.issued
            ? 'Letters, digits and hyphens; no two certificates may share a number.'
            : 'Leave empty to assign the next number (MIATA-C<year>-<n>).',
        },
        {
          name: 'studentName',
          label: 'Name on the certificate',
          placeholder: d.defaults.studentName,
          hint: `Leave empty to print the student's name (${d.defaults.studentName}).`,
        },
        {
          name: 'courseTitle',
          label: 'Course title on the certificate',
          placeholder: d.defaults.courseTitle,
          hint: 'Leave empty to print the course title.',
          span: true,
        },
        {
          name: 'completedOn',
          label: 'Course completed on',
          type: 'date',
          required: true,
          hint: d.defaults.completedOn ? `Recorded completion: ${formatDate(d.defaults.completedOn)}.` : undefined,
        },
        {
          name: 'issuedOn',
          label: 'Date of issue',
          type: 'date',
          hint: `Leave empty for ${formatDate(d.defaults.issuedOn)} (${d.issued ? 'the day it was first issued' : 'today'}).`,
        },
      ]}
      initialValues={{
        certificateNumber: d.values.certificateNumber ?? '',
        studentName: d.values.studentName ?? '',
        courseTitle: d.values.courseTitle ?? '',
        completedOn: d.values.completedOn ?? '',
        issuedOn: d.values.issuedOn ?? '',
      }}
      validate={(values) => ({
        certificateNumber:
          values.certificateNumber.trim() && !NUMBER.test(values.certificateNumber.trim().toUpperCase())
            ? 'Use 3–40 letters, digits and hyphens, e.g. MIATA-C2026-00012'
            : null,
        studentName: values.studentName.trim().length === 1 ? 'The name must be at least 2 characters' : null,
        courseTitle: values.courseTitle.trim().length === 1 ? 'The course title must be at least 2 characters' : null,
        issuedOn:
          values.completedOn && (values.issuedOn || d.defaults.issuedOn) < values.completedOn
            ? 'The date of issue cannot be before the completion date'
            : null,
      })}
      intro={
        <p className="muted" style={{ margin: 0, fontSize: 'var(--fs-sm)' }}>
          These details are printed on {student.fullName}’s certificate only.{' '}
          {d.issued
            ? 'The next download (by the student or an admin) shows the changes.'
            : 'Saving issues the certificate: it is numbered and dated now.'}
          {d.editedAt && ` Last edited${d.editedByName ? ` by ${d.editedByName}` : ''} on ${formatDate(d.editedAt)}.`}
        </p>
      }
      onSubmit={async (values) => {
        const res = await api.put(path, {
          certificateNumber: values.certificateNumber,
          studentName: values.studentName,
          courseTitle: values.courseTitle,
          completedOn: values.completedOn,
          issuedOn: values.issuedOn,
        });
        toast.success('Certificate details saved');
        return res.data;
      }}
      onSuccess={onSaved}
      onClose={onClose}
    />
  );
}
