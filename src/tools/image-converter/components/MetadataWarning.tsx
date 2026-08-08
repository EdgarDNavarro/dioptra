/** Persistent, non-dismissible warning rendered in the ToolShell header (design decision 9). */
export function MetadataWarning() {
  return (
    <p className="metadata-warning" role="note">
      EXIF/ICC metadata will be lost — Canvas conversion strips EXIF/ICC data.
    </p>
  )
}
