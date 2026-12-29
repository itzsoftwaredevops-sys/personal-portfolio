import { PageTitle } from "@/components/ui/Editorial";
import { ProjectIndex } from "@/components/ui/Filters";
import { projectCardList } from "@/data/projects";
import { pageMeta } from "@/lib/metadata";

const description =
  "Applications, protocols, Testnet deployments, research builds and open-source contributions with honest availability labels.";
export const metadata = pageMeta("/projects", "Projects", description);

export default function Projects() {
  return (
    <div className="wrap page">
      <PageTitle path="/projects" title="Projects" description={description} />
      <ProjectIndex items={projectCardList} />
    </div>
  );
}
