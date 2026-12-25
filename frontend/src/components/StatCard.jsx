import { Link } from "react-router-dom";

const TONES = {
  green: "bg-green-100 text-green-800",
  orange: "bg-orange-100 text-orange-700",
  red: "bg-red-100 text-red-700",
  blue: "bg-blue-100 text-blue-700",
  teal: "bg-teal-100 text-teal-700",
  purple: "bg-purple-100 text-purple-700",
  gray: "bg-gray-100 text-gray-700",
};

function StatCard({ label, value, icon = "🐾", tone = "green", hint, to }) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-gray-600">{label}</p>
        <span
          aria-hidden="true"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg ${TONES[tone] || TONES.green}`}
        >
          {icon}
        </span>
      </div>
      <p className="mt-2 text-4xl font-bold text-green-900">{value ?? 0}</p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="card card-body block transition-shadow hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2"
      >
        {inner}
      </Link>
    );
  }

  return <div className="card card-body">{inner}</div>;
}

export default StatCard;
