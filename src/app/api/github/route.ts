import { NextResponse } from "next/server";
import { GITHUB_SNAPSHOT, GitHubActivityData, GitHubContributionDay, GitHubEventItem } from "@/data/github";

const USERNAME = "itzsoftwaredevops-sys";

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

export async function GET() {
  try {
    const [userRes, eventsRes, contribRes] = await Promise.all([
      fetch(`https://api.github.com/users/${USERNAME}`, {
        headers: { "User-Agent": "personal-portfolio" },
        next: { revalidate: 3600 },
      }),
      fetch(`https://api.github.com/users/${USERNAME}/events/public?per_page=20`, {
        headers: { "User-Agent": "personal-portfolio" },
        next: { revalidate: 1800 },
      }),
      fetch(`https://github.com/users/${USERNAME}/contributions`, {
        headers: { "User-Agent": "personal-portfolio" },
        next: { revalidate: 3600 },
      }),
    ]);

    let publicRepos = GITHUB_SNAPSHOT.publicRepos;
    let followers = GITHUB_SNAPSHOT.followers;

    if (userRes.ok) {
      const userJson = await userRes.json();
      if (typeof userJson.public_repos === "number") publicRepos = userJson.public_repos;
      if (typeof userJson.followers === "number") followers = userJson.followers;
    }

    let recentEvents: GitHubEventItem[] = GITHUB_SNAPSHOT.recentEvents;
    if (eventsRes.ok) {
      const rawEvents = (await eventsRes.json()) as Array<{
        id: string;
        type: string;
        repo?: { name?: string };
        created_at: string;
      }>;
      if (Array.isArray(rawEvents) && rawEvents.length > 0) {
        const seenRepos = new Set<string>();
        const deduped: GitHubEventItem[] = [];
        for (const ev of rawEvents) {
          const repoName = ev.repo?.name;
          if (!repoName || ev.type === "WatchEvent") continue;
          const key = `${ev.type}:${repoName}`;
          if (seenRepos.has(key)) continue;
          seenRepos.add(key);
          deduped.push({
            id: ev.id,
            type: ev.type,
            repo: repoName,
            createdAt: ev.created_at,
            actionLabel: describeEvent(ev.type),
          });
          if (deduped.length >= 5) break;
        }
        if (deduped.length > 0) recentEvents = deduped;
      }
    }

    let totalContributions = GITHUB_SNAPSHOT.totalContributions;
    let contributions: GitHubContributionDay[] = GITHUB_SNAPSHOT.contributions;
    let activeDays = GITHUB_SNAPSHOT.activeDays;

    if (contribRes.ok) {
      const html = await contribRes.text();
      const totalMatch = html.match(/([0-9,]+)\s+contributions\s+in\s+the\s+last\s+year/i);
      if (totalMatch?.[1]) {
        totalContributions = Number(totalMatch[1].replace(/,/g, "")) || totalContributions;
      }

      const dayMatches = [...html.matchAll(/data-date="([^"]+)"[^>]*data-level="(\d)"/g)];
      if (dayMatches.length > 100) {
        contributions = dayMatches
          .map((m) => ({ date: m[1], level: Number(m[2]) }))
          .sort((a, b) => a.date.localeCompare(b.date));
        activeDays = contributions.filter((d) => d.level > 0).length;
      }
    }

    const payload: GitHubActivityData = {
      username: USERNAME,
      profileUrl: `https://github.com/${USERNAME}`,
      totalContributions,
      publicRepos,
      followers,
      activeDays,
      contributions,
      recentEvents,
      source: userRes.ok || contribRes.ok ? "live" : "snapshot",
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
      },
    });
  } catch {
    return NextResponse.json(GITHUB_SNAPSHOT, {
      headers: {
        "Cache-Control": "public, s-maxage=300",
      },
    });
  }
}
