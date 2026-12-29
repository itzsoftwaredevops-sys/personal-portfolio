import fs from "node:fs";
import path from "node:path";

const USERNAME = "itzsoftwaredevops-sys";
const OUT_FILE = path.resolve(process.cwd(), "src/data/github.ts");

function mapLevel(level) {
  if (typeof level === "number") return Math.max(0, Math.min(4, Math.floor(level)));
  switch (level) {
    case "FIRST_QUARTILE": return 1;
    case "SECOND_QUARTILE": return 2;
    case "THIRD_QUARTILE": return 3;
    case "FOURTH_QUARTILE": return 4;
    default: return 0;
  }
}

async function fetchCalendarGraphQL(token) {
  const query = `query {
    user(login: "${USERNAME}") {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "portfolio-snapshot-refresh",
    },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`GraphQL HTTP ${res.status}`);
  const json = await res.json();
  const cal = json?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal || !Array.isArray(cal.weeks)) throw new Error("Invalid GraphQL calendar");
  const days = cal.weeks.flatMap((w) =>
    w.contributionDays.map((d) => ({
      date: String(d.date),
      count: Math.max(0, Math.floor(Number(d.contributionCount) || 0)),
      level: mapLevel(d.contributionLevel),
    })),
  );
  days.sort((a, b) => a.date.localeCompare(b.date));
  return {
    days,
    total: Number(cal.totalContributions) || days.reduce((s, d) => s + d.count, 0),
    provider: "GitHub GraphQL contributionCalendar (build snapshot)",
  };
}

async function fetchCalendarPublic() {
  const res = await fetch(
    `https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`,
    { signal: AbortSignal.timeout(12_000) },
  );
  if (!res.ok) throw new Error(`Public calendar HTTP ${res.status}`);
  const json = await res.json();
  if (!Array.isArray(json.contributions) || json.contributions.length === 0) {
    throw new Error("Invalid public calendar payload");
  }
  const days = json.contributions
    .map((d) => ({
      date: String(d.date),
      count: Math.max(0, Math.floor(Number(d.count) || 0)),
      level: mapLevel(d.level),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
  return {
    days,
    total:
      typeof json.total?.lastYear === "number"
        ? json.total.lastYear
        : days.reduce((s, d) => s + d.count, 0),
    provider: "github-contributions-api.jogruber.de",
  };
}

function parseEvents(raw) {
  if (!Array.isArray(raw)) return [];
  const sorted = [...raw].sort(
    (a, b) => Date.parse(b.created_at || "") - Date.parse(a.created_at || ""),
  );
  const seen = new Set();
  const out = [];
  for (const ev of sorted) {
    const repo = ev?.repo?.name;
    const type = ev?.type;
    const id = String(ev?.id || "");
    if (!repo || !type || !id || type === "WatchEvent" || seen.has(id)) continue;
    seen.add(id);
    let actionLabel = "Repository activity";
    let url = `https://github.com/${repo}`;
    let meta;
    if (type === "PushEvent") {
      const branch = ev.payload?.ref
        ? String(ev.payload.ref).replace(/^refs\/heads\//, "")
        : "default branch";
      actionLabel = `Pushed to ${branch}`;
      if (ev.payload?.head) {
        meta = String(ev.payload.head).slice(0, 7);
        url = `https://github.com/${repo}/commit/${ev.payload.head}`;
      }
    } else if (type === "PullRequestEvent") {
      const action = String(ev.payload?.action || "updated").toLowerCase();
      const merged = ev.payload?.pull_request?.merged === true;
      const verb =
        action === "opened"
          ? "Opened"
          : merged
            ? "Merged"
            : action === "closed"
              ? "Closed"
              : action.charAt(0).toUpperCase() + action.slice(1);
      const num = ev.payload?.number;
      const title = ev.payload?.pull_request?.title?.trim() || "";
      actionLabel = num && title ? `${verb} PR #${num}: ${title}` : num ? `${verb} PR #${num}` : `${verb} pull request`;
      if (num) {
        meta = undefined;
        url = ev.payload?.pull_request?.html_url || `https://github.com/${repo}/pull/${num}`;
      }
    } else if (type === "CreateEvent") {
      const refType = ev.payload?.ref_type || "branch";
      const ref = ev.payload?.ref || "";
      actionLabel = ref ? `Created ${refType} ${ref}` : `Created ${refType}`;
    } else if (type === "DeleteEvent") {
      const refType = ev.payload?.ref_type || "branch";
      const ref = ev.payload?.ref || "";
      actionLabel = ref ? `Deleted ${refType} ${ref}` : `Deleted ${refType}`;
    } else if (type === "ReleaseEvent") {
      const action = String(ev.payload?.action || "published");
      actionLabel = `${action.charAt(0).toUpperCase() + action.slice(1)} release`;
    } else if (type === "PullRequestReviewEvent") {
      actionLabel = "Reviewed pull request";
    } else if (type === "ForkEvent") {
      actionLabel = "Forked repository";
    } else if (type === "IssuesEvent") {
      const action = String(ev.payload?.action || "updated");
      const verb = action.charAt(0).toUpperCase() + action.slice(1);
      const num = ev.payload?.issue?.number;
      actionLabel = num ? `${verb} issue #${num}` : `${verb} issue`;
      if (num) meta = `#${num}`;
      if (ev.payload?.issue?.html_url) url = ev.payload.issue.html_url;
    } else if (type === "IssueCommentEvent") {
      const num = ev.payload?.issue?.number;
      actionLabel = num ? `Commented on #${num}` : "Commented on issue";
      if (num) meta = `#${num}`;
      if (ev.payload?.comment?.html_url) url = ev.payload.comment.html_url;
    } else if (type === "PublicEvent") {
      actionLabel = "Published repository";
    }
    out.push({
      id,
      type,
      repo,
      createdAt: ev.created_at,
      actionLabel,
      url,
      ...(meta ? { meta } : {}),
    });
    if (out.length >= 6) break;
  }
  return out;
}

async function main() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
  const headers = {
    "User-Agent": "portfolio-snapshot-refresh",
    Accept: "application/vnd.github+json",
    ...(token ? { Authorization: `bearer ${token}` } : {}),
  };

  const [userRes, eventsRes] = await Promise.all([
    fetch(`https://api.github.com/users/${USERNAME}`, {
      headers,
      signal: AbortSignal.timeout(12_000),
    }),
    fetch(`https://api.github.com/users/${USERNAME}/events/public?per_page=30`, {
      headers,
      signal: AbortSignal.timeout(12_000),
    }),
  ]);
  if (!userRes.ok) throw new Error(`User API HTTP ${userRes.status}`);
  if (!eventsRes.ok) throw new Error(`Events API HTTP ${eventsRes.status}`);
  const user = await userRes.json();
  const eventsRaw = await eventsRes.json();

  let cal;
  if (token) {
    try {
      cal = await fetchCalendarGraphQL(token);
    } catch {
      cal = await fetchCalendarPublic();
    }
  } else {
    cal = await fetchCalendarPublic();
  }

  const nowIso = new Date().toISOString();
  const snapshotDate = nowIso.slice(0, 10);
  const activeDays = cal.days.filter((d) => d.count > 0).length;
  const recentEvents = parseEvents(eventsRaw);

  const lines = [];
  for (let i = 0; i < cal.days.length; i += 7) {
    lines.push("    " + cal.days.slice(i, i + 7).map((d) => JSON.stringify(d)).join(","));
  }

  const output = `export type GitHubSourceStatus = "snapshot" | "fresh" | "stale" | "error";

export interface GitHubSourceMeta {
  status: GitHubSourceStatus;
  lastSuccessAt: string | null;
  provider: string;
  error?: string;
  nextAllowedAt?: number;
}

export interface GitHubContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface GitHubEventItem {
  id: string;
  type: string;
  repo: string;
  createdAt: string;
  actionLabel: string;
  url?: string;
  meta?: string;
}

export interface GitHubActivityData {
  username: string;
  profileUrl: string;
  snapshotDate: string;
  totalContributions: number;
  publicRepos: number;
  followers: number;
  activeDays: number;
  calendarRange: {
    start: string;
    end: string;
  };
  contributions: GitHubContributionDay[];
  recentEvents: GitHubEventItem[];
  source: "live" | "partial" | "snapshot";
  syncedAt?: string;
  sources: {
    profile: GitHubSourceMeta;
    events: GitHubSourceMeta;
    calendar: GitHubSourceMeta;
  };
}

// Verified public build snapshot for @${USERNAME} (generated ${snapshotDate}).
export const GITHUB_SNAPSHOT: GitHubActivityData = {
  username: "${USERNAME}",
  profileUrl: "https://github.com/${USERNAME}",
  snapshotDate: "${snapshotDate}",
  totalContributions: ${cal.total},
  publicRepos: ${Number(user.public_repos) || 0},
  followers: ${Number(user.followers) || 0},
  activeDays: ${activeDays},
  calendarRange: {
    start: "${cal.days[0].date}",
    end: "${cal.days[cal.days.length - 1].date}",
  },
  source: "snapshot",
  sources: {
    profile: {
      status: "snapshot",
      lastSuccessAt: null,
      provider: "GitHub REST API",
    },
    events: {
      status: "snapshot",
      lastSuccessAt: null,
      provider: "GitHub Public Events API",
    },
    calendar: {
      status: "snapshot",
      lastSuccessAt: null,
      provider: "${cal.provider}",
    },
  },
  recentEvents: ${JSON.stringify(recentEvents, null, 2).replace(/\n/g, "\n  ")},
  contributions: [
${lines.join(",\n")}
  ],
};
`;

  fs.writeFileSync(OUT_FILE, output, "utf8");
  console.log(
    JSON.stringify({
      snapshotDate,
      calendarProvider: cal.provider,
      totalContributions: cal.total,
      activeDays,
      publicRepos: user.public_repos,
      followers: user.followers,
      recentEvents: recentEvents.length,
      range: [cal.days[0].date, cal.days[cal.days.length - 1].date],
    }),
  );
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
