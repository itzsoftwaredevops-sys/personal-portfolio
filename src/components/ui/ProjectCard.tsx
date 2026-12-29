import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { ProjectCardData } from "@/data/projects";

export function ProjectCard({
  project: p,
  indexPage = false,
}: {
  project: ProjectCardData;
  indexPage?: boolean;
}) {
  const monogram = p.name
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, 4);

  return (
    <article className="work" data-category={p.category} data-availability={p.availability}>
      <Link href={`/projects/${p.slug}`}>
        <div className={`cover ${p.slug}`}>
          {p.image ? (
            <Image
              src={p.image}
              alt=""
              fill
              sizes="(max-width:760px) 100vw, 50vw"
            />
          ) : (
            <div className="typo-cover">
              <span>{monogram}</span>
              <small className="label">{p.subCategory}</small>
            </div>
          )}
        </div>
        <div className="work-name">
          {indexPage ? <h2>{p.name}</h2> : <h3>{p.name}</h3>}
          <ArrowUpRight aria-hidden="true" />
        </div>
      </Link>
      <p className="label work-meta">
        {p.availability}
        {p.statusQualifier ? ` · ${p.statusQualifier}` : ""}
      </p>
      <p>{p.pitch}</p>
      <div className="work-links">
        <Link
          href={`/projects/${p.slug}`}
          aria-label={`Case study for ${p.name}`}
        >
          Case study
        </Link>
        {p.githubUrl && (
          <a href={p.githubUrl} target="_blank" rel="noopener noreferrer">
            Source ↗
          </a>
        )}
        {p.liveUrl && (
          <a href={p.liveUrl} target="_blank" rel="noopener noreferrer">
            Visit site ↗
          </a>
        )}
      </div>
    </article>
  );
}
