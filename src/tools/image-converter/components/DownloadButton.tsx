import { Button } from '../../../components/ui/Button'

interface DownloadButtonProps {
  blob: Blob
  filename: string
  label?: string
  variant?: 'primary' | 'ghost'
  size?: 'sm' | 'md'
}

/** Single-file download via a temporary object-URL anchor. Batch zip download lands in PR5. */
export function DownloadButton({
  blob,
  filename,
  label = 'Download',
  variant = 'primary',
  size = 'sm',
}: DownloadButtonProps) {
  function download() {
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <Button variant={variant} size={size} onClick={download} className="cursor-target">
      {label}
    </Button>
  )
}
