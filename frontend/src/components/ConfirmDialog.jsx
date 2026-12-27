import { useEffect } from "react";
import Alert from "./Alert";
import { Spinner } from "./Loading";

function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary",
  loading = false,
  error = "",
  note = null,
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(event) {
      if (event.key === "Escape" && !loading) onClose?.();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, loading, onClose]);

  if (!open) return null;

  const confirmClass = variant === "danger" ? "btn-danger" : "btn-primary";
  const noteValue = note ? note.value || "" : "";
  const noteMissing = Boolean(note && note.required && !noteValue.trim());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40"
        aria-hidden="true"
        onClick={() => {
          if (!loading) onClose?.();
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <h2 id="confirm-dialog-title" className="text-xl font-bold text-green-900">
          {title}
        </h2>
        {description && <p className="mt-2 text-sm leading-relaxed text-gray-600">{description}</p>}

        {error && (
          <Alert type="error" className="mt-4">
            {error}
          </Alert>
        )}

        {note && (
          <div className="mt-4">
            <label htmlFor="confirm-dialog-note" className="label">
              {note.label || "Note"}
              {note.required ? " *" : ""}
            </label>
            <textarea
              id="confirm-dialog-note"
              rows={3}
              value={noteValue}
              onChange={(event) => note.onChange?.(event.target.value)}
              placeholder={note.placeholder || ""}
              maxLength={note.maxLength || 1000}
              disabled={loading}
              className="input"
            />
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${confirmClass}`}
            onClick={onConfirm}
            disabled={loading || noteMissing}
          >
            {loading && <Spinner className="h-4 w-4" />}
            {loading ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
