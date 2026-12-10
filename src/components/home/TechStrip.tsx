import React from "react";

const CORE_TECHNOLOGIES = [
  "Solidity",
  "Next.js 16",
  "TypeScript",
  "React.js",
  "Ethereum Sepolia",
  "Hardhat",
  "Node.js",
  "PostgreSQL",
  "Prisma ORM",
  "Rust & Soroban",
  "Tailwind CSS",
  "RFC 8785 Canonical JSON",
  "Python",
  "GitHub Actions CI/CD",
];

export function TechStrip() {
  const items = [...CORE_TECHNOLOGIES, ...CORE_TECHNOLOGIES];

  return (
    <div
      aria-label="Core engineering technologies"
      className="marquee-container border-y border-white/[0.07] bg-[#0B101C]/90 py-3.5 overflow-hidden"
    >
      <div className="marquee-mask overflow-hidden">
        <div className="animate-marquee-slow flex items-center gap-6 px-4">
          {items.map((tech, idx) => (
            <div
              key={`${tech}-${idx}`}
              aria-hidden={idx >= CORE_TECHNOLOGIES.length}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/[0.08] bg-[#121A2C]/90 px-3.5 py-1.5 text-xs font-mono font-medium text-gray-200 whitespace-nowrap"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" />
              <span>{tech}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
