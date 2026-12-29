import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Markdown from "react-markdown";
import { blogPosts } from "@/data/blog";
import { siteConfig } from "@/data/siteConfig";
import { BreadcrumbJsonLd, ArticleJsonLd } from "@/components/seo/JsonLd";
import { pageMeta } from "@/lib/metadata";

interface Props {
  params: Promise<{ slug: string }>;
}
export function generateStaticParams() {
  return blogPosts.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = blogPosts.find((post) => post.slug === slug);
  if (!p) notFound();
  const og = p.slug.includes("vericred") ? "/og/vericred.png" : "/og/default.png";
  const meta = pageMeta("/blog/" + slug, p.title, p.excerpt, og);
  return {
    ...meta,
    openGraph: {
      ...meta.openGraph,
      type: "article",
      publishedTime: p.publishedAt,
      authors: [p.author.name],
      tags: p.tags,
    },
  };
}

export default async function Article({ params }: Props) {
  const { slug } = await params;
  const p = blogPosts.find((post) => post.slug === slug);
  if (!p) notFound();
  const base = siteConfig.domain.current;
  const url = base + "/blog/" + slug;
  const sections = new Map(
    p.tableOfContents.map((section) => [section.title, section.id]),
  );
  return (
    <article className="wrap page reading">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: base },
          { name: "Writing", url: base + "/blog" },
          { name: p.title, url },
        ]}
      />
      <ArticleJsonLd
        title={p.title}
        description={p.excerpt}
        url={url}
        datePublished={p.publishedAt}
        tags={p.tags}
      />
      <Link href="/blog" className="inline-link">
        ← Writing
      </Link>
      <header className="case-head">
        <p className="label">
          {p.category} · {p.readingTime}
        </p>
        <h1>{p.title}</h1>
        <p className="case-lead">{p.tagline}</p>
        <p className="by">
          <Link href="/about">{p.author.name}</Link> ·{" "}
          <time>{p.publishedAt}</time>
        </p>
      </header>
      <nav className="contents" aria-label="Contents">
        <p className="label">In this article</p>
        {p.tableOfContents.map((section) => (
          <a key={section.id} href={"#" + section.id}>
            {section.title}
          </a>
        ))}
      </nav>
      <div className="copy">
        <Markdown
          components={{
            h2: ({ children }) => {
              const text = Array.isArray(children)
                ? children.map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : "")).join("").trim()
                : String(children ?? "").trim();
              const slugId =
                sections.get(text) ??
                text
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-|-$/g, "");
              return <h2 id={slugId}>{children}</h2>;
            },
            hr: () => null,
            pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
          }}
        >
          {p.content}
        </Markdown>
      </div>
      <p className="project-note">{p.tags.join(" · ")}</p>
      <Link href="/blog" className="inline-link">
        ← All articles
      </Link>
    </article>
  );
}
