import Link from "next/link";
import { PageTitle } from "@/components/ui/Editorial";
import { experiences } from "@/data/experience";
import { pageMeta } from "@/lib/metadata";

const description =
  "My education, industrial training, open-source work and team projects.";
export const metadata = pageMeta("/experience", "Experience", description);
export default function Experience() {
  return (
    <div className="wrap page">
      <PageTitle
        title="Experience"
        path="/experience"
        description={description}
      />
      {experiences.map((exp) => (
        <section className="record" key={exp.id}>
          <div>
            <p className="label">{exp.type}</p>
            <p>{exp.period}</p>
          </div>
          <div className="prose">
            <h2>{exp.title}</h2>
            <p>
              {exp.organization} · {exp.location}
            </p>
            {exp.verifiedReferenceUrl && (
              <p>
                <a href={exp.verifiedReferenceUrl}>
                  {exp.verifiedReference || "Reference repository"} ↗
                </a>
                {exp.type === "Industrial Training" && (
                  <small className="block">
                    Training coursework and research-computing exercises, separate from commercial products.
                  </small>
                )}
              </p>
            )}
            <details>
              <summary>What I worked on</summary>
              <ul>
                {exp.bulletPoints.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              <p>{exp.technologies.join(" · ")}</p>
            </details>
          </div>
        </section>
      ))}
      <div className="actions">
        <Link href="/skills" className="inline-link">
          Technical skills →
        </Link>
        <Link href="/achievements" className="inline-link">
          Achievements →
        </Link>
      </div>
    </div>
  );
}
