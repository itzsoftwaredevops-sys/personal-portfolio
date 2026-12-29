"use client";
import { useState } from "react";
import type { ProjectAvailability, ProjectCardData } from "@/data/projects";
import { skillCategories } from "@/data/skills";
import { ProjectCard } from "./ProjectCard";

function FilterGroup({
  label,
  options,
  counts,
  value,
  choose,
}: {
  label: string;
  options: string[];
  counts: Map<string, number>;
  value: string;
  choose: (s: string) => void;
}) {
  return (
    <div className="filter-row">
      <span className="label">{label}</span>
      <div className="filters" role="group" aria-label={`Filter by ${label.toLowerCase()}`}>
        {["All", ...options].map((name) => {
          const count = counts.get(name) ?? 0;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={name === value}
              onClick={() => choose(name)}
            >
              {name} <span className="filter-count">{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function normCategory(category: ProjectCardData["category"]) {
  return category.includes("Web3") ? "Web3" : category;
}

const AVAILABILITY_ORDER: ProjectAvailability[] = [
  "Live",
  "Deployed",
  "Release candidate",
  "Local development",
  "Open-source contributions",
  "Research",
  "Archived",
];

export function ProjectIndex({ items }: { items: ProjectCardData[] }) {
  const [activeCat, setActiveCat] = useState("All");
  const [activeAvail, setActiveAvail] = useState("All");

  const categories = [...new Set(items.map((p) => normCategory(p.category)))];
  const availabilities = AVAILABILITY_ORDER.filter((a) =>
    items.some((p) => p.availability === a),
  );

  const catCounts = new Map<string, number>([["All", items.length]]);
  for (const c of categories) {
    catCounts.set(
      c,
      items.filter(
        (p) =>
          normCategory(p.category) === c &&
          (activeAvail === "All" || p.availability === activeAvail),
      ).length,
    );
  }
  const availCounts = new Map<string, number>([["All", items.length]]);
  for (const a of availabilities) {
    availCounts.set(
      a,
      items.filter(
        (p) =>
          p.availability === a &&
          (activeCat === "All" || normCategory(p.category) === activeCat),
      ).length,
    );
  }

  const visible = items.filter(
    (p) =>
      (activeCat === "All" || normCategory(p.category) === activeCat) &&
      (activeAvail === "All" || p.availability === activeAvail),
  );

  const isFiltered = activeCat !== "All" || activeAvail !== "All";
  function reset() {
    setActiveCat("All");
    setActiveAvail("All");
  }

  return (
    <>
      <div className="filter-stack">
        <FilterGroup
          label="Category"
          options={categories}
          counts={catCounts}
          value={activeCat}
          choose={setActiveCat}
        />
        <FilterGroup
          label="Availability"
          options={availabilities}
          counts={availCounts}
          value={activeAvail}
          choose={setActiveAvail}
        />
        <div className="filter-summary">
          <p className="label" role="status" aria-live="polite">
            Showing {visible.length} of {items.length} projects
          </p>
          {isFiltered && (
            <button type="button" className="reset-link" onClick={reset}>
              Reset filters
            </button>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="empty-state">
          <h2>No matching projects</h2>
          <p>
            No entries match category <strong>{activeCat}</strong> with
            availability <strong>{activeAvail}</strong>.
          </p>
          <button type="button" className="button" onClick={reset}>
            Reset filters
          </button>
        </div>
      ) : (
        <div className="gallery">
          {visible.map((p) => (
            <ProjectCard indexPage key={p.slug} project={p} />
          ))}
        </div>
      )}
    </>
  );
}

export function SkillIndex() {
  const [active, choose] = useState("All");
  const all = skillCategories.flatMap((c) => c.skills);
  const levels = [...new Set(all.map((s) => s.level))];
  const counts = new Map<string, number>([["All", all.length]]);
  for (const l of levels) {
    counts.set(l, all.filter((s) => s.level === l).length);
  }
  return (
    <>
      <FilterGroup
        label="Familiarity"
        options={levels}
        counts={counts}
        value={active}
        choose={choose}
      />
      {skillCategories.map((group) => {
        const skills = group.skills.filter(
          (s) => active === "All" || s.level === active,
        );
        return skills.length ? (
          <section className="record" key={group.category}>
            <h2>{group.category}</h2>
            <dl>
              {skills.map((s) => (
                <div className="skill" key={s.name}>
                  <dt>
                    {s.name}
                    {s.notes && <small>{s.notes}</small>}
                  </dt>
                  <dd>{s.level}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null;
      })}
    </>
  );
}
