import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, ExternalLink, ShieldCheck, Layers } from "lucide-react";
import { Github } from "@/components/ui/Icons";
import { Project } from "@/data/projects";
import { Badge } from "./Badge";

interface ProjectCardProps {
  project: Project;
  featuredLayout?: boolean;
}

export function ProjectCard({ project, featuredLayout = false }: ProjectCardProps) {
  const statusStyles =
    project.status === "Live & Deployed"
      ? "bg-emerald-500/90 text-[#031F14] border-emerald-300/60"
      : project.status === "Release Candidate"
      ? "bg-cyan-400/90 text-[#041D2B] border-cyan-200/60"
      : project.status === "Open Source Contributions"
      ? "bg-amber-400/90 text-[#261800] border-amber-200/60"
      : project.status === "Completed Protocol"
      ? "bg-cyan-400/90 text-[#041D2B] border-cyan-200/60"
      : project.status === "Local Development"
      ? "bg-violet-500/90 text-white border-violet-300/60"
      : "bg-blue-500/90 text-white border-blue-300/50";

  // Duplicate tech array for seamless infinite marquee loop
  const marqueeTechs = [...project.technologies, ...project.technologies];

  return (
    <article
      className={`card-specular group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-[#0F1627]/90 border border-white/[0.08] backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-cyan-500/40 hover:bg-[#131C31] hover:shadow-[0_22px_50px_-15px_rgba(34,211,238,0.18)] ${
        featuredLayout ? "lg:col-span-2" : ""
      }`}
    >
      <div>
        {/* Uniform Visual Header */}
        <Link
          href={`/projects/${project.slug}`}
          className={`relative block ${
            featuredLayout ? "h-56 sm:h-72" : "h-48 sm:h-52"
          } w-full overflow-hidden border-b border-white/[0.06] bg-[#080B12]`}
        >
          {project.image ? (
            <Image
              src={project.image}
              alt={`${project.name} visual preview`}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="relative h-full w-full flex items-center justify-center bg-gradient-to-br from-[#0A1120] via-[#0F1A30] to-[#080B12] overflow-hidden">
              <div
                className="absolute inset-0 opacity-30"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 25% 30%, rgba(34,211,238,0.22), transparent 55%), radial-gradient(circle at 80% 75%, rgba(59,130,246,0.22), transparent 50%)",
                }}
              />
              <div className="relative flex flex-col items-center gap-2 text-center px-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-300 shadow-inner">
                  <Layers className="h-6 w-6" />
                </div>
                <span className="font-mono text-xs tracking-widest uppercase text-cyan-300/90">
                  {project.subCategory}
                </span>
              </div>
            </div>
          )}

          {/* Subtle bottom vignette */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F1627] via-[#0F1627]/15 to-transparent" />

          {/* Floating Status Pill */}
          <span
            className={`absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider shadow-md ${statusStyles}`}
          >
            {project.status === "Live & Deployed" && (
              <span className="h-1.5 w-1.5 rounded-full bg-[#031F14] animate-pulse" />
            )}
            {project.status}
          </span>

          {/* Floating Project Logo Badge */}
          {project.logo && (
            <div
              className={`absolute top-3 right-3 h-10 w-10 overflow-hidden rounded-lg border border-white/20 shadow-lg ${
                project.logoLightBg ? "bg-white p-1" : "bg-[#080B12]"
              }`}
            >
              <Image
                src={project.logo}
                alt={`${project.name} logo`}
                fill
                sizes="40px"
                className="object-contain p-0.5"
              />
            </div>
          )}
        </Link>

        {/* Card Content Body */}
        <div className="p-6 sm:p-7 pb-0">
          {/* Category & Sub-category */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge variant="cyan">{project.category}</Badge>
            <span className="text-xs font-mono text-[#9CA8BA]/90">
              {project.subCategory}
            </span>
          </div>

          {/* Project Title & Tagline */}
          <h3 className="text-xl sm:text-2xl font-bold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)] group-hover:text-cyan-400 transition-colors duration-200">
            <Link
              href={`/projects/${project.slug}`}
              className="focus:outline-none focus:underline flex items-center gap-1.5"
            >
              <span>{project.name}</span>
              <ArrowUpRight className="w-5 h-5 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all text-cyan-400 shrink-0" />
            </Link>
          </h3>

          {project.tagline && (
            <p className="mt-1 text-xs sm:text-sm font-medium text-blue-400/90 font-mono">
              {project.tagline}
            </p>
          )}

          {/* Summary */}
          <p className="mt-3 text-sm text-[#9CA8BA] leading-relaxed">
            {project.summary}
          </p>

          {/* Metrics Grid */}
          {project.metrics && project.metrics.length > 0 && (
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-[#0A0F1C] border border-white/[0.06]">
              {project.metrics.map((metric, i) => (
                <div key={i} className="flex flex-col">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#9CA8BA]/80">
                    {metric.label}
                  </span>
                  <span className="text-xs font-semibold text-[#F5F7FA] mt-0.5 font-mono">
                    {metric.value}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Moving Tech Stack Marquee Ticker */}
          <div className="mt-5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-gray-500">
                Architecture Stack
              </span>
              <span className="text-[10px] font-mono text-cyan-400/70">
                {project.technologies.length} modules
              </span>
            </div>
            <div className="marquee-container marquee-mask overflow-hidden rounded-lg border border-white/[0.06] bg-[#080C16]/90 py-2">
              <div className="animate-marquee flex items-center gap-2.5 px-2">
                {marqueeTechs.map((tech, idx) => (
                  <span
                    key={`${tech}-${idx}`}
                    aria-hidden={idx >= project.technologies.length}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-mono text-gray-200 whitespace-nowrap"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Disclaimer */}
          {project.disclaimer && (
            <div className="mt-4 flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/[0.05] border border-amber-500/20 text-xs text-amber-300/85">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{project.disclaimer}</span>
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-6 px-6 sm:px-7 py-4 border-t border-white/[0.06] bg-[#0B101D]/60 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/projects/${project.slug}`}
          className="text-xs sm:text-sm font-mono font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
        >
          <span>View Case Study</span>
          <span aria-hidden>→</span>
        </Link>

        <div className="flex items-center gap-2.5">
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-gray-200 hover:text-white px-3 py-1.5 rounded-full bg-cyan-500/10 hover:bg-cyan-500/20 transition-colors border border-cyan-500/30"
              title="Open Live Website"
            >
              <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
              <span>Live Demo</span>
            </a>
          )}
          {project.githubUrl && (
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-gray-300 hover:text-white px-3 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] transition-colors border border-white/[0.1]"
              title="View Repository"
            >
              <Github className="w-3.5 h-3.5 text-blue-400" />
              <span>Code</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
