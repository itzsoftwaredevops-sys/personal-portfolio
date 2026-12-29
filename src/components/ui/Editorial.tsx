import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { siteConfig } from "@/data/siteConfig";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { BlogPost } from "@/data/blog";

export function PageTitle({
  title,
  path,
  description,
}: {
  title: string;
  path: string;
  description: string;
}) {
  return (
    <header className="page-head">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: siteConfig.domain.current },
          { name: title, url: siteConfig.domain.current + path },
        ]}
      />
      <h1>
        {title}
        <b>.</b>
      </h1>
      <p>{description}</p>
    </header>
  );
}

export function Articles({ posts }: { posts: BlogPost[] }) {
  return (
    <div>
      {[...posts]
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
        .map((post) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            className="article-row"
          >
            <time className="label" dateTime={post.publishedAt}>
              {new Date(post.publishedAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })}
            </time>
            <span>{post.title}</span>
            <ArrowUpRight />
          </Link>
        ))}
    </div>
  );
}
