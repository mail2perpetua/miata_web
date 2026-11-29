import { useEffect, useState } from 'react';
import { Download, ExternalLink, Eye, EyeOff, FileText, Image as ImageIcon, Pencil, Trash2, ZoomIn } from 'lucide-react';
import {
  Alert,
  Button,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  FilterSelect,
  Modal,
  Pagination,
  SearchInput,
  Spinner,
  StatusBadge,
  useConfirm,
} from '@/components';
import { useApiAction } from '@/hooks/useApiAction';
import { useFetch } from '@/hooks/useFetch';
import { useListQuery } from '@/hooks/useListQuery';
import { api } from '@/services/api';
import { formatBytes, formatDate } from '@/utils/format';
import { MaterialFormModal } from '@/features/shared/materials/MaterialFormModal';
import { MaterialOpenButton } from '@/features/shared/materials/MaterialsManagerPage';
import { MATERIAL_FILE_TYPES, materialType } from '@/features/shared/materials/materials';
import { actionsColumn } from '../shared/columns';

// List thumbnails load the whole image (there is no server-side resizing), so only for images up to this size.
const THUMBNAIL_MAX_BYTES = 5 * 1024 * 1024;

const EMPTY = {
  document: {
    icon: FileText,
    title: 'No documents yet',
    message: 'Upload slides, notes, handouts or readings for a course, module or batch.',
  },
  image: { icon: ImageIcon, title: 'No images yet', message: 'Upload diagrams, scans or reference images for a course, module or batch.' },
};

/** An object URL for an authenticated file (an <img src> cannot send the access token), revoked when no longer shown. */
function useFileUrl(path) {
  const [state, setState] = useState({ path: null, url: null, error: null });
  useEffect(() => {
    if (!path) return undefined;
    let cancelled = false;
    let url = null;
    api
      .raw(path)
      .then((res) => res.blob())
      .then((blob) => {
        url = URL.createObjectURL(blob);
        if (cancelled) URL.revokeObjectURL(url);
        else setState({ path, url, error: null });
      })
      .catch((error) => !cancelled && setState({ path, url: null, error }));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path]);
  return state.path === path ? state : { path, url: null, error: null };
}

function ImageThumb({ path, material }) {
  const { url } = useFileUrl(Number(material.fileSize) <= THUMBNAIL_MAX_BYTES ? path : null);
  return url ? (
    <img className="media-thumb" src={url} alt="" />
  ) : (
    <span className="timeline-icon tone-blue">
      <ImageIcon aria-hidden="true" />
    </span>
  );
}

function ImagePreviewModal({ path, material, onClose }) {
  const { url, error } = useFileUrl(path);
  return (
    <Modal open title={material.title} onClose={onClose} size="xl">
      <div className="stack" style={{ gap: 12 }}>
        <div className="media-preview">
          {error ? (
            <Alert tone="error">The image could not be loaded: {error.message}</Alert>
          ) : url ? (
            <img src={url} alt={material.description || material.title} />
          ) : (
            <Spinner label="Loading image" />
          )}
        </div>
        <div className="row row--wrap" style={{ justifyContent: 'space-between' }}>
          <span className="muted">
            {material.fileName} · {formatBytes(material.fileSize)} · {material.courseTitle}
            {material.moduleTitle ? ` · ${material.moduleTitle}` : ''}
          </span>
          {url && (
            <span className="row row--wrap">
              <a className="btn btn--secondary btn--sm" href={url} target="_blank" rel="noreferrer">
                <ExternalLink aria-hidden="true" /> Open in new tab
              </a>
              <a className="btn btn--secondary btn--sm" href={url} download={material.fileName}>
                <Download aria-hidden="true" /> Download
              </a>
            </span>
          )}
        </div>
      </div>
    </Modal>
  );
}

/**
 * The Documents and Images tabs of Video Upload (`fileType` = 'document' | 'image'). They are course material files
 * (the materials API, filtered by file type), so students find them under Course Materials, and the Course Materials
 * page lists them too. `uploading` / `setUploading` drive the upload dialog (the page header's button and `?new=1`).
 */
export function MaterialFilesTab({ base, fileType, courses = [], batches = [], uploading, setUploading }) {
  const type = MATERIAL_FILE_TYPES[fileType];
  const isImage = fileType === 'image';
  const { query, apiQuery, update, setPage, setSort } = useListQuery({ sort: 'created_at' });
  const state = useFetch(`${base}/materials`, { ...apiQuery, fileType });
  const [editing, setEditing] = useState(null);
  const [previewing, setPreviewing] = useState(null);
  const confirm = useConfirm();
  const { run } = useApiAction();
  const filePath = (m) => `${base}/materials/${m.id}/file`;

  const togglePublish = (m) =>
    run(() => api.patch(`${base}/materials/${m.id}/publish`, { isPublished: !m.isPublished }), {
      success: m.isPublished ? `${type.title} unpublished` : `${type.title} published — students were notified`,
      onDone: state.reload,
    });

  const remove = async (m) => {
    const ok = await confirm({
      title: `Delete “${m.title}”?`,
      message: 'The file is deleted permanently and students can no longer download it.',
      confirmLabel: `Delete ${type.noun}`,
      danger: true,
    });
    if (ok) await run(() => api.delete(`${base}/materials/${m.id}`), { success: `${type.title} deleted`, onDone: state.reload });
  };

  const titleCell = (m) => {
    const body = (
      <>
        {isImage ? (
          <ImageThumb path={filePath(m)} material={m} />
        ) : (
          <span className="timeline-icon tone-blue">
            <FileText aria-hidden="true" />
          </span>
        )}
        <span>
          <strong style={{ color: 'var(--ink)' }}>{m.title}</strong>
          <span className="cell-person__sub" style={{ display: 'block' }}>
            {materialType(m)} · {m.fileName} · {formatBytes(m.fileSize)}
          </span>
        </span>
      </>
    );
    return isImage ? (
      <button
        type="button"
        className="row"
        style={{ border: 0, background: 'none', padding: 0, textAlign: 'left' }}
        onClick={() => setPreviewing(m)}
        aria-label={`Preview ${m.title}`}
      >
        {body}
      </button>
    ) : (
      <span className="row">{body}</span>
    );
  };

  const EmptyIcon = EMPTY[fileType].icon;
  return (
    <>
      <Card flush>
        <div className="toolbar">
          <SearchInput
            value={query.search}
            onSearch={(search) => update({ search })}
            placeholder={`Search ${type.noun}s, files, courses or modules`}
          />
          <FilterSelect
            label="Course"
            allLabel="All courses"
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
              { key: 'title', header: type.title, sortKey: 'title', render: titleCell },
              {
                key: 'placement',
                header: 'Course / module',
                render: (m) => (
                  <span>
                    {m.courseTitle}
                    <span className="cell-person__sub" style={{ display: 'block' }}>
                      {m.moduleTitle ?? 'Whole course'}
                    </span>
                  </span>
                ),
              },
              { key: 'audience', header: 'Shared with', render: (m) => (m.batchName ? `Batch: ${m.batchName}` : 'All students') },
              { key: 'createdBy', header: 'Uploaded by', render: (m) => <span className="nowrap">{m.createdByName || '—'}</span> },
              {
                key: 'createdAt',
                header: 'Uploaded',
                sortKey: 'created_at',
                render: (m) => <span className="nowrap">{formatDate(m.createdAt)}</span>,
              },
              { key: 'status', header: 'Status', render: (m) => <StatusBadge status={m.isPublished ? 'published' : 'draft'} /> },
              actionsColumn((m) => (
                <span className="row-actions">
                  {isImage && (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={ZoomIn}
                      tooltip="Preview"
                      onClick={() => setPreviewing(m)}
                      aria-label={`Preview ${m.title}`}
                    />
                  )}
                  <MaterialOpenButton path={filePath(m)} material={m} />
                  {m.canManage ? (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={m.isPublished ? EyeOff : Eye}
                        tooltip={m.isPublished ? 'Unpublish' : 'Publish'}
                        onClick={() => togglePublish(m)}
                        aria-label={m.isPublished ? `Unpublish ${m.title}` : `Publish ${m.title}`}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Pencil}
                        tooltip="Edit"
                        onClick={() => setEditing(m)}
                        aria-label={`Edit ${m.title}`}
                      />
                      <Button
                        variant="ghost-danger"
                        size="sm"
                        icon={Trash2}
                        tooltip="Delete"
                        onClick={() => remove(m)}
                        aria-label={`Delete ${m.title}`}
                      />
                    </>
                  ) : (
                    <span className="muted nowrap" title="Managed by the course professors">
                      View only
                    </span>
                  )}
                </span>
              )),
            ]}
            empty={<EmptyState icon={EmptyIcon} title={EMPTY[fileType].title} message={EMPTY[fileType].message} />}
          />
        )}
        <Pagination meta={state.meta} onPage={setPage} noun={`${type.noun}s`} />
      </Card>
      <MaterialFormModal
        base={base}
        fileType={fileType}
        open={uploading}
        defaultCourseId={query.courseId}
        defaultBatchId={query.batchId}
        onClose={() => setUploading(false)}
        onSaved={state.reload}
      />
      <MaterialFormModal
        base={base}
        fileType={fileType}
        open={Boolean(editing)}
        material={editing}
        onClose={() => setEditing(null)}
        onSaved={state.reload}
      />
      {previewing && <ImagePreviewModal path={filePath(previewing)} material={previewing} onClose={() => setPreviewing(null)} />}
    </>
  );
}
