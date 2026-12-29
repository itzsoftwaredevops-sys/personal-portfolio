import Link from "next/link";
import { ArrowRight, ArrowDownRight, ArrowUpRight } from "lucide-react";
import { siteConfig as site } from "@/data/siteConfig";
import { projectCardList } from "@/data/projects";
import { blogPosts } from "@/data/blog";
import { Forms } from "@/components/home/Forms";
import { Github } from "@/components/ui/Icons";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { GitHubActivity } from "@/components/home/GitHubActivity";
import { ProfilePageJsonLd } from "@/components/seo/JsonLd";
import { Articles } from "@/components/ui/Editorial";

export default function HomePage() {
  const selected = projectCardList.filter((p) => p.featured).slice(0, 4);

  return (
    <div className="wrap">
      <ProfilePageJsonLd />
      <section className="hero">
        <div>
          <p className="label availability">
            {site.status.availableForOpportunities && (
              <>
                <span className="dot" /> Available for work{" "}
                <span className="sep">/</span>
              </>
            )}
            {site.location}
          </p>
          <h1>
            {site.name.split(" ").map((word, i, words) => (
              <span key={word}>
                {word}
                {i === words.length - 1 && <b>.</b>}{" "}
              </span>
            ))}
          </h1>
          <p className="intro">
            Software engineer building full-stack applications, smart contracts,
            and tools for AI agents.
          </p>
          <div className="actions">
            <a className="button" href="#work">
              View projects <ArrowDownRight size={19} />
            </a>
            <a
              className="inline-link"
              href={site.socials.github}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Github aria-hidden="true" className="size-5" /> GitHub{" "}
              <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
        <Forms />
      </section>
      <section className="band" id="work">
        <div className="band-title">
          <h2>Selected work</h2>
          <Link className="inline-link" href="/projects">
            All projects ({projectCardList.length}) <ArrowRight size={18} />
          </Link>
        </div>
        <div className="gallery">
          {selected.map((p) => (
            <ProjectCard key={p.slug} project={p} />
          ))}
        </div>
      </section>
      <section className="band split">
        <h2>Background</h2>
        <div className="bio">
          <p>
            I study software engineering at Federal University Dutse. I build
            systems that let people check what happened and who authorised it.
          </p>
          <p>
            My projects explore how to verify a credential, approve an AI
            agent’s next action, or coordinate agent trust on Stellar Testnet in{" "}
            <Link className="text-link" href="/projects/orbit-trust">
              ORBIT TRUST
            </Link>
            . I also contribute to open-source projects in the Stellar
            ecosystem.
          </p>
          <div className="actions">
            <Link className="inline-link" href="/about">
              About me <ArrowRight size={17} />
            </Link>
            <Link className="inline-link" href="/achievements">
              Achievements <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>
      <GitHubActivity />
      <section className="band">
        <div className="band-title">
          <h2>Writing</h2>
          <Link href="/blog" className="inline-link">
            All articles <ArrowRight size={18} />
          </Link>
        </div>
        <Articles posts={blogPosts} />
      </section>
    </div>
  );
}
