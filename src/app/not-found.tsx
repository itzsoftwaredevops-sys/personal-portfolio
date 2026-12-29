import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The requested page could not be found.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="wrap page">
      <header className="page-head">
        <p className="label">404</p>
        <h1>
          Page not found<b>.</b>
        </h1>
        <p>
          That address doesn’t match a published page on this portfolio. Try
          heading back home or browsing the project index.
        </p>
        <div className="actions">
          <Link href="/" className="button">
            Back to home <ArrowRight size={18} />
          </Link>
          <Link href="/projects" className="inline-link">
            All projects →
          </Link>
        </div>
      </header>
    </div>
  );
}
