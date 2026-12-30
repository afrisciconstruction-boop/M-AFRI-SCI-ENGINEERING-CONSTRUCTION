# SiteLedger Supabase setup

The app now supports Supabase email/password sign-in and stores company,
client, project, and document records in Supabase after configuration. With
empty settings in `config.js`, the app continues to use browser storage.

## Connect a project

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`schema.sql`](schema.sql).
3. Open `config.js` and set `url` and `anonKey` to the project URL and public
   anon/publishable key from the project Connect/API settings.
4. In Supabase Authentication settings, enable email/password sign-in. Configure
   the site URL and allowed redirect URLs for where this app is hosted.
5. Reload the app, create the first account, then sign in. Each user sees rows
   scoped to their authenticated account through RLS.

The public browser key is expected here. Never put a `service_role` or secret
key in `config.js`.

## Existing browser records

When you sign in with browser records present and the remote workspace is empty,
the app asks whether to import those records. It assigns new record IDs so the
import does not collide with records owned by another user. A non-empty remote
workspace is left as-is. Keep the browser data until you confirm the imported
records are present in Supabase.

## Files

- `schema.sql`: tables, ownership constraints, timestamps, and RLS policies.
- `config.js`: local project URL and public key configuration.
- `config.example.js`: template for restoring the config file.
- `remote.js`: Supabase client and record mapping used by the app.
