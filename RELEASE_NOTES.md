# Nexus-v90 release 3.0.2 — unobfuscated

This is the normal readable source release.

It includes the universal `dl`, `download`, and `universal` commands. Direct media/file URLs are supported, HTML webpages are rejected as downloads, and X/Twitter posts use the same working resolver chain as `xdl` before the bundled yt-dlp fallback.

Install dependencies with `npm ci` after extracting the archive. Do not commit `.env`, session data, runtime databases, or `node_modules`.
