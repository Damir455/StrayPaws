import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/useAuth";
import Alert from "../components/Alert";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import PageLoader from "../components/Loading";
import StatusBadge from "../components/StatusBadge";
import { ROLE_VALUES } from "../constants";
import { formatDate, initials } from "../utils/format";

function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");
  const [actionError, setActionError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");

  const [pending, setPending] = useState(null); // { user, role }
  const [dialogLoading, setDialogLoading] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    api
      .get("/api/users")
      .then((data) => {
        if (cancelled) return;
        setUsers(data.users || []);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load users.");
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

  const filteredUsers = users.filter((user) => {
    const needle = search.trim().toLowerCase();
    const matchesSearch =
      !needle ||
      [user.name, user.email, user.phone]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(needle);
    const matchesRole = roleFilter === "All" || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  function requestRoleChange(targetUser, newRole) {
    setSuccess("");
    setActionError("");
    setDialogError("");
    setPending({ user: targetUser, role: newRole });
  }

  async function confirmRoleChange() {
    if (!pending) return;
    setDialogLoading(true);
    setDialogError("");
    try {
      const data = await api.patch(`/api/users/${encodeURIComponent(pending.user.id)}/role`, {
        role: pending.role,
      });
      setUsers((previous) =>
        previous.map((user) =>
          user.id === pending.user.id ? { ...user, ...data.user } : user
        )
      );
      setSuccess(data.message);
      setPending(null);
    } catch (err) {
      setDialogError(err.message || "Could not change the user's role.");
    } finally {
      setDialogLoading(false);
    }
  }

  if (loading) {
    return <PageLoader label="Loading users..." />;
  }

  return (
    <div className="page-shell">
      <div className="container-page">
        <header>
          <p className="eyebrow">Shelter admin</p>
          <h1 className="page-title mt-1">Manage Users</h1>
          <p className="mt-2 max-w-2xl text-gray-600">
            Promote trusted members to Volunteers (rescue coordination and application review) or
            Shelter administrators (full access, including animal and user management). New
            registrations always start as Citizens.
          </p>
        </header>

        {success && (
          <Alert type="success" className="mt-6" onClose={() => setSuccess("")}>
            {success}
          </Alert>
        )}
        {actionError && (
          <Alert type="error" className="mt-6" onClose={() => setActionError("")}>
            {actionError}
          </Alert>
        )}

        <div className="card card-body mt-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="users-search" className="label">
                Search
              </label>
              <input
                id="users-search"
                type="search"
                placeholder="Name, email or phone..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="users-role-filter" className="label">
                Role
              </label>
              <select
                id="users-role-filter"
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
                className="input"
              >
                <option value="All">All roles</option>
                {ROLE_VALUES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600" aria-live="polite">
            Showing {filteredUsers.length} of {users.length} {users.length === 1 ? "user" : "users"}
          </p>
        </div>

        <div className="mt-6">
          {error && (
            <Alert type="error" className="mb-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{error}</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={retryLoad}>
                  Try again
                </button>
              </div>
            </Alert>
          )}

          {!error && filteredUsers.length === 0 && (
            <EmptyState
              icon="👥"
              title="No users found"
              description="No users match your search and role filter."
              action={
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setSearch("");
                    setRoleFilter("All");
                  }}
                >
                  Clear filters
                </button>
              }
            />
          )}

          {filteredUsers.length > 0 && (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th scope="col">User</th>
                      <th scope="col">Contact</th>
                      <th scope="col">Role</th>
                      <th scope="col">Activity</th>
                      <th scope="col">Joined</th>
                      <th scope="col">Change role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => {
                      const isSelf = user.id === currentUser?.id;
                      const otherRoles = ROLE_VALUES.filter((role) => role !== user.role);
                      return (
                        <tr key={user.id} className="hover:bg-gray-50/70">
                          <td>
                            <div className="flex items-center gap-3">
                              <span
                                aria-hidden="true"
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-800"
                              >
                                {initials(user.name)}
                              </span>
                              <div>
                                <p className="font-semibold text-gray-800">
                                  {user.name}
                                  {isSelf && (
                                    <span className="ml-2 rounded bg-green-100 px-1.5 py-0.5 text-[11px] font-bold uppercase text-green-800">
                                      You
                                    </span>
                                  )}
                                </p>
                                <p className="break-all text-xs text-gray-500">{user.email}</p>
                              </div>
                            </div>
                          </td>
                          <td>
                            <p className="text-gray-700">{user.phone || "—"}</p>
                          </td>
                          <td>
                            <StatusBadge status={user.role} />
                          </td>
                          <td>
                            <p className="text-xs text-gray-600">
                              {user.reportsCount} {user.reportsCount === 1 ? "report" : "reports"}
                            </p>
                            <p className="text-xs text-gray-600">
                              {user.applicationsCount}{" "}
                              {user.applicationsCount === 1 ? "application" : "applications"}
                            </p>
                          </td>
                          <td className="whitespace-nowrap text-gray-600">
                            {formatDate(user.createdAt)}
                          </td>
                          <td>
                            {isSelf ? (
                              <span className="text-xs text-gray-500">
                                You can&apos;t change your own role
                              </span>
                            ) : (
                              <div className="flex flex-col gap-1.5">
                                {otherRoles.map((role) => (
                                  <button
                                    key={role}
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => requestRoleChange(user, role)}
                                  >
                                    Make {role}
                                  </button>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pending)}
        title={pending ? `Change ${pending.user.name}'s role?` : ""}
        description={
          pending
            ? `${pending.user.name} will be changed from ${pending.user.role} to ${pending.role}.${
                pending.role === "Shelter"
                  ? " Shelter administrators have full access, including managing animals, users and all reports."
                  : pending.role === "Volunteer"
                    ? " Volunteers can accept and resolve reports and review applications."
                    : " Citizens can submit reports and applications but cannot perform staff actions."
              }`
            : ""
        }
        confirmLabel={pending ? `Make ${pending.role}` : "Confirm"}
        variant="primary"
        loading={dialogLoading}
        error={dialogError}
        onConfirm={confirmRoleChange}
        onClose={() => {
          if (!dialogLoading) {
            setPending(null);
            setDialogError("");
          }
        }}
      />
    </div>
  );
}

export default AdminUsers;
