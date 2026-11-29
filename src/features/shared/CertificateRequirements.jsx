import { Circle, CircleCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate, formatMoney } from '@/utils/format';

/**
 * What a certificate (an item of GET …/documents) still needs before the student may download it: the course completed
 * and the payment completed (course fees paid in full; only approved payments count), and — only when it applies — every
 * graded module passed. `feesLink` turns an open payment condition into a link to where the student pays.
 */
export function CertificateRequirements({ certificate: c, feesLink }) {
  const owed = formatMoney(c.feeBalance, c.currency);
  const verifying = c.feePending > 0 ? ` · ${formatMoney(c.feePending, c.currency)} awaiting verification` : '';
  const items = [
    {
      key: 'course',
      label: 'Course completed',
      met: c.courseCompleted,
      detail: c.courseCompleted
        ? formatDate(c.completedAt)
        : c.enrolmentStatus === 'suspended'
          ? 'not yet: the enrolment is suspended, please contact MIATA'
          : 'not yet: the course is in progress',
    },
    {
      key: 'payment',
      label: 'Payment completed',
      met: c.paymentCompleted,
      detail: c.paymentCompleted ? 'course fees paid in full' : `not yet: ${owed} outstanding${verifying}`,
      action: !c.paymentCompleted && feesLink && <Link to={feesLink}>Pay fees</Link>,
    },
  ];
  if (c.failedModules?.length) {
    items.push({
      key: 'modules',
      label: 'Graded modules passed',
      met: false,
      detail: `not yet: the latest result for ${c.failedModules.join(', ')} is a fail`,
    });
  }

  return (
    <ul className="criteria" style={{ marginTop: 10 }}>
      {items.map((item) => (
        <li key={item.key} className={item.met ? 'is-met' : 'is-open'} style={{ alignItems: 'flex-start' }}>
          {item.met ? <CircleCheck aria-hidden="true" /> : <Circle aria-hidden="true" />}
          <span style={{ whiteSpace: 'normal' }}>
            <strong>{item.label}</strong>
            <span className="muted"> — {item.detail}</span>
            {item.action && <> · {item.action}</>}
          </span>
          <span className="sr-only">{item.met ? '(done)' : '(not yet)'}</span>
        </li>
      ))}
    </ul>
  );
}
