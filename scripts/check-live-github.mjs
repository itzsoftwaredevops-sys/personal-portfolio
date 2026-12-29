import { GITHUB_SNAPSHOT } from "../src/data/github.ts";
import { syncGitHubTelemetry } from "../src/lib/githubLive.ts";

const res = await syncGitHubTelemetry(GITHUB_SNAPSHOT, { force: true });
console.log(
  JSON.stringify(
    {
      applied: res.applied,
      offline: res.offline,
      summarySource: res.data.source,
      syncedAt: res.data.syncedAt,
      totalContributions: res.data.totalContributions,
      activeDays: res.data.activeDays,
      publicRepos: res.data.publicRepos,
      followers: res.data.followers,
      recentEventsCount: res.data.recentEvents.length,
      latestEventDate: res.data.recentEvents[0]?.createdAt ?? null,
      sources: res.data.sources,
    },
    null,
    2,
  ),
);
