"use client";

import React, { useEffect, useState } from "react";
import { GitHubActivityData } from "@/data/github";
import {
  fetchLiveGitHubData,
  getCachedGitHubData,
  subscribeGitHubData,
} from "@/lib/githubLive";

export function LiveGitHubMomentum() {
  const [data, setData] = useState<GitHubActivityData>(() =>
    getCachedGitHubData()
  );

  useEffect(() => {
    const unsubscribe = subscribeGitHubData(setData);
    fetchLiveGitHubData().catch(() => {
      // Keep verified snapshot silently
    });
    return unsubscribe;
  }, []);

  return (
    <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)]">
      {data.totalContributions.toLocaleString()}{" "}
      <span className="text-base font-mono text-cyan-300 font-semibold">
        · {data.publicRepos} repos
      </span>
    </p>
  );
}
