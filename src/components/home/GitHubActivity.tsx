"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  GITHUB_SNAPSHOT,
  type GitHubActivityData,
  type GitHubContributionDay,
  type GitHubSourceMeta,
} from "@/data/github";
import {
  MANUAL_COOLDOWN_MS,
  STALE_MS,
  isAnySourceStale,
  readCachedTelemetry,
  syncGitHubTelemetry,
} from "@/lib/githubLive";

function formatShortTime(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function formatShortDate(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function statusHeadline(data: GitHubActivityData, offline: boolean): string {
  if (offline) return "Offline · showing saved activity";
  const time = formatShortTime(data.syncedAt);
  if (data.source === "live" && time) return `Updated ${time}`;
  if (data.source === "partial" && time) return `Partially updated · ${time}`;
  return `Saved activity · ${formatShortDate(data.snapshotDate)}`;
}

function describeSource(meta: GitHubSourceMeta): string {
  const time = formatShortTime(meta.lastSuccessAt);
  if (meta.status === "fresh" && time) return `Fresh (${time})`;
  if (meta.status === "error") {
    return meta.error
      ? `Unavailable — ${meta.error}${time ? ` · last ok ${time}` : ""}`
      : "Unavailable — using saved data";
  }
  if (meta.status === "stale" && time) return `Cached (${time})`;
  return "Build snapshot";
}

export function GitHubActivity() {
  const [data, setData] = useState<GitHubActivityData>(GITHUB_SNAPSHOT);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [selectedDay, setSelectedDay] = useState<GitHubContributionDay | null>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const dataRef = useRef<GitHubActivityData>(GITHUB_SNAPSHOT);
  const inFlightRef = useRef<AbortController | null>(null);
  const cooldownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isVisibleRef = useRef(false);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const runSync = useCallback(async (force: boolean) => {
    if (inFlightRef.current) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setOffline(true);
      return;
    }
    if (!force && !isAnySourceStale(dataRef.current, Date.now(), STALE_MS)) {
      return;
    }

    const controller = new AbortController();
    inFlightRef.current = controller;
    setBusy(true);
    setOffline(false);

    try {
      const storage = typeof window !== "undefined" ? window.localStorage : null;
      const result = await syncGitHubTelemetry(dataRef.current, {
        force,
        signal: controller.signal,
        storage,
      });
      if (!controller.signal.aborted && result.applied) {
        dataRef.current = result.data;
        setData(result.data);
      }
      if (result.offline) {
        setOffline(true);
      }
    } catch {
      // Preserve last valid snapshot silently
    } finally {
      if (inFlightRef.current === controller) {
        inFlightRef.current = null;
      }
      setBusy(false);
    }
  }, []);

  const handleManualRefresh = useCallback(() => {
    if (busy || cooldownLeft > 0) return;
    runSync(true);
    const endsAt = Date.now() + MANUAL_COOLDOWN_MS;
    setCooldownLeft(Math.ceil(MANUAL_COOLDOWN_MS / 1000));
    if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
    cooldownTimerRef.current = setInterval(() => {
      const left = Math.ceil((endsAt - Date.now()) / 1000);
      if (left <= 0) {
        setCooldownLeft(0);
        if (cooldownTimerRef.current) {
          clearInterval(cooldownTimerRef.current);
          cooldownTimerRef.current = null;
        }
      } else {
        setCooldownLeft(left);
      }
    }, 500);
  }, [busy, cooldownLeft, runSync]);

  // Hydrate validated localStorage cache, observe viewport, interval, visibility & online events
  useEffect(() => {
    const hydrateTimer = setTimeout(() => {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        setOffline(true);
      }
      try {
        const cached = readCachedTelemetry(window.localStorage, Date.now(), STALE_MS);
        if (cached) {
          dataRef.current = cached.data;
          setData(cached.data);
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);

    const el = sectionRef.current;
    let observer: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((e) => e.isIntersecting);
          isVisibleRef.current = visible;
          if (visible && !document.hidden) {
            runSync(false);
          }
        },
        { rootMargin: "200px 0px" },
      );
      observer.observe(el);
    }

    const intervalId = setInterval(() => {
      if (isVisibleRef.current && !document.hidden && navigator.onLine !== false) {
        runSync(false);
      }
    }, STALE_MS);

    const onVisibility = () => {
      if (!document.hidden && isVisibleRef.current && navigator.onLine !== false) {
        runSync(false);
      }
    };
    const onOnline = () => {
      setOffline(false);
      if (isVisibleRef.current && !document.hidden) {
        runSync(false);
      }
    };
    const onOffline = () => {
      setOffline(true);
      inFlightRef.current?.abort();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    return () => {
      clearTimeout(hydrateTimer);
      clearInterval(intervalId);
      if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      inFlightRef.current?.abort();
    };
  }, [runSync]);

  const latestEventDate = data.recentEvents[0]?.createdAt
    ? formatShortDate(data.recentEvents[0].createdAt)
    : null;
  const activeDayText = selectedDay
    ? `${formatShortDate(selectedDay.date)} · ${selectedDay.count} ${
        selectedDay.count === 1 ? "contribution" : "contributions"
      }`
    : `${data.totalContributions.toLocaleString()} public contributions from ${formatShortDate(
        data.calendarRange.start,
      )} to ${formatShortDate(data.calendarRange.end)}.`;

  return (
    <section
      ref={sectionRef}
      className="band telemetry"
      id="activity"
      aria-labelledby="activity-heading"
    >
      <div className="telemetry-head">
        <div>
          <p className="label">Open-source telemetry</p>
          <h2 id="activity-heading">GitHub engineering activity</h2>
        </div>
        <div className="telemetry-controls">
          <button
            type="button"
            className="inline-link"
            disabled={busy || cooldownLeft > 0 || offline}
            onClick={handleManualRefresh}
          >
            <RefreshCw size={15} className={busy ? "spin" : ""} aria-hidden="true" />
            {busy
              ? "Refreshing…"
              : cooldownLeft > 0
                ? `Refresh (${cooldownLeft}s)`
                : "Refresh"}
          </button>
          <a
            className="inline-link"
            href={data.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            View GitHub ↗
          </a>
        </div>
      </div>

      <p className="telemetry-meta" role="status" aria-live="polite">
        <span>{statusHeadline(data, offline)}</span>
        {latestEventDate && (
          <>
            <span className="sep"> · </span>
            <span>Latest event {latestEventDate}</span>
          </>
        )}
      </p>

      <p className="telemetry-metrics">
        <strong>{data.totalContributions.toLocaleString()}</strong> contributions ·{" "}
        <strong>{data.activeDays}</strong> active days ·{" "}
        <strong>{data.publicRepos}</strong> public repositories ·{" "}
        <strong>{data.followers}</strong> followers
      </p>

      <div className="calendar-panel">
        <div className="calendar-bar">
          <p className="label" role="status" aria-live="polite">
            {activeDayText}
          </p>
          <div className="calendar-legend" aria-hidden="true">
            <span className="label">Less</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <i key={lvl} data-level={lvl} />
            ))}
            <span className="label">More</span>
          </div>
        </div>

        <div
          className="calendar-scroll"
          tabIndex={0}
          aria-label={`Contribution calendar for ${data.username} from ${data.calendarRange.start} to ${data.calendarRange.end}. Scroll horizontally on smaller screens.`}
        >
          <div className="calendar-grid">
            {data.contributions.map((day) => {
              const label = `${formatShortDate(day.date)}: ${day.count} ${
                day.count === 1 ? "contribution" : "contributions"
              }`;
              return (
                <button
                  key={day.date}
                  type="button"
                  data-level={day.level}
                  aria-label={label}
                  title={label}
                  aria-pressed={selectedDay?.date === day.date}
                  onMouseEnter={() => setSelectedDay(day)}
                  onFocus={() => setSelectedDay(day)}
                  onClick={() => setSelectedDay(day)}
                />
              );
            })}
          </div>
        </div>
        <p className="sr-only">
          Summary: {data.totalContributions} public contributions across {data.activeDays}{" "}
          active days between {data.calendarRange.start} and {data.calendarRange.end}.{" "}
          {data.publicRepos} public repositories.
        </p>
        <p className="label" style={{ marginTop: "10px", fontSize: "11px" }}>
          Calendar: {data.sources.calendar.provider} · {describeSource(data.sources.calendar)}
        </p>
      </div>

      {data.recentEvents.length > 0 && (
        <ul className="event-list">
          {data.recentEvents.slice(0, 6).map((ev) => (
            <li key={ev.id}>
              <a
                className="event"
                href={ev.url || data.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <time className="label" dateTime={ev.createdAt}>
                  {formatShortDate(ev.createdAt)}
                </time>
                <span className="event-action">
                  {ev.actionLabel}
                  {ev.meta ? ` (${ev.meta})` : ""}
                </span>
                <span className="event-repo">{ev.repo}</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      <details className="source-details">
        <summary>Source status &amp; notes</summary>
        <ul>
          <li>
            <strong>Profile</strong> ({data.sources.profile.provider}):{" "}
            {describeSource(data.sources.profile)}
          </li>
          <li>
            <strong>Public events</strong> ({data.sources.events.provider}):{" "}
            {describeSource(data.sources.events)}
          </li>
          <li>
            <strong>Contribution calendar</strong> ({data.sources.calendar.provider}):{" "}
            {describeSource(data.sources.calendar)}
          </li>
        </ul>
        <p>
          Public GitHub events may be delayed and exclude private repositories.
          Repository counts represent public repositories, not completed projects.
          Push events are not treated as commit counts. Validated public responses
          are cached locally in your browser for 15 minutes.
        </p>
      </details>
    </section>
  );
}
