import { PageTitle } from "@/components/ui/Editorial";
import { SkillIndex } from "@/components/ui/Filters";
import { pageMeta } from "@/lib/metadata";
const description =
  "The tools I use in my projects and the technologies I’m learning.";
export const metadata = pageMeta("/skills", "Skills", description);
export default function Skills() {
  return (
    <div className="wrap page">
      <PageTitle path="/skills" title="Skills" description={description} />
      <SkillIndex />
    </div>
  );
}
