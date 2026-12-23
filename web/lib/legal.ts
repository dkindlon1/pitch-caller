// The one place for the Terms version and the contact address (D15; go-live fix 12). To put the final text in:
//   1. write it in app/terms/page.tsx and app/privacy/page.tsx;
//   2. set LEGAL_VERSION to the date it takes effect, with no "-draft" on the end: the "working draft" notes go by
//      themselves, and everyone who agreed to an older version is asked again in the portal;
//   3. set CONTACT_EMAIL: every page that says where to write uses it.
// legal.test.ts fails if either is typed in anywhere else.
export const LEGAL_VERSION = "2026-11-12-draft";
export const CONTACT_EMAIL: string | null = null;

/** still a draft: the Terms and Privacy pages say so */
export const LEGAL_DRAFT = LEGAL_VERSION.endsWith("-draft");
export const CONTACT_TEXT = CONTACT_EMAIL ?? "[contact email coming before launch]";

// whether the signed-in account has agreed to the current version (row-level security: only its own rows are read)
export async function hasAccepted(sb: { from: (t: string) => any }): Promise<boolean> {   // eslint-disable-line @typescript-eslint/no-explicit-any
  const { data } = await sb.from("legal_acceptances").select("doc").eq("version", LEGAL_VERSION).eq("doc", "terms").limit(1);
  return !!(data && data.length);
}
