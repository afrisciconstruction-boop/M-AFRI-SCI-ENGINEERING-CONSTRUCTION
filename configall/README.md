# Professional app configuration

`app.config.json` is the central registry for the unified M Afri Sci app shell. It defines the company identity, theme, workspace entry pages, and the existing business features available in each workspace. `workspace.js` loads this file and renders the responsive workspace switcher.

The operations feature registry points to the existing pages in the project root. Those pages continue to use the current login, role permissions, API, and database. SiteLedger remains a separate records module under `siteledger/` and is opened from the same app shell.

Keep credentials and database connection strings in server-side environment files. This public configuration contains only app presentation and page paths. Add a feature here only when its page exists and its access rules are implemented by the app.

## Add a workspace

Add an object to `workspaces` with a unique `id`, `label`, `entry`, and `features` list. The entry should be a local page in this app. The shell reads the config at startup and presents each workspace as a responsive switcher button.
