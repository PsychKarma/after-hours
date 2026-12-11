# Blackout release verification

This repository deliberately keeps application dependencies at zero. Browser tooling runs only in a temporary CI checkout.

## Existing release evidence

The Phase II release at commit 2ac488405ecc2d35ab37b2986a24a4840d1f7373 passed 104 desktop/mobile route smoke checks, including CSP and horizontal-overflow checks, plus isolated service-worker navigation and cached byte-range media checks. A separate live HTTPS verification compared 16 published responses byte for byte against that release.

- Browser evidence: https://github.com/PsychKarma/after-hours/actions/runs/48824921702
- Pages deployment: https://github.com/PsychKarma/after-hours/actions/runs/48825250454
- Live HTTPS evidence: https://github.com/PsychKarma/after-hours/actions/runs/48827779425

## Extended acceptance gates

- tests/browser-smoke.mjs: route rendering and offline cache contract.
- tests/gameplay.mjs: original terminal, draft deletion, Volume 00 endings and cipher, Overload 01 twelve sigils and four endings, District 02 cross-district case and three arcade games, backup restore, offline tools, and rejection of invalid imports. Uses isolated fresh browser contexts and synthetic data only.
- tests/privacy-audit.py: read-only scanning of the four public repositories using a checksum-pinned Gitleaks release, reachable commit identities, suspicious historical paths and selected image/audio/video metadata. Reports counts only; does not publish raw findings or rewrite history.

A passing smoke test is not proof of complete accessibility, browser compatibility, security, asset provenance or successful installation on a physical device. Review failures privately; rotate verified secrets rather than deleting evidence or publishing their values.

The original media, editions and URLs remain untouched.

## Overload 03 acceptance gate

`tests/edition03.mjs` exercises all six documents, the gated verdict, three endings, museum, inert terminal, user-initiated audio, three vignette pages, SHA-256, seven earned receipts, backup/restore/reset, invalid import rejection and storage isolation at a mobile viewport. The extended route smoke test covers all nine new departments and offline navigation. Check CI evidence before claiming verification.

## Overload 03 release evidence (2026-12-11)

Deployed release: `1f699032cd17d80c6e25114c633475c00deb16c0`. The following are recorded results from completed GitHub Actions runs, not guarantees of future behavior.

| Verification | Result | Evidence |
| --- | --- | --- |
| Desktop and mobile route smoke checks | 122/122 | [Browser CI](https://github.com/PsychKarma/after-hours/actions/runs/48833621825) |
| Offline navigation and byte-range media | Passed | [Browser CI](https://github.com/PsychKarma/after-hours/actions/runs/48833621825) |
| Gameplay, imports, storage isolation, all editions | Passed | [Gameplay CI](https://github.com/PsychKarma/after-hours/actions/runs/48833621825) |
| Production HTTPS byte comparisons | 21/21 | [Live verification](https://github.com/PsychKarma/after-hours/actions/runs/48834278641) |
| Pages build and deployment | Passed | [Deployment](https://github.com/PsychKarma/after-hours/actions/runs/48834061221) |
| Public-history privacy gate | Passed | [Privacy CI](https://github.com/PsychKarma/after-hours/actions/runs/48834063196) |
| Offline Toolbox 0.2 unit tests | 13/13 | [Toolbox CI](https://github.com/PsychKarma/offline-toolbox/actions/runs/48831536829) |
| Black Terminal 0.2 unit tests | 11/11 | [Triage CI](https://github.com/PsychKarma/black-terminal/actions/runs/48831523986) |

The verification covers the tested routes, browser and viewports, selected live files and the configured privacy rules. It is not a complete security certification, a guarantee of anonymity, or a physical-device compatibility audit.

## Workstation 003 acceptance gate

The added `tests/workstation.mjs` checks six application routes at 320, 390 and 1440 pixels, focus and skip navigation, CSP, no external runtime HTTP requests, valid and invalid puzzle solutions, restored progress, safe terminal text, session-only notes, explicit note download and independent reset. It includes axe-core 4.10.3 in CI only, with automated WCAG 2.0/2.1 A and AA rules on the six workstation views at 390px. This is not a full WCAG conformance audit. The shared offline smoke test checks 89 cache entries and the bonus exhibit without a network connection. Treat results as pending until CI passes.
