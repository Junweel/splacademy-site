# SPLA Immersive Experience — technical spike

Status: initial technical audit; no executable prototype or deployment yet.
Base: 32e6fa3ded0d423178279dd6fcb1be358e96e1fd (main at audit).
Scope: experimental institutional homepage only; retain existing homepage and app.

## Verified inventory
- `assets/vendor/gsap.min.js`, `ScrollTrigger.min.js`, `lenis.min.js` already exist locally.
- `assets/js/site.js` lines 846–884: optional GSAP/ScrollTrigger/Lenis initialization, fallback, lazy loading and reduced-motion handling. Reuse or isolate; do not initialize duplicate Lenis/tickers.
- `index.html` lines 41–93: entrance v2 posters and responsive video selection.
- `assets/media/entrada-v2-wide.webm` ~3.36 MB; `entrada-v2-720.webm` ~2.23 MB; `cidade-loop.webm` ~6.78 MB (file sizes, not measured transfer times).
- `assets/hero-source/paulista-dusk-desktop-src.jpg`, `paulista-dusk-mobile-src.jpg`; responsive hero AVIF/WebP/JPEG variants in `assets/media/hero/`.
- No Three.js/Globe.GL in the inspected vendor directory. Existing canvas usage does not establish a WebGL globe.
- Existing assets require visual and rights review before reuse in a new narrative.

## POC scope and engineering order
1. Establish baseline: mobile/desktop screenshots, LCP/CLS/INP where measurable, network waterfall, JS errors and video decode behavior. Record browser/device/network profile. Confirm deployment source before previewing.
2. Create an isolated experimental entry point; do not alter root index.html, production pages, shared site.js, or application repositories in the spike.
3. Test the existing Paulista footage/poster as a temporary placeholder for approved Scene 1. Preserve the original logo animation and exact brand assets. Do not treat the current video as the final selected footage.
4. Use a single scroll timeline to synchronize camera/framing, opacity and transition to cloud/orbit. Match motion, lighting and composition; avoid discontinuous edits. Provide native scroll and skip.
5. Add an on-demand WebGL globe using a reviewed, pinned library and licensed geographic assets. Support mouse/touch and keyboard controls; no invented commercial presence. Make São Paulo the initial focus. Provide static/text fallback.
6. Validate reduced motion, no WebGL, no autoplay, resize/orientation, mobile GPU, slow network, bilingual content and CTA accessibility. Avoid repeated RAF loops, dispose renderers, stop offscreen media and limit DPR.
7. Open a draft PR only once the POC has test evidence. Never merge/deploy without separate approval.

## Requested specialist review
- Codex: implement isolated spike, capture actual browser evidence, compare metrics and record dependency licensing.
- Gemini: help establish licensed footage/source, storyboard and seamless transition from Paulista to orbit. Do not purchase assets.
- Claude: independently review architecture, deployment isolation and regression risk.
- ChatGPT: creative and technical acceptance, scope and decision log.

This document records audit evidence and proposed tasks, not completed implementation or measured performance. No third-party assets are included. No production changes.
