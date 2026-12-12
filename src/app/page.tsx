import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  Mail,
  Send,
  MessageSquare,
  ShieldCheck,
  Cpu,
  Layers,
  Code2,
  Sparkles,
} from "lucide-react";
import { Github } from "@/components/ui/Icons";
import { siteConfig } from "@/data/siteConfig";
import { projects } from "@/data/projects";
import { skillCategories } from "@/data/skills";
import { achievements, stellarWaveSummary } from "@/data/achievements";
import { GITHUB_SNAPSHOT } from "@/data/github";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Badge } from "@/components/ui/Badge";
import { TechStrip } from "@/components/home/TechStrip";
import { GitHubActivity } from "@/components/home/GitHubActivity";

export default function HomePage() {
  const featuredProjects = projects.filter((p) => p.featured);

  return (
    <div className="relative">
      {/* EXECUTIVE HERO SECTION */}
      <section className="relative pt-12 pb-16 sm:pt-18 sm:pb-20 lg:pt-22">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6">
              {/* Live Availability Pill */}
              <div className="inline-flex items-center gap-2.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-mono text-cyan-300">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                </span>
                <span>SOFTWARE ENGINEER · FULL-STACK · BLOCKCHAIN</span>
              </div>

              {/* High-Impact Display Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)] leading-[1.08]">
                Building Software. <br />
                <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-teal-300 bg-clip-text text-transparent">
                  Engineering Trust.
                </span>{" "}
                <br />
                Decentralized Systems.
              </h1>

              {/* Supporting Paragraph */}
              <p className="text-base sm:text-lg text-[#9CA8BA] leading-relaxed max-w-2xl">
                I&apos;m{" "}
                <strong className="text-[#F5F7FA] font-semibold">
                  {siteConfig.name}
                </strong>{" "}
                (<span className="text-cyan-300 font-mono text-sm">{siteConfig.brand}</span>), a Software Engineer and Blockchain Developer engineering scalable web applications, smart contracts, and cryptographically verifiable systems.
              </p>

              {/* Availability bar */}
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#0F1627]/85 border border-white/[0.08] text-xs sm:text-sm font-mono text-gray-300 max-w-xl">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>{siteConfig.status.label}</span>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  href="/projects"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-3 text-sm font-mono font-semibold text-white shadow-lg shadow-blue-500/25 hover:from-blue-500 hover:to-cyan-400 hover:-translate-y-0.5 transition-all focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <span>Explore My Work</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/[0.14] bg-[#121A2C]/80 px-6 py-3 text-sm font-mono font-semibold text-gray-200 hover:text-white hover:bg-[#182238] hover:border-cyan-400/40 hover:-translate-y-0.5 transition-all"
                >
                  <span>Let&apos;s Connect</span>
                  <ArrowUpRight className="h-4 w-4 text-cyan-400" />
                </Link>
              </div>

              {/* Verified Quick Channels */}
              <div className="pt-2 flex flex-wrap items-center gap-3 text-xs font-mono text-[#9CA8BA]">
                <a
                  href={siteConfig.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 hover:border-cyan-500/40 hover:text-cyan-300 transition-colors"
                >
                  <Github className="h-3.5 w-3.5 text-blue-400" />
                  <span>GitHub</span>
                </a>
                <a
                  href={siteConfig.socials.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 hover:border-cyan-500/40 hover:text-cyan-300 transition-colors"
                >
                  <span className="font-bold text-cyan-400">𝕏</span>
                  <span>Twitter</span>
                </a>
                <a
                  href={siteConfig.socials.telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 hover:border-cyan-500/40 hover:text-cyan-300 transition-colors"
                >
                  <Send className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Telegram</span>
                </a>
                <a
                  href={`mailto:${siteConfig.email}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 hover:border-cyan-500/40 hover:text-cyan-300 transition-colors"
                >
                  <Mail className="h-3.5 w-3.5 text-amber-400" />
                  <span>Email</span>
                </a>
              </div>
            </div>

            {/* Right Card: Elevated Engineering Architecture Console */}
            <div className="lg:col-span-5">
              <div className="card-specular relative rounded-2xl border border-white/[0.1] bg-[#0F1627]/95 p-6 sm:p-7 shadow-2xl backdrop-blur-md">
                {/* Brand Emblem & Identity Header */}
                <div className="flex items-center gap-4 pb-6 border-b border-white/[0.08]">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-amber-400/40 bg-[#080B12] shadow-lg shadow-amber-500/15">
                    <Image
                      src="/images/brand/software-devops-logo.jpg"
                      alt="Itz Software DevOps — Abdulganiyyu Mustapha Muhammad"
                      fill
                      sizes="64px"
                      className="object-cover"
                      priority
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#F5F7FA] truncate">
                      {siteConfig.name}
                    </h2>
                    <p className="text-xs font-mono text-cyan-400">
                      {siteConfig.brand}
                    </p>
                    <p className="text-xs text-[#9CA8BA] mt-0.5">
                      B.Sc. Software Engineering · FUD
                    </p>
                  </div>
                </div>

                {/* Spec Rows */}
                <div className="mt-5 space-y-3.5 font-mono text-xs">
                  <div className="flex items-start gap-2.5 rounded-lg bg-[#0A0F1C] p-2.5 border border-white/[0.05]">
                    <Code2 className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-gray-400 block text-[10px] uppercase tracking-wider">
                        Core Stack
                      </span>
                      <span className="text-gray-200">
                        Solidity · TypeScript · React · Next.js · Node.js
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-lg bg-[#0A0F1C] p-2.5 border border-white/[0.05]">
                    <Cpu className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-gray-400 block text-[10px] uppercase tracking-wider">
                        Engineering Focus
                      </span>
                      <span className="text-gray-200">
                        Cryptographic Integrity, Smart Contracts &amp; Relayers
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-lg bg-[#0A0F1C] p-2.5 border border-white/[0.05]">
                    <Layers className="h-4 w-4 text-purple-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-gray-400 block text-[10px] uppercase tracking-wider">
                        Flagship System
                      </span>
                      <span className="text-gray-200">
                        VeriCred (RFC 8785 + Ethereum Sepolia)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-lg bg-[#0A0F1C] p-2.5 border border-white/[0.05]">
                    <Sparkles className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-gray-400 block text-[10px] uppercase tracking-wider">
                        Open Source Record
                      </span>
                      <span className="text-gray-200">
                        21,800 pts · 105/105 Issues (Stellar Waves 9–11)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Live Flagship Action */}
                <div className="mt-5 pt-4 border-t border-white/[0.08]">
                  <a
                    href="https://vericred.web.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-blue-500/15 to-cyan-500/15 px-4 py-2.5 text-xs font-mono font-semibold text-cyan-300 hover:from-blue-500/25 hover:to-cyan-500/25 border border-cyan-500/30 transition-all"
                  >
                    <span>Launch VeriCred Live Network</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Unified 3-Column Quick Metrics Bar */}
          <div className="mt-14 card-specular rounded-2xl border border-white/[0.08] bg-[#0F1627]/85 backdrop-blur-md overflow-hidden shadow-xl">
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
              <div className="p-6">
                <span className="text-[11px] font-mono uppercase tracking-widest text-cyan-400">
                  Open-Source Delivery
                </span>
                <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)]">
                  105 / 105 <span className="text-base font-mono text-amber-400 font-semibold">· 21,800 pts</span>
                </p>
                <p className="mt-1 text-xs text-[#9CA8BA]">
                  100% completion across Drips Stellar Waves 9, 10 &amp; 11
                </p>
              </div>

              <div className="p-6">
                <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-400">
                  GitHub Momentum
                </span>
                <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)]">
                  {GITHUB_SNAPSHOT.totalContributions} <span className="text-base font-mono text-cyan-300 font-semibold">· {GITHUB_SNAPSHOT.publicRepos} repos</span>
                </p>
                <p className="mt-1 text-xs text-[#9CA8BA]">
                  Annual commits, pull requests &amp; protocol repositories
                </p>
              </div>

              <div className="p-6">
                <span className="text-[11px] font-mono uppercase tracking-widest text-blue-400">
                  BlockDAG Buildathon &amp; Hackathon
                </span>
                <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)]">
                  5th, 6th &amp; 7th <span className="text-base font-mono text-emerald-400 font-semibold">· $1,173+</span>
                </p>
                <p className="mt-1 text-xs text-[#9CA8BA]">
                  DAGPulse 5th ($658), IntentX 7th ($515) &amp; CipherMesh 6th
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FULL-WIDTH MOVING CORE TECH STACK STRIP */}
      <TechStrip />

      {/* VERIFIED ACHIEVEMENTS SNAPSHOT */}
      <section className="py-16 border-b border-white/[0.06] bg-[#0B0F19]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <SectionHeading
              eyebrow="VERIFIED MILESTONES"
              title="Competitive & Open-Source Track Record"
              description="Documented rankings, sprint completions, and verified protocol deliverables."
              className="mb-0"
            />
            <Link
              href="/achievements"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-mono font-medium text-cyan-400 hover:text-cyan-300 transition-colors shrink-0"
            >
              <span>Full Breakdown</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Stellar Cumulative Card */}
            <Link
              href="/achievements"
              className="card-specular group rounded-2xl border border-white/[0.08] bg-[#0F1627]/85 p-6 hover:border-cyan-500/40 hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="relative h-8 w-8 overflow-hidden rounded-lg bg-white p-1 shadow-sm">
                    <Image
                      src={stellarWaveSummary.logo}
                      alt="Stellar Drips Wave"
                      fill
                      sizes="32px"
                      className="object-contain p-0.5"
                    />
                  </div>
                  <Badge variant="cyan">{stellarWaveSummary.wavesCompleted}</Badge>
                </div>
                <span className="text-xs font-mono text-amber-400 font-semibold">
                  21,800 pts
                </span>
              </div>
              <h3 className="text-lg font-bold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)] group-hover:text-cyan-400 transition-colors">
                {stellarWaveSummary.totalIssuesResolved}
              </h3>
              <p className="mt-1 text-xs font-mono text-blue-400">
                Drips Stellar Wave Program
              </p>
              <p className="mt-2.5 text-xs text-[#9CA8BA] leading-relaxed">
                Wave 9: 20/20 (3,600 pts, $18) • Wave 10: 45/45 (7,650 pts, $28) • Wave 11: 40/40 (10,550 pts, $33).
              </p>
            </Link>

            {/* DAGPulse & BlockDAG IntentX Cards */}
            {achievements
              .filter((a) => a.id === "dagpulse-wave-3" || a.id === "blockdag-intentx-wave-1")
              .map((ach) => (
                <Link
                  key={ach.id}
                  href="/achievements"
                  className="card-specular group rounded-2xl border border-white/[0.08] bg-[#0F1627]/85 p-6 hover:border-cyan-500/40 hover:-translate-y-0.5 transition-all"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2.5">
                      {ach.logo && (
                        <div className="relative h-8 w-8 overflow-hidden rounded-lg bg-white p-0.5 shadow-sm">
                          <Image
                            src={ach.logo}
                            alt={ach.context}
                            fill
                            sizes="32px"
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
                  <p className="mt-2.5 text-xs text-[#9CA8BA] leading-relaxed">
                    {ach.description}
                  </p>
                </Link>
              ))}
          </div>
        </div>
      </section>

      {/* FEATURED PROJECTS WITH MOVING TECH STACKS */}
      <section className="py-20 border-b border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
            <SectionHeading
              eyebrow="ENGINEERING WORK"
              title="Featured Systems & Projects"
              description="Production-grade decentralized applications, cryptographic verification networks, protocol research, and verified open-source contributions."
              className="mb-0"
            />
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 text-sm font-mono font-medium text-cyan-400 hover:text-cyan-300 transition-colors shrink-0"
            >
              <span>View All {projects.length} Projects</span>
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

      {/* LIVE GITHUB ACTIVITY SHOWCASE */}
      <GitHubActivity />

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
                className="card-specular rounded-2xl border border-white/[0.08] bg-[#0F1627]/85 p-6 flex flex-col justify-between"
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
                        className={`text-xs font-mono px-2.5 py-1 rounded-md border ${
                          skill.highlight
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
          <div className="card-specular rounded-2xl border border-white/[0.1] bg-gradient-to-b from-[#131C31] to-[#0B101D] p-8 sm:p-14 shadow-2xl relative">
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)]">
              Ready to engineer reliable systems together?
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#9CA8BA] max-w-2xl mx-auto">
              Whether you need smart contract development, cryptographic verification pipelines, high-velocity open-source triage, or full-stack web applications, I am available for opportunities and technical collaboration.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-3 text-sm font-mono font-semibold text-white shadow-lg shadow-blue-500/25 hover:from-blue-500 hover:to-cyan-400 transition-all"
              >
                <span>Initiate Engineering Inquiry</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={siteConfig.socials.whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-6 py-3 text-sm font-mono font-semibold text-emerald-400 hover:bg-emerald-500/20 transition-all"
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
