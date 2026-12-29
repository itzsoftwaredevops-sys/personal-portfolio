import Link from "next/link";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { siteConfig as site } from "@/data/siteConfig";
import { CopyrightYear } from "@/components/ui/CopyrightYear";

export function Footer() {
  return (
    <footer className="wrap end">
      <div className="end-top">
        <div>
          <p className="label">Contact</p>
          <a className="invitation" href={`mailto:${site.email}`}>
            Let’s talk <ArrowUpRight />
          </a>
          <p className="muted email">{site.email}</p>
        </div>
        <nav aria-label="All pages">
          {site.navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.name}
            </Link>
          ))}
        </nav>
        <div className="channels">
          <a href={site.socials.github}>GitHub ↗</a>
          <a href={site.socials.twitter}>X / Twitter ↗</a>
          <a href={site.socials.telegram}>Telegram ↗</a>
          <a href={site.socials.whatsappLink}>WhatsApp ↗</a>
        </div>
      </div>
      <div className="end-base">
        <span>
          © <CopyrightYear /> {site.name}
        </span>
        <Link href="/privacy">Privacy</Link>
        <a href="/feed.xml">RSS</a>
        <a href="#top">
          Back to top <ArrowUp size={15} />
        </a>
      </div>
    </footer>
  );
}
