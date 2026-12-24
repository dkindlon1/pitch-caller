# Moving PitchIQ to Firebase: the runbook

For Drew. Written December 23, 2026. Nothing here has been run on a real Firebase account: the build and the tests ran on
this PC, and staging since. Do it in order: **Part 1 staging**, **Part 2 the switch**, **Part 3 rollback**. The database stays on
Supabase. On release day, [RELEASE_golive.md](RELEASE_golive.md) gives the order and sends you here for the screens.

Google's screens change. Each step links the page it came from (read Dec 23, 2026); if a button isn't where this says,
trust the page. Where the page didn't give the exact click, this says "look for".

**Words.** A *project* is one separate Firebase account space; you make two. A *backend* is the running website inside a
project. A *rollout* is putting one version live. A *secret* is a stored value (a key, an address) the site reads.

**Rules**
- Keys and the alert email address go only into Firebase's and GitHub's secret boxes. Never in code, a doc, a commit or a chat.
- Migrations go before the site, every time.
- A changed secret does nothing until a new rollout ([configure](https://firebase.google.com/docs/app-hosting/configure)).
- While Vercel and Firebase both serve production, both must run the same commit. Older versions don't have the "one email
  each" protection.

**Cost.** App Hosting needs the pay-as-you-go plan (Blaze). A budget alert warns you; it doesn't stop spending
([budgets](https://docs.cloud.google.com/billing/docs/how-to/budgets)). Secrets: 6 free, then about $0.06 a month each
([pricing](https://cloud.google.com/secret-manager/pricing)); 13 secrets in each of two projects is about $1 to $2.
Cloud Scheduler: 3 jobs free per billing account, then $0.10 ([pricing](https://cloud.google.com/scheduler/pricing));
two in staging and two in production is four. The server itself:
[App Hosting costs](https://firebase.google.com/docs/app-hosting/costs).

---

## Every setting the site reads

`web/apphosting.yaml` lists them, and a test fails if the code reads one that isn't there. You make the 13 secrets in
**both** projects, same names, different values.

| Secret | Staging value | Production value |
|---|---|---|
| `SITE_URL` | the staging address, `https://...hosted.app` | the Firebase address first, then `https://` your domain (Part 2) |
| `SUPABASE_URL` | the **dev** Supabase project | pitchiq-prod |
| `SUPABASE_PUBLISHABLE_KEY` | dev | pitchiq-prod |
| `SUPABASE_SERVICE_ROLE_KEY` | dev | pitchiq-prod |
| `STRIPE_SECRET_KEY` | Stripe **test** key | the live key, when you go live |
| `STRIPE_WEBHOOK_SECRET` | from staging's own endpoint (1.7) | from the new Firebase endpoint (2.4), not Vercel's |
| `STRIPE_PRICE_ID` | test price | live price |
| `STRIPE_PORTAL_CONFIG` | test portal | live portal |
| `RESEND_API_KEY` | a separate Resend key | the production key |
| `EMAIL_FROM` | `PitchIQ <name@your-verified-domain>` | the same form |
| `CONTACT_TO` | where the contact form goes | the same |
| `ALERT_EMAIL` | where error emails go | the address you chose |
| `CRON_SECRET` | a long random word | a different one, **the same as Vercel's** until the switch is over |

`SITE_URL` has no slash at the end. No secret may be empty. It's the only one also used while building.

Set in `web/apphosting.yaml` itself, because they aren't private: `RETENTION_DELETE` (`off`: the 12-month clean-up only
reports), `TRUSTED_PROXIES` (`2`, checked on staging) and `SEARCH_INDEXING` (`off`). **`SEARCH_INDEXING`** decides whether search
engines may list the site. Anything but `on` keeps them out, so staging stays hidden and so does production until you turn it
on in 2.5. Never turn it on in staging, and never in the file: staging reads that file too.
Set by the host, nothing to do: `NODE_ENV`, `PORT`, `K_SERVICE` (Google), `VERCEL` (Vercel).
Tests only, never set: `STRIPE_FAKE_API`, `RESEND_FAKE_API`.
Named in the code but used by no page yet: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
Gone: `STRIPE_COUPON_ID`, `NEXT_PUBLIC_PITCHIQ_D2`, `WAITLIST_IP_SALT`.

---

## Part 1. Staging (Job 3)

### 1.1 Make the two projects
1. Open [console.firebase.google.com](https://console.firebase.google.com), sign in, look for **Create a project**. Name it
   `pitchiq-staging`. Google Analytics: not needed. Note the **project ID** it shows; it can differ from the name.
2. Do it again for `pitchiq-production`. Leave that one empty until Part 2.
3. In staging, upgrade to **Blaze** ([plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)). It
   asks for a card. You must be the project's Owner to make the first backend.
4. Google Cloud console, **Billing > Budgets & alerts > Create budget**: pick an amount that would surprise you
   ([budgets](https://docs.cloud.google.com/billing/docs/how-to/budgets)).

### 1.2 The command window
The easiest is Google's own, in the browser: [shell.cloud.google.com](https://shell.cloud.google.com). `gcloud` is already
there ([Cloud Shell](https://docs.cloud.google.com/shell/docs/launching-cloud-shell)). Then, with your project ID:

```
npm install -g firebase-tools
firebase login --no-localhost
gcloud config set project STAGING_PROJECT_ID
```

### 1.3 The secrets
For each of the 13 names ([CLI](https://firebase.google.com/docs/app-hosting/configure)):

```
firebase apphosting:secrets:set SUPABASE_URL --project STAGING_PROJECT_ID
```

It asks for the value; paste it and press Enter. If it offers to add the secret to a yaml file, say no: they're all there.
- `SITE_URL`: the address is `https://BACKEND--PROJECT_ID.REGION.hosted.app`, so with the names in 1.4 it's
  `https://pitchiq--STAGING_PROJECT_ID.us-east4.hosted.app`. Check it in 1.5.
- `STRIPE_WEBHOOK_SECRET`: type `later` for now; 1.7 gives the real one.
- `CRON_SECRET`: make one with `openssl rand -hex 32`.

### 1.4 The backend
[Get started](https://firebase.google.com/docs/app-hosting/get-started). In the staging project: **Hosting & Serverless >
App Hosting > Get started**.
1. Region: `us-east4`. It can't be changed later. If Supabase is elsewhere, pick the nearest on the list.
2. Connect GitHub, and allow only this repository.
3. **Root directory: `web`**. Live branch: `feat/golive-fixes`.
4. Automatic rollouts: on is fine for staging.
5. Name: `pitchiq`. Runtime, if asked: Node.js 22. Then **Finish and deploy**. It takes a few minutes.

**The first build will probably fail**: the backend can't read the secrets yet, and doesn't know it's staging. Then:

```
firebase apphosting:secrets:grantaccess SITE_URL,SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,SUPABASE_SERVICE_ROLE_KEY,STRIPE_SECRET_KEY,STRIPE_WEBHOOK_SECRET,STRIPE_PRICE_ID,STRIPE_PORTAL_CONFIG,RESEND_API_KEY,EMAIL_FROM,CONTACT_TO,ALERT_EMAIL,CRON_SECRET --backend pitchiq --project STAGING_PROJECT_ID
```

### 1.5 Tell it it's staging, and roll out
1. The backend's **Settings > Environment > Environment name**: `staging`
   ([environments](https://firebase.google.com/docs/app-hosting/multiple-environments)).
2. Compare the address on the backend's page with `SITE_URL`. If it differs, set `SITE_URL` again.
3. **Create rollout**, branch `feat/golive-fixes` ([rollouts](https://firebase.google.com/docs/app-hosting/rollouts)).
4. Run the smoke test (1.10). Do that after every rollout.

Logs, for the build and the running site: the backend's **Logs** tab
([logging](https://firebase.google.com/docs/app-hosting/logging)).

### 1.6 Supabase (dev project)
1. **Migrations first:** dev needs this branch's pending migrations before staging can work. Claude does this in Job 3, with your OK.
2. Supabase, the dev project, **Authentication > URL Configuration**: add `https://THE-STAGING-ADDRESS/**` to the
   redirect addresses, or the sign-up and password emails won't come back to staging.

### 1.7 Stripe (test mode)
Stripe in test mode, **Webhooks**, add an endpoint: `https://THE-STAGING-ADDRESS/api/stripe/webhook`, API version
`2026-09-30.endive`, the same 7 events as the "PitchIQ billing" endpoint. Copy its signing secret, set
`STRIPE_WEBHOOK_SECRET` again as in 1.3, and create a new rollout.

### 1.8 The daily jobs
Two jobs, at the times Vercel uses now, in UTC
([create http](https://docs.cloud.google.com/sdk/gcloud/reference/scheduler/jobs/create/http)). The first line asks for the
`CRON_SECRET` without showing it.

```
read -rsp "CRON_SECRET: " CRON_SECRET; echo
SITE=https://THE-STAGING-ADDRESS
gcloud services enable cloudscheduler.googleapis.com

gcloud scheduler jobs create http pitchiq-retention --location=us-east4 \
  --schedule="17 9 * * *" --time-zone="Etc/UTC" --uri="$SITE/api/cron/retention" --http-method=GET \
  --headers="Authorization=Bearer $CRON_SECRET" --attempt-deadline=600s --max-retry-attempts=2 --min-backoff=300s

gcloud scheduler jobs create http pitchiq-reports --location=us-east4 \
  --schedule="41 10 * * *" --time-zone="Etc/UTC" --uri="$SITE/api/reports/run" --http-method=GET \
  --headers="Authorization=Bearer $CRON_SECRET" --attempt-deadline=600s --max-retry-attempts=2 --min-backoff=300s
```

Try one now: `gcloud scheduler jobs run pitchiq-reports --location=us-east4`, then look at the backend's Logs tab. Anyone who
can view the project's Scheduler jobs may be able to see the secret, so don't add people to the project lightly.

**What the jobs do.** Each starts by finishing work a stopped server left behind: lapse exports and their emails, report
emails, projections. The reports job calls the retention job too, so there are two chances a day.

**If both hosts run them on the same day** (or the same minute), no email goes out twice. Before sending, a server claims
that email in the shared database; the other host sees the claim and skips it. Every email also carries a fixed key, and
Resend refuses a second one with that key for 24 hours. If nobody can tell whether an old email went out, it isn't sent
again: you get an alert instead. An email Resend was too busy for, or broke on, is tried again by the next job. This was
tested here with two servers at once and a stand-in for Resend, not with Resend itself.

### 1.9 Try it, before Part 2
Sign up, pay with card `4242 4242 4242 4242`, invite a coach and open the link, start a game on an iPad, turn the iPad's
Wi-Fi off mid-game, end the game, and check the report. Every link in every email must start with the staging address.

### 1.10 After every rollout: the smoke test, and the build tool's version
**The smoke test.** When the rollout is live, on a computer with this repository (at the commit you rolled out) and Node 22:

```
node scripts/apphosting/smoke.mjs https://THE-ADDRESS
```

It opens the home page, sign-in, Terms, Privacy, and the game app with all its files and settings. Anything but a 200
fails, a redirect too. Then it checks that every answer has the security headers, that search engines are kept out, and that
Google's edge serves this version of the home page, Terms and Privacy, with every script, style and font they name. (Google
keeps those three pages for up to a year, and a rollout replaces them.) It must end with **"all 20 smoke checks passed"** (the
number grows if the game app gets more files). On production, once search engines are let in (2.5), add the word `indexed`:

```
node scripts/apphosting/smoke.mjs https://YOUR-DOMAIN indexed
```

It only reads, so it's safe on production. If it fails, don't send people to that version: on production, go to Part 3.

**The build tool's version.** Google picks the version of `@apphosting/adapter-nextjs` that builds the site, and it can change
without notice. Version 14.0.21 left most of `web/public` out, the game app included, until `web/next.config.ts` listed the
folder. To read the version: the backend's **Rollouts** tab, open the rollout's build log (**Logs** tab,
[logging](https://firebase.google.com/docs/app-hosting/logging)), and search it for
`nextjs adaptor` (Google spells it with an **o** there). You'll find one of these, from
[Google's build steps](https://github.com/GoogleCloudPlatform/buildpacks/blob/main/pkg/nodejs/nextjs.go):
- `Installing nextjs adaptor 14.0.21`
- `nextjs adaptor cache hit: "14.0.21", "14.0.21", skipping installation.`

If it isn't the `ADAPTER` in `scripts/apphosting/build.sh`, tell Claude: that line and the version in
`.github/workflows/ci.yml` should match it. CI also builds with the newest version on every push.

---

## Part 2. The switch (production)

Pick a quiet day with no games. You need the domain, the lawyer's Terms and the rest of
[LAUNCH_BLOCKERS.md](LAUNCH_BLOCKERS.md) first.

### 2.1 The code and the database
1. GitHub, once: **Settings > Secrets and variables > Actions > Secrets > New repository secret**
   ([secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)). Name
   `SUPABASE_PROD_DB_URL`; value: pitchiq-prod's session-pooler connection string. Today it's kept in the "production"
   environment, which stops working when the repository goes private. After the first good run, delete the old one there.
2. Vercel, the project's **Settings**, look for the production branch settings: turn **Auto-assign Custom Production Domains** off, so merging doesn't put
   the new site live before the database is ready.
3. Merge the branch to `main`. Wait for a green CI run; on main it includes the long engine suites.
4. **Migrations, run 1.** GitHub, **Actions > Promote migrations to prod > Run workflow**, on `main`, action **dry run**.
   Nothing is applied. Read the list in the run's summary. If it stops over a file dated before the last one applied,
   run it again with **include_all** ticked.
5. **Migrations, run 2.** Run workflow again: action **apply**, `dry_run_id` = the number from that summary, `confirm` =
   `PROMOTE`. It applies exactly that list, or nothing if anything changed, then checks row-level security. It must be green.
6. Vercel: promote the deployment of that same `main` commit, so both hosts run the same version while the domain moves.
   Leave auto-assign off.

### 2.2 The production backend
Repeat 1.1 steps 3 and 4, then 1.3 and 1.4 with `--project PRODUCTION_PROJECT_ID` in every command, with production's values and live branch `main`. Then:
1. **Settings > Deployment: automatic rollouts off.** From then on, nothing goes live until you press Create rollout.
2. **Settings > Environment > Environment name**: `production`. (There's no file for that name on purpose: production is
   `apphosting.yaml` alone.)
3. `SITE_URL` is the Firebase address for now. Grant access to the secrets, create a rollout, and pick the **same commit**
   Vercel runs.
4. Supabase, pitchiq-prod, **Authentication > URL Configuration**: add the Firebase address and your domain, each with `/**`.

### 2.3 Try it on its Firebase address
Run the smoke test (1.10) on the Firebase address first.
Sign in, open a team, start and end a test game. It's the real database: use a test team, and delete it after.

### 2.4 Stripe, without missing an event
Add the new endpoint **next to** the old one. Don't edit the old one.
1. Stripe, **Webhooks**, add an endpoint: `https://THE-FIREBASE-ADDRESS/api/stripe/webhook`, same API version, same 7 events.
   Each endpoint has its own signing secret ([webhooks](https://docs.stripe.com/webhooks)).
2. Set that secret as `STRIPE_WEBHOOK_SECRET` in production, and create a rollout.
3. Stripe now sends every event to both sites. That's safe: the shared database applies each event once and answers
   "duplicate" to the second.
4. In Stripe, check that the new endpoint shows a delivery answered 200 before going on.

The new endpoint can keep the Firebase address for good; it works the same after the domain moves.

### 2.5 Move the domain
1. The day before: at your domain's DNS, lower the TTL to 300 seconds, so a move back is quick.
2. Firebase, **Settings > Add custom domain**, and choose the way that keeps a live site up ("Migrate a domain, no
   downtime") ([custom domain](https://firebase.google.com/docs/app-hosting/custom-domain)). Add the records it asks for to
   prove you own it. Stop before the last step.
3. Set `SITE_URL` to `https://` your domain. Create a rollout of the same commit, wait until it's live. From here to step 4,
   sign in only on the domain, not on the Firebase address. Run the smoke test (1.10) on the Firebase address.
4. Do the last step: point the domain at Firebase, and remove Vercel's records and any AAAA record. It can take minutes to
   a day. Meanwhile some visitors get Vercel and some Firebase; both work, on the same database.
5. **Let search engines in**, when the domain shows the new site. The **production** project (check the name at the top), the
   backend, **Settings > Environment**, under "Environment variables" **Add new**, a standard variable: name
   `SEARCH_INDEXING`, value `on`, in small letters. Press **Save and deploy**: it builds and rolls out again
   ([configure](https://firebase.google.com/docs/app-hosting/configure)). A value set there wins over the file.
6. Run the smoke test on your domain with the word `indexed` at the end. If it says search engines are kept out, the value
   isn't exactly `on`, or that rollout isn't live yet.

### 2.6 Hand over the daily jobs, the same day
1. In the command window: `gcloud config set project PRODUCTION_PROJECT_ID`, then `gcloud config get project` to see that it
   took: staging's jobs have the same names. Then create production's two jobs with 1.8, with `SITE` = your domain. Run each
   once and look for a 200 in production's logs.
2. Vercel, the project, **Settings > Cron Jobs > Disable Cron Jobs**. No redeploy needed
   ([cron](https://vercel.com/docs/cron-jobs/manage-cron-jobs)).
3. Vercel, **Settings > Git > Disconnect**: later pushes no longer deploy there
   ([git](https://vercel.com/docs/project-configuration/git-settings)). Keep the project itself: it's the way back.

### 2.7 A week later
If nothing went wrong: Stripe, disable the **old** (Vercel) endpoint. Then ask Claude to remove `web/vercel.json` and the
Vercel parts of the code. Raise the DNS TTL again.

### Every release after that
CI green on `main`; Promote dry run, then apply, if there are migrations; then Firebase **Create rollout** with that commit; then the smoke test (1.10) on your domain.

---

## Part 3. Rollback

**A bad version, Firebase itself fine.** The backend's **Rollouts** tab
([rollouts](https://firebase.google.com/docs/app-hosting/rollouts)). The database doesn't go back, so check with Claude
first if that release had migrations. Two ways:
- **The last good build was made after 2.5 step 3** (the domain was already in `SITE_URL`), and no secret has changed since:
  History, the three dots, **Roll back to this build**. It's instant, and brings back the secrets it was built with.
- **Otherwise** (any build from the day of the switch, before 2.5 step 3): don't use that button. Those builds have the old
  address and the old Stripe secret, so sign-in, links and payments could fail on your domain. Press **Create rollout** and
  pick the good commit: it's built again with today's secrets, in a few minutes.

Either way, run the smoke test (1.10) afterwards.

**Firebase itself is the problem, within the week.** Vercel still has the last version from before the switch.
1. DNS: put Vercel's records back.
2. Vercel, **Settings > Cron Jobs**: enable them again.
3. Google: `gcloud scheduler jobs pause pitchiq-retention --location=us-east4 --project PRODUCTION_PROJECT_ID`, and the same
   for `pitchiq-reports`. Staging's jobs have the same names, so don't leave out `--project`.
4. Stripe: leave both endpoints on. If you had disabled the old one, enable it, and resend what it missed: Stripe
   doesn't resend by itself what happened while an endpoint was off, but its dashboard can, for 15 days.
5. If you released anything since the switch, Vercel is older than the database. Ask Claude before step 1.

---

## For Claude, at the start of Job 3, in this order

1. **Is the whole repository there during the build? Yes** (answered on staging, Dec 23, 2026). With the root directory
   `web`, the build still sees `app/dist` beside it, so nothing has to be copied into `web/`.
2. **What does x-forwarded-for look like? The visitor's own address is third from the right** (answered on staging, Dec 23,
   2026). Google adds it and two of its own after whatever the visitor sent, so `TRUSTED_PROXIES` is `2`. Tried with no, one
   and three made-up addresses, two headers, and the real address made up. The contact form's count is kept in each server's
   memory, so with several servers running a visitor gets up to five an hour from each.
3. **What are Host and x-forwarded-host?** Also not documented. The site works either way (`web/tests/host_e2e.js`); note it.
4. **How long may a request run?** Cloud Run's default is 300 seconds and App Hosting documents no setting. Time both daily jobs.
5. Stop the server during a lapse on staging (a new rollout does it) and see the next daily job finish the exports.
