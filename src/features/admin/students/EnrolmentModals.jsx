import { FormModal, useToast } from '@/components';
import { useFetch } from '@/hooks/useFetch';
import { api } from '@/services/api';
import { accessEndDate, durationLabel, formatDate, formatMoney, todayIso } from '@/utils/format';

const AMOUNT = /^\d+(\.\d{1,2})?$/;
const amountError = (value, label) =>
  value !== '' && !AMOUNT.test(String(value).trim()) ? `Enter ${label} as a number, e.g. 36000` : null;

/**
 * The student's access period for one course. The account is deactivated automatically after the last end date of all
 * their courses; extending a period reactivates an account that was deactivated only because access had ended.
 */
export function EnrolmentScheduleModal({ enrolment, onClose, onSaved }) {
  const toast = useToast();
  const e = enrolment;
  const suggested = (start) => accessEndDate(start, e.durationValue, e.durationUnit);
  return (
    <FormModal
      open
      size="md"
      title={`Access period — ${e.courseTitle}`}
      submitLabel="Save access period"
      fields={[
        { name: 'startDate', label: 'Course start date', type: 'date', required: true },
        {
          name: 'endDate',
          label: 'Last day of access',
          type: 'date',
          hint: e.durationValue
            ? `Course duration ${durationLabel(e.durationValue, e.durationUnit)}. Leave empty for no end date.`
            : 'Leave empty for no end date.',
        },
      ]}
      initialValues={{ startDate: e.startDate ?? '', endDate: e.endDate ?? '' }}
      validate={(values) => ({
        endDate:
          values.endDate && values.startDate && values.endDate < values.startDate ? 'The end date cannot be before the start date' : null,
      })}
      intro={
        e.durationValue && (
          <p className="muted" style={{ margin: 0, fontSize: 'var(--fs-sm)' }}>
            From the course duration, a start on {formatDate(e.startDate)} gives access until {formatDate(suggested(e.startDate))}. The
            student’s account is deactivated automatically the day after the last end date of all their courses.
          </p>
        )
      }
      onSubmit={async (values) => {
        const res = await api.put(`/admin/enrolments/${e.enrolmentId}/schedule`, {
          startDate: values.startDate,
          endDate: values.endDate || null,
        });
        if (res.data.accountReactivated) toast.success('Access extended — the account is active again');
        else if (res.data.accountDeactivated) toast.info('Access period saved. It has ended, so the account was deactivated.');
        else toast.success('Access period saved');
        return res.data;
      }}
      onSuccess={onSaved}
      onClose={onClose}
    />
  );
}

/** What the student is charged for one course, and any scholarship / discount. */
export function EnrolmentFeeModal({ enrolment, currency, onClose, onSaved }) {
  const toast = useToast();
  const e = enrolment;
  return (
    <FormModal
      open
      size="md"
      title={`Fee — ${e.courseTitle}`}
      submitLabel="Save fee"
      fields={[
        { name: 'feeAmount', label: `Course fee (${currency})`, required: true },
        { name: 'discountAmount', label: `Discount / scholarship (${currency})`, hint: 'Leave empty for none.' },
      ]}
      initialValues={{ feeAmount: String(e.feeAmount ?? ''), discountAmount: e.discountAmount ? String(e.discountAmount) : '' }}
      validate={(values) => ({
        feeAmount: amountError(values.feeAmount, 'the fee'),
        discountAmount:
          amountError(values.discountAmount, 'the discount') ||
          (Number(values.discountAmount || 0) > Number(values.feeAmount || 0) ? 'The discount cannot be more than the fee' : null),
      })}
      intro={
        <p className="muted" style={{ margin: 0, fontSize: 'var(--fs-sm)' }}>
          Paid so far: {formatMoney(e.paid, currency)}. Payments already made are kept; the balance is recalculated. The student is
          notified.
        </p>
      }
      onSubmit={async (values) => {
        const res = await api.put(`/admin/enrolments/${e.enrolmentId}/fee`, {
          feeAmount: Number(values.feeAmount),
          discountAmount: Number(values.discountAmount || 0),
        });
        toast.success('Fee saved');
        return res.data;
      }}
      onSuccess={onSaved}
      onClose={onClose}
    />
  );
}

/** What the completion settings do to the student's session, for the confirmation text. */
function completionEffects(policy) {
  if (!policy) return '';
  if (policy.passwordResetOnCompletion !== 'none')
    return ' Under the completion settings they are also signed out and asked to set a new password.';
  if (policy.logoutOnCompletion) return ' Under the completion settings they are also signed out.';
  return '';
}

/**
 * Mark an active enrolment completed by hand (whatever videos or assignments remain), dated today unless changed. It is
 * permanent, as any completed course: the student is notified, the completion settings apply, and the certificate can be
 * downloaded once the course fees are paid in full.
 */
export function CompleteCourseModal({ enrolment, studentName, onClose, onSaved }) {
  const toast = useToast();
  const settings = useFetch('/admin/settings');
  const e = enrolment;
  const today = todayIso();
  return (
    <FormModal
      open
      size="md"
      title={`Mark as completed — ${e.courseTitle}`}
      submitLabel="Mark as completed"
      fields={[
        {
          name: 'completedOn',
          label: 'Completion date',
          type: 'date',
          required: true,
          hint: 'Today by default. Change it only if the course was completed on an earlier day.',
        },
      ]}
      initialValues={{ completedOn: today }}
      validate={(values) => ({
        completedOn:
          values.completedOn > today
            ? 'The completion date cannot be in the future'
            : e.enrolledOn && values.completedOn && values.completedOn < e.enrolledOn
              ? `The completion date cannot be before the joining date (${formatDate(e.enrolledOn)})`
              : null,
      })}
      intro={
        <p className="muted" style={{ margin: 0, fontSize: 'var(--fs-sm)' }}>
          {studentName}’s course is recorded as completed, whatever videos or assignments remain. This cannot be undone: a completed course
          cannot be reopened or removed. The student is notified.
          {completionEffects(settings.data?.completionPolicy)} The certificate can be downloaded once the course fees are paid in full.
        </p>
      }
      onSubmit={async (values) => {
        const res = await api.post(`/admin/enrolments/${e.enrolmentId}/complete`, { completedOn: values.completedOn });
        toast.success(res.data.sessionEnded ? 'Course completed — the student was signed out' : 'Course marked as completed');
        return res.data;
      }}
      onSuccess={onSaved}
      onClose={onClose}
    />
  );
}

/**
 * The joining date and, once the course is completed, the completion date — both recorded automatically (the day of
 * enrolment, the day of completion). The completion date is the one the certificate and transcript print.
 */
export function EnrolmentDatesModal({ enrolment, onClose, onSaved }) {
  const toast = useToast();
  const e = enrolment;
  const completed = e.status === 'completed';
  const today = todayIso();
  return (
    <FormModal
      open
      size="md"
      title={`Dates — ${e.courseTitle}`}
      submitLabel="Save dates"
      fields={[
        {
          name: 'enrolledOn',
          label: 'Joining date',
          type: 'date',
          required: true,
          hint: 'Recorded automatically as the day the student was enrolled.',
        },
        ...(completed
          ? [
              {
                name: 'completedOn',
                label: 'Course completed on',
                type: 'date',
                required: true,
                hint: 'Recorded automatically when the course was completed. Printed on the certificate and transcript.',
              },
            ]
          : []),
      ]}
      initialValues={{ enrolledOn: e.enrolledOn ?? '', completedOn: e.completedOn ?? '' }}
      validate={(values) => ({
        enrolledOn: values.enrolledOn > today ? 'The joining date cannot be in the future' : null,
        completedOn: !completed
          ? null
          : values.completedOn > today
            ? 'The completion date cannot be in the future'
            : values.completedOn && values.enrolledOn && values.completedOn < values.enrolledOn
              ? 'The completion date cannot be before the joining date'
              : null,
      })}
      intro={
        <p className="muted" style={{ margin: 0, fontSize: 'var(--fs-sm)' }}>
          {completed
            ? 'Both dates were set automatically. Change them only to correct the record; the change is logged.'
            : 'The joining date was set automatically. The completion date is recorded when the course is completed.'}
        </p>
      }
      onSubmit={async (values) => {
        const res = await api.put(`/admin/enrolments/${e.enrolmentId}/dates`, {
          enrolledOn: values.enrolledOn,
          completedOn: completed ? values.completedOn : null,
        });
        toast.success('Dates saved');
        return res.data;
      }}
      onSuccess={onSaved}
      onClose={onClose}
    />
  );
}
