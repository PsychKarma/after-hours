# PSYCHKARMA / UNDERWORLD / OVERLOAD 01

A local-first fictional universe with 18 interconnected sectors, original pixel-inspired animated artwork, four original instrumental tracks, seven masks and seven color themes. Static HTML/CSS/JavaScript; no backend, external dependencies, API keys, accounts or analytics.

## Play

Open `index.html` for the extracted local version. For the installable/offline service worker and browser Web Crypto, serve this directory over HTTPS or localhost, for example `python -m http.server 8000` from this directory. Browser security restrictions may prevent some features in a file URL. Audio is opt-in. Optional spoken dialogue uses an installed local English speech synthesis voice when the browser exposes one. If none is available, the text remains visible and no remote voice is requested. Reduce motion from the header.

## Worlds and progression

Explore all 18 sectors. Choose a mask, reach an ending, investigate the missing signal, solve three cipher locks, finish memory and reaction trials, explore museum exhibits, listen to radio, read the comic, visit the booth, generate a brief and use the Foundry to collect 12 sigils. The final room opens after all 12. Four branching endings can be collected separately. The passport supports local JSON export, import and reset. Creative drafts and progress are stored locally, not encrypted; do not enter secrets or personal information. The completion token is fictional, not a professional credential.

## Audio and artwork

Four original instrumental MP3 loops: Red Eclipse (92 BPM), Dial-up Disco (116 BPM), The Last Machine (72 BPM), Velvet Static (100 BPM). Seven animated district illustrations plus an animated GitHub profile banner. No recordings of existing commercial songs. Speech synthesis is optional and browser-provided; no cloned voices or vocal album is included.

## Earlier release

The previous Underworld Volume 00 is available in `volume00/`. The parent After Hours website and the two existing Python prototype repositories are preserved by the deployer.

## Verification

The Phase II release passed 104 desktop/mobile route checks, cached byte-range media and offline navigation, and 16 exact-byte live HTTPS checks. The extended browser acceptance suite also exercises all four Overload endings, twelve earned sigils, local draft persistence, passport export and restore, and safe terminal input. See [the verification ledger](../TESTING.md) and [the CI evidence](https://github.com/PsychKarma/after-hours/actions). Physical-device PWA installation, full assistive-technology compatibility, and browser-specific voice availability still require manual verification.
