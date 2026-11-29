import { Download, ExternalLink, FileText, Link2 } from 'lucide-react';
import { useApiAction } from '@/hooks/useApiAction';
import { download } from '@/services/api';
import { formatBytes } from '@/utils/format';
import { linkHost, materialType } from './materials';

/**
 * A student's view of one course material as a content row: a file downloads, a link opens in a new tab. `path` is the
 * file's API path (the student's own download route).
 */
export function MaterialRow({ material: m, path }) {
  const { run, busy } = useApiAction();
  const Icon = m.kind === 'link' ? Link2 : FileText;
  const meta = m.kind === 'link' ? linkHost(m.url) : `${materialType(m)} · ${formatBytes(m.fileSize)}`;
  const body = (
    <>
      <Icon aria-hidden="true" />
      <span className="content-row__title">
        {m.title}
        {m.description && (
          <span className="muted" style={{ display: 'block', fontSize: 'var(--fs-xs)', fontWeight: 400 }}>
            {m.description}
          </span>
        )}
      </span>
      <span className="muted nowrap">{meta}</span>
      {m.kind === 'link' ? <ExternalLink aria-hidden="true" size={16} /> : <Download aria-hidden="true" size={16} />}
    </>
  );
  if (m.kind === 'link') {
    return (
      <a className="content-row" href={m.url} target="_blank" rel="noopener noreferrer" aria-label={`${m.title} (opens in a new tab)`}>
        {body}
      </a>
    );
  }
  return (
    <button
      type="button"
      className="content-row"
      style={{ width: '100%', border: 0, background: 'none', textAlign: 'left', cursor: 'pointer' }}
      disabled={busy === 'download'}
      aria-label={`Download ${m.title}`}
      onClick={() => run(() => download(path, undefined, m.fileName), { key: 'download' })}
    >
      {body}
    </button>
  );
}
