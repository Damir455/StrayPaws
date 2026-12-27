import { classNames } from "../utils/format";

const STATUS_STYLES = {
  Available: "bg-green-100 text-green-800",
  Adopted: "bg-blue-100 text-blue-800",
  "In Foster Care": "bg-purple-100 text-purple-800",
  Rescued: "bg-teal-100 text-teal-800",
  Pending: "bg-amber-100 text-amber-800",
  "In Progress": "bg-blue-100 text-blue-800",
  Approved: "bg-green-100 text-green-800",
  Rejected: "bg-red-100 text-red-700",
  Archived: "bg-gray-200 text-gray-700",
  Normal: "bg-gray-100 text-gray-700",
  High: "bg-orange-100 text-orange-800",
  Emergency: "bg-red-100 text-red-700",
  Adoption: "bg-green-50 text-green-800 ring-1 ring-inset ring-green-200",
  Fostering: "bg-purple-50 text-purple-800 ring-1 ring-inset ring-purple-200",
  Citizen: "bg-green-100 text-green-800",
  Volunteer: "bg-blue-100 text-blue-800",
  Shelter: "bg-purple-100 text-purple-800",
};

function StatusBadge({ status, className = "" }) {
  if (!status) return null;
  return (
    <span
      className={classNames(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        STATUS_STYLES[status] || "bg-gray-100 text-gray-700",
        className
      )}
    >
      {status}
    </span>
  );
}

export default StatusBadge;
