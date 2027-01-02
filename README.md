# Abdulganiyyu Mustapha Muhammad — Personal Developer Portfolio

> **Brand Identity:** ITZ SOFTWARE DEVOPS  
> **Headline:** Software Engineer | Full-Stack Developer | Blockchain Engineer | Smart Contract Developer  
> **Location:** Nigeria  
> **Canonical Domain:** [`https://abdulganiyyu-dev.web.app`](https://abdulganiyyu-dev.web.app)  
> **Primary Contact:** [agmuhammadmustapha@gmail.com](mailto:agmuhammadmustapha@gmail.com)  

---

## 🚀 Overview

This repository houses the official personal digital headquarters and engineering portfolio of **Abdulganiyyu Mustapha Muhammad** (`Itz Software DevOps`).

Engineered with **Next.js (App Router)**, **React**, **TypeScript**, and **Tailwind CSS**, this platform establishes a strong, credible, and verifiable professional identity across search engines, recruiter pipelines, Web3 ecosystems, and open-source communities.

---

## 🛠️ Technology Stack

- **Framework:** Next.js (App Router, Server Components & Static Prerendering)
- **Language:** TypeScript (Strict typing & explicit interfaces)
- **Styling:** Tailwind CSS and custom styles in `src/app/globals.css`
- **Typography:** Geist Sans (self-hosted) and system monospace
- **Icons:** Lucide React & Handcrafted SVG Brand Icons
- **SEO & Schema:** Schema.org JSON-LD (Person, ProfilePage, WebSite, Breadcrumbs, BlogPosting)
- **Syndication:** RSS 2.0 Feed (`/feed.xml`), XML Sitemap (`/sitemap.xml`), Robots (`/robots.txt`)

---

## 📂 Architecture & Directory Structure

```text
├── public/                 # Static assets, favicons, illustrations
├── src/
│   ├── app/                # Next.js App Router routes
│   │   ├── about/          # Professional biography, academic background, SIWES
│   │   ├── achievements/   # Documented competition milestones & hackathon awards
│   │   ├── blog/           # Technical engineering writing & architectural deep dives
│   │   │   └── [slug]/     # Dynamic article case study pages
│   │   ├── contact/        # Direct channels & client-side mailto inquiry system
│   │   ├── experience/     # Chronological timeline (FUD, CRAI LAB, Stellar, Byzantine)
│   │   ├── privacy/        # Zero-tracking data privacy disclosure
│   │   ├── projects/       # Complete engineering portfolio with category filters
│   │   │   └── [slug]/     # Dynamic technical case study pages
│   │   ├── feed.xml/       # Auto-generated RSS 2.0 feed
│   │   ├── globals.css     # Theme, typography, layout and responsive styles
│   │   ├── layout.tsx      # Root layout with Navbar, Footer, and Schema JSON-LD
│   │   ├── page.tsx        # High-impact engineering home page
│   │   ├── robots.ts       # Dynamic robots.txt generation
│   │   └── sitemap.ts      # Automated XML sitemap generation
│   ├── components/
│   │   ├── layout/         # Responsive Navbar & Footer
│   │   ├── seo/            # Schema.org structured data components (Person, WebSite, etc.)
│   │   └── ui/             # Editorial headings, filters, project cards, contact form, icons
│   └── data/               # Centralized data layer (Zero duplication, easy updates)
│       ├── achievements.ts # Verifiable rankings & metrics
│       ├── blog.ts         # Authentic engineering deep dives & case studies
│       ├── experience.ts   # Chronological educational & industrial training records
│       ├── projects.ts     # Detailed specifications for VeriCred, Stellar, etc.
│       ├── siteConfig.ts   # Official personal identity, social links, SEO defaults
│       └── skills.ts       # Tiered capabilities without arbitrary percentages
```

---

## 🌟 Featured Engineering Projects

1. **[VeriCred](https://vericred.web.app/):** Decentralized academic credential verification network built with RFC 8785 canonical JSON, SHA-256 digests, and Ethereum Sepolia smart contracts.
2. **Stellar Open-Source Contributions:** Drips Stellar Wave 10 milestone: 45 out of 45 assigned issues resolved and merged across 8+ community repositories in 7 days.
3. **DAGPulse Mining DApp:** Top 4 placement in Wave 3 competition for decentralized real-time mining telemetry and Web3 wallet integration.
4. **BlockDAG IntentX Protocol:** Protocol engineering on BlockDAG with a Wave 1 leaderboard score of 74.0/100 (ranked 13th to 14th).
5. **Byzantine Nexus NG:** Collaborative Web3 engineering initiative with Muhammad Mukhtar Balogun (*"Built for Faults. Designed to Dominate."*).
6. **CipherMesh / OminiMesh:** Architectural research on peer-to-peer mesh networks and privacy-preserving routing.

---

## 🔍 Search Engine Optimization (SEO) & Google Search Console

### Structured Data (JSON-LD)
The website embeds valid Schema.org metadata:
- **`Person`**: Establishes identity for *Abdulganiyyu Mustapha Muhammad*, alternate name *Itz Software DevOps*, educational affiliation with *Federal University Dutse*, and verified `sameAs` links to GitHub, X, Telegram, and WhatsApp.
- **`WebSite`** & **`ProfilePage`**: Clarifies the domain as the official digital headquarters.
- **`BreadcrumbList`**: Enhances search result navigation.
- **`BlogPosting`**: Indexes technical articles for Google Search.

### Google Search Console Verification Steps
1. Navigate to [Google Search Console](https://search.google.com/search-console/).
2. Add a new **URL prefix** property with your deployed URL (e.g., `https://abdulganiyyu-dev.web.app` or your custom domain).
3. Verify ownership using the HTML tag or DNS TXT record method.
4. Under **Sitemaps**, submit: `https://abdulganiyyu-dev.web.app/sitemap.xml`.
5. Under **URL Inspection**, enter your homepage and request indexing.

---

## Hosting and design

The static export in `out/` is **raw** and targets the existing Firebase Hosting site. On Windows, `next build` may emit nested RSC payload paths that must be packaged into a separate verified candidate before hosting. **Do not** run `firebase deploy` directly against raw `out/` from the repo root (repo `firebase.json` still points to raw `out/`). See [docs/hosting-packaging.md](docs/hosting-packaging.md) for `npm run release:prepare`, `npm run package:hosting`, `npm run verify:hosting`, and `npm run qa:hosting`. Preserve clean URLs, the ownership verification files in `public/`, and the origin in `src/data/siteConfig.ts`. None of the scripts in this repository deploy.

The homepage displays the first four featured entries in `src/data/projects.ts`. Each project has a short pitch and a separate case study. The three portrait WebP files in `public/portraits/` rotate automatically every five seconds inside a stationary circular frame, with a keyboard-accessible pause/resume control and `prefers-reduced-motion` support. GitHub activity starts from a dated local snapshot and refreshes automatically when visible (plus on manual request).

## 💻 Local Development & Verification

```bash
# Install dependencies
npm ci

# Run development server
npm run dev

# Run lint checks
npm run lint

# Build production bundle
npm run build
```

---

## 📜 License & Provenance

© 2026 Abdulganiyyu Mustapha Muhammad (Itz Software DevOps). All engineering rights reserved.
