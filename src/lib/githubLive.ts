import type {
  GitHubActivityData,
  GitHubContributionDay,
  GitHubEventItem,
  GitHubSourceMeta,
} from "../data/github.ts";

export const STALE_MS = 15 * 60 * 1000; // 15 minutes
export const MANUAL_COOLDOWN_MS = 15 * 1000; // 15 seconds
export const FETCH_TIMEOUT_MS = 8_000;
export const CACHE_KEY = "portfolio:github-telemetry:v1";
export const CACHE_VERSION = 1;
export const CALENDAR_PROVIDER_URL =
  "https://github-contributions-api.jogruber.de/v4";
export const CALENDAR_PROVIDER_LABEL = "github-contributions-api.jogruber.de";

export interface RawGitHubUser {
  public_repos?: unknown;
  followers?: unknown;
}

export interface RawGitHubEvent {
  id?: unknown;
  type?: unknown;
  repo?: { name?: unknown };
  created_at?: unknown;
  payload?: {
    ref?: unknown;
    ref_type?: unknown;
    head?: unknown;
    action?: unknown;
    number?: unknown;
    pull_request?: {
      title?: unknown;
      html_url?: unknown;
      merged?: unknown;
    };
    issue?: {
      number?: unknown;
      html_url?: unknown;
    };
    comment?: {
      html_url?: unknown;
    };
  };
}

export interface RawContributionsResponse {
  total?: {
    lastYear?: unknown;
  };
  contributions?: unknown;
}

export interface SyncOptions {
  fetchImpl?: typeof fetch;
  now?: () => number;
  signal?: AbortSignal;
  timeoutMs?: number;
  staleMs?: number;
  force?: boolean;
  isOffline?: boolean;
  requestSeq?: number;
  storage?: StorageLike | null;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface CachedEnvelope {
  version: number;
  savedAt: string;
  data: GitHubActivityData;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseRetryAfterMs(
  headers: Headers | null | undefined,
  status: number,
  nowMs: number,
): number {
  const retryAfter = headers?.get("retry-after");
  if (retryAfter) {
    const trimmed = retryAfter.trim();
    if (/^\d+$/.test(trimmed)) {
      const secs = Number(trimmed);
      if (Number.isFinite(secs) && secs >= 0) {
        return Math.min(secs * 1000, 60 * 60 * 1000);
      }
    }
    const parsedDate = Date.parse(trimmed);
    if (Number.isFinite(parsedDate) && parsedDate > nowMs) {
      return Math.min(parsedDate - nowMs, 60 * 60 * 1000);
    }
  }

  const remaining = headers?.get("x-ratelimit-remaining");
  const reset = headers?.get("x-ratelimit-reset");
  if (remaining === "0" && reset && /^\d+$/.test(reset.trim())) {
    const resetMs = Number(reset.trim()) * 1000;
    if (Number.isFinite(resetMs) && resetMs > nowMs) {
      return Math.min(resetMs - nowMs, 60 * 60 * 1000);
    }
  }

  if (status === 403 || status === 429) return 5 * 60 * 1000;
  if (status >= 500) return 60 * 1000;
  return 30 * 1000;
}

export function validateProfile(
  raw: unknown,
): { publicRepos: number; followers: number } | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as RawGitHubUser;
  if (
    typeof obj.public_repos !== "number" ||
    !Number.isFinite(obj.public_repos) ||
    obj.public_repos < 0
  ) {
    return null;
  }
  if (
    typeof obj.followers !== "number" ||
    !Number.isFinite(obj.followers) ||
    obj.followers < 0
  ) {
    return null;
  }
  return {
    publicRepos: Math.floor(obj.public_repos),
    followers: Math.floor(obj.followers),
  };
}

export function validateCalendar(
  raw: unknown,
): {
  contributions: GitHubContributionDay[];
  totalContributions: number;
  activeDays: number;
  calendarRange: { start: string; end: string };
} | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as RawContributionsResponse;
  if (!Array.isArray(obj.contributions) || obj.contributions.length === 0) {
    return null;
  }

  const parsed: GitHubContributionDay[] = [];
  const seenDates = new Set<string>();
  for (const item of obj.contributions) {
    if (!item || typeof item !== "object") return null;
    const d = item as { date?: unknown; count?: unknown; level?: unknown };
    if (typeof d.date !== "string" || !DATE_RE.test(d.date)) return null;
    if (seenDates.has(d.date)) return null;
    seenDates.add(d.date);
    if (typeof d.count !== "number" || !Number.isFinite(d.count) || d.count < 0) {
      return null;
    }
    const rawLevel =
      typeof d.level === "number" && Number.isFinite(d.level) ? Math.floor(d.level) : 0;
    const level = Math.max(0, Math.min(4, rawLevel)) as 0 | 1 | 2 | 3 | 4;
    parsed.push({ date: d.date, count: Math.floor(d.count), level });
  }

  parsed.sort((a, b) => a.date.localeCompare(b.date));
  // Always derive both totals directly from the displayed day array
  const totalContributions = parsed.reduce((sum, day) => sum + day.count, 0);
  const activeDays = parsed.filter((day) => day.count > 0).length;
  return {
    contributions: parsed,
    totalContributions,
    activeDays,
    calendarRange: {
      start: parsed[0].date,
      end: parsed[parsed.length - 1].date,
    },
  };
}

export function parseRecentEvents(raw: unknown): GitHubEventItem[] | null {
  if (!Array.isArray(raw)) return null;
  const sorted = [...raw]
    .filter((ev): ev is RawGitHubEvent => Boolean(ev && typeof ev === "object"))
    .sort((a, b) => {
      const ta = typeof a.created_at === "string" ? Date.parse(a.created_at) : 0;
      const tb = typeof b.created_at === "string" ? Date.parse(b.created_at) : 0;
      return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
    });

  const seenIds = new Set<string>();
  const items: GitHubEventItem[] = [];

  for (const ev of sorted) {
    const type = typeof ev.type === "string" ? ev.type : "";
    const repo = typeof ev.repo?.name === "string" ? ev.repo.name : "";
    const createdAt = typeof ev.created_at === "string" ? ev.created_at : "";
    const rawId =
      typeof ev.id === "string" || typeof ev.id === "number" ? String(ev.id) : "";

    if (!type || !repo || !createdAt || !rawId || type === "WatchEvent") {
      continue;
    }
    if (!Number.isFinite(Date.parse(createdAt))) continue;
    if (seenIds.has(rawId)) continue;
    seenIds.add(rawId);

    let actionLabel = "Repository activity";
    let url = `https://github.com/${repo}`;
    let meta: string | undefined;

    if (type === "PushEvent") {
      const ref = typeof ev.payload?.ref === "string" ? ev.payload.ref : "";
      const branch = ref ? ref.replace(/^refs\/heads\//, "") : "default branch";
      // Never infer commit counts from push events
      actionLabel = `Pushed to ${branch}`;
      if (typeof ev.payload?.head === "string" && ev.payload.head.length >= 7) {
        meta = ev.payload.head.slice(0, 7);
        url = `https://github.com/${repo}/commit/${ev.payload.head}`;
      }
    } else if (type === "PullRequestEvent") {
      const action =
        typeof ev.payload?.action === "string" ? ev.payload.action.toLowerCase() : "updated";
      const isMerged = ev.payload?.pull_request?.merged === true;
      const verb =
        action === "opened"
          ? "Opened"
          : isMerged
            ? "Merged"
            : action === "closed"
              ? "Closed"
              : action.charAt(0).toUpperCase() + action.slice(1);
      const num =
        typeof ev.payload?.number === "number" ? ev.payload.number : undefined;
      const title =
        typeof ev.payload?.pull_request?.title === "string"
          ? ev.payload.pull_request.title.trim()
          : "";
      if (num && title) {
        actionLabel = `${verb} PR #${num}: ${title}`;
      } else if (num) {
        actionLabel = `${verb} PR #${num}`;
      } else {
        actionLabel = `${verb} pull request`;
      }
      if (num) meta = undefined; // PR #N is already included in actionLabel
      const prUrl = ev.payload?.pull_request?.html_url;
      if (typeof prUrl === "string" && prUrl.startsWith("https://")) {
        url = prUrl;
      } else if (num) {
        url = `https://github.com/${repo}/pull/${num}`;
      }
    } else if (type === "CreateEvent") {
      const refType =
        typeof ev.payload?.ref_type === "string" ? ev.payload.ref_type : "branch";
      const ref = typeof ev.payload?.ref === "string" ? ev.payload.ref : "";
      actionLabel = ref ? `Created ${refType} ${ref}` : `Created ${refType}`;
    } else if (type === "DeleteEvent") {
      const refType =
        typeof ev.payload?.ref_type === "string" ? ev.payload.ref_type : "branch";
      const ref = typeof ev.payload?.ref === "string" ? ev.payload.ref : "";
      actionLabel = ref ? `Deleted ${refType} ${ref}` : `Deleted ${refType}`;
    } else if (type === "ReleaseEvent") {
      const action =
        typeof ev.payload?.action === "string" ? ev.payload.action : "published";
      actionLabel = `${action.charAt(0).toUpperCase() + action.slice(1)} release`;
    } else if (type === "PullRequestReviewEvent") {
      actionLabel = "Reviewed pull request";
    } else if (type === "PullRequestReviewCommentEvent") {
      actionLabel = "Commented on pull request";
    } else if (type === "ForkEvent") {
      actionLabel = "Forked repository";
    } else if (type === "IssuesEvent") {
      const action =
        typeof ev.payload?.action === "string" ? ev.payload.action : "updated";
      const verb = action.charAt(0).toUpperCase() + action.slice(1);
      const num =
        typeof ev.payload?.issue?.number === "number"
          ? ev.payload.issue.number
          : undefined;
      actionLabel = num ? `${verb} issue #${num}` : `${verb} issue`;
      if (num) meta = `#${num}`;
      const issueUrl = ev.payload?.issue?.html_url;
      if (typeof issueUrl === "string" && issueUrl.startsWith("https://")) {
        url = issueUrl;
      }
    } else if (type === "IssueCommentEvent") {
      const num =
        typeof ev.payload?.issue?.number === "number"
          ? ev.payload.issue.number
          : undefined;
      actionLabel = num ? `Commented on #${num}` : "Commented on issue";
      if (num) meta = `#${num}`;
      const commentUrl = ev.payload?.comment?.html_url;
      if (typeof commentUrl === "string" && commentUrl.startsWith("https://")) {
        url = commentUrl;
      }
    } else if (type === "PublicEvent") {
      actionLabel = "Published repository";
    }

    items.push({ id: rawId, type, repo, createdAt, actionLabel, url, meta });
    if (items.length >= 6) break;
  }

  return items;
}

export function isSourceStale(
  meta: GitHubSourceMeta,
  nowMs: number,
  staleMs: number = STALE_MS,
): boolean {
  if (meta.status === "snapshot" || meta.status === "stale") return true;
  if (!meta.lastSuccessAt) return true;
  const ts = Date.parse(meta.lastSuccessAt);
  if (!Number.isFinite(ts)) return true;
  return nowMs - ts >= staleMs;
}

export function isAnySourceStale(
  data: GitHubActivityData,
  nowMs: number,
  staleMs: number = STALE_MS,
): boolean {
  return (
    isSourceStale(data.sources.profile, nowMs, staleMs) ||
    isSourceStale(data.sources.events, nowMs, staleMs) ||
    isSourceStale(data.sources.calendar, nowMs, staleMs)
  );
}

export function computeSummarySource(
  sources: GitHubActivityData["sources"],
): "live" | "partial" | "snapshot" {
  const states = [sources.profile.status, sources.events.status, sources.calendar.status];
  const freshCount = states.filter((s) => s === "fresh").length;
  if (freshCount === 3) return "live";
  if (freshCount > 0) return "partial";
  return "snapshot";
}

function isValidCachedData(data: unknown): data is GitHubActivityData {
  if (!data || typeof data !== "object") return false;
  const d = data as Partial<GitHubActivityData>;
  if (typeof d.username !== "string" || typeof d.profileUrl !== "string") return false;
  if (typeof d.publicRepos !== "number" || typeof d.followers !== "number") return false;
  if (typeof d.totalContributions !== "number" || typeof d.activeDays !== "number") return false;
  if (!Array.isArray(d.contributions) || !Array.isArray(d.recentEvents)) return false;
  if (!d.sources || !d.sources.profile || !d.sources.events || !d.sources.calendar) {
    return false;
  }
  return true;
}

export function readCachedTelemetry(
  storage: StorageLike | null | undefined,
  nowMs: number,
  staleMs: number = STALE_MS,
): { data: GitHubActivityData; expired: boolean } | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(CACHE_KEY);
    if (!raw) return null;
    const envelope = JSON.parse(raw) as Partial<CachedEnvelope>;
    if (envelope.version !== CACHE_VERSION || !isValidCachedData(envelope.data)) {
      storage.removeItem(CACHE_KEY);
      return null;
    }
    const savedMs =
      typeof envelope.savedAt === "string" ? Date.parse(envelope.savedAt) : NaN;
    const expired = !Number.isFinite(savedMs) || nowMs - savedMs >= staleMs;
    const nextData: GitHubActivityData = expired
      ? {
          ...envelope.data,
          source: "snapshot",
          sources: {
            profile: {
              ...envelope.data.sources.profile,
              status: envelope.data.sources.profile.lastSuccessAt ? "stale" : "snapshot",
            },
            events: {
              ...envelope.data.sources.events,
              status: envelope.data.sources.events.lastSuccessAt ? "stale" : "snapshot",
            },
            calendar: {
              ...envelope.data.sources.calendar,
              status: envelope.data.sources.calendar.lastSuccessAt ? "stale" : "snapshot",
            },
          },
        }
      : envelope.data;
    return { data: nextData, expired };
  } catch {
    try {
      storage.removeItem(CACHE_KEY);
    } catch {
      // Ignore storage access errors
    }
    return null;
  }
}

export function writeCachedTelemetry(
  storage: StorageLike | null | undefined,
  data: GitHubActivityData,
  nowMs: number,
): void {
  if (!storage) return;
  try {
    const envelope: CachedEnvelope = {
      version: CACHE_VERSION,
      savedAt: new Date(nowMs).toISOString(),
      data,
    };
    storage.setItem(CACHE_KEY, JSON.stringify(envelope));
  } catch {
    // Ignore quota / privacy mode errors
  }
}

type FetchOutcome<T> =
  | { ok: true; value: T; fetchedAt: string }
  | { ok: false; error: string; retryAfterMs?: number; skippedBackoff?: boolean; aborted?: boolean };

async function fetchJsonWithTimeout(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  nowMs: number,
  outerSignal?: AbortSignal,
): Promise<FetchOutcome<unknown>> {
  const controller = new AbortController();
  let timedOut = false;

  const onOuterAbort = () => controller.abort();
  if (outerSignal) {
    if (outerSignal.aborted) {
      return { ok: false, error: "Request cancelled", aborted: true };
    }
    outerSignal.addEventListener("abort", onOuterAbort, { once: true });
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const res = await fetchImpl(url, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      const retryAfterMs = parseRetryAfterMs(res.headers, res.status, nowMs);
      const label =
        res.status === 429 || res.status === 403
          ? `Rate limited (HTTP ${res.status})`
          : `HTTP ${res.status}`;
      return { ok: false, error: label, retryAfterMs };
    }
    const json: unknown = await res.json();
    return { ok: true, value: json, fetchedAt: new Date(nowMs).toISOString() };
  } catch (err) {
    if (timedOut) {
      return { ok: false, error: "Timed out", retryAfterMs: 30 * 1000 };
    }
    if (outerSignal?.aborted) {
      return { ok: false, error: "Request cancelled", aborted: true };
    }
    const name = err instanceof Error ? err.name : "";
    if (name === "AbortError") {
      return { ok: false, error: "Timed out", retryAfterMs: 30 * 1000 };
    }
    return { ok: false, error: "Network error", retryAfterMs: 30 * 1000 };
  } finally {
    clearTimeout(timer);
    if (outerSignal) {
      outerSignal.removeEventListener("abort", onOuterAbort);
    }
  }
}

let activeInFlight: Promise<GitHubActivityData> | null = null;
let latestAppliedSeq = 0;
let seqCounter = 0;

export function resetTelemetrySyncStateForTests(): void {
  activeInFlight = null;
  latestAppliedSeq = 0;
  seqCounter = 0;
}

export async function syncGitHubTelemetry(
  current: GitHubActivityData,
  options: SyncOptions = {},
): Promise<{ data: GitHubActivityData; applied: boolean; offline: boolean }> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const nowFn = options.now ?? (() => Date.now());
  const timeoutMs = options.timeoutMs ?? FETCH_TIMEOUT_MS;
  const staleMs = options.staleMs ?? STALE_MS;
  const force = Boolean(options.force);
  const nowMs = nowFn();

  const offline =
    options.isOffline ??
    (typeof navigator !== "undefined" && navigator.onLine === false);
  if (offline) {
    return { data: current, applied: false, offline: true };
  }

  const seq = options.requestSeq ?? ++seqCounter;

  const shouldFetch = (meta: GitHubSourceMeta): { run: boolean; backoff: boolean } => {
    if (meta.nextAllowedAt && meta.nextAllowedAt > nowMs) {
      return { run: false, backoff: true };
    }
    if (force) return { run: true, backoff: false };
    return { run: isSourceStale(meta, nowMs, staleMs), backoff: false };
  };

  const pPlan = shouldFetch(current.sources.profile);
  const ePlan = shouldFetch(current.sources.events);
  const cPlan = shouldFetch(current.sources.calendar);

  if (!pPlan.run && !ePlan.run && !cPlan.run) {
    return { data: current, applied: false, offline: false };
  }

  const { username } = current;
  const [profileRes, eventsRes, calendarRes] = await Promise.all([
    pPlan.run
      ? fetchJsonWithTimeout(
          `https://api.github.com/users/${username}`,
          fetchImpl,
          timeoutMs,
          nowMs,
          options.signal,
        )
      : Promise.resolve<FetchOutcome<unknown>>({
          ok: false,
          error: pPlan.backoff ? current.sources.profile.error || "Backing off" : "Fresh",
          skippedBackoff: true,
        }),
    ePlan.run
      ? fetchJsonWithTimeout(
          `https://api.github.com/users/${username}/events/public?per_page=30`,
          fetchImpl,
          timeoutMs,
          nowMs,
          options.signal,
        )
      : Promise.resolve<FetchOutcome<unknown>>({
          ok: false,
          error: ePlan.backoff ? current.sources.events.error || "Backing off" : "Fresh",
          skippedBackoff: true,
        }),
    cPlan.run
      ? fetchJsonWithTimeout(
          `${CALENDAR_PROVIDER_URL}/${username}?y=last`,
          fetchImpl,
          timeoutMs,
          nowMs,
          options.signal,
        )
      : Promise.resolve<FetchOutcome<unknown>>({
          ok: false,
          error: cPlan.backoff ? current.sources.calendar.error || "Backing off" : "Fresh",
          skippedBackoff: true,
        }),
  ]);

  // Prevent older overlapping responses from overwriting newer state
  if (seq < latestAppliedSeq) {
    return { data: current, applied: false, offline: false };
  }

  let publicRepos = current.publicRepos;
  let followers = current.followers;
  let recentEvents = current.recentEvents;
  let contributions = current.contributions;
  let totalContributions = current.totalContributions;
  let activeDays = current.activeDays;
  let calendarRange = current.calendarRange;

  let nextProfileMeta: GitHubSourceMeta = { ...current.sources.profile };
  let nextEventsMeta: GitHubSourceMeta = { ...current.sources.events };
  let nextCalendarMeta: GitHubSourceMeta = { ...current.sources.calendar };

  let anyUpdated = false;

  if (pPlan.run) {
    if (profileRes.ok) {
      const valid = validateProfile(profileRes.value);
      if (valid) {
        publicRepos = valid.publicRepos;
        followers = valid.followers;
        nextProfileMeta = {
          status: "fresh",
          lastSuccessAt: profileRes.fetchedAt,
          provider: "GitHub REST API",
        };
        anyUpdated = true;
      } else {
        nextProfileMeta = {
          ...nextProfileMeta,
          status: "error",
          error: "Invalid profile response",
          nextAllowedAt: nowMs + 60 * 1000,
        };
      }
    } else if (!profileRes.aborted) {
      nextProfileMeta = {
        ...nextProfileMeta,
        status: "error",
        error: profileRes.error,
        nextAllowedAt: profileRes.retryAfterMs ? nowMs + profileRes.retryAfterMs : undefined,
      };
    }
  }

  if (ePlan.run) {
    if (eventsRes.ok) {
      const valid = parseRecentEvents(eventsRes.value);
      if (valid !== null) {
        recentEvents = valid;
        nextEventsMeta = {
          status: "fresh",
          lastSuccessAt: eventsRes.fetchedAt,
          provider: "GitHub Public Events API",
        };
        anyUpdated = true;
      } else {
        nextEventsMeta = {
          ...nextEventsMeta,
          status: "error",
          error: "Invalid events response",
          nextAllowedAt: nowMs + 60 * 1000,
        };
      }
    } else if (!eventsRes.aborted) {
      nextEventsMeta = {
        ...nextEventsMeta,
        status: "error",
        error: eventsRes.error,
        nextAllowedAt: eventsRes.retryAfterMs ? nowMs + eventsRes.retryAfterMs : undefined,
      };
    }
  }

  if (cPlan.run) {
    if (calendarRes.ok) {
      const valid = validateCalendar(calendarRes.value);
      if (valid) {
        contributions = valid.contributions;
        totalContributions = valid.totalContributions;
        activeDays = valid.activeDays;
        calendarRange = valid.calendarRange;
        nextCalendarMeta = {
          status: "fresh",
          lastSuccessAt: calendarRes.fetchedAt,
          provider: CALENDAR_PROVIDER_LABEL,
        };
        anyUpdated = true;
      } else {
        nextCalendarMeta = {
          ...nextCalendarMeta,
          status: "error",
          error: "Invalid calendar response",
          nextAllowedAt: nowMs + 60 * 1000,
        };
      }
    } else if (!calendarRes.aborted) {
      nextCalendarMeta = {
        ...nextCalendarMeta,
        status: "error",
        error: calendarRes.error,
        nextAllowedAt: calendarRes.retryAfterMs ? nowMs + calendarRes.retryAfterMs : undefined,
      };
    }
  }

  const nextSources = {
    profile: nextProfileMeta,
    events: nextEventsMeta,
    calendar: nextCalendarMeta,
  };

  const nextData: GitHubActivityData = {
    ...current,
    publicRepos,
    followers,
    recentEvents,
    contributions,
    totalContributions,
    activeDays,
    calendarRange,
    sources: nextSources,
    source: computeSummarySource(nextSources),
    syncedAt: anyUpdated ? new Date(nowMs).toISOString() : current.syncedAt,
  };

  latestAppliedSeq = seq;
  if (anyUpdated) {
    writeCachedTelemetry(options.storage, nextData, nowMs);
  }
  return { data: nextData, applied: true, offline: false };
}

export function fetchLiveGitHubDeduplicated(
  current: GitHubActivityData,
  options: SyncOptions = {},
): Promise<GitHubActivityData> {
  if (activeInFlight && !options.force) {
    return activeInFlight;
  }
  const p = syncGitHubTelemetry(current, options)
    .then((res) => res.data)
    .finally(() => {
      if (activeInFlight === p) activeInFlight = null;
    });
  activeInFlight = p;
  return p;
}
