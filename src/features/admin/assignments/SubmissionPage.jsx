import { FileText, MessageSquare } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Alert, AsyncContent, Card, InfoList, PageHeader, StatusBadge } from '@/components';
import { useFetch } from '@/hooks/useFetch';
import { api } from '@/services/api';
import { formatDateTime } from '@/utils/format';
import { AttemptsList, CommentBox, ReviewFeed } from '@/features/shared/SubmissionThread';
import { DecisionPanel } from '@/features/professor/ReviewPage';

/** A submission for admins: every attempt, review and comment; admins review the latest attempt and comment like professors. */
export default function SubmissionPage() {
  const { submissionId } = useParams();
  const state = useFetch(`/admin/submissions/${submissionId}`);
  return (
    <AsyncContent state={state}>
      {(s) => {
        const isLatest = s.attempts[0]?.id === s.id;
        const open = isLatest && (s.status === 'submitted' || s.status === 'in_review');
        return (
          <>
            <PageHeader
              back={{ to: '/admin/assignments?tab=submissions', label: 'Submission tracking' }}
              title={s.assignmentTitle}
              subtitle={
                <>
                  <Link to={`/admin/students/${s.studentId}`}>{s.studentName}</Link> · {s.studentCode} · <StatusBadge status={s.status} />
                </>
              }
            />
            <div className="split">
              <div className="stack">
                {open && <DecisionPanel base="/admin" submission={s} onReviewed={state.setData} />}
                {!isLatest && <Alert tone="info">A newer attempt exists. Open the latest attempt from the list below to review it.</Alert>}
                <Card title="Attempts" icon={FileText}>
                  <AttemptsList attempts={s.attempts} fileUrl={(id) => `/admin/submissions/${id}/file`} />
                </Card>
                <Card title="Reviews & comments" icon={MessageSquare}>
                  <ReviewFeed reviews={s.reviews} comments={s.comments} />
                  <div style={{ marginTop: 18 }}>
                    <CommentBox
                      placeholder="Add a comment for the student…"
                      onSubmit={async (body) => {
                        const res = await api.post(`/admin/submissions/${s.id}/comments`, { body });
                        state.setData(res.data);
                      }}
                    />
                  </div>
                </Card>
              </div>
              <Card title="Details">
                <InfoList
                  items={[
                    [
                      'Batch',
                      s.batchId ? (
                        <Link key="b" to={`/admin/batches/${s.batchId}`}>
                          {s.batchName}
                        </Link>
                      ) : (
                        'Not in a batch'
                      ),
                    ],
                    ['Course', s.courseTitle],
                    ['Module', s.moduleTitle],
                    ['Due', formatDateTime(s.dueAt)],
                    ['Latest attempt', s.attemptNo],
                    ['Submitted', formatDateTime(s.submittedAt)],
                    ['Reviewed', s.reviewedAt ? `${formatDateTime(s.reviewedAt)} by ${s.reviewerName}` : 'Not yet'],
                  ]}
                />
                {s.instructions && (
                  <>
                    <h3 style={{ fontSize: 'var(--fs-base)', margin: '18px 0 6px' }}>Instructions</h3>
                    <p className="instructions muted">{s.instructions}</p>
                  </>
                )}
              </Card>
            </div>
          </>
        );
      }}
    </AsyncContent>
  );
}
