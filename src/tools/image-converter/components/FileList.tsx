import { Badge } from '../../../components/ui/Badge'
import { detectFormat } from '../core/pure'
import type { FileState } from '../useConverter'

export const STATUS_LABELS: Record<FileState['status'], string> = {
  pending: 'Pending',
  decoding: 'Decoding',
  encoding: 'Encoding',
  'needs-background': 'Background needed',
  done: 'Done',
  error: 'Error',
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

interface FileListProps {
  files: FileState[]
  onRemove: (id: string) => void
}

/** Per-file status cards: pending → decoding → encoding → done/error (spec scenario). */
export function FileList({ files, onRemove }: FileListProps) {
  if (files.length === 0) {
    return <p className="file-list__empty">No files yet — drop images above to get started</p>
  }

  return (
    <ul className="file-list">
      {files.map((file) => (
        <li key={file.id} className="file-card ">
          {file.preview && (
            <img className="file-card__thumb" src={file.preview} alt={file.file.name} />
          )}
          <div className="file-card__meta">
            <span className="file-card__name">{file.file.name}</span>
            <span className="file-card__details">
              {formatFileSize(file.file.size)} · {detectFormat(file.file).toUpperCase()}
            </span>
            {file.error && <span className="file-card__error">{file.error}</span>}
          </div>
          <Badge>{STATUS_LABELS[file.status]}</Badge>
          <button
            type="button"
            className="file-card__remove cursor-target"
            aria-label={`Remove ${file.file.name}`}
            onClick={() => onRemove(file.id)}
          >
            ×
          </button>
        </li>
      ))}
    </ul>
  )
}
