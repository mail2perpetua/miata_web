import { FormModal, useToast } from '@/components';
import { api } from '@/services/api';
import { linkPlatform } from './meetings';

/**
 * A weekly session's class links: the Google Meet / Zoom / Teams class it is held in, and its recording. `base` is the
 * portal ('/professor' or '/admin'); `session` a lesson (`id`, `title`/`topic`, `meetingUrl`, `recordingUrl`).
 * Leaving a field empty removes that link. Students taking the module are notified when a link is added.
 */
export function SessionLinksModal({ base, session, onClose, onSaved }) {
  const toast = useToast();
  return (
    <FormModal
      open={Boolean(session)}
      size="md"
      title={`Class links — ${session?.topic ?? session?.title ?? ''}`}
      submitLabel="Save links"
      fields={[
        {
          name: 'meetingUrl',
          label: 'Online class link',
          span: true,
          placeholder: 'https://meet.google.com/… · https://zoom.us/j/… · https://teams.microsoft.com/…',
          hint: 'Google Meet, Zoom or Microsoft Teams. Students join the class from their timetable.',
        },
        {
          name: 'recordingUrl',
          label: 'Recording link',
          span: true,
          placeholder: 'https://…',
          hint: 'Where students can watch the class again (any https address).',
        },
      ]}
      initialValues={{ meetingUrl: session?.meetingUrl ?? '', recordingUrl: session?.recordingUrl ?? '' }}
      validate={(values) => ({
        meetingUrl: values.meetingUrl.trim() && !linkPlatform(values.meetingUrl) ? 'Use a Google Meet, Zoom or Microsoft Teams link' : null,
      })}
      onSubmit={async (values) => {
        const res = await api.put(`${base}/sessions/${session.id}/links`, {
          meetingUrl: values.meetingUrl.trim() || null,
          recordingUrl: values.recordingUrl.trim() || null,
        });
        toast.success('Class links saved');
        return res.data;
      }}
      onSuccess={onSaved}
      onClose={onClose}
    />
  );
}
