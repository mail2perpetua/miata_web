import { useState } from 'react';
import { FileDrop, FormModal, ProgressBar, useToast } from '@/components';
import { useFetch } from '@/hooks/useFetch';
import { toFormData, upload } from '@/services/api';
import { MATERIAL_ACCEPT, MATERIAL_FILE_TYPES, MAX_MATERIAL_BYTES } from './materials';

/**
 * Add or edit course material: a document (PDF, Word, PowerPoint, Excel …) or a link. `base` is the portal
 * ('/professor' or '/admin'): professors are offered their own courses, modules and batches (the assignment rules),
 * admins every course. Material is course-wide or shared with one batch; a module is optional.
 * `fileType` ('document' | 'image', from the Video Upload tabs) fixes it to a file of that type: no link option, and
 * only that type's files are offered (the API enforces it too).
 */
export function MaterialFormModal({ base, open, material, fileType, defaultCourseId, defaultModuleId, defaultBatchId, onClose, onSaved }) {
  const toast = useToast();
  const typed = fileType ? MATERIAL_FILE_TYPES[fileType] : null;
  const courses = useFetch(open ? `${base}/worksheet-options/courses` : null);
  const [courseId, setCourseId] = useState(null);
  const [batchId, setBatchId] = useState(null);
  const [kind, setKind] = useState(null);
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(null);

  const selectedCourse = courseId ?? String(material?.courseId ?? defaultCourseId ?? '');
  const course = courses.data?.find((c) => String(c.id) === selectedCourse);
  const courseWide = Boolean(course && (course.wholeCourse || course.modules.length > 0));
  const initialBatch = material ? (material.batchId ?? '') : (defaultBatchId ?? '');
  const selectedBatch = batchId ?? String(initialBatch);
  const selectedKind = typed ? 'file' : (kind ?? material?.kind ?? 'file');
  const modules = useFetch(
    open && selectedCourse ? `${base}/worksheet-options/courses/${selectedCourse}/modules` : null,
    selectedBatch ? { batchId: selectedBatch } : undefined,
  );
  const moduleOnly = Boolean(course && !selectedBatch && !course.wholeCourse);

  const close = () => {
    setCourseId(null);
    setBatchId(null);
    setKind(null);
    setFile(null);
    setProgress(null);
    onClose();
  };

  const fields = [
    ...(material || typed
      ? []
      : [
          {
            name: 'kind',
            label: 'Type',
            type: 'select',
            required: true,
            options: [
              { value: 'file', label: 'Document (PDF, Word, PowerPoint, Excel …)' },
              { value: 'link', label: 'Link (web page, video, shared drive …)' },
            ],
          },
        ]),
    {
      name: 'title',
      label: 'Title',
      required: true,
      span: Boolean(material || typed),
      placeholder: fileType === 'image' ? 'e.g. Four-chamber view of the heart' : 'e.g. Week 1 — Ultrasound physics slides',
    },
    {
      name: 'courseId',
      label: 'Course',
      type: 'select',
      required: true,
      resets: ['moduleId', 'batchId'],
      options: (courses.data ?? []).map((c) => ({ value: c.id, label: `${c.title}${c.isActive ? '' : ' (inactive)'}` })),
    },
    {
      name: 'batchId',
      label: 'Share with',
      type: 'select',
      required: Boolean(course) && !courseWide,
      resets: ['moduleId'],
      options: (course?.batches ?? []).map((b) => ({ value: b.id, label: `Batch: ${b.name}${b.isActive ? '' : ' (inactive)'}` })),
      placeholder: course && !courseWide ? 'Select one of your batches' : 'Every student of the course',
      hint: course?.batches.length ? 'Choose a batch to share this with that batch only.' : undefined,
    },
    {
      name: 'moduleId',
      label: 'Module',
      type: 'select',
      required: moduleOnly,
      options: (modules.data ?? []).map((m) => ({ value: m.id, label: m.title })),
      placeholder: moduleOnly ? 'Select one of your modules' : 'Whole course',
      hint: moduleOnly ? 'You teach this course at module level.' : undefined,
    },
    ...(selectedKind === 'link' ? [{ name: 'url', label: 'Web address', required: true, span: true, placeholder: 'https://…' }] : []),
    { name: 'description', label: 'Description', type: 'textarea', span: true, rows: 3 },
    {
      name: 'isPublished',
      label: selectedBatch ? 'Published — visible to the batch' : 'Published — visible to every student of the course',
      type: 'checkbox',
      hint: 'Students are notified when it is published. Leave unticked to save a draft only you can see.',
    },
  ];

  return (
    <FormModal
      open={open}
      title={typed ? `${material ? 'Edit' : 'Upload'} ${typed.noun}` : material ? 'Edit course material' : 'Add course material'}
      submitLabel={material ? 'Save changes' : typed ? `Upload ${typed.noun}` : selectedKind === 'link' ? 'Add link' : 'Upload'}
      fields={fields}
      initialValues={{
        kind: selectedKind,
        title: material?.title ?? '',
        courseId: selectedCourse,
        batchId: String(initialBatch),
        moduleId: material?.moduleId ? String(material.moduleId) : (defaultModuleId ?? ''),
        url: material?.url ?? '',
        description: material?.description ?? '',
        isPublished: material?.isPublished ?? true,
      }}
      validate={(values) => ({
        file: (values.kind ?? selectedKind) === 'file' && !material && !file ? 'Choose the file to upload' : null,
      })}
      onValuesChange={(values) => {
        if (values.courseId !== selectedCourse) setCourseId(values.courseId);
        if (values.batchId !== selectedBatch) setBatchId(values.batchId);
        if (values.kind && values.kind !== selectedKind) setKind(values.kind);
      }}
      onSubmit={async (values) => {
        const body = toFormData(
          {
            kind: material ? undefined : (values.kind ?? selectedKind),
            fileType,
            title: values.title,
            courseId: values.courseId,
            batchId: values.batchId || '',
            moduleId: values.moduleId || '',
            url: selectedKind === 'link' ? values.url : undefined,
            description: values.description,
            isPublished: values.isPublished,
          },
          { file: selectedKind === 'file' ? file : null },
        );
        setProgress(file ? 0 : null);
        try {
          const res = material
            ? await upload(`${base}/materials/${material.id}`, body, { method: 'PUT', onProgress: setProgress })
            : await upload(`${base}/materials`, body, { onProgress: setProgress });
          const noun = typed?.title ?? 'Material';
          toast.success(material ? `${noun} updated` : values.isPublished ? `${noun} shared with students` : 'Draft saved');
          return res.data;
        } finally {
          setProgress(null);
        }
      }}
      onSuccess={onSaved}
      onClose={close}
    >
      {(form) =>
        selectedKind === 'file' && (
          <div className="stack" style={{ gap: 10 }}>
            <span className="field__label">
              {material ? 'Replace the file (optional)' : 'File'} {!material && <span className="req">*</span>}
            </span>
            <FileDrop
              accept={typed?.accept ?? MATERIAL_ACCEPT}
              maxBytes={MAX_MATERIAL_BYTES}
              file={file}
              onChange={(f) => {
                setFile(f);
                form.setErrors((e) => ({ ...e, file: undefined }));
                if (!form.values.title) form.setValues((v) => ({ ...v, title: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') }));
              }}
              hint={
                material?.fileName && !file
                  ? `Current file: ${material.fileName}`
                  : (typed?.hint ?? 'PDF, Word, PowerPoint, Excel, ZIP, text or image · max 100 MB')
              }
              error={form.errors.file}
            />
            {progress !== null && (
              <div className="upload-progress" aria-live="polite">
                <ProgressBar value={progress} label="Upload progress" />
                <span className="num">{progress}%</span>
              </div>
            )}
          </div>
        )
      }
    </FormModal>
  );
}
