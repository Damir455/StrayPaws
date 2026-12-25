# StrayPaws — Frontend

React 19 + Vite 8 + Tailwind CSS v4 single-page app for the StrayPaws animal rescue, adoption and fostering platform.

```bash
npm install
npm run dev      # http://localhost:5173 — proxies /api and /uploads to http://localhost:3000
npm run lint
npm run build
npm run preview
```

The backend (see `../backend`) must be running on port 3000 for API calls and uploaded images. See the [root README](../README.md) for full setup, roles, features, API reference, security notes and test instructions.

## Structure

- `src/api/client.js` — fetch wrapper for JSON calls (`ApiError`, credentials)
- `src/context/AuthContext.jsx` + `src/context/useAuth.js` — session state provider and hook
- `src/constants.js` — option lists/status flows shared with the backend domain
- `src/utils/format.js` — formatting helpers (dates, initials, image fallback)
- `src/components/` — reusable UI (Navbar, Footer, AnimalCard, Alert, ConfirmDialog, EmptyState, Loading, ProtectedRoute, StatCard, StatusBadge)
- `src/pages/` — route pages for public, citizen, staff and shelter-admin areas

## Form handling

All data-entry forms (login, register, profile, password, adoption/fostering application, report, add/edit animal) are plain HTML `<form method="post" action="/api/...">` elements:

- text forms send `application/x-www-form-urlencoded` data (Express `express.urlencoded`);
- forms with an optional photo (report, add/edit animal) use `encType="multipart/form-data"` with a file input named `photo` (Express + `multer`);
- the server validates and saves the data, then answers with a `303` redirect: success messages and errors arrive as `?success=` / `?error=` query parameters on the target page, which the React page displays in an `Alert`;
- errors redirect back to the page in the hidden `returnTo` field (local paths only);
- forms use native HTML validation attributes (`required`, `type="email"`, `minLength`, `maxLength`) for quick feedback; the backend repeats all checks as the source of truth.

React pages only render the forms and read messages from the URL; form data itself is never submitted with `fetch`. `fetch` is used for the remaining interactive actions (status buttons, archive/restore, role changes) against the JSON API.
