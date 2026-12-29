import test from "node:test";
import assert from "node:assert/strict";
import {
  CACHE_KEY,
  CACHE_VERSION,
  STALE_MS,
  parseRecentEvents,
  parseRetryAfterMs,
  readCachedTelemetry,
  resetTelemetrySyncStateForTests,
  syncGitHubTelemetry,
  validateCalendar,
  validateProfile,
  writeCachedTelemetry,
} from "../src/lib/githubLive.ts";

function makeBase(overrides = {}) {
  return {
    username: "itzsoftwaredevops-sys",
    profileUrl: "https://github.com/itzsoftwaredevops-sys",
    snapshotDate: "2026-12-28",
    totalContributions: 100,
    publicRepos: 50,
    followers: 10,
    activeDays: 20,
    calendarRange: { start: "2025-12-28", end: "2026-12-28" },
    contributions: [
      { date: "2026-12-27", count: 2, level: 1 },
      { date: "2026-12-28", count: 5, level: 2 },
    ],
    recentEvents: [
      {
        id: "old-1",
        type: "PushEvent",
        repo: "itzsoftwaredevops-sys/old",
        createdAt: "2026-12-20T10:00:00Z",
        actionLabel: "Pushed to main",
      },
    ],
    source: "snapshot",
    sources: {
      profile: { status: "snapshot", lastSuccessAt: null, provider: "GitHub REST API" },
      events: { status: "snapshot", lastSuccessAt: null, provider: "GitHub Public Events API" },
      calendar: { status: "snapshot", lastSuccessAt: null, provider: "Saved build snapshot" },
    },
    ...overrides,
  };
}

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}

function jsonResponse(body, init = {}) {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: { "content-type": "application/json", ...(init.headers ?? {}) },
  });
}

const sampleEvents = [
  {
    id: "101",
    type: "PullRequestEvent",
    repo: { name: "org/alpha" },
    created_at: "2026-12-28T12:00:00Z",
    payload: { action: "opened", number: 7, pull_request: { title: "Add guards", merged: false, html_url: "https://github.com/org/alpha/pull/7" } },
  },
  {
    id: "101", // duplicate ID should be dropped
    type: "PullRequestEvent",
    repo: { name: "org/alpha" },
    created_at: "2026-12-28T12:00:00Z",
    payload: { action: "opened", number: 7 },
  },
  {
    id: "102",
    type: "PullRequestEvent",
    repo: { name: "org/beta" },
    created_at: "2026-12-27T12:00:00Z",
    payload: { action: "closed", number: 9, pull_request: { title: "Fix parser", merged: true } },
  },
  {
    id: "103",
    type: "PullRequestEvent",
    repo: { name: "org/gamma" },
    created_at: "2026-12-26T12:00:00Z",
    payload: { action: "closed", number: 12, pull_request: { title: "Close dup", merged: false } },
  },
  {
    id: "104",
    type: "PushEvent",
    repo: { name: "itzsoftwaredevops-sys/orbit-trust" },
    created_at: "2026-12-25T12:00:00Z",
    payload: { ref: "refs/heads/main", head: "abcdef1234567890" },
  },
];

const sampleCalendar = {
  total: { lastYear: 21 },
  contributions: [
    { date: "2026-12-26", count: 0, level: 0 },
    { date: "2026-12-27", count: 6, level: 2 },
    { date: "2026-12-28", count: 15, level: 4 },
  ],
};

test("1. successful automatic sync updates all 3 sources and writes versioned cache", async () => {
  resetTelemetrySyncStateForTests();
  const storage = makeMemoryStorage();
  const now = Date.parse("2026-12-29T00:00:00Z");
  const fetchImpl = async (url) => {
    if (url.includes("/users/") && !url.includes("/events/")) {
      return jsonResponse({ public_repos: 60, followers: 16 });
    }
    if (url.includes("/events/")) {
      return jsonResponse(sampleEvents);
    }
    return jsonResponse(sampleCalendar);
  };

  const res = await syncGitHubTelemetry(makeBase(), {
    fetchImpl,
    now: () => now,
    storage,
  });

  assert.equal(res.applied, true);
  assert.equal(res.data.source, "live");
  assert.equal(res.data.publicRepos, 60);
  assert.equal(res.data.followers, 16);
  assert.equal(res.data.totalContributions, 21);
  assert.equal(res.data.activeDays, 2);
  // Deduplicated by event ID, PR verbs distinguished, push does not claim commit counts
  assert.equal(res.data.recentEvents.length, 4);
  assert.match(res.data.recentEvents[0].actionLabel, /^Opened PR #7:/);
  assert.match(res.data.recentEvents[1].actionLabel, /^Merged PR #9:/);
  assert.match(res.data.recentEvents[2].actionLabel, /^Closed PR #12:/);
  assert.equal(res.data.recentEvents[3].actionLabel, "Pushed to main");
  assert.equal(readCachedTelemetry(storage, now)?.expired, false);
});

test("2. failed calendar does not block fresh profile or events (partial update)", async () => {
  resetTelemetrySyncStateForTests();
  const now = Date.parse("2026-12-29T00:00:00Z");
  const fetchImpl = async (url) => {
    if (url.includes("jogruber")) return new Response("boom", { status: 503 });
    if (url.includes("/events/")) return jsonResponse(sampleEvents);
    return jsonResponse({ public_repos: 62, followers: 19 });
  };

  const res = await syncGitHubTelemetry(makeBase(), { fetchImpl, now: () => now });
  assert.equal(res.data.source, "partial");
  assert.equal(res.data.publicRepos, 62);
  assert.equal(res.data.followers, 19);
  assert.equal(res.data.recentEvents.length, 4);
  assert.equal(res.data.sources.profile.status, "fresh");
  assert.equal(res.data.sources.events.status, "fresh");
  assert.equal(res.data.sources.calendar.status, "error");
  // Preserves previous valid calendar values
  assert.equal(res.data.totalContributions, 100);
});

test("3. timeout aborts cleanly and keeps saved snapshot", async () => {
  resetTelemetrySyncStateForTests();
  const fetchImpl = async (_url, init) =>
    new Promise((_resolve, reject) => {
      init.signal.addEventListener("abort", () => {
        const e = new Error("Aborted");
        e.name = "AbortError";
        reject(e);
      });
    });

  const res = await syncGitHubTelemetry(makeBase(), {
    fetchImpl,
    timeoutMs: 25,
    now: () => Date.parse("2026-12-29T00:00:00Z"),
  });
  assert.equal(res.data.source, "snapshot");
  assert.equal(res.data.sources.profile.status, "error");
  assert.equal(res.data.sources.profile.error, "Timed out");
  assert.equal(res.data.publicRepos, 50);
});

test("4. invalid payloads are rejected without corrupting state", async () => {
  resetTelemetrySyncStateForTests();
  assert.equal(validateProfile({ public_repos: "60", followers: 1 }), null);
  assert.equal(validateCalendar({ contributions: [{ date: "bad", count: -1, level: 9 }] }), null);
  assert.equal(parseRecentEvents({ not: "an array" }), null);

  const fetchImpl = async (url) => {
    if (url.includes("jogruber")) return jsonResponse({ contributions: [] });
    if (url.includes("/events/")) return jsonResponse({ message: "bad" });
    return jsonResponse({ login: "missing-counts" });
  };
  const res = await syncGitHubTelemetry(makeBase(), {
    fetchImpl,
    now: () => Date.parse("2026-12-29T00:00:00Z"),
  });
  assert.equal(res.data.publicRepos, 50);
  assert.equal(res.data.totalContributions, 100);
  assert.equal(res.data.sources.profile.error, "Invalid profile response");
  assert.equal(res.data.sources.events.error, "Invalid events response");
  assert.equal(res.data.sources.calendar.error, "Invalid calendar response");
});

test("5. rate limit headers (429 Retry-After and 403 X-RateLimit-Reset) enforce backoff", async () => {
  resetTelemetrySyncStateForTests();
  const now = Date.parse("2026-12-29T00:00:00Z");
  assert.equal(
    parseRetryAfterMs(new Headers({ "retry-after": "120" }), 429, now),
    120_000,
  );
  const resetEpoch = Math.floor((now + 300_000) / 1000);
  assert.equal(
    parseRetryAfterMs(
      new Headers({ "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(resetEpoch) }),
      403,
      now,
    ),
    300_000,
  );

  let calls = 0;
  const fetchImpl = async () => {
    calls++;
    return new Response("limit", { status: 429, headers: { "retry-after": "60" } });
  };
  const first = await syncGitHubTelemetry(makeBase(), { fetchImpl, now: () => now });
  assert.equal(calls, 3);
  assert.ok(first.data.sources.profile.nextAllowedAt > now);

  // Within backoff window, subsequent call skips all 3 fetches
  const second = await syncGitHubTelemetry(first.data, {
    fetchImpl,
    now: () => now + 10_000,
    force: true,
  });
  assert.equal(second.applied, false);
  assert.equal(calls, 3);
});

test("6. stale cache detection and corrupt cache cleanup", () => {
  const storage = makeMemoryStorage();
  const now = Date.parse("2026-12-29T00:00:00Z");
  const base = makeBase({
    source: "live",
    sources: {
      profile: { status: "fresh", lastSuccessAt: new Date(now).toISOString(), provider: "GitHub REST API" },
      events: { status: "fresh", lastSuccessAt: new Date(now).toISOString(), provider: "GitHub Public Events API" },
      calendar: { status: "fresh", lastSuccessAt: new Date(now).toISOString(), provider: "jogruber" },
    },
  });
  writeCachedTelemetry(storage, base, now);
  assert.equal(readCachedTelemetry(storage, now + 5_000)?.expired, false);

  const expired = readCachedTelemetry(storage, now + STALE_MS + 1_000);
  assert.equal(expired?.expired, true);
  assert.equal(expired?.data.sources.profile.status, "stale");

  // Wrong version / corrupt JSON is cleared cleanly
  storage.setItem(CACHE_KEY, JSON.stringify({ version: CACHE_VERSION + 99, data: {} }));
  assert.equal(readCachedTelemetry(storage, now), null);
  assert.equal(storage.getItem(CACHE_KEY), null);
});

test("7. recovery after 5xx error succeeds once backoff expires", async () => {
  resetTelemetrySyncStateForTests();
  const now = Date.parse("2026-12-29T00:00:00Z");
  const failRes = await syncGitHubTelemetry(makeBase(), {
    fetchImpl: async () => new Response("err", { status: 500 }),
    now: () => now,
  });
  assert.equal(failRes.data.sources.profile.status, "error");

  const recovered = await syncGitHubTelemetry(failRes.data, {
    fetchImpl: async (url) => {
      if (url.includes("jogruber")) return jsonResponse(sampleCalendar);
      if (url.includes("/events/")) return jsonResponse(sampleEvents);
      return jsonResponse({ public_repos: 61, followers: 17 });
    },
    now: () => now + 65_000,
  });
  assert.equal(recovered.data.source, "live");
  assert.equal(recovered.data.publicRepos, 61);
});

test("8. offline mode pauses without throwing or issuing network calls", async () => {
  resetTelemetrySyncStateForTests();
  let calls = 0;
  const res = await syncGitHubTelemetry(makeBase(), {
    isOffline: true,
    fetchImpl: async () => {
      calls++;
      throw new Error("should not call");
    },
  });
  assert.equal(calls, 0);
  assert.equal(res.offline, true);
  assert.equal(res.applied, false);
});

test("9. fresh sources are skipped when not forced (no redundant polling)", async () => {
  resetTelemetrySyncStateForTests();
  const now = Date.parse("2026-12-29T00:00:00Z");
  const freshBase = makeBase({
    source: "live",
    sources: {
      profile: { status: "fresh", lastSuccessAt: new Date(now).toISOString(), provider: "GitHub REST API" },
      events: { status: "fresh", lastSuccessAt: new Date(now).toISOString(), provider: "GitHub Public Events API" },
      calendar: { status: "fresh", lastSuccessAt: new Date(now).toISOString(), provider: "jogruber" },
    },
  });
  let calls = 0;
  const res = await syncGitHubTelemetry(freshBase, {
    now: () => now + 60_000,
    fetchImpl: async () => {
      calls++;
      return jsonResponse({});
    },
  });
  assert.equal(calls, 0);
  assert.equal(res.applied, false);
});

test("10. older out-of-order response cannot overwrite newer data", async () => {
  resetTelemetrySyncStateForTests();
  const now = Date.parse("2026-12-29T00:00:00Z");
  const resolvers = [];
  const slowFetch = (url) =>
    new Promise((resolve) => {
      resolvers.push(() => {
        if (url.includes("jogruber")) resolve(jsonResponse(sampleCalendar));
        else if (url.includes("/events/")) resolve(jsonResponse([]));
        else resolve(jsonResponse({ public_repos: 1, followers: 1 }));
      });
    });
  const fastFetch = async (url) => {
    if (url.includes("jogruber")) return jsonResponse(sampleCalendar);
    if (url.includes("/events/")) return jsonResponse(sampleEvents);
    return jsonResponse({ public_repos: 99, followers: 42 });
  };

  const pSlow = syncGitHubTelemetry(makeBase(), {
    fetchImpl: slowFetch,
    requestSeq: 1,
    now: () => now,
  });
  const fastRes = await syncGitHubTelemetry(makeBase(), {
    fetchImpl: fastFetch,
    requestSeq: 2,
    now: () => now + 1000,
  });
  assert.equal(fastRes.data.publicRepos, 99);

  for (const r of resolvers) r();
  const slowRes = await pSlow;
  assert.equal(slowRes.applied, false);
});

test("11. validateCalendar rejects duplicate YYYY-MM-DD keys and recalculates from displayed array", () => {
  const dup = validateCalendar({
    total: { lastYear: 99 },
    contributions: [
      { date: "2026-12-27", count: 3, level: 1 },
      { date: "2026-12-27", count: 4, level: 2 },
    ],
  });
  assert.equal(dup, null);

  // Even when summary total.lastYear disagrees, displayed array sum & activeDays win
  const mismatched = validateCalendar({
    total: { lastYear: 999 },
    contributions: [
      { date: "2026-12-26", count: 0, level: 0 },
      { date: "2026-12-27", count: 4, level: 1 },
      { date: "2026-12-28", count: 7, level: 2 },
    ],
  });
  assert.ok(mismatched);
  assert.equal(mismatched.totalContributions, 11);
  assert.equal(mismatched.activeDays, 2);
});

test("12. date boundaries include current partial day without counting zero toward activeDays", () => {
  const parsed = validateCalendar({
    total: { lastYear: 5 },
    contributions: [
      { date: "2025-12-28", count: 0, level: 0 },
      { date: "2026-12-28", count: 5, level: 2 },
      { date: "2026-12-29", count: 0, level: 0 }, // current partial UTC day
    ],
  });
  assert.ok(parsed);
  assert.deepEqual(parsed.calendarRange, { start: "2025-12-28", end: "2026-12-29" });
  assert.equal(parsed.totalContributions, 5);
  assert.equal(parsed.activeDays, 1);
});

test("13. partial failure never relabels fallback calendar as live", async () => {
  resetTelemetrySyncStateForTests();
  const now = Date.parse("2026-12-29T00:00:00Z");
  const base = makeBase({
    sources: {
      profile: { status: "snapshot", lastSuccessAt: null, provider: "GitHub REST API" },
      events: { status: "snapshot", lastSuccessAt: null, provider: "GitHub Public Events API" },
      calendar: { status: "snapshot", lastSuccessAt: null, provider: "GitHub GraphQL contributionCalendar (build snapshot)" },
    },
  });
  const res = await syncGitHubTelemetry(base, {
    now: () => now,
    fetchImpl: async (url) => {
      if (url.includes("jogruber")) return new Response("down", { status: 503 });
      if (url.includes("/events/")) return jsonResponse(sampleEvents);
      return jsonResponse({ public_repos: 60, followers: 16 });
    },
  });
  assert.equal(res.data.source, "partial");
  assert.equal(res.data.sources.profile.status, "fresh");
  assert.equal(res.data.sources.events.status, "fresh");
  assert.equal(res.data.sources.calendar.status, "error");
  assert.equal(
    res.data.sources.calendar.provider,
    "GitHub GraphQL contributionCalendar (build snapshot)",
  );
  assert.equal(res.data.sources.calendar.lastSuccessAt, null);
});

test("14. cached label integrity preserves lastSuccessAt and expires to stale/snapshot", () => {
  const storage = makeMemoryStorage();
  const now = Date.parse("2026-12-29T00:00:00Z");
  const iso = new Date(now).toISOString();
  const live = makeBase({
    source: "live",
    syncedAt: iso,
    sources: {
      profile: { status: "fresh", lastSuccessAt: iso, provider: "GitHub REST API" },
      events: { status: "fresh", lastSuccessAt: iso, provider: "GitHub Public Events API" },
      calendar: { status: "fresh", lastSuccessAt: iso, provider: "github-contributions-api.jogruber.de" },
    },
  });
  writeCachedTelemetry(storage, live, now);

  const fresh = readCachedTelemetry(storage, now + 10_000);
  assert.equal(fresh?.expired, false);
  assert.equal(fresh?.data.source, "live");
  assert.equal(fresh?.data.sources.calendar.lastSuccessAt, iso);

  const expired = readCachedTelemetry(storage, now + STALE_MS + 100);
  assert.equal(expired?.expired, true);
  assert.equal(expired?.data.source, "snapshot");
  assert.equal(expired?.data.sources.profile.status, "stale");
  assert.equal(expired?.data.sources.calendar.status, "stale");
  assert.equal(expired?.data.sources.calendar.lastSuccessAt, iso);
});
