import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/useAuth";
import Alert from "../components/Alert";
import PageLoader from "../components/Loading";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import { formatDate } from "../utils/format";

const ROLE_INTRO = {
  Citizen: "Track your reports and adoption or fostering applications in one place.",
  Volunteer: "Coordinate rescues and help review adoption and fostering applications.",
  Shelter: "An overview of animals, people, reports and applications across StrayPaws.",
};

// Keys match the `stats` object returned by GET /api/dashboard.
const CARD_CONFIG = {
  Citizen: [
    { key: "totalReports", label: "Total Reports Submitted", icon: "📝", tone: "green", to: "/profile" },
    { key: "activeReports", label: "Active Reports", icon: "📡", tone: "orange", to: "/reports" },
    { key: "totalApplications", label: "Submitted Applications", icon: "📨", tone: "blue", to: "/profile" },
    { key: "approvedApplications", label: "Approved Applications", icon: "✅", tone: "green", to: "/profile" },
  ],
  Volunteer: [
    { key: "pendingReports", label: "Pending Reports", icon: "⏳", tone: "orange", to: "/reports" },
    { key: "inProgressReports", label: "Reports Being Handled", icon: "🤝", tone: "blue", to: "/reports" },
    { key: "rescuedReports", label: "Rescued Animals", icon: "🏥", tone: "teal", to: "/reports" },
    { key: "pendingApplications", label: "Pending Applications", icon: "📋", tone: "green", to: "/applications" },
  ],
  Shelter: [
    { key: "totalUsers", label: "Registered Users", icon: "👥", tone: "blue", to: "/admin/users" },
    { key: "totalAnimals", label: "Total Animals", icon: "🐾", tone: "green", to: "/admin/animals" },
    { key: "availableAnimals", label: "Available Animals", icon: "🏡", tone: "green", to: "/admin/animals" },
    { key: "activeReports", label: "Active Reports", icon: "📡", tone: "orange", to: "/reports" },
    { key: "pendingApplications", label: "Pending Applications", icon: "📋", tone: "green", to: "/applications" },
  ],
};

const QUICK_LINKS = {
  Citizen: [
    { to: "/report", label: "Report an Animal", primary: true },
    { to: "/adoption", label: "Browse Animals" },
    { to: "/profile", label: "My Profile & Applications" },
  ],
  Volunteer: [
    { to: "/reports", label: "View Active Reports", primary: true },
    { to: "/applications", label: "Review Applications" },
    { to: "/adoption", label: "Browse Animals" },
  ],
  Shelter: [
    { to: "/admin/animals", label: "Manage Animals", primary: true },
    { to: "/applications", label: "Review Applications" },
    { to: "/admin/users", label: "Manage Users" },
    { to: "/reports", label: "Active Reports" },
  ],
};

function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    api
      .get("/api/dashboard")
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load your dashboard.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function retryLoad() {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  if (loading) {
    return (
      <div className="page-shell">
        <div className="container-page">
          <PageLoader label="Loading your dashboard..." />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page-shell">
        <div className="container-page max-w-2xl">
          <Alert type="error">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{error || "Could not load your dashboard."}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={retryLoad}>
                Try again
              </button>
            </div>
          </Alert>
        </div>
      </div>
    );
  }

  const role = data.role;
  const cards = CARD_CONFIG[role] || CARD_CONFIG.Citizen;
  const quickLinks = QUICK_LINKS[role] || QUICK_LINKS.Citizen;
  const stats = data.stats || {};

  return (
    <div className="page-shell">
      <div className="container-page">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">{role} dashboard</p>
            <h1 className="page-title mt-1">Welcome back, {user?.name || "friend"}!</h1>
            <p className="mt-2 max-w-2xl text-gray-600">{ROLE_INTRO[role]}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={role} />
            {user?.createdAt && (
              <span className="text-sm text-gray-500">Member since {formatDate(user.createdAt)}</span>
            )}
          </div>
        </header>

        <div className="mt-6 flex flex-wrap gap-3">
          {quickLinks.map((link, index) => (
            <Link
              key={link.to}
              to={link.to}
              className={`btn btn-sm ${link.primary || index === 0 ? "btn-primary" : "btn-secondary"}`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <section aria-label="Statistics" className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <StatCard
              key={card.key}
              label={card.label}
              value={stats[card.key]}
              icon={card.icon}
              tone={card.tone}
              to={card.to}
            />
          ))}
        </section>
      </div>
    </div>
  );
}

export default Dashboard;
