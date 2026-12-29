import Link from "next/link";
import { PageTitle } from "@/components/ui/Editorial";
import {
  achievements,
  stellarWaveSummary as stellar,
} from "@/data/achievements";
import { pageMeta } from "@/lib/metadata";
const description =
  "Open-source contributions and competition results across Stellar and BlockDAG.";
export const metadata = pageMeta("/achievements", "Achievements", description);
export default function Achievements() {
  return (
    <div className="wrap page">
      <PageTitle
        title="Achievements"
        path="/achievements"
        description={description}
      />
      <div className="record">
        <h2>{stellar.program}</h2>
        <div className="prose">
          <h3>{stellar.totalIssuesResolved} issues resolved</h3>
          <p>
            {stellar.wavesCompleted} · {stellar.allTimePoints}
          </p>
        </div>
      </div>
      {achievements.map((a) => (
        <section className="record" key={a.id}>
          <p className="label">{a.context}</p>
          <div className="prose">
            <h2>{a.title}</h2>
            <p>{a.description}</p>
            {a.relatedProjectSlug && (
              <Link
                className="inline-link"
                href={`/projects/${a.relatedProjectSlug}`}
              >
                View case study →
              </Link>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
