import type { Metadata } from "next";
import { siteConfig } from "@/data/siteConfig";

export function pageMeta(
  path: string,
  title: string,
  description: string,
  ogImage: string = "/og/default.png",
): Metadata {
  const url = siteConfig.domain.current + path;
  const absImage = ogImage.startsWith("http")
    ? ogImage
    : `${siteConfig.domain.current}${ogImage.startsWith("/") ? "" : "/"}${ogImage}`;

  return {
    title,
    description,
    alternates: {
      canonical: url,
      types: { "application/rss+xml": `${siteConfig.domain.current}/feed.xml` },
    },
    openGraph: {
      title: `${title} — ${siteConfig.name}`,
      description,
      url,
      siteName: `${siteConfig.name} (${siteConfig.brand})`,
      images: [
        {
          url: absImage,
          width: 1200,
          height: 630,
          alt: `${title} — ${siteConfig.name}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absImage],
      creator: "@AbdulganiyyuMM",
    },
  };
}
