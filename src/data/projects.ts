export interface Project {
  slug: string;
  name: string;
  tagline: string;
  category:
    | "Full-Stack"
    | "Blockchain / Web3"
    | "Smart Contracts"
    | "Open Source"
    | "Developer Tools"
    | "Web3 Buildathon"
    | "Web3 Hackathon";
  subCategory: string;
  status:
    | "Live & Deployed"
    | "Completed Protocol"
    | "Active Research"
    | "Open Source Contributions"
    | "Local Development";
  summary: string;
  featured: boolean;
  image?: string;
  architectureImage?: string;
  logo?: string;
  logoLightBg?: boolean;
  liveUrl?: string;
  githubUrl?: string;
  repoLinks?: { label: string; url: string }[];
  technologies: string[];
  metrics?: { label: string; value: string }[];
  disclaimer?: string;
  architectureDetails: {
    problemStatement: string;
    architectureOverview: string;
    keyFeatures: string[];
    technicalDecisions: { title: string; explanation: string }[];
    engineeringChallenges: { challenge: string; solution: string }[];
    verificationModel?: string[];
  };
}

export const projects: Project[] = [
  {
    slug: "vericred",
    name: "VeriCred",
    tagline: "Verified Credentials. Trusted Futures.",
    category: "Blockchain / Web3",
    subCategory: "EdTech & Cryptographic Verification",
    status: "Live & Deployed",
    summary:
      "A decentralized academic credential verification network that guarantees certificate authenticity through canonical JSON hashing, SHA-256 proofs, and smart contracts deployed on Ethereum Sepolia.",
    featured: true,
    image: "/images/projects/vericred-banner.jpg",
    logo: "/images/projects/vericred-icon.jpg",
    liveUrl: "https://vericred.web.app/",
    technologies: [
      "Solidity",
      "Ethereum Sepolia",
      "Node.js",
      "Express.js",
      "PostgreSQL",
      "Prisma ORM",
      "React.js",
      "RFC 8785 Canonical JSON",
      "SHA-256",
      "Hardhat",
    ],
    metrics: [
      { label: "Deployment Target", value: "Ethereum Sepolia" },
      { label: "Hashing Standard", value: "RFC 8785 + SHA-256" },
      { label: "Verification Model", value: "4-Stage Deterministic" },
      { label: "Project Nature", value: "Self-Directed Engineering" },
    ],
    disclaimer:
      "Note: VeriCred is a self-directed engineering project designed to research and demonstrate decentralized credential integrity. It is not currently an official institutional partnership of Federal University Dutse, FUTA, UNILAG, or any other academic body.",
    architectureDetails: {
      problemStatement:
        "Academic credential fraud and manual verification backlogs across higher education institutions cause severe delays, security vulnerabilities, and vulnerability to forged physical/PDF certificates. Existing database-only solutions fail because they lack tamper-evident decentralized auditability.",
      architectureOverview:
        "VeriCred employs a dual-layer hybrid architecture: an off-chain relational layer (PostgreSQL + Prisma ORM) for fast querying and institution administration, paired with an on-chain immutable registry on Ethereum Sepolia. Raw personal data is never stored on-chain; only deterministic SHA-256 digests produced from RFC 8785 canonical JSON are anchored through smart contracts via a secure backend relayer.",
      keyFeatures: [
        "Cryptographic Credential Issuance: Generates deterministic hashes using canonical JSON to eliminate whitespace/formatting variance.",
        "Public Instant Verification: Zero-login public verification interface allowing anyone with the credential ID or payload to verify integrity.",
        "Deterministic 4-Stage Verification: Separates existence, hash integrity, blockchain proof anchor, and lifecycle status.",
        "Full Lifecycle Management: Supports explicit state transitions: DRAFT → ACTIVE → SUSPENDED → ACTIVE / REVOKED.",
        "Role-Based Access Control (RBAC): Multi-tier permissions for system administrators, institution registrars, and public verifiers.",
        "Secure Relayer Architecture: Protects end users from gas volatility while enforcing strict authorization checks before submitting on-chain transactions.",
        "Comprehensive Audit Logging: Every state transition and verification query is tracked with immutable event metadata.",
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
            "To comply with privacy considerations and avoid exorbitant gas fees, private student identifiers remain in an encrypted relational database, while only the root cryptographic hash is published to Ethereum Sepolia.",
        },
        {
          title: "Explicit State Machine in Smart Contract",
          explanation:
            "Credentials can be revoked or temporarily suspended (e.g., pending administrative audit) with deterministic on-chain status checks, preventing revoked credentials from ever verifying successfully.",
        },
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
            "Implemented an asynchronous queued relayer worker that manages transaction nonce sequencing and automatically retries gas-price spikes.",
        },
      ],
      verificationModel: [
        "Stage 1: Record Existence — Verifies that the credential identifier exists in the registry.",
        "Stage 2: Cryptographic Integrity — Recomputes canonical hash of candidate data and validates match with recorded digest.",
        "Stage 3: On-Chain Proof Anchor — Verifies presence and timestamp of the transaction receipt on Ethereum Sepolia.",
        "Stage 4: Lifecycle Validity — Confirms state is explicitly ACTIVE and not SUSPENDED or REVOKED.",
      ],
    },
  },
  {
    slug: "rebirth-os",
    name: "REBIRTH OS",
    tagline: "Give Resources Another Life.",
    category: "Full-Stack",
    subCategory: "Circular-Economy Operating Platform (Byzantine Nexus NG)",
    status: "Live & Deployed",
    summary:
      "Digital circular-economy operating platform engineered by Byzantine Nexus NG for traceable Electrical and Electronic Equipment (EEE) recovery, lifecycle monitoring, and resource intelligence.",
    featured: true,
    liveUrl: "https://rebirth-os.web.app/app/",
    image: "/images/projects/rebirth-os-banner.jpg",
    logo: "/images/projects/rebirth-os-icon.jpg",
    logoLightBg: false,
    technologies: [
      "React.js",
      "TypeScript",
      "Vite",
      "Tailwind CSS",
      "Firebase",
      "Analytics Charts",
      "Circular Economy",
    ],
    metrics: [
      { label: "Live Platform", value: "rebirth-os.web.app" },
      { label: "Domain", value: "Traceable EEE Recovery" },
      { label: "Initiative", value: "Byzantine Nexus NG" },
      { label: "Status", value: "Live & Deployed" },
    ],
    disclaimer:
      "Built collaboratively under Byzantine Nexus NG as a digital circular-economy operating platform.",
    architectureDetails: {
      problemStatement:
        "Electrical and electronic equipment (EEE) waste recovery suffers from fragmented manual tracking, opaque material flows, and poor visibility across collection, sorting, and reuse stages.",
      architectureOverview:
        "Built as a fast, modular web operating platform powered by React, Vite, Tailwind CSS, Firebase cloud services, and interactive visualization modules to track recoverable resources across their lifecycle.",
      keyFeatures: [
        "Traceable EEE Recovery Workflows: Structured tracking of electronic resources across intake, assessment, and recovery stages.",
        "Real-Time Analytics & Visualization: Interactive dashboards providing visibility into recovery metrics and operational throughput.",
        "Cloud-Backed Persistence: Engineered on Firebase for responsive, low-latency access across desktop and mobile devices.",
      ],
      technicalDecisions: [
        {
          title: "Modular SPA Architecture with Firebase Hosting",
          explanation:
            "Combined Vite code-splitting with Firebase global CDN delivery so operational dashboards load rapidly even on constrained mobile networks.",
        },
      ],
      engineeringChallenges: [
        {
          challenge:
            "Structuring clear, low-friction workflows for diverse resource recovery stages without overwhelming operators.",
          solution:
            "Designed clean role-oriented operational views backed by responsive charting and modular React state.",
        },
      ],
    },
  },
  {
    slug: "codemind-ai",
    name: "CODEMIND AI",
    tagline: "Understand. Analyze. Visualize. Secure. Modernize.",
    category: "Developer Tools",
    subCategory: "AI Codebase Intelligence & Static Analysis Platform",
    status: "Local Development",
    summary:
      "Full-stack codebase intelligence platform combining deterministic static analysis (Tree-sitter, Python AST, NetworkX), interactive architecture & ER diagrams, security/debt scanning, and a privacy-first AI repository copilot.",
    featured: true,
    githubUrl: "https://github.com/itzsoftwaredevops-sys/codemind-ai",
    image: "/images/projects/codemind-ai-banner.jpg",
    architectureImage: "/images/projects/codemind-ai-arch.jpg",
    logo: "/images/projects/codemind-ai-icon.jpg",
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
      { label: "Environment", value: "Localhost (Pre-Deploy)" },
      { label: "Reporting", value: "JSON, Markdown & PDF" },
    ],
    disclaimer:
      "Currently running in local development (localhost) with complete open-source code on GitHub; not yet hosted on a public production domain.",
    architectureDetails: {
      problemStatement:
        "Engineering teams onboarding onto large or legacy repositories struggle to map architecture dependencies, spot security vulnerabilities, calculate refactoring blast radius, and query codebases without leaking proprietary source code to external LLMs.",
      architectureOverview:
        "Architected as a Modular Monolith (FastAPI `apps/api`) + Independent Background Worker (Celery/Redis `apps/worker`) + Dedicated Frontend (Next.js 15 App Router `apps/web`) backed by PostgreSQL 16 + `pgvector`. Ingestion executes through 6 deterministic stages: INGEST → PARSE → SECURITY → API_DB → EMBED → REPORT.",
      keyFeatures: [
        "Hardened Repository Ingestion: Size-capped ZIP extraction with Zip Slip/symlink/bomb checks plus read-only GitHub REST v3 connector.",
        "Deterministic Static Analysis: Python AST and Tree-sitter JS/TS/TSX adapters extracting symbols, cyclomatic complexity, nesting depth, NetworkX dependency graphs, import cycles, and duplicate blocks.",
        "Architecture, API & DB Intelligence: Interactive `@xyflow/react` Architecture & ER diagrams, OpenAPI 3.1.0 export across FastAPI/Flask/Django/Express/NestJS/Next.js, and SQLAlchemy/Prisma/SQL DDL parsing.",
        "Security & Technical Debt Register: Custom AST security rules, secret redaction before persistence, and controlled Semgrep/OSV-Scanner adapters.",
        "Privacy-First AI Copilot: Workspace-level `allow_code_egress` guard (default false), Fernet-encrypted API keys, LangGraph retrieval with `LOCAL_EXTRACTIVE` no-egress mode, and citation validation.",
        "13-Section Reports & Blast-Radius Simulator: Reverse-dependency impact simulation, 4-wave modernization roadmaps, and Web JSON, Markdown, and PDF (`fpdf2`) assessment exports.",
      ],
      technicalDecisions: [
        {
          title: "Zero-Egress Default for AI Code Analysis",
          explanation:
            "Workspaces default to `allow_code_egress=false` with a deterministic `LOCAL_EXTRACTIVE` retrieval mode and prompt-injection context fencing, ensuring code never leaves the host unless explicitly authorized.",
        },
        {
          title: "Declared vs. Heuristic Schema Separation",
          explanation:
            "Database ER extraction explicitly separates declared foreign keys (`is_declared=true`) from heuristic inferences (`is_declared=false`) to prevent misleading architectural diagrams.",
        },
      ],
      engineeringChallenges: [
        {
          challenge:
            "Coordinating multi-language AST parsing, graph coupling metrics, security scanning, and vector indexing without blocking API requests.",
          solution:
            "Isolated domain packages under `packages/` and orchestrated a 6-stage Celery/Redis worker pipeline with an inline fallback mode for single-process local development.",
        },
      ],
    },
  },
  {
    slug: "stellar-contributions",
    name: "Stellar Open-Source Contributions",
    tagline: "105/105 issues resolved across Waves 9, 10 & 11 (21,800 All-Time Points).",
    category: "Open Source",
    subCategory: "Stellar Blockchain Tooling & Ecosystem",
    status: "Open Source Contributions",
    summary:
      "High-velocity open-source engineering across Drips Stellar Waves 9, 10, and 11, resolving 105 out of 105 assigned issues (20/20 in Wave 9, 45/45 in Wave 10, 40/40 in Wave 11) and earning 21,800 all-time points across smart contracts, frontends, backends, and CI/CD.",
    featured: true,
    image: "/images/projects/drips-waves.jpg",
    logo: "/images/projects/stellar-wave-logo.png",
    logoLightBg: true,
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
      { label: "Total Issues Resolved", value: "105 / 105 (100%)" },
      { label: "All-Time Points", value: "21,800 pts" },
      { label: "Waves Completed", value: "Waves 9, 10 & 11" },
      { label: "Work Streams", value: "Full-Stack, Contracts & CI/CD" },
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
      "All pull requests and issue resolutions were completed as assigned open-source contributions across community repositories during Drips Stellar Waves 9, 10, and 11.",
    architectureDetails: {
      problemStatement:
        "Ecosystem projects across the Stellar blockchain network faced critical backlog bottlenecks ranging from UI rendering bugs and state race conditions to missing automated test pipelines and broken CI/CD integration scripts.",
      architectureOverview:
        "Tackled diverse codebases in parallel across 18+ community repositories. Prioritized rapid root-cause diagnosis, reproducible test case generation, minimal scoped fixes, and clean PR documentation satisfying maintainer standards.",
      keyFeatures: [
        "100% resolution rate across three consecutive sprints: 20/20 (Wave 9), 45/45 (Wave 10), and 40/40 (Wave 11) for 105 total issues resolved.",
        "Full-stack breadth: Fixed frontend hydration bugs, backend REST validation flaws, and smart contract interaction serialization.",
        "CI/CD Workflow Hardening: Restored failing GitHub Actions pipelines, dependency cache configuration, and automated test runners.",
        "Cross-team communication: Collaborated transparently with community maintainers following strict contribution guidelines.",
      ],
      technicalDecisions: [
        {
          title: "Triage & Reproducibility First",
          explanation:
            "Before touching code, reproduced each reported issue locally with automated tests to verify the defect and avoid regression.",
        },
        {
          title: "Minimal Scoped Pull Requests",
          explanation:
            "Ensured each PR focused exclusively on the exact issue without unrelated cosmetic refactors, enabling maintainers to review and merge with zero friction.",
        },
      ],
      engineeringChallenges: [
        {
          challenge:
            "Navigating disparate code conventions, dependency mismatches, and undocumented project architectures across 18+ different repositories in tight 7-day sprint windows.",
          solution:
            "Structured an internal intake pipeline: inspecting git log, reviewing package locks, reproducing issues in isolated branches, and running targeted test suites before submission.",
        },
      ],
    },
  },
  {
    slug: "dagpulse-mining-dapp",
    name: "DAGPulse Mining DApp",
    tagline: "BlockDAG Overall Buildathon 5th Place (212.0/300 pts) • $658 Reward Grant.",
    category: "Blockchain / Web3",
    subCategory: "Decentralized Applications & Mining Interfaces",
    status: "Completed Protocol",
    summary:
      "A high-performance decentralized application designed for real-time blockchain mining metrics, telemetry tracking, and Web3 wallet interactions. Finished 5th on the BlockDAG Overall Wave Leaderboard with 212.0/300 pts (including Wave 3 Top 4) and earned a $658 reward grant.",
    featured: true,
    image: "/images/projects/dagpulse-hero.jpg",
    logo: "/images/projects/dagpulse-logo.jpg",
    logoLightBg: true,
    technologies: ["React", "TypeScript", "Ethers.js / Web3", "Tailwind CSS", "REST APIs", "WebSocket"],
    metrics: [
      { label: "Overall Standing", value: "5th Place (Buildathon)" },
      { label: "Overall Score", value: "212.0 / 300 pts" },
      { label: "Reward Grant", value: "$658" },
      { label: "Wave Highlight", value: "Top 4 (Wave 3)" },
    ],
    disclaimer:
      "Rankings, scores (212.0/300 pts), and $658 reward grant are documented from official BlockDAG Overall Buildathon Leaderboard results.",
    architectureDetails: {
      problemStatement:
        "Decentralized mining interfaces often suffer from high-latency metric updates, poor connection recovery, and confusing hash-rate calculations for end users.",
      architectureOverview:
        "Constructed an event-driven user interface connecting to streaming telemetry endpoints with optimistic UI updates and responsive charting for mining stats.",
      keyFeatures: [
        "Live Hash-rate and Share Monitoring: Real-time calculation and visualization of worker output.",
        "Seamless Web3 Wallet Integration: Connect and manage worker payouts securely.",
        "Responsive Telemetry Dashboard: Engineered with dark-mode optimized components and zero UI lag.",
      ],
      technicalDecisions: [
        {
          title: "State Throttling for High-Frequency Events",
          explanation:
            "Applied requestAnimationFrame and throttled state updates to prevent browser layout thrashing during heavy metric streams.",
        },
      ],
      engineeringChallenges: [
        {
          challenge: "Handling intermittent connection drops without losing historical telemetry data.",
          solution:
            "Engineered local indexed caching and automatic reconnection backoff to seamlessly resume telemetry feeds.",
        },
      ],
    },
  },
  {
    slug: "blockdag-intentx",
    name: "BlockDAG IntentX Protocol",
    tagline: "BlockDAG Overall Buildathon 7th Place (207.0/300 pts) • $515 Reward Grant.",
    category: "Web3 Buildathon",
    subCategory: "Blockchain / Protocol Engineering",
    status: "Completed Protocol",
    summary:
      "A protocol development project focused on decentralized intent-based systems and protocol architecture on BlockDAG. Finished 7th on the Overall Wave Leaderboard with 207.0/300 pts (including 74.0/100 in Wave 1) and earned a $515 reward grant.",
    featured: true,
    image: "/images/projects/intentx-hero.jpg",
    logo: "/images/projects/intentx-logo.jpg",
    logoLightBg: true,
    technologies: ["Solidity", "Smart Contracts", "Protocol Design", "Intent Architecture", "Web3"],
    metrics: [
      { label: "Overall Standing", value: "7th Place (Buildathon)" },
      { label: "Overall Score", value: "207.0 / 300 pts" },
      { label: "Reward Grant", value: "$515" },
      { label: "Architecture Type", value: "Intent-Based Protocol" },
    ],
    disclaimer:
      "Overall Buildathon score (207.0/300 pts), 7th place standing, and $515 reward grant are documented from official BlockDAG Buildathon Leaderboard results.",
    architectureDetails: {
      problemStatement:
        "Traditional transaction execution models require users to explicitly specify transaction paths, resulting in higher slippage, MEV exploitation, and poor UX compared to declarative intent-based architectures.",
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
      engineeringChallenges: [
        {
          challenge: "Preventing replay attacks and stale intent executions across fluctuating network states.",
          solution: "Implemented deterministic nonce management, cancellation bitmaps, and strict block-deadline checks.",
        },
      ],
    },
  },
  {
    slug: "byzantine-nexus-ng",
    name: "Byzantine Nexus NG",
    tagline: "Built for Faults. Designed to Dominate.",
    category: "Blockchain / Web3",
    subCategory: "Collaborative Web3 Development Initiative",
    status: "Active Research",
    summary:
      "A collaborative blockchain development initiative founded alongside Muhammad Mukhtar Balogun, focused on resilient Web3 systems, smart contract engineering, and fault-tolerant distributed applications.",
    featured: false,
    technologies: ["Solidity", "TypeScript", "EVM Architecture", "Decentralized Systems", "Hardhat"],
    metrics: [
      { label: "Team Initiative", value: "Byzantine Nexus NG" },
      { label: "Core Teammate", value: "Muhammad Mukhtar Balogun" },
      { label: "Focus", value: "Fault-Tolerant Web3 Systems" },
    ],
    disclaimer:
      "Byzantine Nexus NG is an ongoing collaborative engineering group. Contributions are shared between founders and presented transparently.",
    architectureDetails: {
      problemStatement:
        "Building decentralized infrastructure in emerging Web3 environments requires deep familiarity with Byzantine fault tolerance, resilient contract patterns, and modular protocols.",
      architectureOverview:
        "Formed to prototype, benchmark, and deploy decentralized applications with rigorous security standards and distributed system principles.",
      keyFeatures: [
        "Collaborative research into EVM edge cases and reentrancy vectors.",
        "Joint hackathon participation and protocol prototyping.",
        "Modular smart contract library development.",
      ],
      technicalDecisions: [
        {
          title: "Strict Test-Driven Contract Development",
          explanation: "All collaborative contracts require 100% branch test coverage before testnet deployment.",
        },
      ],
      engineeringChallenges: [
        {
          challenge: "Coordinating multi-author smart contract architectures with zero merge conflicts or conflicting invariants.",
          solution: "Adopted strict git branching conventions, modular contract interfaces, and automated CI test gates.",
        },
      ],
    },
  },
  {
    slug: "ciphermesh-ominimesh",
    name: "CipherMesh / OminiMesh",
    tagline: "BlockDAG Hackathon 6th Place Overall • Decentralized Mesh Systems.",
    category: "Web3 Hackathon",
    subCategory: "Decentralized Systems",
    status: "Completed Protocol",
    summary:
      "An engineering project focused on decentralized mesh topologies, peer-to-peer relaying, and cryptographic data routing for censorship-resistant communication pipelines. Placed 6th overall on the BlockDAG Hackathon Leaderboard, earning BlockDAG Hoodies + Merch.",
    featured: false,
    technologies: ["Python", "Networking Protocols", "P2P", "Cryptography", "Distributed Systems"],
    metrics: [
      { label: "Hackathon Standing", value: "6th Overall" },
      { label: "BlockDAG Reward", value: "Hoodies + Merch" },
      { label: "Domain", value: "P2P & Mesh Systems" },
    ],
    disclaimer:
      "6th place leaderboard standing and Hoodies + Merch reward are documented from official BlockDAG Hackathon results.",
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
          explanation: "Every packet is end-to-end encrypted; intermediate relayers cannot inspect payload contents.",
        },
      ],
      engineeringChallenges: [
        {
          challenge: "Designing routing algorithms that converge quickly in dynamic high-churn network environments.",
          solution: "Simulated gossip-based routing heuristics with TTL decay to prune stale routes without packet storms.",
        },
      ],
    },
  },
];
