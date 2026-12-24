# Launch blockers

What must be done before real coaches sign up. Each needs Drew. The order on the day: docs/RELEASE_golive.md.

1. **Contact email.** Every page that says where to write still shows "[contact email coming before launch]". Buy the
   domain, then set `CONTACT_EMAIL` in `web/lib/legal.ts` (the one place).
2. **Terms and Privacy.** The final text from the lawyer goes in `web/app/terms/page.tsx` and
   `web/app/privacy/page.tsx`. In the same change set `LEGAL_VERSION` in `web/lib/legal.ts` to its date, once: everyone is
   asked to agree again then. Until then it stays `2026-11-12-draft`.
3. **Alert address.** Set `ALERT_EMAIL` in the hosting environment settings (Drew has chosen the address). This
   repo is public: never write the address in the code, a doc or a commit. Without it, and an email key, failures reach
   only the server log.
4. **Database before site.** Apply the pending migrations before the new site is served: without `pc_checkout_open`
   every payment attempt fails, and without `pc_export_claim` and `pc_unfinished` (20261223040000) no
   export or report email goes out.
5. **The Promote workflow's secret.** Add `SUPABASE_PROD_DB_URL` as a *repository* secret on GitHub
   (docs/RUNBOOK_firebase_2026.md, 2.1). The one in the "production" environment stops working when the repo goes private.
6. **Let search engines in, on production only.** The site tells Google to stay out until `SEARCH_INDEXING` is `on` in the
   production backend's own settings (docs/RUNBOOK_firebase_2026.md, 2.5 step 5). Nothing breaks without it; nobody finds the
   site either. It must never be on in staging.
