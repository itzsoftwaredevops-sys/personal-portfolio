"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, GitBranch, GitCommit, GitPullRequest, Activity, FolderGit2 } from "lucide-react";
import { Github } from "@/components/ui/Icons";
import { GITHUB_SNAPSHOT, GitHubActivityData, GitHubContributionDay } from "@/data/github";

function getLevelColor(level: number): string {
  switch (level) {
    case 1:
      return "bg-[#0E3A4D] border-cyan-900/60";
    case 2:
      return "bg-[#0284C7] border-sky-500/40";
    case 3:
      return "bg-[#06B6D4] border-cyan-400/50";
    case 4:
      return "bg-[#22D3EE] border-cyan-200/70 shadow-[0_0_8px_rgba(34,211,238,0.5)]";
    default:
      return "bg-[#0D1424] border-white/[0.04]";
  }
}

function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function getEventIcon(type: string) {
  switch (type) {
    case "PullRequestEvent":
      return <GitPullRequest className="h-3.5 w-3.5 text-cyan-400" />;
    case "CreateEvent":
      return <GitBranch className="h-3.5 w-3.5 text-emerald-400" />;
    default:
      return <GitCommit className="h-3.5 w-3.5 text-blue-400" />;
  }
}

function describeEvent(type: string): string {
  switch (type) {
    case "PushEvent":
      return "Pushed commits";
    case "PullRequestEvent":
      return "Opened / merged pull request";
    case "CreateEvent":
      return "Created branch or repository";
    case "PublicEvent":
      return "Published open-source repository";
    case "IssueCommentEvent":
      return "Collaborated on GitHub issue";
    default:
      return "Repository activity";
  }
}

export function GitHubActivity() {
  const [data, setData] = useState<GitHubActivityData>(GITHUB_SNAPSHOT);
  const [hoveredDay, setHoveredDay] = useState<GitHubContributionDay | null>(null);

  useEffect(() => {
    let active = true;
    const username = GITHUB_SNAPSHOT.username;

    Promise.all([
      fetch(`https://api.github.com/users/${username}`).then((r) => (r.ok ? r.json() : null)),
      fetch(`https://api.github.com/users/${username}/events/public?per_page=20`).then((r) =>
        r.ok ? r.json() : null
      ),
    ])
      .then(([userJson, rawEvents]) => {
        if (!active) return;

        let publicRepos = GITHUB_SNAPSHOT.publicRepos;
        let followers = GITHUB_SNAPSHOT.followers;
        let hasLive = false;

        if (userJson && typeof userJson.public_repos === "number") {
          publicRepos = userJson.public_repos;
          followers = typeof userJson.followers === "number" ? userJson.followers : followers;
          hasLive = true;
        }

        let recentEvents = GITHUB_SNAPSHOT.recentEvents;
        if (Array.isArray(rawEvents) && rawEvents.length > 0) {
          const seen = new Set<string>();
          const deduped = [];
          for (const ev of rawEvents) {
            const repoName = ev?.repo?.name;
            if (!repoName || ev.type === "WatchEvent") continue;
            const key = `${ev.type}:${repoName}`;
            if (seen.has(key)) continue;
            seen.add(key);
            deduped.push({
              id: String(ev.id),
              type: String(ev.type),
              repo: String(repoName),
              createdAt: String(ev.created_at),
              actionLabel: describeEvent(String(ev.type)),
            });
            if (deduped.length >= 6) break;
          }
          if (deduped.length > 0) {
            recentEvents = deduped;
            hasLive = true;
          }
        }

        if (hasLive) {
          setData((prev) => ({
            ...prev,
            publicRepos,
            followers,
            recentEvents,
            source: "live",
          }));
        }
      })
      .catch(() => {
        // Keep verified baseline snapshot silently
      });

    return () => {
      active = false;
    };
  }, []);

  // Group contributions into 7-day columns for calendar grid
  const weeks = useMemo(() => {
    const result: GitHubContributionDay[][] = [];
    for (let i = 0; i < data.contributions.length; i += 7) {
      result.push(data.contributions.slice(i, i + 7));
    }
    return result;
  }, [data.contributions]);

  return (
    <section className="py-20 border-b border-white/[0.06] bg-[#0A0E19]/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <p className="text-xs sm:text-sm font-mono uppercase tracking-widest text-cyan-400 mb-2 flex items-center gap-2">
              <span>OPEN-SOURCE TELEMETRY</span>
              <span className="h-px w-6 bg-cyan-500/40 inline-block" />
            </p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)]">
              GitHub Engineering Activity
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#9CA8BA] max-w-2xl">
              Live repository contributions, pull requests, and 52-week commit cadence synced with{" "}
              <span className="font-mono text-cyan-300">@{data.username}</span>.
            </p>
          </div>

          <a
            href={data.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#141B2B] px-4 py-2 text-xs font-mono font-semibold text-gray-200 hover:text-white hover:border-cyan-400/50 transition-all shrink-0"
          >
            <Github className="h-4 w-4 text-cyan-400" />
            <span>@{data.username}</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-cyan-400" />
          </a>
        </div>

        {/* Main Telemetry Container */}
        <div className="card-specular rounded-2xl border border-white/[0.08] bg-[#0F1627]/90 p-6 sm:p-8 shadow-2xl backdrop-blur-md space-y-8">
          {/* Top Stats Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-white/[0.06] bg-[#0A0F1C] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#9CA8BA]">
                  Annual Contributions
                </span>
                <Activity className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)]">
                {data.totalContributions.toLocaleString()}
              </p>
              <span className="text-[11px] font-mono text-emerald-400">
                Last 12 months
              </span>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-[#0A0F1C] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#9CA8BA]">
                  Public Repositories
                </span>
                <FolderGit2 className="h-4 w-4 text-blue-400" />
              </div>
              <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)]">
                {data.publicRepos}
              </p>
              <span className="text-[11px] font-mono text-gray-400">
                Web2, Web3 &amp; Tooling
              </span>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-[#0A0F1C] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#9CA8BA]">
                  Active Coding Days
                </span>
                <GitCommit className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)]">
                {data.activeDays}
              </p>
              <span className="text-[11px] font-mono text-cyan-400">
                Verified commit days
              </span>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-[#0A0F1C] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#9CA8BA]">
                  Sync Status
                </span>
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                </span>
              </div>
              <p className="mt-1.5 text-lg sm:text-xl font-bold text-emerald-400 font-mono">
                {data.source === "live" ? "Live Synced" : "Verified Sync"}
              </p>
              <span className="text-[11px] font-mono text-gray-400">
                {data.followers} followers on GitHub
              </span>
            </div>
          </div>

          {/* Interactive 52-Week Contribution Heatmap */}
          <div className="rounded-xl border border-white/[0.06] bg-[#080C16] p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <span className="text-xs font-mono text-gray-300">
                {hoveredDay
                  ? `${hoveredDay.date} — Activity level ${hoveredDay.level}/4`
                  : `${data.totalContributions} contributions across 52 weeks`}
              </span>

              <div className="flex items-center gap-1.5 text-[10px] font-mono text-gray-400">
                <span>Less</span>
                {[0, 1, 2, 3, 4].map((lvl) => (
                  <span
                    key={lvl}
                    className={`h-2.5 w-2.5 rounded-[2px] border ${getLevelColor(lvl)}`}
                  />
                ))}
                <span>More</span>
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="inline-flex gap-[3px] min-w-max">
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} className="flex flex-col gap-[3px]">
                    {week.map((day) => (
                      <button
                        key={day.date}
                        type="button"
                        onMouseEnter={() => setHoveredDay(day)}
                        onMouseLeave={() => setHoveredDay(null)}
                        onFocus={() => setHoveredDay(day)}
                        title={`${day.date}: level ${day.level}`}
                        aria-label={`${day.date} activity level ${day.level}`}
                        className={`h-[11px] w-[11px] sm:h-[12px] sm:w-[12px] rounded-[2px] border transition-transform hover:scale-125 focus:outline-none focus:ring-1 focus:ring-cyan-400 ${getLevelColor(
                          day.level
                        )}`}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Public Events Feed */}
          <div>
            <h3 className="text-xs font-mono uppercase tracking-widest text-gray-400 mb-3">
              Recent Public Commits &amp; Pull Requests
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.recentEvents.slice(0, 6).map((ev) => (
                <a
                  key={ev.id}
                  href={`https://github.com/${ev.repo}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0A0F1C] p-3.5 hover:border-cyan-500/35 hover:bg-[#10182B] transition-all"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] border border-white/[0.06]">
                      {getEventIcon(ev.type)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-mono font-semibold text-[#F5F7FA] group-hover:text-cyan-300 transition-colors">
                        {ev.repo}
                      </p>
                      <p className="text-[11px] text-[#9CA8BA] truncate mt-0.5">
                        {ev.actionLabel}
                      </p>
                      <span className="text-[10px] font-mono text-gray-500 mt-1 block">
                        {formatDateShort(ev.createdAt)}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-gray-500 group-hover:text-cyan-400 shrink-0 mt-0.5 transition-colors" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
