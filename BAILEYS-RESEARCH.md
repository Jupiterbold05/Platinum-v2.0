# Baileys connection research for Nexus v85

Research checked 7 December 2026.

## Findings

Nexus v85 uses `@whiskeysockets/baileys` `7.0.0-rc14`. The package registry currently lists Baileys `7.1.1` as the latest published version and links to migration guides for v7 and v7.1. The package page also says versions below 7.0.1 should be upgraded because of multiple security advisories. This makes the Nexus dependency materially behind the current release, but an upgrade should be tested separately rather than silently included in this plugin-disable repair.

A directly relevant open report, Baileys issue #2491, describes sessions becoming “deaf” after 30 minutes or several hours: the WebSocket remains open, keep-alive pings succeed, `connection.update` does not report a close, outbound sending can continue, but `messages.upsert` stops firing. The report's analysis points to message-processing mutex and acknowledgement timing, where a slow or stuck decrypt/key-store/retry path can delay acknowledgements and cause WhatsApp flow control to stop delivering messages. Its stated workaround is a health monitor that forces `ws.close()` after an extended period without inbound messages while the socket still appears open.

Baileys issue #2908, opened 16 November 2026, reports a companion socket that reconnects to `open` and can perform outbound queries, while incoming personal messages never trigger `messages.upsert`. The report uses Baileys `^7.0.0-rc14`, `useMultiFileAuthState`, `keepAliveIntervalMs: 30000`, and multiple isolated sessions. It mentions prior 408, 500 `badSession`, and 428 `restartRequired` disconnects and says no re-pairing-free recovery strategy is known in the report. This is close to Nexus's symptom pattern, but it is an open issue rather than a confirmed root cause for this bot.

Baileys issue #2960, opened 2 December 2026 and marked as a duplicate of #2954, reports a post-reconnect offline catch-up stall on `7.0.0` and `7.0.0-rc14`: the socket reports `open`, sends successfully, but receives only limited `append` upserts and no `notify` events when the offline queue exceeds 100 stanzas. The report says the client requests one offline batch of 100 and may not request subsequent batches, leaving WhatsApp in offline mode until the backlog is drained. The proposed workaround repeatedly sends additional `offline_batch` nodes until the offline marker arrives. This could explain a bot that is connected but appears silent after reconnect, especially if it has an accumulated message backlog.

## Interpretation for Nexus

The reports show that Baileys/WhatsApp protocol behavior remains a plausible independent contributor to “connected but silent” operation. Disabling the four heavy plugins is still useful because those modules add MongoDB initialization, command registration, message listeners, background timers, and world/economy side effects, but it cannot by itself prove or disprove a Baileys transport problem.

Nexus already preserves an intentional 45-minute socket recycle. That mitigation remains appropriate under the current user requirement. The repair should also make it possible to distinguish an ordinary connection close from a connected-but-no-inbound condition by logging and monitoring the last `messages.upsert` time; the current plugin-disable patch does not claim to implement a full Baileys offline-queue fix.

## Sources

1. https://www.npmjs.com/package/@whiskeysockets/baileys — current package page and version/migration notice.
2. https://github.com/WhiskeySockets/Baileys/issues/2491 — deaf sessions: socket open but `messages.upsert` stops.
3. https://github.com/WhiskeySockets/Baileys/issues/2908 — open companion socket with no incoming messages after reconnect/network changes.
4. https://github.com/WhiskeySockets/Baileys/issues/2960 — offline queue over 100 stanzas and post-reconnect `append`/`notify` stall.
5. https://baileys.wiki/concepts/events — Baileys event model reference found during search.
