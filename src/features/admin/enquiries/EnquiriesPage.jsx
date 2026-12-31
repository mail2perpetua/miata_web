import { useState } from 'react';
import { FileCheck, FileText, Mail, Plus } from 'lucide-react';
import {
  Button,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  Modal,
  PageLoader,
  FilterSelect,
  FormModal,
  PageHeader,
  Pagination,
  SearchInput,
  StatusBadge,
  Tabs,
  useToast,
} from '@/components';
import { useFetch } from '@/hooks/useFetch';
import { useCreateDialog, useListQuery } from '@/hooks/useListQuery';
import { api } from '@/services/api';
import { formatDate } from '@/utils/format';
import { EnquiryDetailModal } from './EnquiryDetailModal';
import { ENQUIRY_STATUSES } from './enquiryStatuses';
import { OFFER_STATUS_OPTIONS, OFFER_TYPES, OFFER_TYPE_KEYS, OFFER_TYPE_OPTIONS, lettersPhrase } from './offerLetter';
import { OfferLetterModal, OfferStatusBadge } from './OfferLetterModal';
import { AnchoredMenu } from '../shared/AnchoredMenu';
import { actionsColumn } from '../shared/columns';
import { PersonFormModal } from '../shared/PersonFormModal';
import { RowActionsMenu } from '../shared/RowActionsMenu';
import { useDeleteAction } from '../shared/useDeleteAction';

const OFFER_ICON = { conditional: FileText, unconditional: FileCheck };

/** The status of each letter the enquiry has ("Pending" while it has none) and the menu to open either letter. */
function OfferLetterCell({ enquiry: e, onOpen }) {
  const statuses = e.offerStatuses ?? {};
  const letters = OFFER_TYPE_KEYS.filter((t) => statuses[t] && statuses[t] !== 'pending');
  return (
    <span className="offer-cell">
      <span className="offer-cell__letters">
        {letters.length ? (
          letters.map((t) => (
            <span key={t} className="offer-cell__letter">
              <span className="offer-cell__type">{OFFER_TYPES[t].short}</span>
              <OfferStatusBadge status={statuses[t]} />
            </span>
          ))
        ) : (
          <OfferStatusBadge status="pending" />
        )}
      </span>
      <AnchoredMenu
        icon={FileText}
        label={`Offer letters for ${e.name}`}
        tooltip="Offer letter: conditional or unconditional"
        menuClassName="offer-menu"
        items={OFFER_TYPE_KEYS.map((t) => ({
          key: t,
          label: OFFER_TYPES[t].title,
          hint: OFFER_TYPES[t].contents,
          icon: OFFER_ICON[t],
          badge: <OfferStatusBadge status={statuses[t] ?? 'pending'} />,
          onSelect: () => onOpen(t),
        }))}
      />
    </span>
  );
}

const DETAIL_FIELDS = [
  { name: 'name', label: 'Name', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'courseInterest', label: 'Course of interest' },
  { name: 'subject', label: 'Subject', span: true },
  { name: 'message', label: 'Message / details', type: 'textarea', required: true, span: true },
];

/**
 * The add / edit enquiry fields, with the active courses to pick the course of interest from. `current` is the enquiry's
 * saved course: it stays selectable when it is not one of them (typed on the website form, or a course since retired).
 */
function useEnquiryFields(current) {
  const courses = useFetch('/admin/lookups/courses');
  const titles = (courses.data ?? []).filter((c) => c.isActive).map((c) => c.title);
  if (current && !titles.includes(current)) titles.push(current);
  const options = titles.map((title) => ({ value: title, label: title }));
  return DETAIL_FIELDS.map((f) => (f.name === 'courseInterest' ? { ...f, type: 'select', options } : f));
}

export default function EnquiriesPage() {
  const toast = useToast();
  const { query, apiQuery, update, setPage, setSort } = useListQuery({ sort: 'created_at' });
  const state = useFetch('/admin/enquiries', apiQuery);
  const counts = useFetch('/admin/enquiries/counts');
  const [creating, setCreating] = useCreateDialog();
  const [openId, setOpenId] = useState(null);
  // The offer letter dialog ({ id, type }); fromDetail reopens the enquiry when it closes.
  const [offerFor, setOfferFor] = useState(null);
  const [editingId, setEditingId] = useState(null);
  // The converted enquiry being added as a student; the enquiry reopens when the dialog closes.
  const [studentFrom, setStudentFrom] = useState(null);
  const { remove, deleting } = useDeleteAction();
  const addFields = useEnquiryFields();
  const confirmDelete = (e) =>
    remove({
      path: `/admin/enquiries/${e.id}`,
      title: `Delete the enquiry from ${e.name}?`,
      message: lettersPhrase(e.offerStatuses)
        ? `The enquiry, its follow-up notes and ${lettersPhrase(e.offerStatuses)} are deleted permanently.`
        : 'The enquiry and its follow-up notes are deleted permanently.',
      success: 'Enquiry deleted',
      onDone: refresh,
    });
  const refresh = () => {
    state.reload();
    counts.reload();
  };
  const total = counts.data ? Object.values(counts.data).reduce((a, b) => a + b, 0) : undefined;

  return (
    <>
      <PageHeader
        title="Enquiries"
        subtitle="Website enquiries and follow-ups. New website enquiries notify the admissions team by email."
        actions={
          <Button icon={Plus} onClick={() => setCreating(true)}>
            Add Enquiry
          </Button>
        }
      />
      <Tabs
        value={query.status ?? 'all'}
        onChange={(status) => update({ status: status === 'all' ? undefined : status })}
        tabs={[
          { value: 'all', label: 'All', count: total },
          ...ENQUIRY_STATUSES.map((s) => ({ ...s, count: counts.data?.[s.value === 'follow_up' ? 'followUp' : s.value] })),
        ]}
      />
      <Card flush>
        <div className="toolbar">
          <SearchInput
            value={query.search}
            onSearch={(search) => update({ search })}
            placeholder="Search name, email, phone, subject or course"
          />
          <FilterSelect
            label="Source"
            allLabel="All sources"
            value={query.source}
            onChange={(source) => update({ source })}
            options={[
              { value: 'website', label: 'Website form' },
              { value: 'admin', label: 'Added by admin' },
            ]}
          />
          <FilterSelect
            label="Offer letter"
            allLabel="All offer letters"
            value={query.offerStatus}
            onChange={(offerStatus) => update({ offerStatus })}
            options={OFFER_STATUS_OPTIONS}
          />
          <FilterSelect
            label="Letter type"
            allLabel="Any letter type"
            value={query.offerType}
            onChange={(offerType) => update({ offerType })}
            options={OFFER_TYPE_OPTIONS}
          />
          <label className="row" style={{ gap: 6, fontSize: 'var(--fs-sm)' }}>
            From
            <input
              type="date"
              className="input"
              style={{ width: 150 }}
              value={query.from ?? ''}
              onChange={(e) => update({ from: e.target.value || undefined })}
            />
          </label>
          <label className="row" style={{ gap: 6, fontSize: 'var(--fs-sm)' }}>
            To
            <input
              type="date"
              className="input"
              style={{ width: 150 }}
              value={query.to ?? ''}
              onChange={(e) => update({ to: e.target.value || undefined })}
            />
          </label>
        </div>
        {state.error ? (
          <ErrorState error={state.error} onRetry={state.reload} />
        ) : (
          <DataTable
            rows={state.data}
            loading={state.loading}
            sort={query.sort}
            order={query.order}
            onSort={setSort}
            onRowClick={(e) => setOpenId(e.id)}
            columns={[
              {
                key: 'name',
                header: 'Name',
                sortKey: 'name',
                render: (e) => (
                  <span>
                    <strong style={{ color: 'var(--ink)' }}>{e.name}</strong>
                    <span className="cell-person__sub" style={{ display: 'block' }}>
                      {e.email}
                      {e.phone ? ` · ${e.phone}` : ''}
                    </span>
                  </span>
                ),
              },
              {
                key: 'subject',
                header: 'Enquiry',
                render: (e) => (
                  <span style={{ display: 'block', maxWidth: 360 }}>
                    <strong style={{ color: 'var(--ink)' }}>{e.subject || e.courseInterest || 'General enquiry'}</strong>
                    <span
                      className="cell-person__sub"
                      style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                    >
                      {e.messagePreview}
                    </span>
                  </span>
                ),
              },
              {
                key: 'createdAt',
                header: 'Received',
                sortKey: 'created_at',
                render: (e) => <span className="nowrap">{formatDate(e.createdAt)}</span>,
              },
              {
                key: 'email',
                header: 'Email',
                render: (e) => (e.source === 'website' ? <StatusBadge status={e.emailStatus} /> : <span className="muted">—</span>),
              },
              { key: 'status', header: 'Status', sortKey: 'status', render: (e) => <StatusBadge status={e.status} /> },
              {
                key: 'offerStatuses',
                header: 'Offer letter',
                render: (e) => <OfferLetterCell enquiry={e} onOpen={(type) => setOfferFor({ id: e.id, type })} />,
              },
              actionsColumn((e) => (
                <RowActionsMenu
                  label={`the enquiry from ${e.name}`}
                  onView={() => setOpenId(e.id)}
                  onEdit={() => setEditingId(e.id)}
                  onDelete={() => confirmDelete(e)}
                  deleting={deleting(`/admin/enquiries/${e.id}`)}
                />
              )),
            ]}
            empty={
              <EmptyState icon={Mail} title="No enquiries" message="Enquiries submitted through the website contact form appear here." />
            }
          />
        )}
        <Pagination meta={state.meta} onPage={setPage} noun="enquiries" />
      </Card>

      {openId && (
        <EnquiryDetailModal
          enquiryId={openId}
          onClose={() => setOpenId(null)}
          onChange={refresh}
          onOfferLetter={(id, type) => {
            setOpenId(null);
            setOfferFor({ id, type, fromDetail: true });
          }}
          onAddStudent={(enquiry) => {
            setOpenId(null);
            setStudentFrom(enquiry);
          }}
        />
      )}
      {offerFor && (
        <OfferLetterModal
          key={`${offerFor.id}-${offerFor.type}`}
          enquiryId={offerFor.id}
          type={offerFor.type}
          onChange={refresh}
          onClose={() => {
            setOfferFor(null);
            if (offerFor.fromDetail) setOpenId(offerFor.id);
          }}
        />
      )}
      {studentFrom && (
        <AddStudentFromEnquiry
          enquiry={studentFrom}
          onClose={() => {
            setStudentFrom(null);
            setOpenId(studentFrom.id);
          }}
        />
      )}
      {editingId && <EditEnquiryModal enquiryId={editingId} onClose={() => setEditingId(null)} onSaved={refresh} />}
      <FormModal
        open={creating}
        title="Add enquiry"
        submitLabel="Save enquiry"
        fields={addFields}
        initialValues={{ name: '', email: '', phone: '', courseInterest: '', subject: '', message: '' }}
        onSubmit={async (values) => {
          await api.post('/admin/enquiries', { ...values, phone: values.phone || null });
          toast.success('Enquiry saved');
          refresh();
        }}
        onClose={() => setCreating(false)}
      />
    </>
  );
}

/** The Students module's "Add student" dialog, prefilled from the enquiry. */
function AddStudentFromEnquiry({ enquiry: e, onClose }) {
  // The form takes its initial values once, so the courses are needed before it opens.
  const courses = useFetch('/admin/lookups/courses');
  const interest = e.courseInterest?.trim().toLowerCase();
  const course = courses.data?.find((c) => c.isActive && c.title.toLowerCase() === interest);
  return (
    <PersonFormModal
      open={!courses.loading}
      role="student"
      defaults={{
        fullName: e.name,
        email: e.email,
        phone: e.phone ?? '',
        courseIds: course ? [course.id] : [],
        enquiryId: e.id,
      }}
      onClose={onClose}
    />
  );
}

/** Correct an enquirer's details (e.g. a mistyped e-mail before sending an offer letter). Status and notes are unchanged. */
function EditEnquiryModal({ enquiryId, onClose, onSaved }) {
  const toast = useToast();
  const state = useFetch(`/admin/enquiries/${enquiryId}`);
  const e = state.data;
  const fields = useEnquiryFields(e?.courseInterest);
  if (!e) {
    return (
      <Modal open title="Edit enquiry" onClose={onClose}>
        {state.error ? <ErrorState error={state.error} onRetry={state.reload} /> : <PageLoader />}
      </Modal>
    );
  }
  return (
    <FormModal
      open
      title={`Edit enquiry from ${e.name}`}
      submitLabel="Save changes"
      fields={fields}
      initialValues={{
        name: e.name,
        email: e.email,
        phone: e.phone ?? '',
        courseInterest: e.courseInterest ?? '',
        subject: e.subject ?? '',
        message: e.message,
      }}
      onSubmit={async (values) => {
        await api.put(`/admin/enquiries/${enquiryId}`, { ...values, phone: values.phone || null });
        toast.success('Enquiry updated');
        onSaved();
      }}
      onClose={onClose}
    />
  );
}
