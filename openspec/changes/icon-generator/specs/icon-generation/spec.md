# Icon Generation Specification

## Purpose

Client-side tool that turns one uploaded image into 8 square PNG app icons
(16–1024 px) plus a multi-resolution `favicon.ico`, delivered individually and as
a `app-icons.zip` bundle. No network round-trips; all processing via Canvas.

## Requirements

### Requirement: Single Image Intake

The system SHALL accept exactly one image via drag-and-drop or file picker.
Accepted formats: PNG, JPEG, WebP, AVIF, HEIC. Max file size 50 MB; max input
dimension 16384 px.

#### Scenario: Valid image uploaded

- GIVEN a supported image under 50 MB and ≤16384 px per side
- WHEN the user drops or picks the file
- THEN the tool decodes it and advances to processing

#### Scenario: Unsupported format

- GIVEN a GIF or BMP file
- WHEN the user attempts to upload
- THEN a clear format-error message renders
- AND the upload state resets so the user can retry

#### Scenario: Oversized or too-large-dimension file

- GIVEN a file exceeding 50 MB or a side >16384 px
- WHEN the user attempts to upload
- THEN an explicit limit-error renders and retry is offered

#### Scenario: HEIC input

- GIVEN a HEIC file the browser can decode
- WHEN uploaded
- THEN it is decoded and processed like any other supported format

### Requirement: Center-Crop to Square

Non-square inputs SHALL be center-cropped to a square before resizing. The tool
SHALL communicate the cropping in the UI before or during preview.

#### Scenario: Landscape input

- GIVEN a 4000×3000 photo
- WHEN processing starts
- THEN a 3000×3000 center crop is used as the source

#### Scenario: Square input

- GIVEN a 512×512 PNG
- WHEN processing starts
- THEN no cropping occurs and a "no crop needed" note is shown

### Requirement: Eight Resized PNG Outputs

From the square source the system MUST produce PNGs at 16, 32, 48, 64, 128,
256, 512, and 1024 px using `imageSmoothingQuality: 'high'`.

#### Scenario: Standard downscale

- GIVEN a 2000×2000 square source
- WHEN encoding runs
- THEN all 8 PNGs render at their exact target sizes

#### Scenario: Upscale below source

- GIVEN a 256×256 source
- WHEN the 512 and 1024 outputs are generated (upscaled)
- THEN an upscale warning renders without blocking

#### Scenario: Tiny input upscale

- GIVEN a 10×10 transparent PNG
- WHEN the 1024 output is generated
- THEN it is upscaled with a visible warning and alpha preserved

#### Scenario: Minimum 1×1 input

- GIVEN a 1×1 PNG
- WHEN processing runs
- THEN all 8 outputs are valid 1×1-upscaled PNGs

#### Scenario: Maximum input

- GIVEN a 16384×16384 image
- WHEN processing runs
- THEN all 8 outputs complete client-side without failure

### Requirement: ICO Generation

The system MUST emit a valid `favicon.ico` containing PNG-embedded entries for
16, 32, and 48 px, assembled via a dependency-free `buildIco()` binary routine.

#### Scenario: Valid ICO bytes

- GIVEN the three PNG byte payloads
- WHEN `buildIco` assembles them
- THEN the file has a correct ICONDIR header, 16-byte entries, and valid PNG sigs

#### Scenario: Transparent alpha in ICO

- GIVEN a transparent 32×32 PNG
- WHEN included in the ICO
- THEN alpha is preserved in the embedded PNG payload

### Requirement: SizeGrid Preview

The system MUST render a responsive labeled grid of all 8 outputs. Each tile
shows the size label and a pixel-accurate preview; small sizes render with
`image-rendering: pixelated`.

#### Scenario: Grid display

- GIVEN all 8 PNGs are generated
- WHEN the preview renders
- THEN 8 tiles appear, each labeled (e.g. "16×16") with an individual download button

### Requirement: Download Options

The system MUST offer "Download All (ZIP)" (`app-icons.zip` containing all 8
PNGs + `favicon.ico`), "Download favicon.ico", and per-size downloads. All via
client-side Blob URLs.

#### Scenario: Download All

- GIVEN generated outputs exist
- WHEN the user clicks Download All
- THEN a `app-icons.zip` Blob downloads with all 8 PNGs and the ICO

#### Scenario: Single-size download

- GIVEN the SizeGrid is shown
- WHEN a tile's download button is clicked
- THEN only that PNG Blob downloads

### Requirement: Metadata Warning

The system MUST surface the same EXIF/ICC-stripped Canvas warning used by
image-converter.

#### Scenario: EXIF-bearing input

- GIVEN a JPEG with EXIF
- WHEN processing completes
- THEN the metadata-loss warning renders in the UI

### Requirement: Reset

A "Start Over" / "New Image" action MUST clear all state and return to the
upload view without confirmation.

#### Scenario: Start Over

- GIVEN processed outputs are displayed
- WHEN the user clicks Start Over
- THEN state clears and the upload UI returns

### Requirement: Error and Fallback States

Invalid files, processing failures, and unavailable Canvas MUST each produce a
clear, recoverable message.

#### Scenario: Processing failure

- GIVEN a decode error mid-flow
- WHEN it occurs
- THEN an error state with a retry action renders

#### Scenario: Canvas unavailable

- GIVEN a browser without Canvas support
- WHEN the tool loads
- THEN a graceful degradation message renders instead of the uploader