import { useEffect, useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { DownloadButton } from "./components/DownloadButton";
import { DropZone } from "./components/DropZone";
import { FileList } from "./components/FileList";
import { BrowserCanvasAdapter } from "./core/canvas";
import type { CanvasAdapter } from "./core/canvas";
import { detectAvifSupport } from "./core/capabilities";
import { createZip } from "./core/zip";
import { useConverter } from "./useConverter";
import { SUPPORTED_OUTPUT_FORMATS } from "./core/pure";
import type { OutputFormat } from "./core/pure";
import { PRESET_BACKGROUNDS } from "./components/BackgroundColorDialog";
import DepthCarousel from "../../components/depth-carousel/DepthCarousel";
import TargetCursor from "../../components/target-cursor/TargetCursor";
import ElasticSlider from "../../components/elastic-slider/ElasticSlider";

const defaultAdapter = new BrowserCanvasAdapter();

const FORMAT_LABELS: Record<OutputFormat, string> = {
    png: "PNG",
    jpeg: "JPEG",
    webp: "WebP",
    avif: "AVIF",
};

interface ConverterPageProps {
    adapter?: CanvasAdapter;
}

export function ConverterPage({
    adapter = defaultAdapter,
}: ConverterPageProps) {
    const {
        batchStatus,
        files,
        targetFormat,
        quality,
        batchError,
        pendingBackground,
        setTargetFormat,
        setQuality,
        addFiles,
        removeFile,
        clearAll,
        convert,
        abort,
        resolveBackground,
    } = useConverter({ adapter });

    const [avifEnabled, setAvifEnabled] = useState(false);
    const [zip, setZip] = useState<Blob>();
    const [zipping, setZipping] = useState(false);
    const [bgColor, setBgColor] = useState("#ffffff");
    const [outputUrls, setOutputUrls] = useState<Map<string, string>>(
        new Map(),
    );

    const converting = batchStatus === "converting";
    const doneFiles = useMemo(
        () => files.filter((file) => file.status === "done" && file.output),
        [files],
    );
    const completedCount = files.filter(
        (file) => file.status === "done" || file.status === "error",
    ).length;

    useEffect(() => {
        let cancelled = false;
        void detectAvifSupport().then((ok) => {
            if (!cancelled) setAvifEnabled(ok);
        });
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        const nextUrls = new Map<string, string>();
        for (const file of doneFiles) {
            if (file.output) {
                const existing = outputUrls.get(file.id);
                if (existing) {
                    nextUrls.set(file.id, existing);
                } else {
                    nextUrls.set(file.id, URL.createObjectURL(file.output));
                }
            }
        }
        for (const [id, url] of outputUrls) {
            if (!nextUrls.has(id)) {
                URL.revokeObjectURL(url);
            }
        }
        setOutputUrls(nextUrls);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [doneFiles]);

    useEffect(() => {
        return () => {
            for (const url of outputUrls.values()) {
                URL.revokeObjectURL(url);
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (doneFiles.length === 0) return;
        let cancelled = false;
        setZipping(true);
        createZip(
            doneFiles.map((file) => ({
                name: file.filename ?? `${file.file.name}.out`,
                blob: file.output!,
            })),
        )
            .then((blob) => {
                if (!cancelled) setZip(blob);
            })
            .catch(() => {
                if (!cancelled) setZip(undefined);
            })
            .finally(() => {
                if (!cancelled) setZipping(false);
            });
        return () => {
            cancelled = true;
        };
    }, [doneFiles]);

    const handleApplyBackgroundToAll = () => {
        if (pendingBackground) {
            resolveBackground(bgColor);
        }
    };

    useEffect(() => {
        if (pendingBackground) {
            resolveBackground(bgColor);
        }
    }, [pendingBackground, bgColor, resolveBackground]);

    const carouselItems = useMemo(
        () =>
            doneFiles
                .filter((file) => outputUrls.has(file.id))
                .map((file) => ({
                    image: outputUrls.get(file.id)!,
                    alt: file.filename ?? file.file.name,
                })),
        [doneFiles, outputUrls],
    );

    return (
        <>
            <TargetCursor cursorColor="#a855f7" />
            <div
                style={{
                    margin: "0 auto",
                    padding: "var(--sp-5)",
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(120px, 1fr))",
                    width: "100%",
                    gap: "var(--sp-6)"
                }}
            >
                <div
                  style={{
                    flex: 1
                  }}
                >
                
                  <div
                      style={{
                          background: "var(--bg-elevated)",
                          border: "1px solid var(--border-subtle)",
                          borderRadius: "var(--radius-lg)",
                          padding: "var(--sp-4)",
                          marginBottom: "var(--sp-4)",
                      }}
                  >
                      <label
                          style={{
                              display: "block",
                              fontSize: "var(--fs-sm)",
                              color: "var(--text-dimmed)",
                              marginBottom: "var(--sp-2)",
                              fontWeight: 600,
                          }}
                      >
                          Output format
                      </label>
                      <div
                          style={{
                              display: "flex",
                              gap: "var(--sp-2)",
                              flexWrap: "wrap",
                              marginBottom: "var(--sp-3)",
                          }}
                      >
                          {SUPPORTED_OUTPUT_FORMATS.map((format) => {
                              const isAvif = format === "avif";
                              const disabled = isAvif && !avifEnabled;
                              return (
                                  <button
                                      key={format}
                                      type="button"
                                      className="cursor-target"
                                      disabled={disabled || converting}
                                      title={
                                          disabled
                                              ? "AVIF requires a supporting browser"
                                              : undefined
                                      }
                                      onClick={() => setTargetFormat(format)}
                                      style={{
                                          padding: "var(--sp-2) var(--sp-4)",
                                          borderRadius: "var(--radius-full)",
                                          border:
                                              format === targetFormat
                                                  ? "2px solid var(--color-primary)"
                                                  : "1px solid var(--border-subtle)",
                                          background:
                                              format === targetFormat
                                                  ? "rgba(168,85,247,0.15)"
                                                  : "var(--bg-elevated)",
                                          color: disabled
                                              ? "var(--text-dimmed)"
                                              : format === targetFormat
                                                ? "var(--color-primary)"
                                                : "var(--text-primary)",
                                          cursor: "none",
                                          fontSize: "var(--fs-sm)",
                                          fontWeight:
                                              format === targetFormat ? 600 : 500,
                                          opacity: disabled ? 0.5 : 1,
                                          transition:
                                              "all var(--transition-fast)",
                                      }}
                                  >
                                      {FORMAT_LABELS[format]}
                                  </button>
                              );
                          })}
                      </div>

                      {targetFormat !== "png" && (
                          <>
                              <label
                                  style={{
                                      display: "block",
                                      fontSize: "var(--fs-sm)",
                                      color: "var(--text-dimmed)",
                                      marginBottom: "var(--sp-2)",
                                      fontWeight: 600,
                                  }}
                              >
                                  Quality
                              </label>
                              <div style={{ margin: "0 var(--sp-8) var(--sp-3) var(--sp-8)" }}>
                                  <ElasticSlider
                                      value={Math.round(quality * 100)}
                                      onChange={(v) => setQuality(v / 100)}
                                      min={0}
                                      max={100}
                                      step={1}
                                      leftIcon={<Minus size={16} className="elastic-slider__icon" />}
                                      rightIcon={<Plus size={16} className="elastic-slider__icon" />}
                                  />
                              </div>
                          </>
                      )}

                      {targetFormat !== "png" && (
                          <>
                              <label
                                  style={{
                                      display: "block",
                                      fontSize: "var(--fs-sm)",
                                      color: "var(--text-dimmed)",
                                      marginBottom: "var(--sp-2)",
                                      fontWeight: 600,
                                  }}
                              >
                                  Background color (for transparent images)
                              </label>
                              <div
                                  style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "var(--sp-3)",
                                      flexWrap: "wrap",
                                  }}
                              >
                                  <div
                                      style={{
                                          display: "flex",
                                          gap: "var(--sp-2)",
                                      }}
                                  >
                                      {PRESET_BACKGROUNDS.map((swatch) => (
                                          <button
                                              key={swatch.value}
                                              type="button"
                                              className="cursor-target"
                                              aria-label={swatch.label}
                                              onClick={() =>
                                                  setBgColor(swatch.value)
                                              }
                                              style={{
                                                  width: 32,
                                                  height: 32,
                                                  borderRadius:
                                                      "var(--radius-full)",
                                                  background: swatch.value,
                                                  border:
                                                      bgColor === swatch.value
                                                          ? "2px solid var(--color-primary)"
                                                          : "2px solid var(--border-subtle)",
                                                  cursor: "pointer",
                                                  boxShadow:
                                                      bgColor === swatch.value
                                                          ? "0 0 10px rgba(168,85,247,0.3)"
                                                          : "none",
                                                  transition:
                                                      "all var(--transition-fast)",
                                              }}
                                          />
                                      ))}
                                  </div>
                                  <label
                                      className="cursor-target"
                                      style={{
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "var(--sp-1)",
                                          cursor: "pointer",
                                          padding: "var(--sp-1) var(--sp-2)",
                                          borderRadius: "var(--radius-sm)",
                                          border: "1px solid var(--border-subtle)",
                                          fontSize: "var(--fs-sm)",
                                      }}
                                  >
                                      <span
                                          style={{
                                              width: 16,
                                              height: 16,
                                              borderRadius: "var(--radius-full)",
                                              background: bgColor,
                                              border: "1px solid var(--border-subtle)",
                                          }}
                                      />
                                      <input
                                          type="color"
                                          value={bgColor}
                                          onChange={(e) =>
                                              setBgColor(e.target.value)
                                          }
                                          style={{
                                              width: 0,
                                              height: 0,
                                              opacity: 0,
                                              position: "absolute",
                                          }}
                                      />
                                      Custom
                                  </label>
                              </div>
                          </>
                      )}
                  </div>

                  <div
                      style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "var(--sp-4)",
                      }}
                  >
                      <DropZone
                          onAddFiles={addFiles}
                          fileCount={files.length}
                          disabled={converting}
                      />

                      {batchError && (
                          <p
                              role="alert"
                              style={{
                                  color: "var(--color-danger)",
                                  fontSize: "var(--fs-sm)",
                              }}
                          >
                              {batchError}
                          </p>
                      )}

                      {converting && (
                          <div
                              className="converter-progress"
                              role="progressbar"
                              aria-valuemin={0}
                              aria-valuemax={files.length}
                              aria-valuenow={completedCount}
                              aria-label="Conversion progress"
                          >
                              <div
                                  className="converter-progress__bar"
                                  style={{
                                      width: `${(completedCount / Math.max(files.length, 1)) * 100}%`,
                                  }}
                              />
                              <span className="converter-progress__label">
                                  Converting {completedCount}/{files.length}
                              </span>
                          </div>
                      )}

                      

                      <div
                          style={{
                              display: "flex",
                              gap: "var(--sp-3)",
                              width: "100%",
                              marginTop: "var(--sp-3)",
                          }}
                      >
                          <Button
                              disabled={files.length === 0 || converting}
                              onClick={convert}
                              className="cursor-target"
                              style={{
                                  flex: 1,
                                  padding: "var(--sp-3) var(--sp-6)",
                                  fontSize: "var(--fs-base)",
                                  cursor: "none",
                              }}
                          >
                              {converting ? "Converting…" : "Convert"}
                          </Button>
                          {converting && (
                              <Button variant="ghost" className="cursor-target" onClick={abort}>
                                  Abort
                              </Button>
                          )}
                          {!converting && files.length > 0 && (
                              <Button variant="ghost" className="cursor-target" onClick={clearAll}>
                                  Clear all
                              </Button>
                          )}
                          {doneFiles.length > 0 &&
                              (zip ? (
                                  <DownloadButton
                                      blob={zip}
                                      filename="image-converter.zip"
                                      label="Download All (ZIP)"
                                      variant="ghost"
                                  />
                              ) : (
                                  <Button variant="ghost" disabled className="cursor-target">
                                      {zipping ? "Packaging…" : "Preparing…"}
                                  </Button>
                              ))}
                      </div>

                      <FileList files={files} onRemove={removeFile} />

                      {converting &&
                          doneFiles.length === 0 &&
                          files.length > 0 && (
                              <div
                                  role="status"
                                  aria-label="Converting…"
                                  style={{ display: "flex", gap: "var(--sp-3)" }}
                              >
                                  <span
                                      style={{
                                          flex: 1,
                                          height: 200,
                                          background: "var(--bg-elevated)",
                                          borderRadius: "var(--radius-md)",
                                      }}
                                  />
                                  <span
                                      style={{
                                          flex: 1,
                                          height: 200,
                                          background: "var(--bg-elevated)",
                                          borderRadius: "var(--radius-md)",
                                      }}
                                  />
                              </div>
                          )}


                  </div>
                </div>

                <section aria-label="Conversion results"  style={{}}>
                    <div
                        style={{
                            fontSize: "var(--fs-sm)",
                            color: "var(--text-dimmed)",
                            marginBottom: "var(--sp-3)",
                            fontWeight: 600,
                        }}
                    >
                        Results ({doneFiles.length})
                    </div>
                    <div style={{ height: carouselItems.length > 1 ? 420 : 'auto' }}>
                        {carouselItems.length > 1 ? (
                            <DepthCarousel
                                items={carouselItems}
                                depth={180}
                                spread={70}
                                tilt={18}
                                visibleCards={4}
                                cardWidth={320}
                                cardHeight={380}
                            />
                        ) : carouselItems.length === 1 ? (
                            <img
                                src={carouselItems[0].image}
                                alt={carouselItems[0].alt}
                                style={{
                                    width: '100%',
                                    maxHeight: 420,
                                    objectFit: 'contain',
                                    borderRadius: 'var(--radius-md)',
                                    background: 'var(--bg-elevated)',
                                }}
                            />
                        ) : null}
                    </div>
                    <div
                        style={{
                            display: "flex",
                            gap: "var(--sp-2)",
                            flexWrap: "wrap",
                            marginTop: "var(--sp-3)",
                        }}
                    >
                        {doneFiles.map((file) => (
                            <DownloadButton
                                key={file.id}
                                blob={file.output!}
                                filename={
                                    file.filename ??
                                    `${file.file.name}.out`
                                }
                                variant="ghost"
                                size="sm"
                            />
                        ))}
                    </div>
                </section>
             
            </div>
        </>
    );
}

export default function ImageConverterPage() {
    return <ConverterPage />;
}
