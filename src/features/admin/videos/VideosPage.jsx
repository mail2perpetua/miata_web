import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CirclePlay, Eye, EyeOff, FileUp, ImageUp, Play, Upload } from 'lucide-react';
import {
  Button,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  FilterSelect,
  Modal,
  PageHeader,
  Pagination,
  PageLoader,
  SearchInput,
  StatusBadge,
  Tabs,
  useConfirm,
} from '@/components';
import { useApiAction } from '@/hooks/useApiAction';
import { useFetch } from '@/hooks/useFetch';
import { useCreateDialog, useListQuery } from '@/hooks/useListQuery';
import { api, apiUrl } from '@/services/api';
import { formatBytes, formatDate, formatDuration } from '@/utils/format';
import { AvailabilityChips } from '../shared/BatchAvailability';
import { actionsColumn } from '../shared/columns';
import { RowActions } from '../shared/RowActions';
import { MaterialFilesTab } from './MaterialFilesTab';
import { VideoFormModal } from './VideoFormModal';

// Admins upload documents and images here too, each on its own tab (stored as course material, so students find them
// under Course Materials). `?tab=` picks the tab; videos when absent. The professors' Videos page is videos only.
const UPLOAD_TABS = [
  { value: 'videos', label: 'Videos' },
  { value: 'documents', label: 'Documents', fileType: 'document' },
  { value: 'images', label: 'Images', fileType: 'image' },
];

const FILE_TAB_HEADERS = {
  document: {
    subtitle:
      'Upload slides, notes, handouts and readings and share them with a course, module or batch. Students find them under Course Materials.',
    action: 'Upload Document',
    icon: FileUp,
  },
  image: {
    subtitle:
      'Upload diagrams, scans and reference images and share them with a course, module or batch. Students find them under Course Materials.',
    action: 'Upload Image',
    icon: ImageUp,
  },
};

function PreviewModal({ base, video, onClose }) {
  const access = useFetch(`${base}/videos/${video.id}/access`);
  return (
    <Modal open title={video.title} onClose={onClose} size="xl">
      {access.data ? (
        <div className="player">
          <video src={apiUrl(access.data.url)} controls autoPlay controlsList="nodownload" onContextMenu={(e) => e.preventDefault()} />
        </div>
      ) : (
        <PageLoader />
      )}
    </Modal>
  );
}

/**
 * Lecture videos. Admins ('/admin') manage every video; professors ('/professor') upload to their courses and modules (or
 * for their batches) and see the videos of the courses they teach, managing those in their scope. Admins also get the
 * Documents and Images tabs (UPLOAD_TABS).
 */
export default function VideosPage({ base = '/admin' }) {
  const isAdmin = base === '/admin';
  const [params, setParams] = useSearchParams();
  const activeTab = (isAdmin && UPLOAD_TABS.find((t) => t.value === params.get('tab'))) || UPLOAD_TABS[0];
  const fileType = activeTab.fileType;
  const courses = useFetch(isAdmin ? '/admin/lookups/courses' : '/professor/worksheet-options/courses');
  const batches = useFetch(isAdmin ? '/admin/lookups/batches' : '/professor/batches');
  const [uploading, setUploading] = useCreateDialog();
  const header = fileType
    ? FILE_TAB_HEADERS[fileType]
    : {
        subtitle: isAdmin
          ? 'Upload lecture videos and assign them to courses, modules and lessons.'
          : 'Upload lecture videos to your courses and modules, or for your batches. Students are notified when a video is published.',
        action: 'Upload Video',
        icon: Upload,
      };

  return (
    <>
      <PageHeader
        title={isAdmin ? 'Video Upload' : 'Videos'}
        subtitle={header.subtitle}
        actions={
          <Button icon={header.icon} onClick={() => setUploading(true)}>
            {header.action}
          </Button>
        }
      />
      {isAdmin && (
        <Tabs
          label="What to upload"
          tabs={UPLOAD_TABS}
          value={activeTab.value}
          // A new tab starts with its own filters (and no open dialog).
          onChange={(value) => setParams(value === 'videos' ? {} : { tab: value }, { replace: true })}
        />
      )}
      {fileType ? (
        <MaterialFilesTab
          key={fileType}
          base={base}
          fileType={fileType}
          courses={courses.data ?? []}
          batches={batches.data ?? []}
          uploading={uploading}
          setUploading={setUploading}
        />
      ) : (
        <VideoLibrary
          base={base}
          courses={courses.data ?? []}
          batches={batches.data ?? []}
          uploading={uploading}
          setUploading={setUploading}
        />
      )}
    </>
  );
}

/** The videos list with its upload, edit and preview dialogs (the Videos tab). */
function VideoLibrary({ base, courses, batches, uploading, setUploading }) {
  const isAdmin = base === '/admin';
  const { query, apiQuery, update, setPage, setSort } = useListQuery({ sort: 'created_at' });
  const state = useFetch(`${base}/videos`, apiQuery);
  const [editing, setEditing] = useState(null);
  const [previewing, setPreviewing] = useState(null);
  const confirm = useConfirm();
  const { run } = useApiAction();

  const togglePublish = (v) =>
    run(() => api.patch(`${base}/videos/${v.id}/publish`, { isPublished: !v.isPublished }), {
      success: v.isPublished ? 'Video unpublished' : 'Video published — enrolled students were notified',
      onDone: state.reload,
    });

  const remove = async (v) => {
    const ok = await confirm({
      title: `Delete “${v.title}”?`,
      message: `The file is deleted permanently${v.completedViews ? ` and ${v.completedViews} student(s) lose their watch progress for it` : ''}.`,
      confirmLabel: 'Delete video',
      danger: true,
    });
    if (ok) await run(() => api.delete(`${base}/videos/${v.id}`), { success: 'Video deleted', onDone: state.reload });
  };

  return (
    <>
      <Card flush>
        <div className="toolbar">
          <SearchInput value={query.search} onSearch={(search) => update({ search })} placeholder="Search videos, courses or modules" />
          <FilterSelect
            label="Course"
            allLabel={isAdmin ? 'All courses' : 'All my courses'}
            value={query.courseId}
            onChange={(courseId) => update({ courseId })}
            options={courses.map((c) => ({ value: c.id, label: c.title }))}
          />
          <FilterSelect
            label="Batch"
            allLabel="All batches"
            value={query.batchId}
            onChange={(batchId) => update({ batchId })}
            options={batches.map((b) => ({ value: b.id, label: `Available to ${b.name}` }))}
          />
          <FilterSelect
            label="Visibility"
            allLabel="Published & drafts"
            value={query.published}
            onChange={(published) => update({ published })}
            options={[
              { value: 'true', label: 'Published' },
              { value: 'false', label: 'Drafts' },
            ]}
          />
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
            columns={[
              {
                key: 'title',
                header: 'Video',
                sortKey: 'title',
                render: (v) => (
                  <button
                    type="button"
                    className="row"
                    style={{ border: 0, background: 'none', padding: 0, textAlign: 'left' }}
                    onClick={() => setPreviewing(v)}
                  >
                    <span className="timeline-icon tone-blue">
                      <Play aria-hidden="true" />
                    </span>
                    <span>
                      <strong style={{ color: 'var(--ink)' }}>{v.title}</strong>
                      <span className="cell-person__sub" style={{ display: 'block' }}>
                        {v.fileName} · {formatBytes(v.fileSize)}
                      </span>
                    </span>
                  </button>
                ),
              },
              {
                key: 'placement',
                header: 'Course / module / lesson',
                render: (v) => (
                  <span>
                    {v.courseTitle}
                    <span className="cell-person__sub" style={{ display: 'block' }}>
                      {[v.moduleTitle, v.lessonTitle].filter(Boolean).join(' · ') || 'Course-level'}
                    </span>
                  </span>
                ),
              },
              { key: 'batches', header: 'Available to', render: (v) => <AvailabilityChips batches={v.batches} /> },
              {
                key: 'duration',
                header: 'Duration',
                align: 'right',
                render: (v) => <span className="num">{formatDuration(v.durationSeconds)}</span>,
              },
              { key: 'views', header: 'Completed views', align: 'right', render: (v) => <span className="num">{v.completedViews}</span> },
              {
                key: 'createdAt',
                header: 'Uploaded',
                sortKey: 'created_at',
                render: (v) => <span className="nowrap">{formatDate(v.createdAt)}</span>,
              },
              {
                key: 'status',
                header: 'Status',
                render: (v) => (
                  <span className="row" style={{ gap: 6 }}>
                    <StatusBadge status={v.isPublished ? 'published' : 'draft'} />
                    {!v.isRequired && <span className="badge badge--gray">Optional</span>}
                  </span>
                ),
              },
              actionsColumn((v) =>
                v.canManage === false ? (
                  <span className="row" style={{ gap: 4, justifyContent: 'flex-end' }}>
                    <Button variant="ghost" size="sm" icon={CirclePlay} onClick={() => setPreviewing(v)} aria-label={`Watch ${v.title}`} />
                    <span className="muted nowrap" title="Managed by the course’s professors or an admin">
                      View only
                    </span>
                  </span>
                ) : (
                  <RowActions
                    label={v.title}
                    viewIcon={CirclePlay}
                    onView={() => setPreviewing(v)}
                    onEdit={() => setEditing(v)}
                    onDelete={() => remove(v)}
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={v.isPublished ? EyeOff : Eye}
                      tooltip={v.isPublished ? 'Unpublish' : 'Publish'}
                      onClick={() => togglePublish(v)}
                      aria-label={v.isPublished ? `Unpublish ${v.title}` : `Publish ${v.title}`}
                    />
                  </RowActions>
                ),
              ),
            ]}
            empty={<EmptyState icon={CirclePlay} title="No videos yet" message="Upload the first lecture video." />}
          />
        )}
        <Pagination meta={state.meta} onPage={setPage} noun="videos" />
      </Card>
      <VideoFormModal
        base={base}
        open={uploading}
        defaultCourseId={query.courseId}
        defaultModuleId={query.moduleId}
        onClose={() => setUploading(false)}
        onSaved={state.reload}
      />
      <VideoFormModal base={base} open={Boolean(editing)} video={editing} onClose={() => setEditing(null)} onSaved={state.reload} />
      {previewing && <PreviewModal base={base} video={previewing} onClose={() => setPreviewing(null)} />}
    </>
  );
}
