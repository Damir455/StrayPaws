import { classNames } from "../utils/format";

const STYLES = {
  success: "border-green-200 bg-green-50 text-green-800",
  error: "border-red-200 bg-red-50 text-red-800",
  info: "border-sky-200 bg-sky-50 text-sky-800",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
};

const ICONS = {
  success: "✅",
  error: "⚠️",
  info: "ℹ️",
  warning: "⚠️",
};

function Alert({ type = "info", children, onClose, className = "" }) {
  if (!children) return null;
  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={classNames(
        "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm leading-relaxed",
        STYLES[type] || STYLES.info,
        className
      )}
    >
      <span aria-hidden="true" className="mt-0.5 shrink-0">
        {ICONS[type] || ICONS.info}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded p-0.5 text-current/70 hover:bg-black/5 hover:text-current"
          aria-label="Dismiss message"
        >
          ✕
        </button>
      )}
    </div>
  );
}

export default Alert;
