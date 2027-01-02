# Windows Hosting Packaging & Verification

On Windows, `next build` with `output: "export"` may emit nested App Router RSC payload directories such as:

```text
projects/mandate-ai/__next.projects/$d$slug/__PAGE__.txt
```

Firebase Hosting serves the flat dotted path requested by browsers:

```text
projects/mandate-ai/__next.projects.$d$slug.__PAGE__.txt
```

The repository scripts below produce a lossless, verified Hosting candidate outside the repository tree without modifying raw `out/`, `firebase.json`, or `.firebaserc`, and without running any deployment command.

> **Important warning:** Running `firebase deploy` directly from the repository root still points `firebase.json` at the raw `out/` directory. **Do not** deploy raw `out/`. Automated deployment gates are out of scope for Phase 13.2 (planned for Phase 13.4).

## Commands (PowerShell)

```powershell
# Full local release preparation (tests -> lint -> typecheck -> clean build -> raw verify -> package -> independent verify)
npm run release:prepare

# Optional explicit destination
npm run release:prepare -- --dest "C:\path\to\new-candidate"

# Package an existing completed raw export into a new isolated candidate
npm run package:hosting -- --input "out" --dest "C:\path\to\new-candidate"

# Verify an explicitly selected candidate (read-only)
npm run verify:hosting -- --candidate "C:\path\to\new-candidate" --expected-digest "<sha256>"

# Verify against local loopback servers (custom preview + Firebase Hosting emulator)
npm run verify:hosting -- --candidate "C:\path\to\new-candidate" --origin "http://127.0.0.1:4182" --origin "http://127.0.0.1:5062"

# Optional local browser QA (requires Chrome or Edge installed)
npm run qa:hosting -- --url "http://127.0.0.1:4182" --out "C:\path\to\new-candidate\hosting\out" --screenshots-dir "C:\path\to\shots" --block-external
```

## Candidate Layout

```text
<candidate-root>/
  hosting/
    out/               # Only the packaged public files (dotted RSC payloads)
    firebase.json      # Copy of reviewed Hosting config
    .firebaserc        # Copy of project mapping
  evidence/            # Strictly outside public/out
    package-manifest.json
    manifest.sha256
    digest.txt
    verify-report.json
    release-prepare-report.json
```

## Digest & Integrity Notes

- The deterministic package digest sorts `[relativePosixPath, lowercaseSha256Hex]` pairs with standard JS string comparison (`a < b ? -1 : a > b ? 1 : 0`) and hashes `JSON.stringify(sortedPairs)` (UTF-8, no BOM or trailing newline).
- **Trust limitation:** An unsigned local `package-manifest.json` catches accidental corruption and drift when paired with an externally recorded digest, but cannot by itself authenticate a maliciously replaced manifest and package.
- **Line endings:** Verification files (`BingSiteAuth.xml`, `google*.html`) are checked for exact raw byte parity from `public/` → raw `out/` → packaged `hosting/out/` → HTTP responses, allowing only in-memory CRLF→LF equivalence against Git blobs. A future scoped LF `.gitattributes` policy can eliminate CRLF checkouts if desired.
- **Artifact lifetime:** Candidates are generated outside the repo (defaulting to `%TEMP%\portfolio-hosting-releases` or `$env:PORTFOLIO_RELEASE_ROOT`) and never overwrite prior runs. Keep only reviewed candidates you intend to inspect or promote; delete old scratch candidates manually when no longer needed.

## Upgrading Next.js in the Future

If a future Next.js release emits flat dotted RSC payloads natively on Windows, `package:hosting` will continue to work unchanged as a no-op lossless copy (`0` renames, identical source and output digests) while keeping all integrity, SEO, and config checks active.

## What Runs Automatically vs. Requires Local Tools

- **Automatic (`npm run release:prepare`):** preflight checks, stale local `.next/` and `out/` cleanup, unit tests (`npm test`), ESLint, `tsc --noEmit`, fresh `next build`, raw export verification, lossless packaging, and independent static verification. No network deployment, push, or credential access is performed.
- **Requires local tools:** `npm run qa:hosting` requires Chrome/Chromium/Edge installed locally. Optional dual-server verification with the Firebase Hosting emulator requires the Firebase CLI installed locally using an isolated demo project config outside the candidate.
