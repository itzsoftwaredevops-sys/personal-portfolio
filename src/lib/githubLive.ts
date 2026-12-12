import {
  GITHUB_SNAPSHOT,
  GitHubActivityData,
  GitHubContributionDay,
  GitHubEventItem,
} from "@/data/github";

interface RawGitHubUser {
  public_repos?: number;
  followers?: number;
}

interface RawGitHubEvent {
  id?: string | number;
  type?: string;
  repo?: { name?: string };
  created_at?: string;
  payload?: {
    ref?: string;
    ref_type?: string;
    head?: string;
    action?: string;
    number?: number;
    pull_request?: {
      title?: string;
      html_url?: string;
      merged?: boolean;
    };
    issue?: {
      number?: number;
      title?: string;
      html_url?: string;
    };
    comment?: {
      html_url?: string;
    };
  };
}

interface RawContributionsResponse {
  total?: {
    lastYear?: number;
  };
  contributions?: Array<{
    date: string;
    count: number;
    level: number;
  }>;
}

type Listener = (data: GitHubActivityData) => void;

let cachedData: GitHubActivityData = GITHUB_SNAPSHOT;
let inFlightPromise: Promise<GitHubActivityData> | null = null;
const listeners = new Set<Listener>();

export function subscribeGitHubData(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getCachedGitHubData(): GitHubActivityData {
  return cachedData;
}

function notifyListeners(next: GitHubActivityData) {
  cachedData = next;
  listeners.forEach((fn) => fn(next));
}

function parseRecentEvents(rawEvents: RawGitHubEvent[]): GitHubEventItem[] {
  const sorted = [...rawEvents].sort((a, b) => {
    const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
    const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
    return tb - ta;
  });

  const seen = new Set<string>();
  const deduped: GitHubEventItem[] = [];

  for (const ev of sorted) {
    const repo = ev.repo?.name;
    const type = ev.type;
    if (!repo || !type || type === "WatchEvent") continue;

    const key = `${type}:${repo}`;
    if (seen.has(key)) continue;
    seen.add(key);

    let actionLabel = "Repository activity";
    let url = `https://github.com/${repo}`;
    let meta: string | undefined;

    if (type === "PushEvent") {
      const branch = ev.payload?.ref
        ? String(ev.payload.ref).replace("refs/heads/", "")
        : "main";
      actionLabel = `Pushed to ${branch}`;
      if (ev.payload?.head) {
        meta = String(ev.payload.head).slice(0, 7);
        url = `https://github.com/${repo}/commit/${ev.payload.head}`;
      }
    } else if (type === "PullRequestEvent") {
      const rawAct = ev.payload?.pull_request?.merged
        ? "merged"
        : ev.payload?.action || "updated";
      const cap = rawAct.charAt(0).toUpperCase() + rawAct.slice(1);
      const num = ev.payload?.number;
      actionLabel = ev.payload?.pull_request?.title
        ? `${cap} PR #${num}: ${ev.payload.pull_request.title}`
        : num
          ? `${cap} pull request #${num}`
          : `${cap} pull request`;
      if (num) {
        meta = `PR #${num}`;
        url = ev.payload?.pull_request?.html_url || `https://github.com/${repo}/pull/${num}`;
      }
    } else if (type === "CreateEvent") {
      const refType = ev.payload?.ref_type || "branch";
      const ref = ev.payload?.ref;
      actionLabel = ref ? `Created ${refType} ${ref}` : `Created ${refType}`;
    } else if (type === "IssuesEvent") {
      const rawAct = ev.payload?.action || "updated";
      const cap = rawAct.charAt(0).toUpperCase() + rawAct.slice(1);
      const num = ev.payload?.issue?.number;
      actionLabel = num ? `${cap} issue #${num}` : `${cap} issue`;
      if (num) meta = `#${num}`;
      if (ev.payload?.issue?.html_url) url = ev.payload.issue.html_url;
    } else if (type === "IssueCommentEvent") {
      const num = ev.payload?.issue?.number;
      actionLabel = num ? `Commented on #${num}` : "Commented on GitHub issue";
      if (num) meta = `#${num}`;
      if (ev.payload?.comment?.html_url) url = ev.payload.comment.html_url;
    } else if (type === "PublicEvent") {
      actionLabel = "Published open-source repository";
    }

    deduped.push({
      id: String(ev.id ?? `${type}-${repo}-${ev.created_at}`),
      type,
      repo,
      createdAt: String(ev.created_at ?? ""),
      actionLabel,
      url,
      meta,
    });

    if (deduped.length >= 6) break;
  }

  return deduped;
}

export async function fetchLiveGitHubData(
  forceRefresh = false
): Promise<GitHubActivityData> {
  if (!forceRefresh && cachedData.source === "live") {
    return cachedData;
  }
  if (!forceRefresh && inFlightPromise) {
    return inFlightPromise;
  }

  const username = GITHUB_SNAPSHOT.username;
  const fetchInit: RequestInit = forceRefresh ? { cache: "no-store" } : {};

  const request = Promise.allSettled([
    fetch(`https://api.github.com/users/${username}`, fetchInit).then((r) =>
      r.ok ? (r.json() as Promise<RawGitHubUser>) : null
    ),
    fetch(
      `https://api.github.com/users/${username}/events/public?per_page=30`,
      fetchInit
    ).then((r) => (r.ok ? (r.json() as Promise<RawGitHubEvent[]>) : null)),
    fetch(
      `https://github-contributions-api.jogruber.de/v4/${username}?y=last`,
      fetchInit
    ).then((r) =>
      r.ok ? (r.json() as Promise<RawContributionsResponse>) : null
    ),
  ])
    .then(([userResult, eventsResult, contribResult]) => {
      const userJson = userResult.status === "fulfilled" ? userResult.value : null;
      const rawEvents = eventsResult.status === "fulfilled" ? eventsResult.value : null;
      const contribJson = contribResult.status === "fulfilled" ? contribResult.value : null;

      let publicRepos = cachedData.publicRepos;
      let followers = cachedData.followers;
      let totalContributions = cachedData.totalContributions;
      let activeDays = cachedData.activeDays;
      let contributions: GitHubContributionDay[] = cachedData.contributions;
      let recentEvents = cachedData.recentEvents;
      let hasLive = false;

      if (userJson && typeof userJson.public_repos === "number") {
        publicRepos = userJson.public_repos;
        if (typeof userJson.followers === "number") {
          followers = userJson.followers;
        }
        hasLive = true;
      }

      if (Array.isArray(rawEvents) && rawEvents.length > 0) {
        const parsed = parseRecentEvents(rawEvents);
        if (parsed.length > 0) {
          recentEvents = parsed;
          hasLive = true;
        }
      }

      if (
        contribJson &&
        Array.isArray(contribJson.contributions) &&
        contribJson.contributions.length > 0
      ) {
        const parsedDays: GitHubContributionDay[] = contribJson.contributions.map(
          (d) => ({
            date: String(d.date),
            count: Number(d.count ?? 0),
            level: Number(d.level ?? 0),
          })
        );
        contributions = parsedDays;
        activeDays = parsedDays.filter((d) => d.count > 0).length;
        totalContributions =
          typeof contribJson.total?.lastYear === "number"
            ? contribJson.total.lastYear
            : parsedDays.reduce((acc, d) => acc + d.count, 0);
        hasLive = true;
      }

      if (hasLive) {
        const next: GitHubActivityData = {
          ...cachedData,
          publicRepos,
          followers,
          totalContributions,
          activeDays,
          contributions,
          recentEvents,
          source: "live",
          syncedAt: new Date().toISOString(),
        };
        notifyListeners(next);
        return next;
      }

      return cachedData;
    })
    .finally(() => {
      inFlightPromise = null;
    });

  inFlightPromise = request;
  return request;
}
