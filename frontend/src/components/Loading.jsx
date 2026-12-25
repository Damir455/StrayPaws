import { classNames } from "../utils/format";

export function Spinner({ className = "h-5 w-5" }) {
  return (
    <svg
      className={classNames("animate-spin", className)}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path
        d="M22 12a10 10 0 0 0-10-10"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function PageLoader({ label = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-4 py-20 text-green-800" role="status">
      <Spinner className="h-8 w-8" />
      <p className="text-sm font-medium text-gray-600">{label}</p>
    </div>
  );
}
