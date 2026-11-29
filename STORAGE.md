# Server storage

The application is now a React interface plus a Cloudflare Worker. Sites provisions the D1 binding named `DB` declared in `.openai/hosting.json`; schema-only migrations are in `drizzle/` and are applied by Sites on deployment.

The current schema stores one versioned application snapshot per authenticated Site user. This includes saved orders, employees and work entries, materials, norms, templates, tariffs and settings. Unsaved order editor changes still require the "Save order" button. On first use the default catalog and existing browser preferences seed the server record. Once the server record exists, it takes precedence over browser preferences.

State is loaded before the calculator opens. Updates are debounced and serialized. The server rejects stale revisions with HTTP 409, preventing a second tab from overwriting newer changes. Errors stay visible; export the current JSON copy before reloading after a conflict. State requests require a dispatch-provided authenticated user ID and reject cross-origin writes. Data is private to that authenticated account on that Site.

## Local development

Use Node.js >=22.13.0, `npm ci`, then `npm run dev -- --host 127.0.0.1`. Vite creates a separate SQLite database at `.local/signcalc.sqlite` and applies generated migrations once. This directory is gitignored. The development-only identity is never included in the production Worker.

Run `node --test tests/*.test.js` and `npm run build`. Build output includes the self-contained Worker at `dist/server/index.js` with embedded browser assets. The package includes `.openai/hosting.json`, `dist/`, and `drizzle/`. No Cloudflare account tokens are stored in source.

The live Site and the private test Site have different project IDs, D1 databases and Site user IDs. Production records are never copied into the test Site. Update the matching source manifest and remote together when working on a given Site.

Manual backup: use "Download data copy" in the calculator toolbar. The exported JSON can be restored with "Restore from copy"; this requires confirmation and replaces the current account snapshot. This is not an automatic backup schedule. A snapshot is limited to 1 MiB; the UI reports a save error instead of silently discarding data if the limit is reached. Data that existed only in old pre-server browser tabs is not migrated automatically.
