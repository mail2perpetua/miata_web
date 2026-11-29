import { useState } from 'react';
import { Download, ExternalLink, Eye, EyeOff, FileText, FolderOpen, Link2, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  FilterSelect,
  PageHeader,
  Pagination,
  SearchInput,
  StatusBadge,
  useConfirm,
} from '@/components';
import { useApiAction } from '@/hooks/useApiAction';
import { useFetch } from '@/hooks/useFetch';
import { useCreateDialog, useListQuery } from '@/hooks/useListQuery';
import { api, download } from '@/services/api';
import { formatBytes, formatDate } from '@/utils/format';
import { MaterialFormModal } from './MaterialFormModal';
import { linkHost, materialType } from './materials';

/** Download a file material, or open a link in a new tab. */
export function MaterialOpenButton({ path, material, size = 'sm', variant = 'ghost', withLabel = false }) {
  const { run, busy } = useApiAction();
  if (material.kind === 'link') {
    return (
      <Button
        variant={variant}
        size={size}
        icon={ExternalLink}
        href={material.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${material.title}`}
        onClick={(e) => e.stopPropagation()}
      >
        {withLabel ? 'Open link' : undefined}
      </Button>
    );
  }
  return (
    <Button
      variant={variant}
      size={size}
      icon={Download}
      loading={busy === 'download'}
      aria-label={`Download ${material.title}`}
      onClick={(e) => {
        e.stopPropagation();
        run(() => download(path, undefined, material.fileName), { key: 'download' });
      }}
    >
      {withLabel ? 'Download' : undefined}
    </Button>
  );
}

/** Material title with its type and file (or link host). */
export function MaterialTitle({ material: m }) {
  const Icon = m.kind === 'link' ? Link2 : FileText;
  return (
    <span className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
      <span className="timeline-icon tone-blue">
        <Icon aria-hidden="true" />
      </span>
      <span>
        <strong style={{ color: 'var(--ink)' }}>{m.title}</strong>
        <span className="cell-person__sub" style={{ display: 'block' }}>
          {materialType(m)} · {m.kind === 'link' ? linkHost(m.url) : `${m.fileName} · ${formatBytes(m.fileSize)}`}
        </span>
      </span>
    </span>
  );
}

/**
 * Course material for professors and admins (`base` = '/professor' or '/admin'): documents (slides, notes, readings) and
 * links shared in a course or module, course-wide or with one batch. Professors manage the material of their teaching
 * scope; course-wide material in their batches' courses is shown read-only.
 */
export default function MaterialsManagerPage({ base }) {
  const isAdmin = base === '/admin';
  const { query, apiQuery, update, setPage, setSort } = useListQuery({ sort: 'created_at' });
  const state = useFetch(`${base}/materials`, apiQuery);
  const courses = useFetch(`${base}/worksheet-options/courses`);
  const batches = useFetch(isAdmin ? '/admin/lookups/batches' : '/professor/batches');
  const [creating, setCreating] = useCreateDialog();
  const [editing, setEditing] = useState(null);
  const confirm = useConfirm();
  const { run } = useApiAction();

  const togglePublish = (m) =>
    run(() => api.patch(`${base}/materials/${m.id}/publish`, { isPublished: !m.isPublished }), {
      success: m.isPublished ? 'Material unpublished' : 'Material published — students were notified',
      onDone: state.reload,
    });

  const remove = async (m) => {
    const ok = await confirm({
      title: `Delete “${m.title}”?`,
      message:
        m.kind === 'file' ? 'The file is deleted permanently and students can no longer download it.' : 'Students no longer see the link.',
      confirmLabel: 'Delete',
      danger: true,
    });
    if (ok) await run(() => api.delete(`${base}/materials/${m.id}`), { success: 'Material deleted', onDone: state.reload });
  };

  return (
    <>
      <PageHeader
        title="Course Materials"
        subtitle={
          isAdmin
            ? 'Share slides, notes, readings and links with any course, module or batch.'
            : 'Share PowerPoint slides, Word and PDF documents, spreadsheets and links with the students of your courses, modules and batches.'
        }
        actions={
          <Button icon={Plus} onClick={() => setCreating(true)} disabled={courses.data?.length === 0}>
            Add Material
          </Button>
        }
      />
      <Card flush>
        <div className="toolbar">
          <SearchInput
            value={query.search}
            onSearch={(search) => update({ search })}
            placeholder="Search material, file, course or module"
          />
          <FilterSelect
            label="Course"
            allLabel={isAdmin ? 'All courses' : 'All my courses'}
            value={query.courseId}
            onChange={(courseId) => update({ courseId, moduleId: undefined })}
            options={(courses.data ?? []).map((c) => ({ value: c.id, label: c.title }))}
          />
          {(batches.data ?? []).length > 0 && (
            <FilterSelect
              label="Batch"
              allLabel={isAdmin ? 'All batches' : 'All my batches'}
              value={query.batchId}
              onChange={(batchId) => update({ batchId })}
              options={batches.data.map((b) => ({ value: b.id, label: b.name }))}
            />
          )}
          <FilterSelect
            label="Type"
            allLabel="Files & links"
            value={query.kind}
            onChange={(kind) => update({ kind })}
            options={[
              { value: 'file', label: 'Files' },
              { value: 'link', label: 'Links' },
            ]}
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
          {query.moduleId && (
            <span className="chip">
              Module #{query.moduleId}
              <button type="button" onClick={() => update({ moduleId: undefined })} aria-label="Clear module filter">
                ×
              </button>
            </span>
          )}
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
              { key: 'title', header: 'Material', sortKey: 'title', render: (m) => <MaterialTitle material={m} /> },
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
              ...(isAdmin
                ? [{ key: 'createdBy', header: 'Added by', render: (m) => <span className="nowrap">{m.createdByName || '—'}</span> }]
                : []),
              {
                key: 'createdAt',
                header: 'Added',
                sortKey: 'created_at',
                render: (m) => <span className="nowrap">{formatDate(m.createdAt)}</span>,
              },
              { key: 'status', header: 'Status', render: (m) => <StatusBadge status={m.isPublished ? 'published' : 'draft'} /> },
              {
                key: 'actions',
                header: <span className="sr-only">Actions</span>,
                align: 'right',
                render: (m) => (
                  <span className="row" style={{ gap: 4, justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                    <MaterialOpenButton path={`${base}/materials/${m.id}/file`} material={m} />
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
                        <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setEditing(m)} aria-label={`Edit ${m.title}`} />
                        <Button variant="ghost" size="sm" icon={Trash2} onClick={() => remove(m)} aria-label={`Delete ${m.title}`} />
                      </>
                    ) : (
                      <span className="muted nowrap" title="Course-wide material managed by the course professors">
                        View only
                      </span>
                    )}
                  </span>
                ),
              },
            ]}
            empty={
              <EmptyState
                icon={FolderOpen}
                title="No course material yet"
                message="Upload slides, notes or readings, or share a link, for a course, module or batch."
              />
            }
          />
        )}
        <Pagination meta={state.meta} onPage={setPage} noun="materials" />
      </Card>
      <MaterialFormModal
        base={base}
        open={creating}
        defaultCourseId={query.courseId}
        defaultModuleId={query.moduleId}
        defaultBatchId={query.batchId}
        onClose={() => setCreating(false)}
        onSaved={state.reload}
      />
      <MaterialFormModal base={base} open={Boolean(editing)} material={editing} onClose={() => setEditing(null)} onSaved={state.reload} />
    </>
  );
}
