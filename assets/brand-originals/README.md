# ASF Brand Asset Originals Archive

This directory preserves the original, unmodified brand source files imported into the ASF FUTA Digital Platform repository prior to Phase 7B.2-B extraction and staging.

These files are intentionally stored outside `public/` so Vite does not bundle multi-megabyte source artwork into `dist/`.

## Inventory

| Original Filename | Format | File Size (Bytes) | Dimensions / SVG ViewBox | SHA-256 Checksum | Purpose of Source | Derived Public Assets |
|---|---|---|---|---|---|---|
| `Asset 1.png` | PNG (8-bit sRGB RGBA) | `313,826` | `792 x 791` px | `16709e09c34d2b228b429b9323851cfdc66e6ed9de6df4b285583bc0a220a2b7` | White squircle icon containing full circular ASF crest (transparent outer corners) | `public/brand/asf-app-icon-white.png` (`792x792` RGBA), `public/icons/icon-192.png` (`192x192` RGB opaque `#FFFFFF`), `public/icons/icon-512.png` (`512x512` RGB opaque `#FFFFFF`), `public/icons/icon-512-maskable.png` (`512x512` RGB opaque `#FFFFFF` safe-zone compliant), `public/icons/apple-touch-icon.png` (`180x180` RGB opaque `#FFFFFF`) |
| `Asset 2.png` | PNG (8-bit sRGB RGBA) | `254,262` | `792 x 791` px | `9c58c9213bdea13d047e2805fb936ae55febc97cbfc69f94c61b3964f0c6a19a` | Alternate `#AC2D30` crimson squircle icon containing white-disc circular ASF crest | `public/brand/asf-app-icon-crimson.png` (`792x792` RGBA), `public/icons/splash-crimson-512.png` (`512x512` RGB opaque `#AC2D30`) |
| `Asset 3.png` | PNG (8-bit sRGB RGBA) | `248,720` | `468 x 464` px | `a4399e269d5595aee4ede217c5ce0c968a9b8621e9c5bf8a826212f15f5ab401` | Standalone circular ASF emblem on white disc (used for visual verification against extracted crest) | Visual reference only (superseded by higher-resolution `1072x1072` crest extracted from `icon.svg`) |
| `asf-logo2.svg` | Hybrid SVG (crimson `#ac2d30` rect + 2 embedded PNGs) | `2,357,572` | `viewBox="0 0 790.16 790.16"` (embedded `1419x1407` dual-layer PNGs) | `c4fcf1a43f97757b9c26a937067062538b19b80179828929d6d536a09d123909` | Source hybrid artwork for crimson squircle app mark | Preserved for archival reference only |
| `icon.svg` | Hybrid SVG (white `#fff` rect + 1 embedded PNG) | `1,399,798` | `viewBox="0 0 790.16 790.16"` (embedded `1072x1072` RGBA PNG) | `c379bf1cbfd18e576b5731063e4be24c8e8a1079d06a41f35a5df081eda08fac` | Source hybrid artwork containing the clean `1072x1072` `1:1` RGBA circular ASF crest | `public/brand/asf-crest.png` (`1072x1072` RGBA, lossless base64 decode), `public/icons/favicon-32x32.png` (`32x32` RGBA), `public/icons/favicon-16x16.png` (`16x16` RGBA) |
