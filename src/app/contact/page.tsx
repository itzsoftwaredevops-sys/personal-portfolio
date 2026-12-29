import { PageTitle } from "@/components/ui/Editorial";
import { ContactForm } from "@/components/ui/ContactForm";
import { siteConfig as site } from "@/data/siteConfig";
import { pageMeta } from "@/lib/metadata";
const description =
  "Have a project, an engineering role or a question about my work? Get in touch.";
export const metadata = pageMeta("/contact", "Contact", description);
export default function Contact() {
  return (
    <div className="wrap page">
      <PageTitle title="Let’s talk" path="/contact" description={description} />
      <div className="record contact">
        <div>
          <h2>Contact me</h2>
          <a href={`mailto:${site.email}`}>{site.email}</a>
          <a href={site.socials.whatsappLink}>WhatsApp Business ↗</a>
          <a href={site.socials.telegram}>Telegram ↗</a>
          <a href={site.socials.twitter}>X / Twitter ↗</a>
          <a href={site.socials.github}>GitHub ↗</a>
        </div>
        <ContactForm />
      </div>
    </div>
  );
}
