# Fit Wrapped 2026 — Fit Little Italy

React + Vite employee-recognition app with an admin dashboard, editable employee stories, configurable slides, public share links, and optional looping background music.

## 1. Run it locally

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the local address Vite prints in your terminal. Without Supabase environment variables, the app runs in local preview mode and saves data only in that browser. Preview mode is not suitable for sharing with employees.

## 2. Add the soundtrack

Put an MP3 file you have permission to use in `public/` and name it exactly `music.mp3`:

```text
public/music.mp3
```

The Wrapped player has a Music on/off control. Music starts only after the employee clicks it because browsers block autoplay with sound until a user interaction.

## 3. Create and configure Supabase

### A. Create the project

1. Go to https://supabase.com/dashboard and create a new project.
2. Choose a project name, database password, and region. Save the database password somewhere secure.
3. Wait for the project to finish provisioning.

### B. Create the database tables and security policies

1. In the Supabase project, open **SQL Editor**.
2. Choose **New query**.
3. Open this project's `supabase/schema.sql`, copy the entire file, paste it into the SQL Editor, and click **Run**.
4. Confirm the `admin_users` and `employees` tables exist under **Table Editor**.

The SQL enables Row Level Security. Public/anonymous visitors can read only rows whose status is `published`. Only user accounts explicitly added to `admin_users` can create, edit, or delete employee records. Do not disable RLS.

### C. Create your admin login

1. In Supabase, open **Authentication → Users**.
2. Click **Add user** / **Create new user** and create your admin email and password. Use an email you control.
3. Copy the new user's **UID**.
4. Return to **SQL Editor** and run this, replacing the placeholder with the UID you copied:

```sql
insert into public.admin_users (user_id)
values ('PASTE-YOUR-AUTH-USER-UUID-HERE')
on conflict (user_id) do nothing;
```

Only add trusted managers to `admin_users`. Creating an Auth user alone does not grant admin access.

### D. Connect this app to Supabase

1. In Supabase, open **Project Settings → API** (or **Data API / API Keys**, depending on the dashboard version).
2. Copy the **Project URL**.
3. Copy the **publishable/anon public key**. Do not use or expose the `service_role` / secret key.
4. In the project folder, duplicate `.env.example` and name the copy `.env`.
5. Fill in the values:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

6. Stop and restart Vite (`Ctrl+C`, then `npm run dev`). The app should now show the admin sign-in page. Sign in with the admin email and password you created.

If you change `.env`, restart the dev server. Never put the Supabase service-role key in a Vite environment variable or in frontend code.

## 4. Deploy it so employees can open their Wrapped

### Vercel

1. Push this project folder to a GitHub repository.
2. In https://vercel.com, import that repository as a new project.
3. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
4. In Vercel **Project Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase publishable/anon key
5. Deploy (or redeploy after adding the variables).
6. Open the deployed site and sign in. Create an employee Wrapped, save it as Published, then use **Copy employee link**. The employee link is the deployed site URL plus `#/wrapped/<slug>`.

The supplied `vercel.json` supports the Vite single-page app. The music file in `public/music.mp3` is included in the deployed site if you add it before deployment.

## 5. Verify before sending links

- Sign in as the admin and create a test employee.
- Save as Draft. Open its URL in a private/incognito window: it should not be visible.
- Publish it. Open the copied link in a private/incognito window: the Wrapped should load without an admin login.
- Test the Music on/off control on desktop and mobile.
- Confirm the public slide content contains only information you intend employees to see.

## Data stored

Employee name and role, membership sales, personal-training sales, referral count, total booking rate (members signed up who were booked with a trainer), standout story, slide configuration, status, and unique public slug.

## Important security notes

- The browser app uses only the Supabase publishable/anon key. That key is expected to be public; RLS is what protects the data.
- Never use the Supabase service-role/secret key in this app, GitHub, or Vercel frontend environment variables.
- Keep the `admin_users` table restricted to trusted admin accounts.
- Public Wrapped pages are intentionally readable by anyone with the link once published. Do not put private HR notes, compensation details, or sensitive personal information in public slide content.


## Multi-location, Personal Training, and music updates

After deploying this version, run the full `supabase/schema.sql` in the Supabase SQL Editor. It adds `wrapped_type` and `music_url` to existing employee records and creates the public-read `wrapped-music` Storage bucket. Existing `Little Italy` records are displayed as `Fit Little Italy`; no employee data is deleted.

The dashboard location selector includes **Fit Little Italy**, **Fit East Village**, and **Fit Mission Beach**. Fit Group Ex is intentionally not included.

Music uploads require the `wrapped-music` bucket and its policies from `schema.sql`. Uploaded audio is public-read so employee Wrapped links can play it without signing in; only authenticated Fit Wrapped admins can upload.
