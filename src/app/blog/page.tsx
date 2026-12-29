import { PageTitle, Articles } from "@/components/ui/Editorial";
import { blogPosts } from "@/data/blog";
import { pageMeta } from "@/lib/metadata";
const description =
  "Notes on verification, smart contracts and working in open source.";
export const metadata = pageMeta("/blog", "Writing", description);
export default function Blog() {
  return (
    <div className="wrap page">
      <PageTitle path="/blog" title="Writing" description={description} />
      <Articles posts={blogPosts} />
      <a className="inline-link" href="/feed.xml">
        Subscribe via RSS ↗
      </a>
    </div>
  );
}
