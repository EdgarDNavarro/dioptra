import { useEffect, useState } from 'react'
import type { FileState } from '../useConverter'
import { DownloadButton } from './DownloadButton'

interface OutputPreviewProps {
  file: FileState
}

/** Converted result preview with dimensions and a per-file download button. */
export function OutputPreview({ file }: OutputPreviewProps) {
  const [url, setUrl] = useState<string>()

  useEffect(() => {
    if (!file.output) {
      setUrl(undefined)
      return
    }
    const objectUrl = URL.createObjectURL(file.output)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file.output])

  if (file.status !== 'done' || !file.output || !url) return null

  const dimensions = file.width && file.height ? `${file.width} × ${file.height}` : undefined

  return (
    <div className="output-preview">
      <img className="output-preview__img" src={url} alt={`${file.file.name} output`} />
      <p className="output-preview__meta">
        {file.file.name} → {dimensions ? `${dimensions} · ` : ''}EXIF/ICC stripped
      </p>
      <DownloadButton blob={file.output} filename={file.filename ?? `${file.file.name}.out`} />
    </div>
  )
}
