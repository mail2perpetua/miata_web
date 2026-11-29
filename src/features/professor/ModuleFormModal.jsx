import { FormModal, useToast } from '@/components';
import { useFetch } from '@/hooks/useFetch';
import { api } from '@/services/api';

/**
 * Add a module to a course the professor teaches (module = null), or rename / describe one of their modules. A module
 * professor becomes the new module's professor; courses taught only through a batch are not offered (the API refuses).
 */
export function ModuleFormModal({ open, module, defaultCourseId, onClose, onSaved }) {
  const toast = useToast();
  const courses = useFetch(open && !module ? '/professor/courses' : null);
  const options = (courses.data ?? []).filter((c) => c.isActive && (c.wholeCourse || c.modules.length > 0));

  return (
    <FormModal
      open={open}
      size="md"
      title={module ? 'Edit module' : 'Add module'}
      submitLabel={module ? 'Save changes' : 'Add module'}
      fields={[
        ...(module
          ? []
          : [
              {
                name: 'courseId',
                label: 'Course',
                type: 'select',
                required: true,
                span: true,
                options: options.map((c) => ({ value: c.id, label: `${c.title} (${c.code})` })),
                hint:
                  courses.data && !options.length
                    ? 'You teach no course as a whole or through its modules.'
                    : 'It is added at the end of the course.',
              },
            ]),
        { name: 'title', label: 'Module title', required: true, span: true, placeholder: 'e.g. Musculoskeletal ultrasound' },
        { name: 'description', label: 'Description', type: 'textarea', span: true, rows: 4 },
      ]}
      initialValues={{
        courseId: defaultCourseId ? String(defaultCourseId) : '',
        title: module?.title ?? '',
        description: module?.description ?? '',
      }}
      onSubmit={async (values) => {
        const body = { title: values.title, description: values.description || null };
        const res = module
          ? await api.put(`/professor/modules/${module.id}`, body)
          : await api.post(`/professor/courses/${values.courseId}/modules`, body);
        toast.success(module ? 'Module updated' : `Module “${values.title}” added`);
        return res.data;
      }}
      onSuccess={onSaved}
      onClose={onClose}
    />
  );
}

/** Add or edit a curriculum topic of a module (title, length, content). */
export function TopicFormModal({ moduleId, topic, open, onClose, onSaved }) {
  const toast = useToast();
  return (
    <FormModal
      open={open}
      size="md"
      title={topic ? 'Edit topic' : 'Add topic'}
      submitLabel={topic ? 'Save changes' : 'Add topic'}
      fields={[
        { name: 'title', label: 'Topic title', required: true, span: true },
        { name: 'durationMinutes', label: 'Length (minutes)', type: 'number' },
        { name: 'content', label: 'Content / notes', type: 'textarea', span: true, rows: 5 },
      ]}
      initialValues={{ title: topic?.title ?? '', durationMinutes: topic?.durationMinutes ?? '', content: topic?.content ?? '' }}
      onSubmit={async (values) => {
        const body = {
          title: values.title,
          durationMinutes: values.durationMinutes ? Number(values.durationMinutes) : null,
          content: values.content || null,
        };
        const res = topic
          ? await api.put(`/professor/topics/${topic.id}`, body)
          : await api.post(`/professor/modules/${moduleId}/topics`, body);
        toast.success(topic ? 'Topic updated' : 'Topic added');
        return res.data;
      }}
      onSuccess={onSaved}
      onClose={onClose}
    />
  );
}
