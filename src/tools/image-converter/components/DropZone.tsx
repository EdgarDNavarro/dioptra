import { useRef, useState } from 'react'
import type { DragEvent, KeyboardEvent } from 'react'
import { Upload } from 'lucide-react'
import { detectFormat, isSupportedInput } from '../core/pure'

interface DropZoneProps {
  onAddFiles: (files: File[]) => void
  fileCount: number
  disabled?: boolean
  /** When false, only the first file is accepted (default true for backward compat). */
  multiple?: boolean
}

export function DropZone({ onAddFiles, fileCount, disabled, multiple = true }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [skipped, setSkipped] = useState(0)

  function handleFiles(files: FileList | File[]) {
    const list = Array.from(files)
    const accepted = multiple ? list : list.slice(0, 1)
    const supported = accepted.filter((file) => isSupportedInput(detectFormat(file)))
    setSkipped(list.length - supported.length)
    if (supported.length > 0) onAddFiles(supported)
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    if (disabled) return
    handleFiles(event.dataTransfer.files)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      inputRef.current?.click()
    }
  }

  return (
    <div
      className={`drop-zone cursor-target${dragging ? ' drop-zone--dragging' : ''}`}
      role="button"
      aria-label="Add images"
      tabIndex={disabled ? -1 : 0}
      onClick={() => {
        if (!disabled) inputRef.current?.click()
      }}
      onKeyDown={handleKeyDown}
      onDragOver={(event) => {
        event.preventDefault()
        if (!disabled) setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        className="drop-zone__input"
        type="file"
        accept="image/*"
        multiple={multiple}
        disabled={disabled}
        style={{ display: 'none' }}
        onChange={(event) => {
          if (event.target.files) handleFiles(event.target.files)
          event.target.value = ''
        }}
      />
      <Upload size={36} aria-hidden="true" className="drop-zone__icon" />
      <p className="drop-zone__prompt">
        {dragging ? 'Release to add files' : 'Drag images here or click to browse'}
      </p>
      <p className="drop-zone__count">
        {fileCount === 0 ? 'No files added' : `${fileCount} file${fileCount === 1 ? '' : 's'} added`}
      </p>
      {skipped > 0 && <p className="drop-zone__skipped">{skipped} unsupported file(s) skipped</p>}
    </div>
  )
}
