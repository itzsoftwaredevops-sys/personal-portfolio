import { PageTitle } from "@/components/ui/Editorial";
import { siteConfig } from "@/data/siteConfig";
import { pageMeta } from "@/lib/metadata";

const description =
  "How this portfolio handles messages, site visits, automatic GitHub activity requests and browser storage.";
export const metadata = pageMeta("/privacy", "Privacy", description);

export default function Privacy() {
  return (
    <article className="wrap page reading">
      <PageTitle title="Privacy" path="/privacy" description={description} />
      <div className="copy">
        <h2>Messages</h2>
        <p>
          The contact form creates a draft in your email app or copies the text
          to your clipboard. The website doesn’t save the form or send your
          message. If you send an email, I use it to respond to your enquiry.
        </p>
        <h2>Site visits</h2>
        <p>
          This site runs on Firebase Hosting. Hosting providers may process
          request details such as your IP address and browser information. This
          portfolio uses no marketing trackers or advertising cookies.
        </p>
        <h2>GitHub activity &amp; browser cache</h2>
        <p>
          When the GitHub engineering activity section comes into view, your
          browser automatically requests public profile and event data from{" "}
          <code>api.github.com</code> and public contribution calendar totals
          from <code>github-contributions-api.jogruber.de</code>. Those services
          receive the request details your browser sends, including your IP
          address.
        </p>
        <p>
          To avoid unnecessary requests, valid public responses are cached in
          your browser’s <code>localStorage</code> under a versioned key with a
          15-minute freshness window. You can clear it at any time via your
          browser settings. No personal data or private account information is
          stored.
        </p>
        <h2>External links</h2>
        <p>
          External sites, repositories, and messaging services linked from this
          portfolio operate under their own privacy policies.
        </p>
        <h2>Questions</h2>
        <p>
          Email <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>.
        </p>
      </div>
    </article>
  );
}
