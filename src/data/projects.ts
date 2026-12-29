export type ProjectCategory =
  | "AI Engineering"
  | "Full-Stack"
  | "Blockchain / Web3"
  | "Smart Contracts"
  | "Open Source"
  | "Developer Tools"
  | "Web3 Buildathon"
  | "Web3 Hackathon";

export type ProjectAvailability =
  | "Live"
  | "Deployed"
  | "Release candidate"
  | "Local development"
  | "Research"
  | "Open-source contributions"
  | "Archived";

export interface ProjectRelatedLink {
  label: string;
  url: string;
  external?: boolean;
}

export interface Project {
  slug: string;
  name: string;
  tagline: string;
  category: ProjectCategory;
  subCategory: string;
  availability: ProjectAvailability;
  statusQualifier?: string;
  status:
    | "Live & Deployed"
    | "Public prototype"
    | "Release Candidate"
    | "Completed Protocol"
    | "Active Research"
    | "Open Source Contributions"
    | "Local Development";
  maturity: string;
  environment: string;
  repoVisibility: "Public" | "No public repository" | "Upstream repositories";
  role: string;
  teamCredit?: string;
  pitch: string;
  summary: string;
  featured: boolean;
  image?: string;
  architectureImage?: string;
  logo?: string;
  logoLightBg?: boolean;
  liveUrl?: string;
  githubUrl?: string;
  ogImage?: string;
  repoLinks?: { label: string; url: string }[];
  relatedLinks?: ProjectRelatedLink[];
  technologies: string[];
  metrics?: { label: string; value: string }[];
  disclaimer?: string;
  architectureDetails: {
    problemStatement: string;
    architectureOverview: string;
    architectureDiagram?: string;
    keyFeatures: string[];
    technicalDecisions: { title: string; explanation: string }[];
    tradeOffs?: string[];
    engineeringChallenges: { challenge: string; solution: string }[];
    verificationTitle?: string;
    verificationSubtitle?: string;
    verificationModel?: string[];
    testingEvidence?: string[];
    limitations?: string[];
    nextSteps?: string[];
    caseStudySections?: {
      title: string;
      content: string;
      bullets?: string[];
    }[];
  };
}

export interface ProjectCardData {
  slug: string;
  name: string;
  pitch: string;
  category: ProjectCategory;
  subCategory: string;
  availability: ProjectAvailability;
  statusQualifier?: string;
  role: string;
  image?: string;
  githubUrl?: string;
  liveUrl?: string;
  featured: boolean;
}

export const projects: Project[] = [
  {
    slug: "mandate-ai",
    name: "MANDATE AI",
    tagline: "The Trust & Control Plane for Autonomous AI Agents.",
    category: "AI Engineering",
    subCategory: "AI Agent Governance & Execution Control",
    availability: "Release candidate",
    statusQualifier: "Source release · v1.0.0-rc.2",
    status: "Release Candidate",
    maturity: "Release candidate (v1.0.0-rc.2, MIT)",
    environment: "Local PostgreSQL + Next.js 15 source release (no hosted demo)",
    repoVisibility: "Public",
    role: "Solo developer (Zura Hack — Beta Edition, AI & Agents track)",
    pitch: "Policy checks and human approval for autonomous AI agents.",
    summary:
      "An AI agent can request an action. MANDATE AI checks the request against a policy, pauses sensitive actions for human approval and records the outcome in a signed audit trail.",
    featured: true,
    image: "/images/projects/mandate-ai-banner.jpg",
    logo: "/images/projects/mandate-ai-icon.jpg",
    ogImage: "/og/mandate-ai.png",
    githubUrl: "https://github.com/itzsoftwaredevops-sys/mandate-ai",
    technologies: [
      "Next.js 15",
      "React 19",
      "TypeScript",
      "PostgreSQL",
      "Prisma ORM 6",
      "Zod 4",
      "Ed25519 Audit",
      "Async scrypt",
      "TypeScript Agent SDK",
      "Vitest",
      "Playwright E2E",
      "Google Gemini (Advisory)",
    ],
    metrics: [
      { label: "Release Context", value: "v1.0.0-rc.2 (MIT)" },
      { label: "API & Schema", value: "50 Routes · 19 Models" },
      { label: "Adversarial Suite", value: "10/10 Arena Scenarios" },
      { label: "Local Verification", value: "65/65 Unit · 3/3 E2E" },
    ],
    disclaimer:
      "I built this release candidate independently for the AI & Agents track of Zura Hack, Beta Edition. The test results refer to the local build. No public hosted product, external security certification, or competition award is claimed.",
    architectureDetails: {
      problemStatement:
        "Autonomous AI agents increasingly invoke state-changing tools — reading customer data, mutating accounts, and initiating payments. Relying on system prompts, static API keys, or passive post-hoc monitoring fails under indirect prompt injection, parameter tampering, and replay attacks. Prompt instructions are probabilistic, and observability alone only reports damage after an unauthorized action has already executed.",
      architectureOverview:
        "MANDATE AI is engineered as an npm-workspaces modular monolith (apps/web + 7 focused packages: @mandate/core, @mandate/policy-engine, @mandate/risk-engine, @mandate/audit-engine, @mandate/agent-sdk, @mandate/shared-types, and @mandate/test-fixtures) backed by PostgreSQL and Prisma ORM (19 models across 6 additive migrations). Every tool call from an agent passes through bounded 256 KiB UTF-8 ingress validation (Zod 4.6.7), async scrypt credential authentication, tenant/tool allowlist checks, a pure sub-millisecond JSON DSL policy engine, a transparent 0–100 risk calculator, optional hash-bound human approval, atomic idempotent sandbox execution, and a SHA-256 hash-chained audit ledger anchored by Ed25519 signed checkpoints.",
      architectureDiagram: `AI Agent (@mandate/agent-sdk)
  │
  ▼
Bounded HTTP Ingress (256 KiB UTF-8 stream cap + Zod 4.6.7, 0 direct request.json() bypasses)
  │
  ▼
Agent Auth (async node:crypto scrypt + revocable/rotatable mdt_ag_* credentials)
  │
  ▼
ActionGateway (tenant scope + allowedToolSlugs + dbTool.isEnabled + per-agent rate limit)
  │
  ├──▶ Pure Deterministic Policy Engine (< 1 ms, zero eval/Function)
  │    Precedence: EXPLICIT_DENY > REQUIRE_APPROVAL > EXPLICIT_ALLOW > DEFAULT_DENY
  │
  ├──▶ Deterministic Risk Engine (0–100 weighted score, separated from authorization)
  │
  ▼
Authorization Decision
  ├─ DENY             ──▶ Fail closed (0 tool executions)
  ├─ REQUIRE_APPROVAL ──▶ Pause in PENDING ──▶ Human Approval (bound to canonical SHA-256 payloadHash + active policy set)
  └─ ALLOW            ──▶ Atomic idempotent execution in SandboxToolRegistry (6 synthetic tools)
  │
  ▼
Tamper-Evident Audit Ledger (per-tenant SHA-256 hash chain + Ed25519 signed checkpoints, offline CLI verifiable)
  │
  └─ Optional Advisory Layer: Google Gemini (@google/genai) — human-readable explanations only, never authoritative`,
      verificationTitle: "5-Stage Deterministic Agent Authorization Lifecycle",
      verificationSubtitle:
        "MANDATE AI enforces a strict separation between what an AI model proposes and what the control plane authorizes, executes, and proves.",
      verificationModel: [
        "Stage 1 — Agent Intent: An autonomous agent submits a typed tool request via @mandate/agent-sdk with an idempotencyKey and revocable mdt_ag_* credential.",
        "Stage 2 — Deterministic Policy & Risk Decision: ActionGateway validates tenant scope, tool allowlists, and rate limits, then evaluates immutable published JSON policies (< 1 ms, fail-closed) alongside a 0–100 risk score.",
        "Stage 3 — Hash-Bound Human Approval: Sensitive actions pause in PENDING (0 executions) until an authorized human (OWNER/ADMIN/APPROVER) approves. Approvals cryptographically bind tenant, agent, tool, canonical SHA-256 payloadHash, expiry, and the full active policy set.",
        "Stage 4 — Controlled Idempotent Execution: Only explicitly authorized or single-use consumed approvals (APPROVED → CONSUMED) execute inside the controlled gateway with atomic PostgreSQL idempotency protection.",
        "Stage 5 — Offline-Verifiable Audit Evidence: Every decision, approval, and execution appends to a per-tenant SHA-256 hash chain sealed by Ed25519 checkpoints that any verifier can validate offline via CLI with zero database or private-key access.",
      ],
      keyFeatures: [
        "Revocable Agent Identity & Multi-Tenant RBAC: Organization isolation, server-side RBAC (OWNER, ADMIN, APPROVER, ANALYST, VIEWER), DB-backed revocable v2 human sessions (user_sessions with SHA-256 tokenHash), and rotatable/revocable mdt_ag_* agent credentials hashed with async scrypt.",
        "Deterministic Fail-Closed Policy Engine: Pure JSON DSL evaluator with zero eval()/Function() and strict precedence (EXPLICIT_DENY > REQUIRE_APPROVAL > EXPLICIT_ALLOW > DEFAULT_DENY), immutable versioned policy publishing, and atomic activation.",
        "Payload-Hash & Policy-Drift-Bound Human Approvals: Approvals bind the exact canonical SHA-256 payload digest and full active policy snapshot — even activating an emergency DENY policy immediately invalidates stale approvals.",
        "Atomic Idempotent Execution Gateway: Bounded 256 KiB UTF-8 streaming JSON parser across all 50 /api/v1/* endpoints (0 bypasses), atomic single-use approval consumption, and 6 isolated synthetic sandbox tools.",
        "Offline Ed25519 Audit Verification: Append-only per-tenant SHA-256 hash chain with Ed25519 checkpoint signing, key rotation, JSON evidence export, and standalone offline verification CLI (npm run audit:verify-file).",
        "MANDATE Arena (10 Adversarial Scenarios): Live attack suite executing against the real Action Gateway and PostgreSQL database — verifying 0 unauthorized tool handler invocations across prompt injection, payload tampering, replay, and privilege escalation tests.",
        "Strict AI Authority Boundary: Optional Google Gemini (@google/genai) advisory explanations with secret redaction and delimiter-breakout stripping; degrades cleanly to UNAVAILABLE offline and can never grant, deny, or override permissions.",
        "Buildable TypeScript Agent SDK (@mandate/agent-sdk): Typed MandateClient returning explicit outcomes (EXECUTED | REQUIRES_APPROVAL | DENIED | FAILED) with credential redaction and safe idempotent recovery.",
      ],
      technicalDecisions: [
        {
          title: "Separating Intelligence from Authority",
          explanation:
            "Large language models are probabilistic and susceptible to indirect prompt injection. By isolating authorization inside a pure deterministic TypeScript policy engine (< 1 ms p50 on 6-rule evaluations) and restricting Gemini strictly to optional post-decision explanations, no model output can ever self-authorize an attack.",
        },
        {
          title: "Binding Human Approvals to Canonical Payload Hashes & Policy State",
          explanation:
            "A naive approval ID check allows time-of-check to time-of-use (TOCTOU) parameter tampering or execution after a policy change. MANDATE AI binds each ApprovalRequest to the canonical SHA-256 payloadHash and the full active policy set, transitioning approvals atomically from APPROVED to CONSUMED on execution.",
        },
        {
          title: "Bounded Streaming HTTP Ingress & Async scrypt Hardening",
          explanation:
            "During RC security hardening, all 23 JSON-accepting API routes were audited to use a shared readBoundedUtf8Body() parser enforcing a 256 KiB UTF-8 ceiling with early stream cancellation (0 direct request.json() calls), while credential hashing uses non-blocking crypto.scrypt with constant-time comparison.",
        },
        {
          title: "Modular Monolith Across 8 npm Workspaces",
          explanation:
            "Splitting policy evaluation, risk scoring, cryptographic audit verification, core Prisma services, shared Zod 4 schemas, and the publishable Agent SDK into distinct workspace packages keeps domain boundaries testable in isolation while enabling atomic full-stack verification.",
        },
      ],
      tradeOffs: [
        "Choosing a strict JSON DSL over arbitrary code rules prevents eval() injection and guarantees sub-millisecond evaluation, at the cost of less expressive scripting for complex stateful checks.",
        "Invalidating stale approvals on any active policy change improves safety against policy drift, at the cost of requiring human reviewers to re-approve queued actions after emergency updates.",
        "Single-node in-memory rate limiting keeps local setup dependency-free, at the cost of needing Redis or PostgreSQL backing before multi-instance production deployment.",
      ],
      engineeringChallenges: [
        {
          challenge:
            "Preventing stale human approvals from executing if an organization activates an emergency DENY policy or if an agent mutates payload fields between approval and execution.",
          solution:
            "Computed a canonical SHA-256 payload digest and active policy-set fingerprint at approval creation and re-verified both inside an atomic PostgreSQL transaction during single-use APPROVED → CONSUMED execution.",
        },
        {
          challenge:
            "Ensuring audit evidence remains tamper-evident and independently verifiable without granting auditors database credentials or signing private keys.",
          solution:
            "Engineered a per-tenant SHA-256 hash chain sealed by Ed25519 signed checkpoints with rotatable public keys and a zero-database CLI verifier (packages/audit-engine/src/verify-cli.ts).",
        },
        {
          challenge:
            "Eliminating stateless session replay and unbounded JSON body DoS vectors across 50 versioned API routes before cutting v1.0.0-rc.2.",
          solution:
            "Migrated human auth to DB-backed revocable v2 sessions in user_sessions with Cache-Control: no-store across all /api/v1/auth/* endpoints, added per-IP auth rate limiting (429 + Retry-After), and replaced every direct request.json() call with a bounded 256 KiB stream reader.",
        },
      ],
      testingEvidence: [
        "65/65 Vitest tests across 24 test files (including 8 live PostgreSQL integration suites and offline CLI verification) reported passing locally on v1.0.0-rc.2 (commit f5a2b05).",
        "3/3 Playwright live Chrome E2E tests, 8/8 workspace TypeScript typechecks, ESLint, Prisma validation, and Next.js 15 + @mandate/agent-sdk builds reported passing locally.",
        "10/10 live MANDATE Arena adversarial scenarios passing against the real Action Gateway and PostgreSQL database (0 unauthorized tool handler invocations).",
        "0 direct request.json() bypasses across all 50 /api/v1/* routes; 0 runtime-reachable production advisories in npm audit --omit=dev.",
      ],
      limitations: [
        "Local .mandate-keys/ Ed25519 key storage provides tamper evidence for RC/demo use; production requires KMS/HSM-backed signing and external WORM checkpoint anchoring.",
        "Rate limiters use bounded single-node in-memory counters; multi-instance production requires Redis or PostgreSQL RateLimitStore.",
        "Built-in tools are synthetic in-process fixtures with no real financial transfers or live customer systems.",
        "Not third-party security audited or multi-node load tested; build-time/CLI advisories under postcss and prisma are tracked for post-RC upgrades.",
      ],
      nextSteps: [
        "Implement KMS/HSM AuditKeyProvider and external WORM checkpoint anchoring.",
        "Add Redis/PostgreSQL RateLimitStore for horizontally scaled deployments.",
        "Connect isolated real tool/MCP workers and upgrade to Next.js 16 prior to an external security review.",
      ],
      caseStudySections: [
        {
          title: "Why Prompt-Based Controls Are Insufficient",
          content:
            "System prompts and guardrail instructions operate inside the same probabilistic token stream as untrusted user and tool inputs. Under indirect prompt injection, goal hijacking, or parameter manipulation, an agent can be persuaded to ignore its own instructions — and passive logging only reveals the incident after funds or records have been altered. MANDATE AI treats every agent as an untrusted caller whose proposed actions must pass deterministic, fail-closed policy evaluation before any side effect can occur.",
        },
        {
          title: "Product Surface & Implemented Application Routes",
          content:
            "The Next.js 15 App Router web console (apps/web) implements 10 operational screens backed by 50 versioned /api/v1/* endpoints, covering the full governance workflow:",
          bullets: [
            "Landing & Auth: / (product overview) and /login (DB-backed revocable v2 sessions).",
            "Operations Console: /dashboard (overview, activity feed, and risk summary), /agents (agent lifecycle and revocable/rotatable mdt_ag_* credentials), and /policies (versioned JSON DSL authoring, validation, publishing, and atomic activation).",
            "Governance & Execution: /actions (action history, evaluations, risk assessments, and optional advisory explanations) plus /approvals and /approvals/[approvalId] (hash-bound human review queue).",
            "Proof & Verification: /arena (MANDATE Arena live adversarial benchmark runner) and /audit (SHA-256 chain explorer, Ed25519 checkpoints, key management, and evidence export).",
          ],
        },
      ],
    },
  },
  {
    slug: "vericred",
    name: "VeriCred",
    tagline: "Verified Credentials. Trusted Futures.",
    category: "Blockchain / Web3",
    subCategory: "EdTech & Cryptographic Verification",
    availability: "Live",
    statusQualifier: "Public prototype",
    status: "Public prototype",
    maturity: "Self-directed prototype",
    environment: "Hosted UI on Firebase (vericred.web.app) · Sepolia testnet target",
    repoVisibility: "Public",
    role: "Independent developer",
    pitch: "A self-directed prototype for checking academic credentials against a digital fingerprint.",
    summary:
      "A self-directed credential verification prototype. Its design combines canonical JSON, SHA-256 and smart contracts targeting Ethereum Sepolia.",
    featured: true,
    image: "/images/projects/vericred-banner.jpg",
    logo: "/images/projects/vericred-icon.jpg",
    ogImage: "/og/vericred.png",
    liveUrl: "https://vericred.web.app/",
    githubUrl: "https://github.com/itzsoftwaredevops-sys/VeriCred",
    relatedLinks: [
      {
        label: "Article: Building VeriCred",
        url: "/blog/building-vericred-decentralized-academic-credential-verification",
      },
      {
        label: "Article: RFC 8785 Canonical JSON",
        url: "/blog/deterministic-hashing-rfc-8785-canonical-json-web3",
      },
    ],
    technologies: [
      "Solidity",
      "Ethereum Sepolia",
      "Node.js",
      "NestJS",
      "Next.js",
      "PostgreSQL",
      "Prisma ORM",
      "RFC 8785 Canonical JSON",
      "SHA-256",
      "Hardhat",
    ],
    metrics: [
      { label: "Hosted UI", value: "vericred.web.app" },
      { label: "Hashing Standard", value: "RFC 8785 + SHA-256" },
      { label: "Verification Model", value: "4-Stage Deterministic" },
      { label: "Project Nature", value: "Self-Directed Prototype" },
    ],
    disclaimer:
      "This independent prototype demonstrates a proposed verification workflow. The hosted UI does not establish a live production Sepolia backend deployment or university endorsement from Federal University Dutse, FUTA, UNILAG, or any other academic body.",
    architectureDetails: {
      problemStatement:
        "Academic credential fraud and manual verification backlogs across higher education institutions cause severe delays, security vulnerabilities, and vulnerability to forged physical/PDF certificates. Existing database-only solutions fail because they lack tamper-evident decentralized auditability.",
      architectureOverview:
        "The proposed architecture has two parts: an off-chain relational layer (PostgreSQL + Prisma ORM) for fast querying and institution administration, paired with an on-chain registry targeting Ethereum Sepolia. Raw personal data is kept off-chain; only deterministic SHA-256 digests produced from RFC 8785 canonical JSON are anchored through smart contracts via a backend relayer.",
      keyFeatures: [
        "Cryptographic Credential Issuance: Generates deterministic hashes using canonical JSON to eliminate whitespace/formatting variance.",
        "Public Instant Verification: Zero-login public verification interface allowing anyone with the credential ID or payload to verify integrity.",
        "Deterministic 4-Stage Verification: Separates existence, hash integrity, blockchain proof anchor, and lifecycle status.",
        "Full Lifecycle Management: Supports explicit state transitions: DRAFT → ACTIVE → SUSPENDED → ACTIVE / REVOKED.",
        "Role-Based Access Control (RBAC): Multi-tier permissions for system administrators, institution registrars, and public verifiers.",
        "Relayer Architecture: Protects end users from gas volatility while enforcing authorization checks before submitting on-chain transactions.",
        "Audit Logging: Tracks state transitions and verification queries with event metadata.",
      ],
      technicalDecisions: [
        {
          title: "RFC 8785 Canonical JSON Standard",
          explanation:
            "Standard JSON serialization is non-deterministic due to key ordering and whitespace differences. Implementing RFC 8785 guarantees that the identical data structure always hashes to the exact same SHA-256 digest regardless of environment or client.",
        },
        {
          title: "Hybrid Off-Chain / On-Chain Separation",
          explanation:
            "To respect privacy considerations and avoid high gas fees, private student identifiers remain in an off-chain relational database, while only the root cryptographic hash is intended for publication to Ethereum Sepolia.",
        },
        {
          title: "Explicit State Machine in Smart Contract",
          explanation:
            "Credentials can be revoked or temporarily suspended (e.g., pending administrative audit) with deterministic on-chain status checks, preventing revoked credentials from verifying as active.",
        },
      ],
      tradeOffs: [
        "Using a backend relayer removes wallet friction for university registrars, at the cost of introducing operational trust in the relayer service until multi-sig or institution-owned signing is adopted.",
        "Keeping metadata off-chain preserves privacy, at the cost of requiring institutions to maintain database availability for full document reconstruction.",
      ],
      engineeringChallenges: [
        {
          challenge:
            "Ensuring client-side and server-side hash generation yield identical bytes without relying on environment-specific serialization libraries.",
          solution:
            "Engineered an RFC 8785 compliance module that deterministically sorts object keys recursively before UTF-8 encoding and computing SHA-256.",
        },
        {
          challenge:
            "Preventing race conditions and nonce synchronization failures on the Ethereum backend relayer when issuing batch certificates.",
          solution:
            "Implemented an asynchronous queued relayer worker that manages transaction nonce sequencing and retries gas-price spikes.",
        },
      ],
      verificationModel: [
        "Stage 1: Record Existence — Verifies that the credential identifier exists in the registry.",
        "Stage 2: Cryptographic Integrity — Recomputes canonical hash of candidate data and validates match with recorded digest.",
        "Stage 3: On-Chain Proof Anchor — Verifies presence and timestamp of the transaction receipt on Ethereum Sepolia.",
        "Stage 4: Lifecycle Validity — Confirms state is explicitly ACTIVE and not SUSPENDED or REVOKED.",
      ],
      testingEvidence: [
        "Public frontend hosted at vericred.web.app (verified HTTP 200 on 29 Dec 2026).",
        "Source repository on GitHub (master branch, 73 commits, latest transformation commit e71e54d on 11 Dec 2026) documents automated credential unit tests and crypto-agility updates.",
      ],
      limitations: [
        "Hosted public UI availability does not imply an active mainnet or institutional production backend.",
        "Self-directed academic research prototype; no official partnership or adoption by any university.",
      ],
      nextSteps: [
        "Complete formal institutional key-management design and independent contract audit before any real-world pilot.",
        "Expand verifiable W3C credential interoperability and PDF/QR offline checking.",
      ],
    },
  },
  {
    slug: "rebirth-os",
    name: "REBIRTH OS",
    tagline: "Give Resources Another Life.",
    category: "Full-Stack",
    subCategory: "Circular-Economy Operating Platform (Byzantine Nexus NG)",
    availability: "Live",
    statusQualifier: "Team MVP · Pilot pending",
    status: "Live & Deployed",
    maturity: "v0.9.2 — Public MVP; conditionally ready for controlled pilot",
    environment: "Firebase Spark Hosting (rebirth-os.web.app & /app/)",
    repoVisibility: "Public",
    role: "Core engineer",
    teamCredit: "Byzantine Nexus NG",
    pitch: "A team project with Byzantine Nexus NG to track electronic equipment through recovery and reuse.",
    summary:
      "I worked with Byzantine Nexus NG on a platform for tracking discarded electronics from collection through repair, reuse or recovery.",
    featured: true,
    liveUrl: "https://rebirth-os.web.app/",
    githubUrl: "https://github.com/itzsoftwaredevops-sys/Rebirth-OS",
    image: "/images/projects/rebirth-os-banner.jpg",
    logo: "/images/projects/rebirth-os-icon.jpg",
    ogImage: "/og/rebirth-os.png",
    logoLightBg: false,
    relatedLinks: [
      { label: "Web App (/app/)", url: "https://rebirth-os.web.app/app/", external: true },
      { label: "Team: Byzantine Nexus NG", url: "/projects/byzantine-nexus-ng" },
    ],
    technologies: [
      "React.js",
      "TypeScript",
      "Vite",
      "Tailwind CSS",
      "Firebase Hosting",
      "Firestore Security Rules",
      "SHA-256 Event Chain",
    ],
    metrics: [
      { label: "Live MVP", value: "rebirth-os.web.app" },
      { label: "Release Stage", value: "v0.9.2 (Pilot prep)" },
      { label: "Team", value: "Byzantine Nexus NG" },
      { label: "Primary Focus", value: "SDG 12 · EEE Recovery" },
    ],
    disclaimer:
      "Built collaboratively under Byzantine Nexus NG. Both the public landing route (/) and workspace (/app/) are live as an MVP; physical pilot authorization in Dutse/Jigawa remains pending operator gates (including Java 21+ rules testing, App Check enrollment, and test-listing moderation).",
    architectureDetails: {
      problemStatement:
        "Electrical and electronic equipment (EEE) waste recovery suffers from fragmented manual tracking, opaque material flows, and poor visibility across collection, sorting, repair, and reuse stages.",
      architectureOverview:
        "A modular circular-economy operating platform powered by React, TypeScript, Vite, Tailwind CSS, and Firebase Spark cloud services. Supports Digital Rebirth Passports (REB-COUNTRY-YEAR-UNIQUEID) with QR resolution and SHA-256 event chaining, deterministic rule-based EEE routing, custody logs, ISO 4217 marketplace listings, and 10-role RBAC enforced in Firestore Security Rules.",
      keyFeatures: [
        "Digital Rebirth Passport (DRP): Unique lifecycle IDs, QR code generation, PII-redacted public resolution, and tamper-evident SHA-256 event chaining.",
        "Explainable Resource Assessment: Deterministic rules engine routing EEE to reuse, repair, refurbishment, recycling, or mandatory specialist review for hazardous items.",
        "Verified Recovery Chain of Custody: Append-only logs distinguishing self-recorded, partner-attested, and independently verified events.",
        "Circular Resource Marketplace & Matching: ISO 4217 minor-unit listings, capability/proximity partner matching with hazardous safety gating, enquiry tracking, and dispute reporting.",
        "Enterprise & Impact Controls: Multi-tenant workspaces, 10-role RBAC in Firestore Security Rules, atomic passport visibility, support internal-note isolation, and DSAR controls.",
      ],
      technicalDecisions: [
        {
          title: "Modular SPA Architecture with Firebase Spark Hosting",
          explanation:
            "Combined Vite code-splitting with Firebase global CDN delivery so operational dashboards load quickly on constrained mobile networks while staying within free-tier hosting constraints.",
        },
        {
          title: "Deterministic Assessment Engine (No Paid AI Dependency)",
          explanation:
            "Hazardous electronic equipment routing uses explicit deterministic rules (v1.0.0) that always fail safe into specialist review instead of relying on opaque or paid external AI APIs.",
        },
      ],
      tradeOffs: [
        "Operating on Firebase Spark keeps infrastructure cost at zero for pilot readiness, at the cost of requiring careful Firestore security-rule design and transaction modeling instead of a custom backend API.",
      ],
      engineeringChallenges: [
        {
          challenge:
            "Structuring clear, low-friction workflows for diverse recovery stages while isolating internal support notes and preventing race conditions in passport visibility.",
          solution:
            "Designed atomic Firestore transaction updates for passport visibility, isolated support internal notes, and wrote emulator transaction tests alongside a legacy notes migration tool.",
        },
      ],
      testingEvidence: [
        "Both https://rebirth-os.web.app/ and https://rebirth-os.web.app/app/ verified HTTP 200 on 29 Dec 2026.",
        "Repository latest commit 2feb021 (12 Dec 2026) adds legacy support-notes audit/migration tooling and preflight deployment checks.",
      ],
      limitations: [
        "Physical pilot authorization for Dutse/Jigawa is pending final operator closure (Java 21+ test:rules run, App Check Console enrollment, and moderation of test listings).",
        "Collaborative team product — individual ownership is shared within Byzantine Nexus NG.",
      ],
      nextSteps: [
        "Close remaining pre-pilot operator gates (App Check enrollment, Firestore rules emulator run, and listing moderation).",
        "Begin controlled pilot onboarding with verified regional recovery partners.",
      ],
    },
  },
  {
    slug: "codemind-ai",
    name: "CODEMIND AI",
    tagline: "Understand. Analyze. Visualize. Secure. Modernize.",
    category: "Developer Tools",
    subCategory: "AI Codebase Intelligence & Static Analysis Platform",
    availability: "Local development",
    statusQualifier: "v1.0.0-rc.1 · B.Sc. research",
    status: "Local Development",
    maturity: "v1.0.0-rc.1 (Phases 0–10 verified locally & Linux CI)",
    environment: "Local Docker / localhost (no public hosted domain)",
    repoVisibility: "Public",
    role: "Solo developer (B.Sc. Software Engineering Final Year Research Project)",
    pitch: "A local toolkit for mapping software architecture and spotting risks in a codebase.",
    summary:
      "CODEMIND AI maps relationships in a software repository, draws architecture diagrams and helps developers investigate code quality and maintenance risks.",
    featured: true,
    githubUrl: "https://github.com/itzsoftwaredevops-sys/codemind-ai",
    image: "/images/projects/codemind-ai-banner.jpg",
    architectureImage: "/images/projects/codemind-ai-arch.jpg",
    logo: "/images/projects/codemind-ai-icon.jpg",
    ogImage: "/og/codemind-ai.png",
    logoLightBg: false,
    technologies: [
      "Next.js 15",
      "React 19",
      "TypeScript",
      "FastAPI",
      "PostgreSQL + pgvector",
      "SQLAlchemy",
      "Celery & Redis",
      "Tree-sitter",
      "NetworkX",
      "LangGraph",
      "@xyflow/react",
      "Tailwind CSS",
    ],
    metrics: [
      { label: "Architecture", value: "Modular Monolith + Worker" },
      { label: "Pipeline Stages", value: "6-Stage Analysis Engine" },
      { label: "Release Candidate", value: "v1.0.0-rc.1 (MIT)" },
      { label: "Reporting", value: "JSON, Markdown & PDF" },
    ],
    disclaimer:
      "Runs in local development and Linux container CI with public source code on GitHub; not yet hosted on a public production domain.",
    architectureDetails: {
      problemStatement:
        "Engineering teams onboarding onto large or legacy repositories struggle to map architecture dependencies, spot security vulnerabilities, calculate refactoring blast radius, and query codebases without leaking proprietary source code to external LLMs.",
      architectureOverview:
        "Architected as a Modular Monolith (FastAPI apps/api) + Independent Background Worker (Celery/Redis apps/worker) + Dedicated Frontend (Next.js 15 App Router apps/web) backed by PostgreSQL 16 + pgvector. Ingestion executes through 6 deterministic stages: INGEST → PARSE → SECURITY → API_DB → EMBED → REPORT.",
      keyFeatures: [
        "Hardened Repository Ingestion: Size-capped ZIP extraction with Zip Slip/symlink/bomb checks plus read-only GitHub REST v3 connector.",
        "Deterministic Static Analysis: Python AST and Tree-sitter JS/TS/TSX adapters extracting symbols, cyclomatic complexity, nesting depth, NetworkX dependency graphs, import cycles, and duplicate blocks.",
        "Architecture, API & DB Intelligence: Interactive @xyflow/react Architecture & ER diagrams, OpenAPI 3.1.0 export across FastAPI/Flask/Django/Express/NestJS/Next.js, and SQLAlchemy/Prisma/SQL DDL parsing.",
        "Security & Technical Debt Register: Custom AST security rules, secret redaction before persistence, and controlled Semgrep/OSV-Scanner adapters.",
        "Privacy-First AI Copilot: Workspace-level allow_code_egress guard (default false), Fernet-encrypted API keys, LangGraph retrieval with LOCAL_EXTRACTIVE no-egress mode, and citation validation.",
        "13-Section Reports & Blast-Radius Simulator: Reverse-dependency impact simulation, 4-wave modernization roadmaps, and Web JSON, Markdown, and PDF (fpdf2) assessment exports.",
      ],
      technicalDecisions: [
        {
          title: "Zero-Egress Default for AI Code Analysis",
          explanation:
            "Workspaces default to allow_code_egress=false with a deterministic LOCAL_EXTRACTIVE retrieval mode and prompt-injection context fencing, ensuring code never leaves the host unless explicitly authorized.",
        },
        {
          title: "Declared vs. Heuristic Schema Separation",
          explanation:
            "Database ER extraction explicitly separates declared foreign keys (is_declared=true) from heuristic inferences (is_declared=false) to prevent misleading architectural diagrams.",
        },
      ],
      tradeOffs: [
        "Running real Semgrep, OSV-Scanner, and pgvector indexing provides grounded evidence, at the cost of heavier container memory and setup requirements than a lightweight browser-only analyzer.",
      ],
      engineeringChallenges: [
        {
          challenge:
            "Coordinating multi-language AST parsing, graph coupling metrics, security scanning, and vector indexing without blocking API requests.",
          solution:
            "Isolated domain packages under packages/ and orchestrated a 6-stage Celery/Redis worker pipeline with an inline fallback mode for single-process local development.",
        },
      ],
      testingEvidence: [
        "Local QA baseline (scripts/dev-check.ps1): ruff, strict mypy across 106 Python files, pytest, tsc, next lint, next build, and 3 Playwright E2E workflows reported passing.",
        "Linux Container CI (run 47128551348): verified PostgreSQL 16 + pgvector, Redis 7 + Celery workers, and Docker scans using Semgrep 1.188.0 and OSV-Scanner 2.7.1.",
        "Scale benchmark harness executed on 100, 1,000, and 5,000-file synthetic corpora.",
      ],
      limitations: [
        "Not currently publicly deployed; requires local Docker/PostgreSQL/Redis or cloud container hosting.",
        "Static analysis covers Python, JavaScript, TypeScript, and TSX; other languages are outside current scope.",
      ],
      nextSteps: [
        "Complete cloud container deployment staging (GCS storage & App Hosting prep started in commit ec774bd).",
        "Expand benchmark validation and research evaluation write-up for Final Year Project defense.",
      ],
    },
  },
  {
    slug: "orbit-trust",
    name: "ORBIT TRUST",
    tagline: "Trust Every Agent. Verify Every Action. Settle Every Promise.",
    category: "Blockchain / Web3",
    subCategory: "Programmable Trust for AI Agents · Stellar & Soroban",
    availability: "Deployed",
    statusQualifier: "Public dashboard · Stellar Testnet",
    status: "Live & Deployed",
    maturity: "Release candidate v1.0.0-rc.3 (MIT · Stellar Hacks: Full Orbit 2026)",
    environment: "Public dashboard (orbit-trust.xyz) · Stellar Testnet Protocol 30 only",
    repoVisibility: "Public",
    role: "Solo developer (Stellar Hacks: Full Orbit 2026)",
    pitch: "On-chain identity, spending policies, escrow and cryptographic proofs for AI agents on Stellar Testnet.",
    summary:
      "Programmable trust infrastructure for autonomous AI agents on Stellar and Soroban (Testnet Protocol 30): combining agent identity, delegated spending caps, conditional escrow, native Ed25519/ML-DSA-44/Groth16 proof verification, x402 V2 payments, and explainable reputation.",
    featured: false,
    image: "/images/projects/orbit-trust-banner.jpg",
    ogImage: "/og/orbit-trust.png",
    liveUrl: "https://orbit-trust.xyz/",
    githubUrl: "https://github.com/itzsoftwaredevops-sys/orbit-trust",
    relatedLinks: [
      {
        label: "Wallet-free 7-stage walkthrough",
        url: "https://orbit-trust.xyz/#agent-walkthrough",
        external: true,
      },
      {
        label: "Live on-chain verifier",
        url: "https://orbit-trust.xyz/#live-verifier",
        external: true,
      },
      {
        label: "Developer portal",
        url: "https://orbit-trust.xyz/developers",
        external: true,
      },
      {
        label: "Release v1.0.0-rc.3",
        url: "https://github.com/itzsoftwaredevops-sys/orbit-trust/releases/tag/v1.0.0-rc.3",
        external: true,
      },
      {
        label: "AgentRegistry on Stellar Expert (Testnet)",
        url: "https://stellar.expert/explorer/testnet/contract/CCWUS5VIZKC3RKHPI3COTIWPVA5VVP4T2XIS77LOKEB7VJQ4WFYVFIMP",
        external: true,
      },
    ],
    technologies: [
      "Rust",
      "Soroban (Protocol 30)",
      "Stellar Testnet",
      "Next.js 15",
      "TypeScript",
      "Fastify 5",
      "PostgreSQL",
      "@x402/stellar",
      "Ed25519",
      "ML-DSA-44 (FIPS 204)",
      "Groth16 BN254",
      "Freighter Wallet",
    ],
    metrics: [
      { label: "Network", value: "Stellar Testnet (P30)" },
      { label: "Soroban Contracts", value: "5 Live Contracts" },
      { label: "Public Dashboard", value: "11 Wallet-Free Routes" },
      { label: "Contract Tests", value: "38 Passed + 700 Fuzz" },
    ],
    disclaimer:
      "Operates exclusively on Stellar Testnet (Protocol 30) — not Mainnet. The hosted API (api.orbit-trust.xyz) runs in read-only judge mode backed by a dated Neon PostgreSQL snapshot (2026-12-16); live Testnet RPC checks run separately through /api/verify-chain. Built for Stellar Hacks: Full Orbit 2026; no competition award is claimed.",
    architectureDetails: {
      problemStatement:
        "Autonomous AI agents increasingly purchase data, call paid APIs, and hire specialist agents. Giving an agent an unrestricted private key creates unbounded spending risk, while centralized API keys and mutable databases cannot prove to counterparties that an agent was authorized, funds were escrowed conditionally, or delivery evidence matched its committed hash.",
      architectureOverview:
        "ORBIT TRUST strictly separates on-chain authority from off-chain coordination. Five #![no_std] Soroban Rust contracts on Stellar Testnet (AgentRegistry, PolicyManager, TrustEscrow, ProofVerifier, and ReputationRegistry) enforce identity, spending limits, escrow custody, Protocol 30 cryptographic verification, and immutable reputation facts. Off-chain, a Fastify 5 REST v1 API, PostgreSQL read model, replay-safe 5-contract event indexer, @orbit-trust/sdk, and Next.js 15.5.31 dashboard provide wallet-free exploration, read-only judge snapshots, live RPC verification, and optional client-signed Freighter/Demo Wallet transactions.",
      architectureDiagram: `Autonomous Agents (ResearchBot / DataAgent) · Next.js 15 Dashboard (11 public routes)
  │
  ├──▶ Fastify 5 REST v1 API (Judge Read-Only Mode · Neon PostgreSQL snapshot dated 2026-12-16)
  ├──▶ /api/verify-chain ──▶ Direct Stellar Testnet RPC (Protocol 30 live read verification)
  └──▶ Optional Client-Signed Tx (Freighter / Testnet Demo Wallet)
          │
          ▼
Stellar Testnet — Soroban Protocol 30 (Authoritative Layer)
  ├─ AgentRegistry      (identity, key rotation, suspension, permanent revocation)
  ├─ PolicyManager      (per-tx caps, cumulative quotas, asset/counterparty allowlists)
  ├─ TrustEscrow        (CREATED → FUNDED → IN_PROGRESS → EVIDENCE_SUBMITTED → APPROVED → SETTLED)
  ├─ ProofVerifier      (native Ed25519 · FIPS 204 ML-DSA-44 · Groth16 BN254 pairing check)
  └─ ReputationRegistry (issuer-authorized, source-deduplicated immutable records)
          │
          ▼
Replay-Safe 5-Contract Event Indexer ──▶ PostgreSQL Read Model (47 historical events indexed, 0 duplicates)`,
      verificationTitle: "5 Deployed Soroban Contracts (Stellar Testnet Protocol 30)",
      verificationSubtitle:
        "All five contracts were deployed, initialized, and exercised in the archived 2026-12-16 baseline (1.0 XLM escrow release + 0.5 XLM x402 V2 payment). Public RPC nodes retain roughly ~7 days of history; permanent proofs remain on Stellar Expert and in deployments/testnet/.",
      verificationModel: [
        "AgentRegistry — CCWUS5VIZKC3RKHPI3COTIWPVA5VVP4T2XIS77LOKEB7VJQ4WFYVFIMP (Deploy ledger 6276796)",
        "PolicyManager — CBC2XWMXXM4SGH35NDUAM6DO2NEB6KJPSYWJF3HZVINHHXHWWBSMJYR7 (Deploy ledger 6276809)",
        "TrustEscrow — CDBYNK75COPFPUFRQO4JPE5EQA7TU5Z5VIWXV4BFMVXMGWUKORC6WWZX (Deploy ledger 6276814)",
        "ProofVerifier — CCPZY7LE5X6TZJETXPGXYZC7SYXWXO4BCX4IENQHA2UUI2L6XTGTB2VV (Deploy ledger 6279245)",
        "ReputationRegistry — CBCQL36S2ZRHF5G5W3YHYXSTDBKXRARINNX5NV5IYW22MALDKTSM5ED5 (Deploy ledger 6279973)",
      ],
      keyFeatures: [
        "Agent Identity (AgentRegistry): 32-byte agent IDs, owner verification, key commitments, ownership transfer, rotation, suspension, and irreversible revocation.",
        "Programmable Spending Policies (PolicyManager): On-chain per-transaction caps, cumulative budgets, allowed assets/counterparties, reservations, and expiry/revocation.",
        "Conditional Escrow (TrustEscrow): State-enforced settlement preventing provider self-approval and double settlement.",
        "Native Protocol 30 Cryptography (ProofVerifier): On-chain Ed25519, NIST FIPS 204 ML-DSA-44 (1,312 B pubkey / 2,420 B sig), and Groth16 BN254 pairing checks.",
        "Policy-Gated x402 V2 Payments: Wraps @x402/stellar@2.34.0 for HTTP 402 → policy check → Soroban SEP-41 auth → Testnet settlement → RPC-verified receipt → HTTP 409 replay protection.",
        "Explainable Reputation: Immutable on-chain records paired with non-authoritative basis-point scoring (authoritative: false), sample-size dampening, and Anti-Sybil flags.",
        "Wallet-Free Public Dashboard & Live Verifier: 11 browsable routes plus /api/verify-chain checking live Testnet RPC health, contract state, and bounded recent activity.",
      ],
      technicalDecisions: [
        {
          title: "Two-Layer Authority Separation",
          explanation:
            "Soroban contracts are the sole authority for identity, caps, escrow custody, proof verification, and immutable reputation facts. PostgreSQL is strictly a non-authoritative read model and audit projection.",
        },
        {
          title: "Honest Classification of Rolling RPC Windows vs. Archived History",
          explanation:
            "Because public Soroban RPC nodes prune older ledgers after roughly ~7 days, /api/verify-chain classifies pre-retention transactions as ARCHIVED_OUTSIDE_RPC_WINDOW instead of emitting false failures, while pointing permanent verification to Stellar Expert and committed JSON manifests.",
        },
      ],
      tradeOffs: [
        "Separating the public judge API into a read-only Neon snapshot prevents unauthorized writes without authentication secrets on the server, at the cost of requiring users to sign optional mutations client-side via Freighter or a Testnet Demo Wallet.",
        "Using Render Free keeps judge hosting zero-cost, at the cost of a ~60s cold wake after ~15 minutes of inactivity.",
      ],
      engineeringChallenges: [
        {
          challenge:
            "Respecting exclusive endLedger boundaries when scanning bounded Soroban RPC event windows so ledger-edge transactions are never silently skipped.",
          solution:
            "Updated the live verifier chunking logic to pass chunkEnd + 1 as the exclusive endLedger parameter and added regression tests in phase14-5.test.mjs.",
        },
        {
          challenge:
            "Handling unknown payment settlement outcomes safely without triggering accidental double-charges on retries.",
          solution:
            "Restricted @orbit-trust/sdk automatic retries strictly to idempotent GET requests and surfaced SettlementUnknownError on ambiguous financial mutations.",
        },
      ],
      testingEvidence: [
        "Rust Soroban contracts (cargo test --workspace): 38 passed + 700-case deterministic property fuzzing.",
        "Judge mode & live chain verifier suites: 46 passed (judge-mode.test.mjs: 10, phase14-5.test.mjs: 36).",
        "@orbit-trust/sdk: 4 passed; TypeScript workspace unit tests: 19 passed (2 DB-backed tests skipped without local DB).",
        "GitHub Actions CI green on commit e595818 (run 52302490524); Phase 9 internal security verification verdict B — CONDITIONALLY PASSED.",
        "Public dashboard (orbit-trust.xyz, /developers) and readiness endpoint (api.orbit-trust.xyz/ready) verified HTTP 200 on 29 Dec 2026.",
      ],
      limitations: [
        "Stellar Testnet only — Mainnet is disabled and not approved.",
        "Phase 9 was an internal security verification, not an independent third-party smart-contract or cryptographic audit.",
        "Groth16 BN254 demo uses a deterministic setup seed rather than a multi-party trusted-setup ceremony.",
        "ML-DSA-44 verifies application-level attestations; Stellar network tx signatures remain Ed25519.",
        "MPP adapter reports stellarMethodSupported: false pending a ratified Stellar MPP method specification; @orbit-trust/sdk is not yet published to npm.",
      ],
      nextSteps: [
        "Commission independent third-party smart-contract and cryptographic audits before considering Mainnet.",
        "Replace deterministic Groth16 setup with a multi-party ceremony or transparent proof system, and add multisig contract governance.",
        "Publish @orbit-trust/sdk to npm and complete Next.js 16 / Zod 4 migrations.",
      ],
    },
  },
  {
    slug: "geobal-intelligence",
    name: "GEOBAL INTELLIGENCE",
    tagline: "Intelligence for Every Farm. Security for Every Harvest.",
    category: "Full-Stack",
    subCategory: "Agricultural Intelligence & Food Security",
    availability: "Local development",
    statusQualifier: "Alpha · Research & CI verified",
    status: "Local Development",
    maturity: "0.1.0-alpha.1 (Phases 0–29 · v1.0.0 GA = NO-GO)",
    environment: "Local Docker / 6-job GitHub Actions CI (no public deployment)",
    repoVisibility: "Public",
    role: "Solo architect & developer",
    pitch: "A multi-app agricultural intelligence and food-security platform currently in alpha research and CI assurance.",
    summary:
      "A modular, offline-capable agricultural intelligence platform integrating 4 Next.js 15 applications, a FastAPI + PostGIS backend (18 API domains, 43 tables), 5-locale farmer support, and governed AI/satellite pipelines — strictly pre-release with no trained ML models or pilot approval yet.",
    featured: false,
    image: "/images/projects/geobal-intelligence-banner.jpg",
    ogImage: "/og/geobal-intelligence.png",
    githubUrl: "https://github.com/itzsoftwaredevops-sys/geobal-intelligence",
    technologies: [
      "Next.js 15",
      "TypeScript",
      "Python 3.12",
      "FastAPI",
      "PostgreSQL 16 + PostGIS",
      "Redis 7",
      "SQLAlchemy 2",
      "Alembic",
      "Docker Compose",
      "PWA + IndexedDB",
      "ONNX Runtime",
      "GitHub Actions CI",
    ],
    metrics: [
      { label: "Version", value: "0.1.0-alpha.1 (Pre-release)" },
      { label: "Applications", value: "4 Next.js 15 Apps" },
      { label: "API & Database", value: "18 Domains · 43 Tables" },
      { label: "GA / Pilot Gate", value: "NO-GO · 16/16 Open" },
    ],
    disclaimer:
      "Scientific and readiness disclosure: no ML models have been trained (CropVision defaults explicitly to NOT_TRAINED / MODEL_UNAVAILABLE), no external datasets have been downloaded, SEC-001 hold is active, 16/16 owner blockers remain open, and v1.0.0 GA / controlled pilot are explicitly NO-GO / BLOCKED.",
    architectureDetails: {
      problemStatement:
        "Smallholder farmers, agronomists, and food-security institutions often rely on disconnected tools that break under poor connectivity, hide uncertainty behind black-box predictions, or conflate satellite anomalies with confirmed crop disease.",
      architectureOverview:
        "Structured as a monorepo with 4 Next.js 15 applications (GEOBAL FARMER offline-first PWA, GEOBAL OPERATIONS dashboard, GEOBAL COMMAND institutional console, and GEOBAL RESEARCH ML workspace), 4 shared frontend packages (design-system, localization in en/ha/yo/ig/fr, shared-types, ui), a FastAPI modular monolith (18 API domains, 43 application tables, 8 PostGIS GiST indexes), a standalone CropVision inference microservice, and a 6-job GitHub Actions CI pipeline.",
      keyFeatures: [
        "Offline-First Farmer PWA: Service Worker (sw.js), IndexedDB storage (5 stores), client-side JPEG compression & EXIF stripping, Idempotency-Key sync queue with 409 conflict resolution, and 5-locale offline KB pack.",
        "Strict Scientific Honesty Contracts: Distinguishes observed field data, satellite proxies (NDVI/EVI/NDWI with SCL cloud masking), and heuristic scores — refusing to present unconfirmed anomalies as disease diagnoses.",
        "Security, Privacy & Multi-Tenant Governance: Argon2id auth, rotating refresh tokens, encrypted TOTP MFA, 8-role RBAC, k=10 farm anonymity and 0.5° coarse gridding on institutional exports, and CSV-injection neutralization.",
        "8 Modular Intelligence Engines: CropVision, PlantHealth, AgroClimate (Open-Meteo adapter), GeoAgro (Sentinel-2/WaPOR adapters), PestRisk (heuristic v1.0), CropGrowth, AgroAdvisor (safety-gated hybrid KB), and FoodSecurity.",
        "Supply-Chain & DR Engineering: 4 pinned Python lockfiles, CycloneDX SBOMs, PG16/PostGIS backup/restore tamper drills, and atomic Redis Lua rate limiting.",
      ],
      technicalDecisions: [
        {
          title: "Fail-Closed NOT_TRAINED Inference State",
          explanation:
            "Instead of shipping placeholder or fabricated model predictions, CropVision returns explicit NOT_TRAINED / MODEL_UNAVAILABLE states and requires grouped anti-leakage dataset splits and promotion gates before any model can go live.",
        },
        {
          title: "Separating Provider Adapters with Honest Outages",
          explanation:
            "Weather (Open-Meteo) and satellite (Copernicus/WaPOR) integrations sit behind replaceable adapters that surface explicit 503 PROVIDER_UNAVAILABLE states when offline or unconfigured.",
        },
      ],
      tradeOffs: [
        "Enforcing 16 explicit owner/security gates and full multi-app monorepo governance slows initial launch velocity, at the benefit of preventing unsafe agricultural guidance or premature pilot claims.",
      ],
      engineeringChallenges: [
        {
          challenge:
            "Preventing subtle cross-environment fetch receiver-binding failures and keeping mobile map labels/tables usable across 4 interconnected Next.js apps.",
          solution:
            "Standardized shared GeobalApiClient binding to globalThis.fetch, prevented map label collisions, added mobile Research cards, and verified 12+ headless Chrome CDP acceptance scenarios in CI.",
        },
      ],
      testingEvidence: [
        "Backend suite reported passing: ruff, mypy (71+ files), pytest (78/78), and offline PostgreSQL/PostGIS DDL validation.",
        "Frontend suite reported passing: pnpm typecheck, lint, Vitest (18/18 incl. WCAG contrast & 5-locale parity), 4-app Next.js 15 builds, and 12/12 headless Chrome CDP scenarios in CI Run #66 (dc56cd3).",
        "CPU ML smoke & Torch/ONNX parity check reported (max_abs_diff = 3e-08) without training any real-world dataset.",
      ],
      limitations: [
        "No public deployment URL; alpha pre-release (0.1.0-alpha.1) with no Git tags or GitHub Releases published.",
        "CropVision ML model is NOT_TRAINED; zero real datasets downloaded and no real-world model accuracy claims exist.",
        "v1.0.0 GA = NO-GO; controlled pilot is BLOCKED with 16/16 owner blockers open and SEC-001 active.",
        "Live Open-Meteo, Copernicus Sentinel-2, WaPOR, NARS agronomic calibration, and physical Android PWA install checks remain pending.",
      ],
      nextSteps: [
        "Resolve Phase 30 owner decision package and close open security/readiness blockers.",
        "Acquire licensed datasets and execute NARS-reviewed CropVision training & evaluation before any field pilot.",
      ],
    },
  },
  {
    slug: "stellar-contributions",
    name: "Stellar Open-Source Contributions",
    tagline: "105/105 assigned issues across Waves 9, 10 & 11 (21,800 pts) + upstream PRs.",
    category: "Open Source",
    subCategory: "Stellar Blockchain Tooling & Ecosystem",
    availability: "Open-source contributions",
    statusQualifier: "Drips Waves 9–11 & upstream PRs",
    status: "Open Source Contributions",
    maturity: "Ongoing community contributions",
    environment: "Public upstream GitHub repositories",
    repoVisibility: "Upstream repositories",
    role: "Open-source contributor",
    pitch: "Contract, interface and testing contributions across three Drips Stellar Waves and external repositories.",
    summary:
      "Open-source engineering across Drips Stellar Waves 9, 10, and 11 (105 out of 105 assigned issues resolved; 21,800 all-time points). Separately, public GitHub Search records 131 merged pull requests authored across 33 external ecosystem repositories (checked 29 Dec 2026).",
    featured: false,
    image: "/images/projects/drips-waves.jpg",
    logo: "/images/projects/stellar-wave-logo.png",
    logoLightBg: true,
    relatedLinks: [
      {
        label: "Article: 45 Issues in 7 Days",
        url: "/blog/resolving-45-issues-in-7-days-stellar-ecosystem",
      },
    ],
    technologies: [
      "Rust",
      "Soroban",
      "TypeScript",
      "React",
      "Node.js",
      "GitHub Actions",
      "CI/CD Workflows",
      "Stellar SDK",
    ],
    metrics: [
      { label: "Drips Assigned Issues", value: "105 / 105 (Waves 9–11)" },
      { label: "All-Time Wave Points", value: "21,800 pts" },
      { label: "Upstream Merged PRs", value: "131 PRs · 33 ext. repos" },
      { label: "Work Streams", value: "Full-Stack, Contracts & CI" },
    ],
    repoLinks: [
      { label: "Emmy123222/Stellar-MarketPay-", url: "https://github.com/Emmy123222/Stellar-MarketPay-" },
      { label: "safetrustcr/frontend-SafeTrust", url: "https://github.com/safetrustcr/frontend-SafeTrust/" },
      { label: "gloam-labs/wraith", url: "https://github.com/gloam-labs/wraith/" },
      { label: "safetrustcr/backend-SafeTrust", url: "https://github.com/safetrustcr/backend-SafeTrust" },
      { label: "OFFER-HUB/OFFER-HUB-Frontend", url: "https://github.com/OFFER-HUB/OFFER-HUB-Frontend" },
      { label: "ToluLabs/StellarCred", url: "https://github.com/ToluLabs/StellarCred" },
      { label: "Divinity-Labs/Lens", url: "https://github.com/Divinity-Labs/Lens" },
      { label: "Obiajulu-gif/Prompt-Hash-Stellar", url: "https://github.com/Obiajulu-gif/Prompt-Hash-Stellar" },
      { label: "salazarsebas/Cougr", url: "https://github.com/salazarsebas/Cougr/" },
      { label: "TevaLabs/Xelma-Blockchain", url: "https://github.com/TevaLabs/Xelma-Blockchain/" },
      { label: "Stellopay/stellopay-frontend", url: "https://github.com/Stellopay/stellopay-frontend" },
      { label: "accesslayerorg/accesslayer-contracts", url: "https://github.com/accesslayerorg/accesslayer-contracts" },
      { label: "ssupportme/support-me", url: "https://github.com/ssupportme/support-me" },
      { label: "Neurowealth/NeuroWealth-Smartcontract", url: "https://github.com/Neurowealth/NeuroWealth-Smartcontract" },
      { label: "Heliobond/backend", url: "https://github.com/Heliobond/backend" },
      { label: "DocForum/docforum-escrow", url: "https://github.com/DocForum/docforum-escrow" },
      { label: "naninu123/4evergent", url: "https://github.com/naninu123/4evergent" },
      { label: "Savitura/Savitools", url: "https://github.com/Savitura/Savitools" },
    ],
    disclaimer:
      "Historical Drips Stellar Wave counts (Wave 9: 20/20, Wave 10: 45/45, Wave 11: 40/40) represent assigned sprint issues. Public upstream merged PR counts (131 across 33 external repos, verified via GitHub Search API on 29 Dec 2026) are tracked separately and are not derived from assigned issue counts. Forks alone do not represent authorship.",
    architectureDetails: {
      problemStatement:
        "Ecosystem projects across the Stellar blockchain network faced backlog bottlenecks ranging from UI rendering bugs and state race conditions to missing automated test pipelines and broken CI/CD integration scripts.",
      architectureOverview:
        "Worked across disparate upstream community repositories in parallel. Prioritized rapid root-cause diagnosis, reproducible test cases, minimal scoped diffs, and clean PR documentation satisfying maintainer review standards.",
      keyFeatures: [
        "Three completed 7-day Drips Stellar sprints: Wave 9 (20/20, 3,600 pts, $18), Wave 10 (45/45, 7,650 pts, $28), and Wave 11 (40/40, 10,550 pts, $33).",
        "Separate upstream GitHub evidence: 131 merged pull requests across 33 external repositories including StormSale/StormSale, Fundable-Protocol/stellar_client_os, ToluLabs/StellarCred, Savitura/Savitools, ssupportme/support-me, and DocForum/docforum-escrow.",
        "Full-stack breadth: Fixed frontend hydration bugs, backend REST validation flaws, Soroban contract serialization, and CI/CD workflow regressions.",
      ],
      technicalDecisions: [
        {
          title: "Triage & Reproducibility First",
          explanation:
            "Before editing code, reproduced each reported issue locally with automated tests to verify the defect and avoid regressions.",
        },
        {
          title: "Minimal Scoped Pull Requests",
          explanation:
            "Kept each PR focused strictly on the assigned issue without unrelated cosmetic refactors so maintainers could review and merge cleanly.",
        },
      ],
      tradeOffs: [
        "High sprint throughput across many repositories favors minimal targeted fixes over deep architectural redesigns.",
      ],
      engineeringChallenges: [
        {
          challenge:
            "Navigating disparate code conventions, dependency mismatches, and undocumented architectures across 18+ different repositories in tight 7-day sprint windows.",
          solution:
            "Structured an intake workflow: inspect git log, verify lockfiles, reproduce in isolated branches, and run targeted test suites before submission.",
        },
      ],
      testingEvidence: [
        "Public GitHub Search API (author:itzsoftwaredevops-sys type:pr is:merged) verified 131 merged PRs across 33 external repositories on 29 Dec 2026.",
      ],
      limitations: [
        "Wave reward amounts and assigned-issue totals are historical sprint records; ongoing upstream repository availability depends on third-party maintainers.",
      ],
      nextSteps: [
        "Continue contributing scoped fixes to Soroban contracts, developer tooling, and Stellar ecosystem infrastructure.",
      ],
    },
  },
  {
    slug: "dagpulse-mining-dapp",
    name: "DAGPulse Mining DApp",
    tagline: "BlockDAG Overall Buildathon 5th Place (212.0/300 pts) • $658 Reward Grant.",
    category: "Blockchain / Web3",
    subCategory: "Decentralized Applications & Mining Interfaces",
    availability: "Archived",
    statusQualifier: "Competition build · Wave 3 & Overall",
    status: "Completed Protocol",
    maturity: "Historical buildathon submission (MIT)",
    environment: "Source archive on GitHub (previous Replit demo returns HTTP 404)",
    repoVisibility: "Public",
    role: "Developer (BlockDAG Buildathon)",
    pitch: "A dashboard for tracking mining activity and wallet interactions on BlockDAG.",
    summary:
      "A decentralized application designed for real-time blockchain mining metrics, telemetry tracking, and Web3 wallet interactions. Placed Top 4 in Wave 3 and finished 5th on the BlockDAG Overall Wave Leaderboard (212.0/300 pts, $658 grant).",
    featured: false,
    image: "/images/projects/dagpulse-hero.jpg",
    logo: "/images/projects/dagpulse-logo.jpg",
    logoLightBg: true,
    githubUrl: "https://github.com/itzsoftwaredevops-sys/DAGPulse",
    technologies: ["React", "TypeScript", "Ethers.js / Web3", "Tailwind CSS", "REST APIs", "WebSocket"],
    metrics: [
      { label: "Overall Standing", value: "5th Place (Buildathon)" },
      { label: "Overall Score", value: "212.0 / 300 pts" },
      { label: "Reward Grant", value: "$658" },
      { label: "Wave Highlight", value: "Top 4 (Wave 3)" },
    ],
    disclaimer:
      "Wave 3 placement (Top 4) and Overall Buildathon results (5th, 212.0/300 pts, $658 grant) are tracked separately from historical leaderboard records. The earlier Replit URL returned HTTP 404 on 29 Dec 2026 and is not linked as a live demo.",
    architectureDetails: {
      problemStatement:
        "Decentralized mining interfaces often suffer from high-latency metric updates, poor connection recovery, and confusing hash-rate calculations for end users.",
      architectureOverview:
        "Constructed an event-driven user interface connecting to streaming telemetry endpoints with optimistic UI updates and responsive charting for mining stats.",
      keyFeatures: [
        "Live Hash-rate and Share Monitoring: Real-time calculation and visualization of worker output.",
        "Web3 Wallet Integration: Connect and manage worker payouts.",
        "Responsive Telemetry Dashboard: Designed for dark-mode clarity during continuous metric updates.",
      ],
      technicalDecisions: [
        {
          title: "State Throttling for High-Frequency Events",
          explanation:
            "Applied requestAnimationFrame and throttled state updates to prevent browser layout thrashing during heavy metric streams.",
        },
      ],
      tradeOffs: [
        "Optimizing for rapid competition iteration on Replit sped up delivery, at the cost of long-term hosting durability once the sandbox expired.",
      ],
      engineeringChallenges: [
        {
          challenge: "Handling intermittent connection drops without losing historical telemetry data.",
          solution:
            "Engineered local indexed caching and automatic reconnection backoff to resume telemetry feeds.",
        },
      ],
      limitations: [
        "Historical competition project; the former Replit demo URL currently returns HTTP 404.",
        "Latest commit on main reflects an experimental terminology update from February 2026.",
      ],
      nextSteps: [
        "Retain as archived competition evidence unless redeployed to permanent hosting.",
      ],
    },
  },
  {
    slug: "blockdag-intentx",
    name: "BlockDAG IntentX Protocol",
    tagline: "BlockDAG Overall Buildathon 7th Place (207.0/300 pts) • $515 Reward Grant.",
    category: "Web3 Buildathon",
    subCategory: "Blockchain / Protocol Engineering",
    availability: "Archived",
    statusQualifier: "Competition protocol · Wave 1–2",
    status: "Completed Protocol",
    maturity: "Historical buildathon submission",
    environment: "Source repository on GitHub (IntentXProtocol-Wave2)",
    repoVisibility: "Public",
    role: "Developer (BlockDAG Buildathon)",
    pitch: "A protocol for expressing and settling transactions through user intent.",
    summary:
      "A protocol development project focused on decentralized intent-based systems and protocol architecture on BlockDAG. Recorded 74.0/100 in Wave 1 and finished 7th on the Overall Wave Leaderboard (207.0/300 pts, $515 grant).",
    featured: false,
    image: "/images/projects/intentx-hero.jpg",
    logo: "/images/projects/intentx-logo.jpg",
    logoLightBg: true,
    githubUrl: "https://github.com/itzsoftwaredevops-sys/IntentXProtocol-Wave2",
    technologies: ["Solidity", "Smart Contracts", "Protocol Design", "Intent Architecture", "Web3"],
    metrics: [
      { label: "Overall Standing", value: "7th Place (Buildathon)" },
      { label: "Overall Score", value: "207.0 / 300 pts" },
      { label: "Wave 1 Score", value: "74.0 / 100 pts" },
      { label: "Reward Grant", value: "$515" },
    ],
    disclaimer:
      "Wave 1 score (74.0/100) and Overall Buildathon results (7th place, 207.0/300 pts, $515 grant) are distinct leaderboard records from the BlockDAG Buildathon.",
    architectureDetails: {
      problemStatement:
        "Traditional transaction execution models require users to explicitly specify transaction paths, resulting in higher slippage, MEV exposure, and complex UX compared to declarative intent-based architectures.",
      architectureOverview:
        "Researched and built smart contract mechanisms that allow users to sign declarative intents which can be filled by competing solvers, optimizing execution efficiency.",
      keyFeatures: [
        "Declarative Intent Submission: Users define desired outcomes rather than imperative execution instructions.",
        "Solver Verification Logic: Smart contract guards ensuring solver settlements fulfill user conditions before executing state transitions.",
        "Gas-Efficient Settlement: Minimized on-chain execution footprint.",
      ],
      technicalDecisions: [
        {
          title: "Cryptographic Intent Validation",
          explanation: "Utilized EIP-712 structured data hashing to allow gasless user signatures for intent declarations.",
        },
      ],
      tradeOffs: [
        "Intent-based execution shifts routing complexity to off-chain solvers, improving UX while introducing solver-liveness considerations.",
      ],
      engineeringChallenges: [
        {
          challenge: "Preventing replay attacks and stale intent executions across fluctuating network states.",
          solution: "Implemented deterministic nonce management, cancellation bitmaps, and strict block-deadline checks.",
        },
      ],
      limitations: [
        "Public repository IntentXProtocol-Wave2 preserves the Wave 2 landing/source artifact; no live production protocol is operated.",
      ],
      nextSteps: [
        "Keep archived as buildathon protocol evidence.",
      ],
    },
  },
  {
    slug: "byzantine-nexus-ng",
    name: "Byzantine Nexus NG",
    tagline: "Built for Faults. Designed to Dominate.",
    category: "Blockchain / Web3",
    subCategory: "Collaborative Web3 Development Initiative",
    availability: "Research",
    statusQualifier: "Collaborative Web3 team",
    status: "Active Research",
    maturity: "Ongoing collaborative team initiative",
    environment: "Team research & product builds (e.g., REBIRTH OS)",
    repoVisibility: "No public repository",
    role: "Co-founder & engineer",
    teamCredit: "With Muhammad Mukhtar Balogun",
    pitch: "A collaboration with Muhammad Mukhtar Balogun on fault-tolerant Web3 systems.",
    summary:
      "A collaborative blockchain development initiative founded alongside Muhammad Mukhtar Balogun, focused on resilient Web3 systems, smart contract engineering, and fault-tolerant distributed applications. Distinct from individual team products such as REBIRTH OS.",
    featured: false,
    relatedLinks: [
      { label: "Team product: REBIRTH OS", url: "/projects/rebirth-os" },
    ],
    technologies: ["Solidity", "TypeScript", "EVM Architecture", "Decentralized Systems", "Hardhat"],
    metrics: [
      { label: "Team Initiative", value: "Byzantine Nexus NG" },
      { label: "Core Teammate", value: "Muhammad Mukhtar Balogun" },
      { label: "Focus", value: "Fault-Tolerant Systems" },
    ],
    disclaimer:
      "Byzantine Nexus NG is an ongoing collaborative engineering group. Team initiatives and products (such as REBIRTH OS) are credited jointly and never presented solely as individual work.",
    architectureDetails: {
      problemStatement:
        "Building decentralized infrastructure in emerging Web3 environments requires familiarity with Byzantine fault tolerance, resilient contract patterns, and modular protocols.",
      architectureOverview:
        "Formed to prototype, benchmark, and ship collaborative decentralized and circular-economy applications with explicit security boundaries and distributed system principles.",
      keyFeatures: [
        "Collaborative research into EVM edge cases and reentrancy vectors.",
        "Joint hackathon participation and product engineering (including REBIRTH OS).",
        "Modular smart contract and TypeScript engineering patterns.",
      ],
      technicalDecisions: [
        {
          title: "Explicit Team Attribution & Modular Ownership",
          explanation: "Separating team identity from individual products keeps credit accurate for collaborators and judges.",
        },
      ],
      engineeringChallenges: [
        {
          challenge: "Coordinating multi-author architectures without conflicting invariants or merge drift.",
          solution: "Adopted strict git branching conventions, modular interfaces, and automated CI test gates.",
        },
      ],
      limitations: [
        "No single standalone repository represents the team initiative; specific products live in their own repositories.",
      ],
    },
  },
  {
    slug: "ciphermesh-ominimesh",
    name: "CipherMesh / OminiMesh",
    tagline: "BlockDAG Hackathon 6th Place Overall • Decentralized Mesh Systems.",
    category: "Web3 Hackathon",
    subCategory: "Decentralized Systems",
    availability: "Research",
    statusQualifier: "BlockDAG Hackathon 6th place",
    status: "Completed Protocol",
    maturity: "Historical hackathon research record",
    environment: "No linked public repository verified",
    repoVisibility: "No public repository",
    role: "Research & hackathon contributor",
    pitch: "An experiment in routing messages across a decentralised peer-to-peer network.",
    summary:
      "An engineering research project exploring decentralized mesh topologies, peer-to-peer relaying, and cryptographic data routing. Placed 6th overall on the BlockDAG Hackathon Leaderboard (Hoodies + Merch reward).",
    featured: false,
    technologies: ["Python", "Networking Protocols", "P2P", "Cryptography", "Distributed Systems"],
    metrics: [
      { label: "Hackathon Standing", value: "6th Overall" },
      { label: "BlockDAG Reward", value: "Hoodies + Merch" },
      { label: "Domain", value: "P2P & Mesh Systems" },
    ],
    disclaimer:
      "6th place leaderboard standing and Hoodies + Merch reward are documented from historical BlockDAG Hackathon records. Historical naming (CipherMesh / OminiMesh) is preserved without assuming similarly named external projects are identical.",
    architectureDetails: {
      problemStatement:
        "Centralized communication hubs remain vulnerable to single-point failures, DNS hijacking, and traffic interception.",
      architectureOverview:
        "Proposes a lightweight overlay mesh where nodes communicate over encrypted peer-to-peer transport layers with decentralized routing tables.",
      keyFeatures: [
        "Peer-to-peer packet propagation protocol specification.",
        "Cryptographic node identity generation.",
        "Fault-resilient multi-hop routing heuristics.",
      ],
      technicalDecisions: [
        {
          title: "Zero-Trust Node Design",
          explanation: "Intermediate relayers forward encrypted packets without needing access to plaintext payload contents.",
        },
      ],
      engineeringChallenges: [
        {
          challenge: "Designing routing algorithms that converge quickly in dynamic high-churn network environments.",
          solution: "Explored gossip-based routing heuristics with TTL decay to prune stale routes without packet storms.",
        },
      ],
      limitations: [
        "No public repository or live URL is currently verified for this historical record.",
      ],
    },
  },
  {
    slug: "personal-portfolio",
    name: "Personal Portfolio",
    tagline: "Editorial Next.js 16 static portfolio hosted on Firebase Hosting.",
    category: "Full-Stack",
    subCategory: "Editorial Portfolio & Static Export",
    availability: "Live",
    statusQualifier: "Static Next.js build note",
    status: "Live & Deployed",
    maturity: "Production static site (build note)",
    environment: "Firebase Hosting static export (out/)",
    repoVisibility: "Public",
    role: "Author & engineer",
    pitch: "A static Next.js portfolio built for fast reading, clear attribution and resilient GitHub telemetry.",
    summary:
      "This website itself — built with Next.js 16 App Router static export, TypeScript, Tailwind CSS, self-hosted Geist Sans, combined client filters with server-rendered links, per-source live GitHub telemetry, and original 1200 × 630 Open Graph cards.",
    featured: false,
    githubUrl: "https://github.com/itzsoftwaredevops-sys/personal-portfolio",
    technologies: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Tailwind CSS 4",
      "Geist Sans",
      "Firebase Hosting",
      "Schema.org JSON-LD",
      "Node.js Test Runner",
    ],
    metrics: [
      { label: "Hosting", value: "Firebase (Spark Free)" },
      { label: "Export Mode", value: "Static HTML (out/)" },
      { label: "Typography", value: "Self-Hosted Geist" },
      { label: "Telemetry", value: "Per-Source Live Sync" },
    ],
    disclaimer:
      "Build note for the site you are currently viewing. No recursive live demo link is displayed.",
    architectureDetails: {
      problemStatement:
        "Developer portfolios often bury project evidence behind heavy animations, glassmorphic panels, brittle single-point live widgets, or client-only navigation that hides links from crawlers.",
      architectureOverview:
        "Uses a solid dark editorial design system (#101010 ground, #F4F2EB ink, #FF7147 accent, fine hairline rules) exported cleanly to static HTML in out/ for Firebase Hosting. Interactive filtering receives a minimal card projection while full case studies remain server-rendered and crawlable with JavaScript disabled.",
      keyFeatures: [
        "Resilient Open-Source Telemetry: Per-source status, IntersectionObserver auto-refresh, 15-minute stale revalidation, versioned localStorage cache, and Retry-After / rate-limit backoff.",
        "Zero-Spend Static Architecture: No database, SSR runtime, paid services, or third-party tracking cookies.",
        "Complete Search & Social Metadata: Self-referencing canonicals, linked Person/WebSite/ProfilePage/BlogPosting JSON-LD, original 1200×630 share cards, sitemap.xml, robots.txt, and RSS feed.",
      ],
      technicalDecisions: [
        {
          title: "Static Export on Firebase Hosting Free Tier",
          explanation:
            "Pre-rendering every route to static HTML guarantees predictable fast delivery, zero server operating cost, and reliable access across regions where certain CDN anycast ranges experience timeouts.",
        },
        {
          title: "Lightweight Card Projection for Client Filters",
          explanation:
            "Passing only ProjectCardData to the interactive /projects filter component avoids shipping full case-study bodies in client JavaScript bundles.",
        },
      ],
      tradeOffs: [
        "Static export removes runtime server actions, which is why contact uses an honest email draft + clipboard fallback and GitHub telemetry syncs client-side from a dated build snapshot.",
      ],
      engineeringChallenges: [
        {
          challenge:
            "Preventing a single failing third-party contribution calendar endpoint from blocking fresh GitHub profile and event updates.",
          solution:
            "Split telemetry syncing into independent per-source fetches via Promise.allSettled with separate status, timestamps, and backoff windows, verified with deterministic Node.js tests.",
        },
      ],
      limitations: [
        "GitHub public events may be delayed and cannot report private contributions.",
      ],
    },
  },
];

export const projectCardList: ProjectCardData[] = projects.map((p) => ({
  slug: p.slug,
  name: p.name,
  pitch: p.pitch,
  category: p.category,
  subCategory: p.subCategory,
  availability: p.availability,
  statusQualifier: p.statusQualifier,
  role: p.role,
  image: p.image,
  githubUrl: p.githubUrl,
  liveUrl: p.liveUrl,
  featured: p.featured,
}));
