import { CONTACT_EMAIL } from "@/lib/site";

export function ContactEmail() {
  if (!CONTACT_EMAIL) return <strong>[contact email to confirm]</strong>;
  return <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
}
