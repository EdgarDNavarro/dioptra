# Image Resizing Specification

## Purpose

Batch-resize images to exact dimensions via five geometry modes (Fit / Cover / Stretch / Width-only / Height-only), client-side Canvas API, PNG/JPEG output, ZIP download. Zero uploads, zero new dependencies.

## Requirements

### Requirement: Batch Upload

The system MUST accept multiple images via drag-and-drop or file picker. Supported formats: PNG, JPEG, WebP, AVIF. HEIC MUST be rejected with a message directing to Image Converter. Per-file limit: 50 MB. Max dimension: 16384 px. Batch limit: 10 files / 200 MB total.

#### Scenario: Mixed-supported-and-unsupported drop

- GIVEN a drop containing PNG, JPEG, and HEIC files
- WHEN the drop is processed
- THEN supported files enter the queue
- AND unsupported files are skipped with a count message "N files skipped (unsupported)"

#### Scenario: Per-file size exceeded

- GIVEN a 60 MB PNG file
- WHEN dropped
- THEN the file is rejected with "File exceeds 50 MB"

#### Scenario: Batch count exceeded

- GIVEN 12 valid files
- WHEN dropped
- THEN only the first 10 are accepted
- AND a message "Batch limit 10 files" is shown

### Requirement: Resize Modes

The system MUST support five resize modes, each producing exact target dimensions except proportional modes.

#### Scenario: Fit mode

- GIVEN a 2000×1000 source and target 800×600
- WHEN Fit mode is applied
- THEN the image scales to 800×400 centered within 800×600
- AND for JPEG output the letterbox area is filled white

#### Scenario: Cover mode

- GIVEN a 2000×1000 source and target 800×600
- WHEN Cover mode is applied
- THEN the image scales to cover 800×600 and center-crops excess
- AND the result is exactly 800×600

#### Scenario: Stretch mode

- GIVEN a 2000×1000 source and target 800×600
- WHEN Stretch mode is applied
- THEN the image is stretched to 800×600 ignoring aspect ratio

#### Scenario: Width-only mode

- GIVEN a 2000×1000 source and fixed width 800
- WHEN Width-only mode is applied
- THEN the result is 800×400 (height proportional)

#### Scenario: Height-only mode

- GIVEN a 2000×1000 source and fixed height 600
- WHEN Height-only mode is applied
- THEN the result is 1200×600 (width proportional)

### Requirement: Dimension Inputs

The system MUST provide two positive-integer inputs, width × height, each constrained 1–16384. Both MUST be required to enable Resize. Presets 1920×1080, 1280×720, 800×600, 400×300, 200×200, 100×100 fill both inputs on click. Custom input MUST override preset selection.

#### Scenario: Invalid dimensions disable Resize

- GIVEN width is empty or 0 or 17000
- WHEN the user views the Resize button
- THEN the button is disabled
- AND an inline error is shown

#### Scenario: Preset fills inputs

- GIVEN empty inputs
- WHEN the 800×600 preset is clicked
- THEN width=800 and height=600 are set
- AND that preset is marked selected

### Requirement: Mode Info Popup

An info icon (ℹ) next to the mode selector MUST open a Dialog showing mode name, a diagram or text description, and a use-case example. The dialog MUST animate by scaling from the icon position (spring). It MUST close on backdrop click or Escape.

#### Scenario: Open and close info dialog

- GIVEN the mode selector is visible
- WHEN the info icon is clicked
- THEN a dialog scales open from the icon
- AND pressing Escape closes it

### Requirement: Output Format

The system MUST support PNG (lossless) and JPEG (lossy, quality slider 0.1–1.0). The quality slider MUST be visible only when JPEG is selected (reuse ElasticSlider). When Format = JPEG and Mode = Fit, the system MUST show a note "White background added for JPEG output".

#### Scenario: PNG preserves alpha

- GIVEN a transparent PNG processed in Fit mode
- WHEN output format is PNG
- THEN transparency is preserved (no white fill)

#### Scenario: JPEG quality applies

- GIVEN JPEG output at quality 0.3
- WHEN a file is processed
- THEN the encoded JPEG reflects the 0.3 quality setting

### Requirement: Batch Processing

Files MUST be processed sequentially in a queue. The user MUST be able to abort, keeping completed files. Each file MUST show status pending → processing → done/error. A progress indicator MUST show "X of Y files" processed.

#### Scenario: Abort keeps completed files

- GIVEN 5 files queued, 2 done, 1 processing
- WHEN the user clicks Abort
- THEN processing stops
- AND the 2 done files remain available for download

### Requirement: Result Preview

Each result MUST display the resized image at actual pixel dimensions, a dimensions label (e.g. "800×600"), original → resized info, and an individual download button.

#### Scenario: Preview shows true pixels

- GIVEN a file resized to 400×300
- WHEN processing completes
- THEN the preview renders the image at 400×300 actual pixels
- AND the label shows "400×300 (from 2000×1000)"

### Requirement: Download

The system MUST provide "Download All (ZIP)" bundling all results, preserving original filenames with a suffix, ZIP named "resized-images.zip". Individual downloads per file MUST be available.

#### Scenario: ZIP bundles results

- GIVEN 3 completed files: a.png, b.jpg, c.webp
- WHEN the user clicks "Download All (ZIP)"
- THEN a "resized-images.zip" downloads containing the 3 resized files with suffixes

### Requirement: Metadata Warning

The system MUST display the same Canvas metadata-loss warning (EXIF/ICC) as other tools.

#### Scenario: Metadata warning shown

- GIVEN any upload
- WHEN the tool is rendered
- THEN the metadata-loss warning is visible

### Requirement: Upscale Warning

When any source dimension is less than the target dimension, the system MUST show a non-blocking informational warning per file.

#### Scenario: Upscale warning per file

- GIVEN a 100×100 source and target 800×600
- WHEN added to the queue
- THEN a non-blocking "Upscaling: image may appear soft" warning is shown for that file

### Requirement: Reset

"Clear All" MUST return the tool to the upload state. "Start Over" after processing MUST clear results.

#### Scenario: Clear All

- GIVEN queued files not yet processed
- WHEN "Clear All" is clicked
- THEN the tool returns to the empty upload state

### Requirement: Error States

The system MUST show invalid-dimension inline errors and disable Resize. Per-file processing failures MUST show an error card with filename. If all files fail, the system MUST show a message and retry option.

#### Scenario: All files fail

- GIVEN 3 files, all fail processing
- WHEN the queue completes
- THEN a message "All files failed" with a Retry button is shown

### Requirement: Edge Cases

#### Scenario: 1×1 source

- GIVEN a 1×1 source and target 100×100
- WHEN processed in Cover mode
- THEN the result is exactly 100×100 (upscaled)

#### Scenario: 16384×16384 target

- GIVEN any valid source and target 16384×16384
- WHEN processed
- THEN the result is accepted (within limit)

#### Scenario: Portrait to landscape

- GIVEN a 1000×2000 portrait source and target 800×600
- WHEN Fit mode is applied
- THEN the image fits within 800×600 centered with letterbox