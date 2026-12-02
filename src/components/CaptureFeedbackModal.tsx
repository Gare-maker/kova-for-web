"use client";

import React, { useState } from "react";
import { CheckCircle2, Eye, Download, X } from "lucide-react";
import { saveImageToGalleryOrDownload } from "@/lib/captureProductSnapshot";

export interface SavedCaptureState {
  dataUrl: string;
  fileName: string;
  title: string;
}

interface CaptureFeedbackProps {
  capture: SavedCaptureState | null;
  onDismiss: () => void;
}

export function CaptureFeedback({ capture, onDismiss }: CaptureFeedbackProps) {
  const [viewerOpen, setViewerOpen] = useState(false);

  if (!capture) return null;

  return (
    <>
      {!viewerOpen && (
        <div
          className="kova-capture-toast"
          role="status"
          aria-live="polite"
        >
          <div className="kova-capture-toast__left">
            <span className="kova-capture-toast__icon" aria-hidden="true">
              <CheckCircle2 size={18} />
            </span>
            <span className="kova-capture-toast__msg">
              Product details saved to your gallery.
            </span>
          </div>

          <div className="kova-capture-toast__actions">
            <button
              type="button"
              className="kova-capture-toast__view"
              onClick={() => setViewerOpen(true)}
            >
              <Eye size={14} aria-hidden="true" />
              <span>View Image</span>
            </button>
            <button
              type="button"
              className="kova-capture-toast__close"
              onClick={onDismiss}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {viewerOpen && (
        <div
          className="kova-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Saved product details image"
          onClick={() => setViewerOpen(false)}
        >
          <div
            className="kova-capture-viewer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="kova-share-modal__head">
              <div>
                <h2 className="kova-share-modal__title">Saved Product Image</h2>
                <p className="kova-share-modal__sub">
                  Product details saved to your gallery.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewerOpen(false)}
                className="kova-sheet__close"
                aria-label="Close image preview"
              >
                <X size={16} />
              </button>
            </div>

            <div className="kova-capture-viewer__frame">
              <img
                src={capture.dataUrl}
                alt={`Captured details for ${capture.title}`}
                className="kova-capture-viewer__img"
              />
            </div>

            <div className="kova-capture-viewer__footer">
              <button
                type="button"
                className="kova-secondary-action"
                onClick={() =>
                  saveImageToGalleryOrDownload(
                    capture.dataUrl,
                    capture.fileName,
                    capture.title
                  )
                }
              >
                <Download size={15} aria-hidden="true" />
                <span>Save Again</span>
              </button>
              <button
                type="button"
                className="kova-capture-viewer__done"
                onClick={() => {
                  setViewerOpen(false);
                  onDismiss();
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
