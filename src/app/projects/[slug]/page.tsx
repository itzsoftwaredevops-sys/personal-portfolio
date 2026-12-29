import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { projects } from "@/data/projects";
import { siteConfig } from "@/data/siteConfig";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { pageMeta } from "@/lib/metadata";

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = projects.find((project) => project.slug === slug);
  if (!p) notFound();
  const og = p.ogImage || "/og/default.png";
  const meta = pageMeta("/projects/" + slug, p.name, p.pitch, og);
  return {
    ...meta,
    openGraph: { ...meta.openGraph, type: "article" },
  };
}

export default async function CaseStudy({ params }: Props) {
  const { slug } = await params;
  const p = projects.find((project) => project.slug === slug);
  if (!p) notFound();
  const base = siteConfig.domain.current;
  const url = base + "/projects/" + slug;
  const a = p.architectureDetails;
  const schemaType = p.liveUrl
    ? "SoftwareApplication"
    : p.githubUrl
      ? "SoftwareSourceCode"
      : "CreativeWork";
  const schema = {
    "@context": "https://schema.org",
    "@type": schemaType,
    name: p.name,
    description: p.pitch,
    url,
    ...(p.githubUrl ? { codeRepository: p.githubUrl } : {}),
    ...(p.liveUrl ? { applicationCategory: p.category } : {}),
    author: p.teamCredit
      ? [
          { "@id": base + "/#person" },
          { "@type": "Organization", name: p.teamCredit.replace(/^With\s+/i, "") },
        ]
      : { "@id": base + "/#person" },
  };
  const next = projects[(projects.indexOf(p) + 1) % projects.length];

  return (
    <article className="wrap page case">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: base },
          { name: "Projects", url: base + "/projects" },
          { name: p.name, url },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <Link href="/projects" className="inline-link">
        ← Projects
      </Link>
      <header className="case-head">
        <p className="label">
          {p.category} · {p.availability}
          {p.statusQualifier ? ` · ${p.statusQualifier}` : ""}
        </p>
        <h1>{p.name}</h1>
        <p className="case-lead">{p.summary}</p>
        <div className="actions">
          {p.liveUrl && (
            <a
              href={p.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="button"
            >
              Visit website ↗
            </a>
          )}
          {p.githubUrl && (
            <a
              href={p.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={p.liveUrl ? "inline-link" : "button"}
            >
              Source on GitHub ↗
            </a>
          )}
          <a href="#architecture" className="inline-link">
            Architecture ↓
          </a>
        </div>
      </header>

      <div className="record">
        <h2>Project overview</h2>
        <div className="prose">
          <dl className="metrics">
            <div>
              <dt className="label">Role</dt>
              <dd>{p.teamCredit ? `${p.role} (${p.teamCredit})` : p.role}</dd>
            </div>
            <div>
              <dt className="label">Maturity</dt>
              <dd>{p.maturity}</dd>
            </div>
            <div>
              <dt className="label">Environment</dt>
              <dd>{p.environment}</dd>
            </div>
            <div>
              <dt className="label">Repository</dt>
              <dd>{p.repoVisibility}</dd>
            </div>
            {p.metrics?.map((m) => (
              <div key={m.label}>
                <dt className="label">{m.label}</dt>
                <dd>{m.value}</dd>
              </div>
            ))}
          </dl>
          <p>{p.technologies.join(" · ")}</p>
          {p.disclaimer && <p className="project-note">{p.disclaimer}</p>}
          {p.relatedLinks && p.relatedLinks.length > 0 && (
            <div className="related-links">
              <p className="label">Related links</p>
              <ul>
                {p.relatedLinks.map((link) => (
                  <li key={link.url}>
                    {link.external ? (
                      <a href={link.url} target="_blank" rel="noopener noreferrer">
                        {link.label} ↗
                      </a>
                    ) : (
                      <Link href={link.url}>{link.label} →</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {p.repoLinks && (
            <details>
              <summary>Community repositories ({p.repoLinks.length})</summary>
              {p.repoLinks.map((link) => (
                <p key={link.url}>
                  <a href={link.url} target="_blank" rel="noopener noreferrer">
                    {link.label} ↗
                  </a>
                </p>
              ))}
            </details>
          )}
          {p.image && (
            <Image
              src={p.image}
              width={1200}
              height={675}
              alt={p.name + " project artwork"}
              className="case-image"
              priority
            />
          )}
        </div>
      </div>

      <section className="record">
        <h2>The problem</h2>
        <div className="prose">
          <p>{a.problemStatement}</p>
        </div>
      </section>

      <section className="record" id="architecture">
        <h2>Architecture</h2>
        <div className="prose">
          <p>{a.architectureOverview}</p>
          {p.architectureImage && (
            <Image
              src={p.architectureImage}
              width={1200}
              height={675}
              alt={p.name + " architecture"}
              className="case-image"
            />
          )}
          {a.architectureDiagram && (
            <details>
              <summary>View the execution flow</summary>
              <pre tabIndex={0}>{a.architectureDiagram}</pre>
            </details>
          )}
          <details>
            <summary>Key features</summary>
            <ul>
              {a.keyFeatures.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </details>
        </div>
      </section>

      {a.verificationModel && (
        <section className="record">
          <h2>{a.verificationTitle || "Verification"}</h2>
          <div className="prose">
            {a.verificationSubtitle && <p>{a.verificationSubtitle}</p>}
            <details>
              <summary>View verification details</summary>
              <ul>
                {a.verificationModel.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </details>
          </div>
        </section>
      )}

      <section className="record">
        <h2>Technical decisions</h2>
        <div className="prose">
          {a.technicalDecisions.map((d) => (
            <details key={d.title}>
              <summary>{d.title}</summary>
              <p>{d.explanation}</p>
            </details>
          ))}
          {a.tradeOffs && a.tradeOffs.length > 0 && (
            <details>
              <summary>Key trade-offs</summary>
              <ul>
                {a.tradeOffs.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </section>

      <section className="record">
        <h2>Challenges</h2>
        <div className="prose">
          {a.engineeringChallenges.map((d) => (
            <details key={d.challenge}>
              <summary>{d.challenge}</summary>
              <p>{d.solution}</p>
            </details>
          ))}
        </div>
      </section>

      {(a.testingEvidence || a.limitations || a.nextSteps) && (
        <section className="record">
          <h2>Evidence &amp; limitations</h2>
          <div className="prose">
            {a.testingEvidence && a.testingEvidence.length > 0 && (
              <details open>
                <summary>Testing &amp; verification evidence</summary>
                <ul>
                  {a.testingEvidence.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </details>
            )}
            {a.limitations && a.limitations.length > 0 && (
              <details>
                <summary>Limitations</summary>
                <ul>
                  {a.limitations.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </details>
            )}
            {a.nextSteps && a.nextSteps.length > 0 && (
              <details>
                <summary>Next steps</summary>
                <ul>
                  {a.nextSteps.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </section>
      )}

      {a.caseStudySections && (
        <section className="record">
          <h2>Further reading</h2>
          <div className="prose">
            {a.caseStudySections.map((d) => (
              <details key={d.title}>
                <summary>{d.title}</summary>
                <p>{d.content}</p>
                {d.bullets && (
                  <ul>
                    {d.bullets.map((text) => (
                      <li key={text}>{text}</li>
                    ))}
                  </ul>
                )}
              </details>
            ))}
          </div>
        </section>
      )}

      <div className="actions">
        <Link className="inline-link" href={`/projects/${next.slug}`}>
          Next project · {next.name} →
        </Link>
        <Link className="inline-link" href="/contact">
          Get in touch ↗
        </Link>
      </div>
    </article>
  );
}
