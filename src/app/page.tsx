import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, MessageSquare } from "lucide-react";
import { siteConfig } from "@/data/siteConfig";
import { projects } from "@/data/projects";
import { skillCategories } from "@/data/skills";
import { achievements, stellarWaveSummary } from "@/data/achievements";
import { EditorialHero } from "@/components/home/EditorialHero";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Badge } from "@/components/ui/Badge";

export default function HomePage() {
  const featuredProjects = projects.filter((p) => p.featured);

  return (
    <div className="relative">
      {/* EDITORIAL INTERACTIVE HERO */}
      <EditorialHero />

      {/* VERIFIED ACHIEVEMENTS SNAPSHOT */}
      <section className="py-12 border-b border-white/[0.06] bg-[#0B0F19]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Stellar Cumulative Card */}
            <Link
              href="/achievements"
              className="group rounded-xl border border-white/[0.08] bg-[#141B2B]/60 p-5 hover:border-cyan-500/30 transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="relative h-7 w-7 overflow-hidden rounded-md bg-white p-1">
                    <Image
                      src={stellarWaveSummary.logo}
                      alt="Stellar Drips Wave"
                      fill
                      sizes="28px"
                      className="object-contain p-0.5"
                    />
                  </div>
                  <Badge variant="cyan">{stellarWaveSummary.wavesCompleted}</Badge>
                </div>
                <span className="text-xs font-mono text-amber-400 font-semibold">
                  21,800 All-Time pts
                </span>
              </div>
              <h3 className="text-lg font-bold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)] group-hover:text-cyan-400 transition-colors">
                {stellarWaveSummary.totalIssuesResolved}
              </h3>
              <p className="mt-1 text-xs font-mono text-blue-400">
                Drips Stellar Wave Program (Waves 9, 10 &amp; 11)
              </p>
              <p className="mt-2 text-xs text-[#9CA8BA] leading-relaxed">
                Wave 9: 20/20 (3,600 pts, $18) • Wave 10: 45/45 (7,650 pts, $28) • Wave 11: 40/40 (10,550 pts, TBD).
              </p>
            </Link>

            {/* DAGPulse & BlockDAG IntentX Cards */}
            {achievements
              .filter((a) => a.id === "dagpulse-wave-3" || a.id === "blockdag-intentx-wave-1")
              .map((ach) => (
                <Link
                  key={ach.id}
                  href="/achievements"
                  className="group rounded-xl border border-white/[0.08] bg-[#141B2B]/60 p-5 hover:border-cyan-500/30 transition-all"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {ach.logo && (
                        <div className="relative h-7 w-7 overflow-hidden rounded-md bg-white p-0.5">
                          <Image
                            src={ach.logo}
                            alt={ach.context}
                            fill
                            sizes="28px"
                            className="object-contain"
                          />
                        </div>
                      )}
                      <Badge variant="cyan">{ach.dateOrWave}</Badge>
                    </div>
                    <span className="text-xs font-mono text-emerald-400 font-semibold">
                      {ach.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)] group-hover:text-cyan-400 transition-colors">
                    {ach.metric}
                  </h3>
                  <p className="mt-1 text-xs font-mono text-blue-400">
                    {ach.title}
                  </p>
                  <p className="mt-2 text-xs text-[#9CA8BA] leading-relaxed">
                    {ach.description}
                  </p>
                </Link>
              ))}
          </div>
        </div>
      </section>

      {/* FEATURED PROJECTS */}
      <section className="py-20 border-b border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
            <SectionHeading
              eyebrow="ENGINEERING WORK"
              title="Featured Systems & Projects"
              description="A curated selection of real-world blockchain protocols, cryptographic verification systems, and open-source contributions."
              className="mb-0"
            />
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 text-sm font-mono font-medium text-cyan-400 hover:text-cyan-300 transition-colors shrink-0"
            >
              <span>View All 6 Projects</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {featuredProjects.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        </div>
      </section>

      {/* TECHNICAL SPECIALIZATIONS OVERVIEW */}
      <section className="py-20 border-b border-white/[0.06] bg-[#0A0E18]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="TECHNICAL DOMAINS"
            title="Disciplined Engineering Across the Stack"
            description="Clear architectural boundaries with honest proficiency indicators — no arbitrary percentage bars."
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {skillCategories.slice(0, 3).map((cat) => (
              <div
                key={cat.category}
                className="rounded-xl border border-white/[0.08] bg-[#141B2B]/70 p-6 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-lg font-bold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)]">
                    {cat.category}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#9CA8BA] leading-relaxed">
                    {cat.description}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {cat.skills.map((skill) => (
                      <span
                        key={skill.name}
                        className={`text-xs font-mono px-2.5 py-1 rounded border ${skill.highlight
                          ? "bg-blue-500/10 text-cyan-300 border-blue-500/30"
                          : "bg-white/[0.03] text-gray-300 border-white/[0.06]"
                          }`}
                      >
                        {skill.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-white/[0.06]">
                  <Link
                    href="/skills"
                    className="text-xs font-mono text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
                  >
                    <span>Inspect complete skill matrix</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="py-20 relative overflow-hidden">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="rounded-2xl border border-white/[0.1] bg-gradient-to-b from-[#141B2B] to-[#0E1422] p-8 sm:p-14 shadow-2xl relative">
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)]">
              Ready to engineer reliable systems together?
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#9CA8BA] max-w-2xl mx-auto">
              Whether you need smart contract development, cryptographic verification pipelines, high-velocity open-source triage, or full-stack web applications, I am available for opportunities and technical collaboration.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-3 text-sm font-mono font-semibold text-white shadow-lg shadow-blue-500/25 hover:from-blue-500 hover:to-cyan-400 transition-all"
              >
                <span>Initiate Engineering Inquiry</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={siteConfig.socials.whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-6 py-3 text-sm font-mono font-semibold text-emerald-400 hover:bg-emerald-500/20 transition-all"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
