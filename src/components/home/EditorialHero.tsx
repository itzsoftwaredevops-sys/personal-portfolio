"use client";

import React, {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { PointerEvent as ReactPointerEvent, SVGProps } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  animate,
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import type { MotionStyle, Transition } from "motion/react";
import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/data/siteConfig";

const cn = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(" ");

const EASE = [0.16, 1, 0.3, 1] as const;

const MEDIA = {
  finePointer: "(hover: hover) and (pointer: fine)",
  desktop: "(min-width: 1024px)",
};

const useMediaQuery = (query: string) => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query]
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
};

const reveal = (
  reduceMotion: boolean | null,
  delay: number,
  duration = 0.9
): Transition => (reduceMotion ? { duration: 0 } : { delay, duration, ease: EASE });

/* -------------------------- Custom SVG Artworks -------------------------- */

const EditorialInkFilters = () => (
  <svg width="0" height="0" aria-hidden focusable="false" className="absolute">
    {/* Obsidian + Electric Cyan duotone filter for cursor spotlight */}
    <filter id="ed-ink-duotone" colorInterpolationFilters="sRGB">
      <feColorMatrix
        type="matrix"
        values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0"
      />
      <feComponentTransfer>
        <feFuncR type="table" tableValues="0.031 0.08 0.133 0.96" />
        <feFuncG type="table" tableValues="0.043 0.25 0.827 0.97" />
        <feFuncB type="table" tableValues="0.071 0.55 0.933 0.99" />
      </feComponentTransfer>
    </filter>

    <filter id="ed-ink-outline">
      <feMorphology in="SourceAlpha" operator="erode" radius="1.5" result="inside" />
      <feComposite in="SourceGraphic" in2="inside" operator="out" />
    </filter>
  </svg>
);

const CoverLattice = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 100 139" preserveAspectRatio="xMidYMid slice" aria-hidden {...props}>
    <rect width="100" height="139" fill="#0B1325" />
    <circle cx="72" cy="36" r="34" fill="#1E3A8A" opacity="0.35" />
    <circle cx="24" cy="112" r="28" fill="#0891B2" opacity="0.25" />
    <path
      d="M50 18 L78 34 L78 66 L50 82 L22 66 L22 34 Z"
      fill="none"
      stroke="#22D3EE"
      strokeWidth="1.6"
      opacity="0.7"
    />
    <path
      d="M36 48 L46 58 L66 38"
      fill="none"
      stroke="#38BDF8"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const CoverWaves = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 100 139" preserveAspectRatio="xMidYMid slice" aria-hidden {...props}>
    <rect width="100" height="139" fill="#0F172A" />
    <circle cx="50" cy="70" r="30" fill="none" stroke="#3B82F6" strokeWidth="1.2" opacity="0.4" />
    <path
      d="M10 92 Q 35 72, 55 88 T 92 78"
      fill="none"
      stroke="#22D3EE"
      strokeWidth="2"
      opacity="0.8"
    />
    <path
      d="M10 106 Q 38 86, 58 102 T 92 92"
      fill="none"
      stroke="#60A5FA"
      strokeWidth="1.5"
      opacity="0.55"
    />
  </svg>
);

const CoverDag = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 100 139" preserveAspectRatio="xMidYMid slice" aria-hidden {...props}>
    <rect width="100" height="139" fill="#111827" />
    <g stroke="#22D3EE" strokeWidth="1.2" opacity="0.45">
      <line x1="25" y1="88" x2="50" y2="62" />
      <line x1="75" y1="88" x2="50" y2="62" />
      <line x1="50" y1="62" x2="50" y2="34" />
      <line x1="25" y1="88" x2="75" y2="88" />
    </g>
    <circle cx="50" cy="34" r="4" fill="#22D3EE" />
    <circle cx="50" cy="62" r="5" fill="#3B82F6" />
    <circle cx="25" cy="88" r="3.5" fill="#A855F7" />
    <circle cx="75" cy="88" r="3.5" fill="#22D3EE" />
  </svg>
);

const CoverIntent = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 100 139" preserveAspectRatio="xMidYMid slice" aria-hidden {...props}>
    <rect width="100" height="139" fill="#0B1120" />
    <rect x="14" y="30" width="72" height="72" rx="12" fill="none" stroke="#3B82F6" strokeWidth="1" opacity="0.35" />
    <path d="M26 86 L74 44" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M62 44 L74 44 L74 56" fill="none" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const COVER_ART = {
  lattice: CoverLattice,
  waves: CoverWaves,
  dag: CoverDag,
  intent: CoverIntent,
};

/* -------------------------- Data Configurations -------------------------- */

interface DossierItem {
  slug: string;
  label: string;
  title: string;
  coverLines: string[];
  topics: string[];
  art: keyof typeof COVER_ART;
  colors: { cover: string; type: string; spine: string };
  chapter: string;
  chapterTitle: string;
  text: string;
}

const DOSSIERS: DossierItem[] = [
  {
    slug: "vericred",
    label: "Flagship System",
    title: "VeriCred Network",
    coverLines: ["VERI", "CRED"],
    topics: ["Solidity", "RFC 8785", "Ethereum"],
    art: "lattice",
    colors: { cover: "#0B1325", type: "#F5F7FA", spine: "#06B6D4" },
    chapter: "Architecture",
    chapterTitle: "4-Stage Proof",
    text: "Deterministic verification separating record existence, canonical SHA-256 integrity, Sepolia anchor, and lifecycle state.",
  },
  {
    slug: "stellar-contributions",
    label: "Open Source",
    title: "Stellar Waves 9-11",
    coverLines: ["STELLAR", "WAVES"],
    topics: ["105/105 Issues", "21,800 pts"],
    art: "waves",
    colors: { cover: "#0F172A", type: "#F5F7FA", spine: "#3B82F6" },
    chapter: "Velocity",
    chapterTitle: "100% Resolved",
    text: "20/20 in Wave 9 ($18), 45/45 in Wave 10 ($28), and 40/40 in Wave 11 across 18+ ecosystem repositories.",
  },
  {
    slug: "dagpulse-mining-dapp",
    label: "Competition",
    title: "DAGPulse DApp",
    coverLines: ["DAG", "PULSE"],
    topics: ["Wave 3 Top 4", "WebSockets"],
    art: "dag",
    colors: { cover: "#111827", type: "#F5F7FA", spine: "#22D3EE" },
    chapter: "Telemetry",
    chapterTitle: "Top 4 Finalist",
    text: "High-frequency mining metrics, Web3 wallet integration, and throttled real-time telemetry with zero UI lag.",
  },
  {
    slug: "blockdag-intentx",
    label: "Protocol",
    title: "IntentX Protocol",
    coverLines: ["INTENT", "X"],
    topics: ["74.0 / 100", "EIP-712"],
    art: "intent",
    colors: { cover: "#0B1120", type: "#F5F7FA", spine: "#6366F1" },
    chapter: "Settlement",
    chapterTitle: "Wave 1 Ranked",
    text: "Declarative intent execution with cryptographic signature validation and deterministic replay protection.",
  },
];

const DISPATCH = {
  eyebrow: "Engineering Dispatch",
  greeting: "Principle:",
  stamp: "VERIFIED",
  postmark: "ITZ DEVOPS",
  seal: "AMM",
  sealing: "Dispatch sealed",
  counter: "Note",
  messages: [
    "I don't just explore technology. I engineer, build, test, and contribute to real-world software systems.",
    "In VeriCred, RFC 8785 canonical JSON and SHA-256 separate record existence, data integrity, blockchain proof, and status.",
    "105 of 105 assigned issues resolved across Stellar Waves 9, 10 & 11—earning 21,800 all-time points with surgical pull requests.",
    "Building scalable full-stack platforms, EVM smart contracts, and resilient decentralized systems from Nigeria.",
  ],
};

/* -------------------------- Interactive Subcomponents -------------------------- */

type InkButtonProps = {
  label: string;
  icon?: "right" | "up-right";
  href: string;
  variant?: "primary" | "secondary";
};

const InkButton = ({
  label,
  icon = "right",
  href,
  variant = "primary",
}: InkButtonProps) => {
  const Arrow = icon === "up-right" ? ArrowUpRight : ArrowRight;
  const isDiagonal = icon === "up-right";

  return (
    <Link
      href={href}
      className={cn(
        "ed-cta",
        isDiagonal && "ed-cta-diagonal",
        variant === "primary" ? "ed-cta-primary" : "ed-cta-secondary"
      )}
    >
      <span className="ed-cta-label">{label}</span>
      <span aria-hidden className="ed-cta-mark">
        <Arrow className="ed-cta-arrow ed-cta-arrow-out" strokeWidth={2.2} />
        <Arrow className="ed-cta-arrow ed-cta-arrow-in" strokeWidth={2.2} />
      </span>
    </Link>
  );
};

const measureKerning = (element: HTMLElement, text: string) => {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return [];

  const style = getComputedStyle(element);
  const shown = style.textTransform === "uppercase" ? text.toUpperCase() : text;
  context.font = `${style.fontWeight} 100px ${style.fontFamily}`;

  const width = (value: string) => context.measureText(value).width;

  return [...shown].map((letter, index) => {
    const next = shown[index + 1];
    return next ? (width(letter + next) - width(letter) - width(next)) / 100 : 0;
  });
};

type MaskedWordProps = {
  text: string;
  delay: number;
  from: "below" | "above";
  reverse?: boolean;
  reduceMotion: boolean | null;
};

const MaskedWord = ({
  text,
  delay,
  from,
  reverse = false,
  reduceMotion,
}: MaskedWordProps) => {
  const [kerning, setKerning] = useState<number[]>([]);
  const wordRef = useRef<HTMLSpanElement>(null);
  const letters = [...text];
  const offset = from === "below" ? "105%" : "-105%";

  useEffect(() => {
    let active = true;
    document.fonts.ready.then(() => {
      if (active && wordRef.current) {
        setKerning(measureKerning(wordRef.current, text));
      }
    });
    return () => {
      active = false;
    };
  }, [text]);

  return (
    <span ref={wordRef} aria-hidden className="inline-block whitespace-nowrap">
      {letters.map((letter, index) => {
        const order = reverse ? letters.length - 1 - index : index;
        return (
          <span
            key={`${letter}-${index}`}
            className="ed-letter-mask inline-block"
            style={
              kerning[index] ? { marginRight: `${kerning[index]}em` } : undefined
            }
          >
            <m.span
              className="inline-block"
              initial={{ transform: `translateY(${offset})` }}
              animate={{ transform: "translateY(0%)" }}
              transition={reveal(reduceMotion, delay + order * 0.032, 0.95)}
            >
              {letter}
            </m.span>
          </span>
        );
      })}
    </span>
  );
};

/* -------------------------- Custom Ink Cursor -------------------------- */

type CursorMode = "dot" | "link" | "read";
const TRAIL_SPRING = { stiffness: 420, damping: 34, mass: 0.5 };

const modeFor = (target: EventTarget | null): CursorMode => {
  if (!(target instanceof Element)) return "dot";
  if (target.closest(".ed-book-frame")) return "read";
  if (target.closest("a, button")) return "link";
  return "dot";
};

const EditorialCursor = () => {
  const [mode, setMode] = useState<CursorMode>("dot");
  const rootRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<CursorMode>("dot");

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const visible = useMotionValue(0);
  const trailX = useSpring(x, TRAIL_SPRING);
  const trailY = useSpring(y, TRAIL_SPRING);

  useEffect(() => {
    const hero = rootRef.current?.parentElement;
    if (!hero) return;

    const handleMove = (event: PointerEvent) => {
      const rect = hero.getBoundingClientRect();
      const next = modeFor(event.target);
      x.set(event.clientX - rect.left);
      y.set(event.clientY - rect.top);
      visible.set(1);

      if (next !== modeRef.current) {
        modeRef.current = next;
        setMode(next);
      }
    };

    const handleLeave = () => visible.set(0);

    hero.addEventListener("pointermove", handleMove, { passive: true });
    hero.addEventListener("pointerleave", handleLeave);
    return () => {
      hero.removeEventListener("pointermove", handleMove);
      hero.removeEventListener("pointerleave", handleLeave);
    };
  }, [x, y, visible]);

  return (
    <div
      ref={rootRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
    >
      <m.div
        className="absolute top-0 left-0"
        style={{ x: trailX, y: trailY, opacity: visible }}
      >
        <m.div
          className="absolute rounded-full border-[1.5px] border-cyan-400"
          style={{ width: 42, height: 42, left: -21, top: -21 }}
          initial={{ transform: "scale(0.2)", opacity: 0 }}
          animate={
            mode === "link"
              ? { transform: "scale(1)", opacity: 1 }
              : { transform: "scale(0.2)", opacity: 0 }
          }
          transition={{ duration: 0.3, ease: EASE }}
        />
        <m.div
          className="absolute grid place-items-center rounded-full bg-cyan-400 text-[10px] font-mono font-bold tracking-[0.16em] text-[#080B12] uppercase shadow-lg shadow-cyan-500/30"
          style={{ width: 68, height: 68, left: -34, top: -34 }}
          initial={{ transform: "scale(0)", opacity: 0 }}
          animate={
            mode === "read"
              ? { transform: "scale(1)", opacity: 1 }
              : { transform: "scale(0)", opacity: 0 }
          }
          transition={{ duration: 0.35, ease: EASE }}
        >
          OPEN
        </m.div>
      </m.div>

      <m.div
        className="absolute top-0 left-0"
        style={{ x, y, opacity: visible }}
      >
        <m.div
          className="absolute rounded-full bg-cyan-400 ring-2 ring-[#080B12]"
          style={{ width: 9, height: 9, left: -4.5, top: -4.5 }}
          animate={{
            transform:
              mode === "dot"
                ? "scale(1)"
                : mode === "link"
                ? "scale(0.5)"
                : "scale(0)",
          }}
          transition={{ duration: 0.25, ease: EASE }}
        />
      </m.div>
    </div>
  );
};

/* -------------------------- 3D Hardcover Dossier -------------------------- */

const TURN_SPRING = { stiffness: 160, damping: 20, mass: 0.7 };
const OPEN_SPRING = { stiffness: 90, damping: 17, mass: 0.9 };
const REST = { rotateY: -22, rotateX: 5 };

const FeaturedDossier = ({
  onScreen,
  reduceMotion,
  finePointer,
}: {
  onScreen: boolean;
  reduceMotion: boolean | null;
  finePointer: boolean;
}) => {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [cycled, setCycled] = useState(false);
  const [hovered, setHovered] = useState(false);

  const swapRef = useRef<number | null>(null);
  const shownRef = useRef<{ index: number; ms: number } | null>(null);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const peek = useMotionValue(0);
  const openness = useMotionValue(0);

  const springX = useSpring(pointerX, TURN_SPRING);
  const springY = useSpring(pointerY, TURN_SPRING);
  const springPeek = useSpring(peek, TURN_SPRING);
  const springOpen = useSpring(openness, OPEN_SPRING);

  const rotateY = useTransform(
    [springX, springOpen],
    ([x, o]: number[]) => (REST.rotateY + x * 14) * (1 - o) + x * 3 * o
  );
  const rotateX = useTransform(
    [springY, springOpen],
    ([y, o]: number[]) => (REST.rotateX - y * 7) * (1 - o) - y * 2 * o
  );

  const shiftX = useTransform(springOpen, (value) => `${value * 48}%`);
  const scale = useTransform(springOpen, (value) => 1 + value * 0.16);
  const shadowScale = useTransform(springOpen, (value) => 1 + value * 1.05);
  const coverRotate = useTransform(
    [springPeek, springOpen],
    ([p, o]: number[]) => -Math.max(p * 32, o * 178)
  );

  const turnActive = finePointer && !reduceMotion;
  const dossier = DOSSIERS[index];
  const CoverArt = COVER_ART[dossier.art];

  const coverStyle = {
    rotateY,
    rotateX,
    x: shiftX,
    scale,
    "--ed-cover": dossier.colors.cover,
    "--ed-cover-type": dossier.colors.type,
    "--ed-spine": dossier.colors.spine,
  } as MotionStyle;

  const closeDossier = () => {
    setOpen(false);
    openness.set(0);
  };

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDossier();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  useEffect(() => {
    return () => {
      if (swapRef.current) window.clearTimeout(swapRef.current);
    };
  }, []);

  const handleClick = () => {
    peek.set(0);
    if (!open) {
      setOpen(true);
      if (reduceMotion) springOpen.jump(1);
      openness.set(1);
      return;
    }

    closeDossier();
    if (reduceMotion) springOpen.jump(0);

    swapRef.current = window.setTimeout(
      () => {
        setCycled(true);
        setIndex((current) => (current + 1) % DOSSIERS.length);
      },
      reduceMotion ? 0 : 650
    );
  };

  useEffect(() => {
    if (hovered || open || reduceMotion || !onScreen) return;

    const shown = shownRef.current?.index === index ? shownRef.current.ms : 0;
    const begun = performance.now() - shown;

    const timer = window.setTimeout(() => {
      setCycled(true);
      setIndex((current) => (current + 1) % DOSSIERS.length);
    }, Math.max(0, 3600 - shown));

    return () => {
      shownRef.current = { index, ms: performance.now() - begun };
      window.clearTimeout(timer);
    };
  }, [hovered, open, reduceMotion, onScreen, index]);

  useEffect(() => {
    shownRef.current = null;
  }, [hovered, open]);

  const handlePointerEnter = () => {
    setHovered(true);
    if (turnActive && !open) peek.set(1);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!turnActive) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set(((event.clientX - rect.left) / rect.width) * 2 - 1);
    pointerY.set(((event.clientY - rect.top) / rect.height) * 2 - 1);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    pointerX.set(0);
    pointerY.set(0);
    peek.set(0);
  };

  return (
    <figure className="ed-book">
      <m.button
        type="button"
        aria-expanded={open}
        aria-label={`${open ? "Close" : "Inspect"} ${dossier.title}`}
        className="ed-book-frame block w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#0D1322]/90 shadow-xl"
        initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
        animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
        transition={reveal(reduceMotion, 0.25, 0.9)}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={handleClick}
      >
        <span aria-hidden className="ed-book-stage">
          <m.span className="ed-book-shadow" style={{ scaleX: shadowScale }} />

          <AnimatePresence initial={false}>
            <m.span
              key={index}
              className="ed-book-slot"
              initial={{ transform: "translateX(100%)" }}
              animate={{ transform: "translateX(0%)" }}
              exit={{ transform: "translateX(-100%)" }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.85, ease: [0.65, 0, 0.35, 1] }
              }
            >
              <m.span
                className="ed-book-3d"
                style={coverStyle}
                initial={cycled ? false : { y: "14%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                transition={reveal(reduceMotion, 0.4, 0.9)}
              >
                <span className="ed-book-back" />
                <span className="ed-book-edge" />
                <span className="ed-book-spine">
                  <span>{dossier.title}</span>
                </span>
                <span className="ed-book-page">
                  <span className="ed-book-page-text">{dossier.text}</span>
                  <span className="ed-book-folio">
                    0{index + 1} / 0{DOSSIERS.length}
                  </span>
                </span>
                <span className="ed-book-hinge">
                  <m.span
                    className="ed-book-cover"
                    style={{ rotateY: coverRotate }}
                  >
                    <span className="ed-book-cover-front">
                      <CoverArt className="ed-book-art" />
                      <span className="ed-book-title font-[family-name:var(--font-space-grotesk)]">
                        {dossier.coverLines.map((line) => (
                          <span key={line} className="block">
                            {line}
                          </span>
                        ))}
                      </span>
                      <span className="ed-book-byline font-mono">
                        <span>ITZ DEVOPS</span>
                      </span>
                    </span>
                    <span className="ed-book-cover-inside">
                      <span className="ed-book-page-chapter font-mono">
                        {dossier.chapter}
                      </span>
                      <span className="ed-book-inside-title font-[family-name:var(--font-space-grotesk)]">
                        {dossier.chapterTitle}
                      </span>
                    </span>
                  </m.span>
                </span>
              </m.span>
            </m.span>
          </AnimatePresence>
        </span>
      </m.button>

      <p className="sr-only" aria-live="polite">
        {open
          ? `${dossier.title}. ${dossier.chapter}: ${dossier.chapterTitle}. ${dossier.text}`
          : ""}
      </p>

      <figcaption className="mt-3 flex items-center gap-3">
        <div className="mr-auto min-w-0">
          <span className="block truncate text-xs font-mono uppercase tracking-wider text-cyan-400">
            {dossier.label}
          </span>
          <span className="block truncate text-sm font-semibold text-[#F5F7FA]">
            {dossier.title}
          </span>
        </div>

        <span className="hidden sm:inline-block text-xs font-mono text-[#9CA8BA] whitespace-nowrap">
          {dossier.topics.map((topic, pos) => (
            <Fragment key={topic}>
              {pos > 0 && <span className="text-cyan-400"> / </span>}
              {topic}
            </Fragment>
          ))}
        </span>

        <Link
          href={`/projects/${dossier.slug}`}
          aria-label={`Read case study for ${dossier.title}`}
          className="ed-book-arrow relative shrink-0 rounded-full"
        >
          <span className="ed-cta-mark ed-cta-diagonal ed-cta-mark-sm">
            <ArrowUpRight
              aria-hidden
              className="ed-cta-arrow ed-cta-arrow-out"
              strokeWidth={2.2}
            />
            <ArrowUpRight
              aria-hidden
              className="ed-cta-arrow ed-cta-arrow-in"
              strokeWidth={2.2}
            />
          </span>
        </Link>
      </figcaption>
    </figure>
  );
};

/* -------------------------- Self-Writing Dispatch -------------------------- */

type DispatchStage = "typing" | "pressing" | "sealing";

const pad = (value: number) => String(value).padStart(2, "0");

const tomorrowLabel = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const DispatchEnvelope = ({
  date,
  reduceMotion,
}: {
  date: string;
  reduceMotion: boolean | null;
}) => {
  const timing = (delay: number, duration: number) =>
    reduceMotion ? { duration: 0 } : { delay, duration, ease: EASE };

  return (
    <span aria-hidden className="ed-envelope">
      <m.span
        className="ed-envelope-letter"
        initial={{ transform: "translateY(-78%)" }}
        animate={{ transform: "translateY(6%)" }}
        transition={timing(0.2, 1.0)}
      />
      <span className="ed-envelope-side ed-envelope-left" />
      <span className="ed-envelope-side ed-envelope-right" />
      <span className="ed-envelope-bottom" />
      <m.span
        className="ed-envelope-flap"
        initial={{ transform: "rotateX(180deg)", opacity: 0 }}
        animate={{ transform: "rotateX(0deg)", opacity: 1 }}
        transition={timing(1.15, 0.9)}
      >
        <span className="ed-envelope-flap-shape" />
      </m.span>
      <m.span
        className="ed-wax-seal font-[family-name:var(--font-space-grotesk)]"
        initial={{ transform: "scale(2.1)", opacity: 0 }}
        animate={{ transform: "scale(1)", opacity: 1 }}
        transition={timing(2.1, 0.5)}
      >
        {DISPATCH.seal}
      </m.span>
      <m.span
        className="ed-postmark font-mono"
        initial={{ transform: "scale(1.6) rotate(-32deg)", opacity: 0 }}
        animate={{ transform: "scale(1) rotate(-12deg)", opacity: 1 }}
        transition={timing(2.55, 0.5)}
      >
        <span>{DISPATCH.postmark}</span>
        <span className="ed-postmark-date">{date}</span>
      </m.span>
    </span>
  );
};

const EngineeringDispatch = ({
  onScreen,
  reduceMotion,
}: {
  onScreen: boolean;
  reduceMotion: boolean | null;
}) => {
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(0);
  const [stage, setStage] = useState<DispatchStage>("typing");
  const [postmarkDate, setPostmarkDate] = useState("Next");
  const waitedRef = useRef({ step: "", ms: 0 });

  useEffect(() => {
    const id = window.setTimeout(() => setPostmarkDate(tomorrowLabel()), 0);
    return () => window.clearTimeout(id);
  }, []);

  const message = DISPATCH.messages[index];
  const shown = reduceMotion ? message : message.slice(0, typed);
  const finished = shown.length === message.length;
  const swap = reduceMotion
    ? { duration: 0 }
    : { duration: 0.7, ease: EASE };

  useEffect(() => {
    if (reduceMotion || !onScreen) return;

    let delay: number;
    let step: () => void;

    if (stage === "typing" && typed < message.length) {
      const previous = message[typed - 1] ?? "";
      delay = 0.045 + (/[,.—]/.test(previous) ? 0.24 : 0);
      step = () => setTyped((count) => count + 1);
    } else if (stage === "typing") {
      delay = 1.4;
      step = () => setStage("pressing");
    } else if (stage === "pressing") {
      delay = 0.75;
      step = () => setStage("sealing");
    } else {
      delay = 4.2;
      step = () => {
        setIndex((current) => (current + 1) % DISPATCH.messages.length);
        setTyped(0);
        setStage("typing");
      };
    }

    const key = `${index}:${stage}:${typed}`;
    const waited = waitedRef.current.step === key ? waitedRef.current.ms : 0;
    const begun = performance.now() - waited;
    const timer = window.setTimeout(step, Math.max(0, delay * 1000 - waited));

    return () => {
      waitedRef.current = { step: key, ms: performance.now() - begun };
      window.clearTimeout(timer);
    };
  }, [reduceMotion, onScreen, index, stage, typed, message]);

  return (
    <m.section
      aria-label={DISPATCH.eyebrow}
      className="ed-pad"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reveal(reduceMotion, 0.35, 0.9)}
    >
      <p className="sr-only">{`${DISPATCH.greeting} ${DISPATCH.messages[0]}`}</p>

      <div aria-hidden className="ed-pad-inner">
        <AnimatePresence mode="wait" initial={false}>
          {stage !== "sealing" ? (
            <m.div
              key={`sheet-${index}`}
              className="ed-letter-sheet"
              initial={{ opacity: 0, transform: "translateY(22px) rotate(-0.8deg)" }}
              animate={{ opacity: 1, transform: "translateY(0px) rotate(-0.8deg)" }}
              exit={{
                opacity: 0,
                transform: "translateY(32px) scale(0.95) rotate(-0.8deg)",
              }}
              transition={swap}
            >
              <p className="ed-letter-eyebrow font-mono">{DISPATCH.eyebrow}</p>
              <span
                className={cn(
                  "ed-letter-stamp font-mono",
                  finished && "is-ready",
                  stage === "pressing" && "is-pressed"
                )}
              >
                {DISPATCH.stamp}
              </span>
              <p className="ed-letter-greeting font-mono">{DISPATCH.greeting}</p>
              <p className="ed-letter-field font-mono">
                {shown}
                {stage === "typing" && !reduceMotion && (
                  <span className="ed-letter-caret" />
                )}
              </p>
              <p className="ed-letter-meta font-mono">
                {DISPATCH.counter} {pad(index + 1)} / {pad(DISPATCH.messages.length)}
              </p>
            </m.div>
          ) : (
            <m.div
              key={`envelope-${index}`}
              className="ed-letter-envelope-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, x: "45%", rotate: 6 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.8, ease: [0.6, 0, 0.35, 1] }
              }
            >
              <p className="ed-letter-eyebrow font-mono" style={{ paddingRight: 0 }}>
                {DISPATCH.sealing} · {postmarkDate}
              </p>
              <DispatchEnvelope date={postmarkDate} reduceMotion={reduceMotion} />
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </m.section>
  );
};

/* -------------------------- Main Editorial Hero -------------------------- */

const DEPTH_SPRING = { stiffness: 55, damping: 18, mass: 0.9 };
const SPOT_SPRING = { stiffness: 380, damping: 36, mass: 0.6 };

export function EditorialHero() {
  const [spotReady, setSpotReady] = useState(false);
  const [onScreen, setOnScreen] = useState(true);

  const sectionRef = useRef<HTMLElement>(null);
  const figureRef = useRef<HTMLDivElement>(null);
  const spotOpenRef = useRef(false);

  const reduceMotion = useReducedMotion();
  const finePointer = useMediaQuery(MEDIA.finePointer);
  const desktop = useMediaQuery(MEDIA.desktop);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const depthX = useSpring(pointerX, DEPTH_SPRING);
  const depthY = useSpring(pointerY, DEPTH_SPRING);

  const firstX = useTransform(depthX, (v) => v * -6);
  const firstY = useTransform(depthY, (v) => v * -3);
  const lastX = useTransform(depthX, (v) => v * -9);
  const lastY = useTransform(depthY, (v) => v * -3);
  const portraitX = useTransform(depthX, (v) => v * 10);

  const spotX = useMotionValue(0);
  const spotY = useMotionValue(0);
  const spotRadius = useMotionValue(0);
  const spotCentreX = useSpring(spotX, SPOT_SPRING);
  const spotCentreY = useSpring(spotY, SPOT_SPRING);
  const spotXVar = useMotionTemplate`${spotCentreX}px`;
  const spotYVar = useMotionTemplate`${spotCentreY}px`;
  const spotRadiusVar = useMotionTemplate`${spotRadius}px`;

  const depthActive = finePointer && !reduceMotion;
  const spotActive = depthActive && desktop && spotReady;
  const cursorActive = finePointer && !reduceMotion;

  const spotStyle = {
    "--ed-spot-x": spotXVar,
    "--ed-spot-y": spotYVar,
    "--ed-spot-r": spotRadiusVar,
  } as MotionStyle;

  useEffect(() => {
    const timer = window.setTimeout(() => setSpotReady(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let visible = true;
    const update = () => setOnScreen(visible && !document.hidden);

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });

    observer.observe(section);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (!depthActive) return;

    pointerX.set((event.clientX / window.innerWidth) * 2 - 1);
    pointerY.set((event.clientY / window.innerHeight) * 2 - 1);

    if (!spotActive || !figureRef.current) return;

    const rect = figureRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (!spotOpenRef.current) {
      spotOpenRef.current = true;
      if (spotRadius.get() < 1) {
        spotCentreX.jump(x);
        spotCentreY.jump(y);
      }
      animate(spotRadius, 145, { duration: 0.55, ease: EASE });
    }

    spotX.set(x);
    spotY.set(y);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
    spotOpenRef.current = false;
    animate(spotRadius, 0, { duration: 0.4, ease: EASE });
  };

  return (
    <LazyMotion features={domAnimation}>
      <style>{HERO_CSS}</style>
      <section
        ref={sectionRef}
        id="top"
        aria-label={siteConfig.name}
        className={cn(
          "ed-hero relative border-b border-white/[0.06] pt-8 pb-16 sm:pt-12 sm:pb-24",
          cursorActive && "ed-has-cursor"
        )}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <EditorialInkFilters />
        {cursorActive && <EditorialCursor />}

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Top Eyebrow & Availability Strip */}
          <m.div
            className="mb-5 flex flex-wrap items-center justify-between gap-3"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reveal(reduceMotion, 0.05, 0.7)}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-mono text-cyan-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400" />
              </span>
              <span>SOFTWARE ENGINEER / BLOCKCHAIN DEVELOPER</span>
            </div>

            <div className="hidden md:flex items-center gap-2 text-xs font-mono text-emerald-400">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>{siteConfig.status.label}</span>
            </div>
          </m.div>

          {/* Giant Editorial Display Name + Ink Spotlight Layer */}
          <m.div ref={figureRef} className="ed-name-stage relative mb-10 sm:mb-14" style={spotStyle}>
            <div className="ed-layer-base">
              <h1 className="ed-name font-[family-name:var(--font-space-grotesk)] font-black uppercase tracking-tight">
                <span className="sr-only">{siteConfig.name}</span>
                <m.span
                  className="ed-name-first text-transparent bg-gradient-to-r from-cyan-400 via-blue-400 to-teal-300 bg-clip-text"
                  style={{ x: firstX, y: firstY }}
                >
                  <MaskedWord
                    text="ABDULGANIYYU"
                    delay={0.05}
                    from="below"
                    reduceMotion={reduceMotion}
                  />
                </m.span>
                <m.span
                  className="ed-name-last text-[#F5F7FA]"
                  style={{ x: lastX, y: lastY }}
                >
                  <MaskedWord
                    text="MUSTAPHA"
                    delay={0.18}
                    from="above"
                    reverse
                    reduceMotion={reduceMotion}
                  />
                </m.span>
              </h1>
            </div>

            {spotActive && (
              <div aria-hidden className="ed-layer-ink">
                <div className="ed-name font-[family-name:var(--font-space-grotesk)] font-black uppercase tracking-tight">
                  <m.span
                    className="ed-name-first text-cyan-400 ed-ink-outline-type"
                    style={{ x: firstX, y: firstY }}
                  >
                    ABDULGANIYYU
                  </m.span>
                  <m.span
                    className="ed-name-last text-[#F5F7FA] ed-ink-outline-type"
                    style={{ x: lastX, y: lastY }}
                  >
                    MUSTAPHA
                  </m.span>
                </div>
              </div>
            )}
          </m.div>

          {/* Main 12-Column Editorial Grid: Intro | Portrait | Dossiers & Dispatch */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Column (4 cols): Headline, Narrative, CTAs, Socials */}
            <div className="lg:col-span-4 space-y-6 order-2 lg:order-1">
              <div className="space-y-4">
                <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#9CA8BA]">
                  FULL-STACK <span className="text-cyan-400">/</span> SMART CONTRACTS{" "}
                  <span className="text-cyan-400">/</span> WEB3
                </p>

                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA] font-[family-name:var(--font-space-grotesk)] leading-[1.15]">
                  Building Software.{" "}
                  <span className="text-cyan-400">Engineering Trust.</span>{" "}
                  Exploring Decentralized Systems.
                </h2>

                <m.hr
                  className="w-14 h-0.5 bg-cyan-400 border-0 origin-left"
                  initial={{ transform: "scaleX(0)" }}
                  animate={{ transform: "scaleX(1)" }}
                  transition={reveal(reduceMotion, 0.35, 0.8)}
                />

                <p className="text-sm sm:text-base text-[#9CA8BA] leading-relaxed">
                  I&apos;m <strong className="text-[#F5F7FA]">{siteConfig.name}</strong> ({siteConfig.brand}), focused on scalable web applications, cryptographic verification, and EVM/Stellar ecosystems.
                </p>
              </div>

              {/* Ink Pill CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <InkButton
                  label="Explore My Work"
                  href="/projects"
                  icon="right"
                  variant="primary"
                />
                <InkButton
                  label="Let's Connect"
                  href="/contact"
                  icon="up-right"
                  variant="secondary"
                />
              </div>

              {/* Social Links with Animated Underline */}
              <ul
                aria-label="Social links"
                className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-mono text-[#9CA8BA]"
              >
                {[
                  { label: "GitHub", href: siteConfig.socials.github },
                  { label: "X / Twitter", href: siteConfig.socials.twitter },
                  { label: "Telegram", href: siteConfig.socials.telegram },
                  { label: "Email", href: `mailto:${siteConfig.email}` },
                ].map((item, idx) => (
                  <Fragment key={item.label}>
                    {idx > 0 && <li aria-hidden className="text-cyan-500/60">/</li>}
                    <li>
                      <a
                        href={item.href}
                        target={item.href.startsWith("http") ? "_blank" : undefined}
                        rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                        className="ed-link hover:text-cyan-300 transition-colors"
                      >
                        {item.label}
                      </a>
                    </li>
                  </Fragment>
                ))}
              </ul>
            </div>

            {/* Center Column (4 cols): Framed Editorial Portrait with Duotone Spotlight */}
            <div className="lg:col-span-4 order-1 lg:order-2">
              <m.div
                className="relative mx-auto max-w-sm overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0B101D] p-2 shadow-2xl shadow-blue-950/50"
                style={{ x: portraitX }}
                initial={{ clipPath: "inset(100% 0% 0% 0%)", scale: 1.04 }}
                animate={{ clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
                transition={reveal(reduceMotion, 0.2, 1.1)}
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#080B12]">
                  <Image
                    src="/images/brand/abdulganiyyu-portrait.jpg"
                    alt={`${siteConfig.name} — VeriCred Founder & Software Engineer`}
                    fill
                    sizes="(max-width: 768px) 90vw, 380px"
                    className="object-cover object-top"
                    priority
                  />
                  {/* Subtle edge blend vignette */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B12]/70 via-transparent to-[#080B12]/20" />
                </div>

                {/* Portrait Metadata Bar */}
                <div className="mt-2 flex items-center justify-between rounded-lg bg-[#101522]/95 px-3.5 py-2.5 border border-white/[0.06]">
                  <div className="flex items-center gap-2.5">
                    <div className="relative h-7 w-7 overflow-hidden rounded-md border border-amber-400/40 bg-[#080B12]">
                      <Image
                        src="/images/brand/software-devops-logo.jpg"
                        alt="Itz Software DevOps"
                        fill
                        sizes="28px"
                        className="object-cover"
                      />
                    </div>
                    <div className="leading-tight">
                      <span className="block text-xs font-bold text-[#F5F7FA]">
                        {siteConfig.brand}
                      </span>
                      <span className="block text-[10px] font-mono text-cyan-400">
                        FUD Software Eng.
                      </span>
                    </div>
                  </div>
                  <span className="rounded bg-cyan-500/10 px-2 py-0.5 text-[10px] font-mono text-cyan-300 border border-cyan-500/20">
                    Nigeria
                  </span>
                </div>
              </m.div>
            </div>

            {/* Right Column (4 cols): 3D Interactive Dossier Carousel + Self-Writing Engineering Dispatch */}
            <div className="lg:col-span-4 space-y-6 order-3">
              <FeaturedDossier
                onScreen={onScreen}
                reduceMotion={reduceMotion}
                finePointer={finePointer}
              />
              <EngineeringDispatch
                onScreen={onScreen}
                reduceMotion={reduceMotion}
              />
            </div>
          </div>
        </div>
      </section>
    </LazyMotion>
  );
}

/* -------------------------- Scoped Editorial CSS -------------------------- */

const HERO_CSS = `
.ed-hero {
  overflow: clip;
}

.ed-has-cursor,
.ed-has-cursor * {
  cursor: none;
}

.ed-name-stage {
  container-type: inline-size;
}

.ed-name {
  display: flex;
  flex-direction: column;
  line-height: 0.86;
}

.ed-name-first {
  font-size: clamp(2.15rem, 11.4cqw, 10.2rem);
  letter-spacing: -0.02em;
}

.ed-name-last {
  align-self: flex-end;
  font-size: clamp(2rem, 10.5cqw, 9.4rem);
  letter-spacing: -0.015em;
  margin-top: 0.04em;
}

.ed-letter-mask {
  clip-path: inset(0.02em -0.18em 0.05em -0.18em);
}

.ed-layer-base {
  --ed-spot: radial-gradient(
    circle var(--ed-spot-r, 0px) at var(--ed-spot-x, 0px) var(--ed-spot-y, 0px),
    transparent calc(var(--ed-spot-r, 0px) - 1px),
    #000 calc(var(--ed-spot-r, 0px) + 1px)
  );
  mask-image: var(--ed-spot);
  -webkit-mask-image: var(--ed-spot);
}

.ed-layer-ink {
  position: absolute;
  inset: 0;
  pointer-events: none;
  --ed-spot: radial-gradient(
    circle var(--ed-spot-r, 0px) at var(--ed-spot-x, 0px) var(--ed-spot-y, 0px),
    #000 calc(var(--ed-spot-r, 0px) + 1px),
    transparent calc(var(--ed-spot-r, 0px) + 2px)
  );
  mask-image: var(--ed-spot);
  -webkit-mask-image: var(--ed-spot);
}

.ed-ink-outline-type {
  filter: url(#ed-ink-outline);
}

/* Ink Buttons */
.ed-cta {
  --ed-cta-mark: 32px;
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  height: 42px;
  padding-inline: 18px 5px;
  overflow: hidden;
  border-radius: 999px;
  font-family: var(--font-jetbrains-mono), monospace;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  white-space: nowrap;
  transition: color 0.4s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.ed-cta-primary {
  border: 1px solid rgba(34, 211, 238, 0.45);
  color: #F5F7FA;
  background: rgba(16, 21, 34, 0.75);
}

.ed-cta-secondary {
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #E2E8F0;
  background: rgba(255, 255, 255, 0.03);
}

.ed-cta::before {
  content: '';
  position: absolute;
  z-index: -1;
  top: 50%;
  right: calc(5px + var(--ed-cta-mark) / 2);
  width: var(--ed-cta-mark);
  height: var(--ed-cta-mark);
  margin: calc(var(--ed-cta-mark) / -2) calc(var(--ed-cta-mark) / -2) 0 0;
  border-radius: 50%;
  background: linear-gradient(135deg, #22D3EE, #3B82F6);
  transform: scale(0);
  transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}

.ed-cta-mark {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--ed-cta-mark);
  height: var(--ed-cta-mark);
  overflow: hidden;
  border-radius: 50%;
  background: linear-gradient(135deg, #22D3EE, #3B82F6);
  color: #080B12;
  transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
}

.ed-cta-mark-sm {
  --ed-cta-mark: 30px;
}

.ed-cta-arrow {
  position: absolute;
  width: 46%;
  height: 46%;
  transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
}

.ed-cta-arrow-in {
  transform: translateX(-160%);
}

.ed-cta-diagonal .ed-cta-arrow-in {
  transform: translate(-160%, 160%);
}

@media (hover: hover) {
  .ed-cta:hover {
    border-color: #22D3EE;
    color: #080B12;
  }
  .ed-cta:hover::before {
    transform: scale(14);
  }
  .ed-cta:hover .ed-cta-mark {
    transform: scale(1.06);
  }
  .ed-cta:hover .ed-cta-arrow-out {
    transform: translateX(160%);
  }
  .ed-cta-diagonal:hover .ed-cta-arrow-out {
    transform: translate(160%, -160%);
  }
  .ed-cta:hover .ed-cta-arrow-in,
  .ed-book:hover .ed-book-arrow .ed-cta-arrow-in {
    transform: translate(0, 0);
  }
  .ed-book:hover .ed-book-arrow .ed-cta-arrow-out {
    transform: translate(160%, -160%);
  }
}

/* Social Link Underline */
.ed-link {
  position: relative;
}

@media (hover: hover) {
  .ed-link::after {
    content: '';
    position: absolute;
    inset-inline: 0;
    bottom: -2px;
    height: 1px;
    background: #22D3EE;
    transform: scaleX(0);
    transform-origin: right;
    transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .ed-link:hover::after {
    transform: scaleX(1);
    transform-origin: left;
  }
}

/* 3D Hardcover Dossier */
.ed-book-frame {
  position: relative;
  aspect-ratio: 324 / 200;
  container-type: size;
}

.ed-book-stage {
  position: absolute;
  inset: 0;
  text-align: left;
  display: grid;
  place-items: center;
  perspective: 900px;
}

.ed-book-slot {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  transform-style: preserve-3d;
}

.ed-book-shadow {
  position: absolute;
  bottom: 8cqh;
  width: 46cqh;
  height: 7cqh;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(34, 211, 238, 0.25), transparent);
  filter: blur(5px);
}

.ed-book-3d {
  --ed-book-depth: 9cqh;
  position: relative;
  display: block;
  height: 75cqh;
  aspect-ratio: 0.72;
  transform-style: preserve-3d;
}

.ed-book-3d > span {
  position: absolute;
}

.ed-book-back {
  display: block;
  inset: 0;
  border-radius: 2px 5px 5px 2px;
  background: #060911;
  transform: translateZ(calc(var(--ed-book-depth) / -2));
}

.ed-book-edge {
  display: block;
  top: 2%;
  right: 0;
  width: var(--ed-book-depth);
  height: 96%;
  background: repeating-linear-gradient(to right, #cbd5e1 0 1.5px, #94a3b8 1.5px 2.5px);
  transform: translateX(50%) rotateY(90deg);
}

.ed-book-spine {
  top: 0;
  left: 0;
  width: var(--ed-book-depth);
  height: 100%;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: var(--ed-spine, #22D3EE);
  transform: translateX(-50%) rotateY(-90deg);
}

.ed-book-spine > span {
  color: #080B12;
  font-size: 3.1cqh;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
  transform: rotate(90deg);
}

.ed-book-page {
  inset: 2% 3% 2% 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2cqh;
  padding: 0 10% 0 13%;
  background: linear-gradient(to right, rgba(8, 11, 18, 0.14), transparent 14%), #f8fafc;
  transform: translateZ(calc(var(--ed-book-depth) / 2 - 2px));
}

.ed-book-page-text {
  color: #1e293b;
  font-size: 3.6cqh;
  line-height: 1.45;
  font-weight: 500;
}

.ed-book-folio {
  position: absolute;
  bottom: 6%;
  left: 0;
  right: 0;
  color: #64748b;
  font-size: 2.8cqh;
  font-family: var(--font-jetbrains-mono), monospace;
  text-align: center;
}

.ed-book-hinge {
  inset: 0;
  transform: translateZ(calc(var(--ed-book-depth) / 2));
  transform-style: preserve-3d;
}

.ed-book-cover {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  transform-style: preserve-3d;
}

.ed-book-cover-front,
.ed-book-cover-inside {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  backface-visibility: hidden;
}

.ed-book-cover-front {
  justify-content: space-between;
  padding: 11% 10% 9%;
  border-radius: 2px 5px 5px 2px;
  overflow: hidden;
  background: var(--ed-cover, #0B1325);
  color: var(--ed-cover-type, #F5F7FA);
  box-shadow: inset 3px 0 0 rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.ed-book-cover-inside {
  justify-content: center;
  gap: 2.2cqh;
  padding: 0 12%;
  border-radius: 5px 2px 2px 5px;
  background: linear-gradient(to left, rgba(8, 11, 18, 0.14), transparent 14%), #f8fafc;
  transform: rotateY(180deg);
}

.ed-book-page-chapter {
  color: #0284c7;
  font-size: 2.8cqh;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.ed-book-inside-title {
  color: #0f172a;
  font-size: 7.4cqh;
  font-weight: 900;
  line-height: 0.96;
  letter-spacing: -0.02em;
  text-transform: uppercase;
}

.ed-book-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: inherit;
}

.ed-book-title {
  position: relative;
  font-size: 9cqh;
  font-weight: 900;
  line-height: 0.92;
  letter-spacing: -0.02em;
  text-transform: uppercase;
}

.ed-book-byline {
  position: relative;
  font-size: 2.6cqh;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #22D3EE;
}

/* Self-Writing Dispatch Pad */
.ed-pad-inner {
  display: flex;
  flex-direction: column;
  min-height: 225px;
}

.ed-letter-sheet,
.ed-letter-envelope-view {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
}

.ed-letter-sheet {
  padding: 20px 20px 16px;
  border-radius: 12px;
  background: linear-gradient(180deg, #131B2E 0%, #0D1322 100%);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 20px 40px -18px rgba(0, 0, 0, 0.7);
}

.ed-letter-eyebrow {
  padding-right: 68px;
  color: #22D3EE;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.ed-letter-stamp {
  position: absolute;
  top: 12px;
  right: 12px;
  display: grid;
  place-items: center;
  width: 60px;
  height: 60px;
  border: 1.5px solid #22D3EE;
  border-radius: 50%;
  color: #22D3EE;
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  transform: rotate(12deg);
  opacity: 0.35;
  transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.3s, color 0.3s, opacity 0.35s;
}

.ed-letter-stamp.is-ready {
  opacity: 1;
}

.ed-letter-stamp.is-pressed {
  background: #22D3EE;
  color: #080B12;
  transform: rotate(0deg) scale(0.86);
}

.ed-letter-greeting {
  margin-top: 14px;
  color: #9CA8BA;
  font-size: 12px;
}

.ed-letter-field {
  flex: 1;
  margin-top: 4px;
  color: #F5F7FA;
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.ed-letter-caret {
  display: inline-block;
  width: 0.5em;
  height: 1.05em;
  margin-left: 2px;
  background: #22D3EE;
  vertical-align: -0.18em;
  animation: ed-caret 1s steps(2, jump-none) infinite;
}

@keyframes ed-caret {
  50% { opacity: 0; }
}

.ed-letter-meta {
  margin-top: 12px;
  color: #64748b;
  font-size: 10px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.ed-letter-envelope-view {
  align-items: center;
  justify-content: center;
  gap: 14px;
  text-align: center;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(13, 19, 34, 0.7);
  padding: 16px;
}

.ed-envelope {
  position: relative;
  display: block;
  width: min(100%, 240px);
  aspect-ratio: 1.62;
  border-radius: 6px;
  background: #141E33;
  box-shadow: 0 18px 34px -18px rgba(0, 0, 0, 0.75);
  container-type: inline-size;
  perspective: 900px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.ed-envelope > span {
  position: absolute;
}

.ed-envelope-letter {
  inset: 6% 7% auto;
  height: 86%;
  border-radius: 3px;
  background:
    repeating-linear-gradient(to bottom, transparent 0 9cqw, rgba(34, 211, 238, 0.22) 9cqw 9.6cqw) 12% 22% / 62% 40% no-repeat,
    #0E1525;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.ed-envelope-side {
  inset: 0;
  border-radius: 6px;
  background: #18233A;
}

.ed-envelope-left {
  clip-path: polygon(0 0, 52% 56%, 0 100%);
}

.ed-envelope-right {
  clip-path: polygon(100% 0, 48% 56%, 100% 100%);
}

.ed-envelope-bottom {
  inset: 0;
  border-radius: 6px;
  background: #1D2A45;
  clip-path: polygon(0 100%, 50% 47%, 100% 100%);
}

.ed-envelope-flap {
  inset: 0 0 auto;
  height: 60%;
  filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.4));
  transform-origin: top center;
}

.ed-envelope-flap-shape {
  position: absolute;
  inset: 0;
  border-radius: 6px 6px 0 0;
  background: linear-gradient(to bottom, #162036, #1F2D4A);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}

.ed-wax-seal {
  top: 60%;
  left: 50%;
  display: grid;
  place-items: center;
  width: 17cqw;
  aspect-ratio: 1;
  margin: -8.5cqw 0 0 -8.5cqw;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #67E8F9, #06B6D4 55%, #1D4ED8);
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.5), inset 0 0 0 0.9cqw rgba(255, 255, 255, 0.25);
  color: #080B12;
  font-size: 6.5cqw;
  font-weight: 900;
  line-height: 1;
}

.ed-postmark {
  right: 7%;
  bottom: 9%;
  display: grid;
  place-items: center;
  align-content: center;
  width: 24cqw;
  aspect-ratio: 1;
  border: 0.5cqw solid #22D3EE;
  border-radius: 50%;
  color: #22D3EE;
  font-size: 2.3cqw;
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  opacity: 0.9;
}

.ed-postmark-date {
  font-weight: 500;
}

@media (prefers-reduced-motion: reduce) {
  .ed-letter-caret {
    animation: none;
  }
}
`;
