# Email, reminders and demo data: setup

Voyager sends email through the **Gmail API over HTTPS**, because Render's free plan blocks SMTP ports. Until the credentials below are set, email is off and everything else works.

## 1. Get the Gmail credentials (once)

Sign in as `travel.with.voyager.mail@gmail.com` for every step.

1. Open <https://console.cloud.google.com/>, create a project named `Voyager`.
2. **APIs & Services > Library**: find **Gmail API** and select **Enable**.
3. Open **Google Auth Platform** and select **Get started**. App name `Voyager`, audience **External**, contact email as above.
4. **Audience**: select **Publish app** so the status is **In production**. Do this *before* step 7: refresh tokens created while the status is "Testing" stop working after 7 days.
5. **Clients > Create client**: type **Web application**, and add this authorised redirect URI exactly:
   `https://developers.google.com/oauthplayground`
   Copy the client ID and client secret.
6. Open <https://developers.google.com/oauthplayground/>. Select the gear icon, tick **Use your own OAuth credentials** and paste both values.
7. In "Input your own scopes" enter `https://www.googleapis.com/auth/gmail.send`, then **Authorize APIs**. Google warns that the app is not verified. This is your own app, so choose **Advanced**, then continue.
8. Select **Exchange authorization code for tokens** and copy the **refresh token**.

Treat all three values like passwords. Changing the Gmail password cancels the refresh token; repeat steps 6 to 8 to get a new one.

## 2. Render environment variables (API service)

| Variable | Value |
| --- | --- |
| `GMAIL_CLIENT_ID` | From step 5 |
| `GMAIL_CLIENT_SECRET` | From step 5 |
| `GMAIL_REFRESH_TOKEN` | From step 8 |
| `GMAIL_SENDER` | `travel.with.voyager.mail@gmail.com` |
| `CRON_SECRET` | At least 24 random characters (command below) |
| `REQUIRE_EMAIL_VERIFICATION` | `false` at first, see section 4 |

Create a random secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Already set and still needed: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (the API now refuses to start in production without it), `JWT_EXPIRES_IN`, `CLIENT_URL=https://voyager-travel.onrender.com` (used for CORS and every email link), `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `EXTERNAL_APIS_ENABLED`, `SCHEDULER_ENABLED`, `SCHEDULER_INTERVAL_MS`, `OVERPASS_URL`, `NOMINATIM_URL`, `OSRM_URL`, `OPEN_METEO_URL`, `TOMTOM_API_KEY` and `WHATSAPP_*`.

The static site needs only `VITE_API_URL=https://voyager-wqif.onrender.com/api`. Never put a secret in a `VITE_` variable: those are public.

Do not add `DEMO_USER_PASSWORD` or `DEMO_ADMIN_PASSWORD` to Render. They are used only on the computer that runs the seed.

## 3. Reminder schedule

A sleeping Render server cannot run its own timer, so `.github/workflows/reminders.yml` calls the API every hour. In the GitHub repository open **Settings > Secrets and variables > Actions**:

- Variable `API_URL` = `https://voyager-wqif.onrender.com/api`
- Secret `CRON_SECRET` = the same value as on Render

Until both exist, the workflow does nothing. Reminders can arrive up to about an hour late, and GitHub pauses schedules in public repositories after 60 days without activity.

## 4. Going live, in order

Run commands from the `server` folder. In PowerShell, point the terminal at Atlas for this window only:

```powershell
$env:MONGODB_URI = "<your Atlas connection string>"
```

If the connection times out, allow your current IP address under **Network Access** in Atlas.

1. Deploy with `REQUIRE_EMAIL_VERIFICATION=false`.
2. Mark existing accounts as verified. The first command only reports; the second writes and needs the database name it printed:

   ```powershell
   npm run users:verify-existing
   npm run users:verify-existing -- --confirm=<database name>
   ```

3. Set `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` and `GMAIL_REFRESH_TOKEN` in the same way, then send yourself a real message:

   ```powershell
   npm run email:test -- you@example.com
   ```

4. When it arrives, set `REQUIRE_EMAIL_VERIFICATION=true` on Render.

## 5. Demo data

```powershell
$env:DEMO_USER_PASSWORD = "<10+ characters, upper, lower, number>"
$env:DEMO_ADMIN_PASSWORD = "<a different strong password>"
npm run seed:demo                                  # dry run, changes nothing
npm run seed:demo -- --confirm=<database name>     # adds the data
```

It only adds missing records, so running it twice adds nothing. It never deletes, never changes existing records and never sends email or push messages. Sign in with, for example, `ayesha@demo.voyager.example` or `admin@demo.voyager.example`.

**The demo administrator is a real administrator.** On the live site it can see real users' details, so use a strong password and keep it private.

| Collection | Demo records |
| --- | --- |
| `users` | 11 (10 customers, 1 admin) |
| `destinations` | up to 12 (existing ones with the same slug are reused) |
| `activities` | 17 tours |
| `places` | 9 (also used as saved places) |
| `trips` / `itineraryitems` | 5 / 7 |
| `bookings` | 22 (confirmed, pending, completed, cancelled) |
| `reviews` | 18 |
| `notifications` | 22 |

Never run `npm run seed` against Atlas. It wipes the database, and now refuses anything that is not local.

### View it in MongoDB Compass

1. Open Compass, select **Add new connection** and paste the Atlas connection string (Atlas: **Connect > Compass**).
2. Open the database whose name the seed printed, then a collection such as `bookings`.
3. Useful filters: `users` with `{ "email": /demo\.voyager\.example$/ }`, `bookings` with `{ "referenceNumber": /^DEMO-/ }`, `activities` with `{ "slug": /^demo-/ }`.
4. `emailmessages` shows every booking and reminder email. `sent` means Gmail accepted it; `detail` explains anything else. Verification and reset emails are not listed because they contain secret links.
