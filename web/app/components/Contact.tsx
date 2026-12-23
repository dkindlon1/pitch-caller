import { CONTACT_EMAIL, CONTACT_TEXT, LEGAL_DRAFT, LEGAL_VERSION } from "@/lib/legal";

// the address to write to, from lib/legal.ts (a placeholder until it's set there)
export const ContactAddress = () => (CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : <>{CONTACT_TEXT}</>);

// the line under the Terms and Privacy titles: the version, and while it's a draft, that it is one
export const LegalVersion = ({ draft }: { draft: string }) => <p className="doc-note">{LEGAL_DRAFT ? `Working draft, version ${LEGAL_VERSION}. ${draft}` : `Version ${LEGAL_VERSION}.`}</p>;
