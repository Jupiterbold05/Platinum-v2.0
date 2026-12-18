# Nexus anti/moderation behavior audit

## Test method and conclusion

The handlers were exercised with Node’s test runner and mocked Baileys/socket I/O. These are runtime behavior tests of Nexus code paths—not merely command-toggle tests—but they cannot establish that WhatsApp accepts a delete, revoke, kick, call rejection, media download, or admin change in a live group. Those platform actions still require a connected account and suitable group permissions.

The focused anti-runtime suite passes **15/15 tests**. The complete project suite passes **51/51 tests** (`npm test`). The test code is in `test/anti-runtime-behavior.test.js`; pre-existing tests additionally exercise anti-delete toggle configuration and view-once helpers.

## Feature results

| Command / feature | Intended coverage and enforcement | Evidence and status |
|---|---|---|
| `antimessage` | Delete, warn on, or remove a non-exempt sender for recognized message content. | Triggered through `enforceAntiContent` with an actual text fixture; delete call asserted. Generic mode tests cover warn and kick on separate features. Does not prove WhatsApp accepts the action. |
| `antiaudio` | Audio messages. | Matching audio fixture reached enforcement; warn-mode delete + warning asserted. |
| `antivoice` | Push-to-talk audio (`audioMessage.ptt`). | Matching voice-note fixture reached delete enforcement. |
| `antiimage` | Image messages. | Matching image fixture reached delete enforcement; kick mode and missing-bot-admin behavior tested. |
| `antigif` | Video messages marked `gifPlayback`. | Matching GIF fixture reached delete enforcement. |
| `antivideo` | Video messages. | Matching video fixture reached delete enforcement. |
| `antidocument` | Documents. | Matching document fixture reached delete enforcement. |
| `antipoll` | Poll creation messages. | Matching poll fixture reached delete enforcement. |
| `antireaction` | Reaction messages. | Matching reaction fixture reached delete enforcement. |
| `antilocation` | Location/live-location messages. | Matching location fixture reached delete enforcement. |
| `anticontact` | Contact/contact-array messages. | Matching contact fixture reached delete enforcement. |
| `antiforward` | Content with forwarded context/forwarding score. | Forwarded-message fixture reached delete enforcement. |
| `antichannelpost` | Forwarded newsletter/channel context or newsletter invite payload. | Newsletter-context fixture reached delete enforcement. |
| `antigroupstatus` | Group-status/status-mention payloads, including wrapped forms. | Status fixture reached the special revoke/delete path; existing tests also inspect wrapped-status detection and participant-form attempts. Actual WhatsApp revoke acceptance is unverified. |
| `antitagadmin` | A message that mentions a group admin or configured owner. | Fixture mentioning an admin reached delete enforcement. |
| `antilink` | URLs/domain-like strings in text or image/video captions; admins and owners are exempt. Delete/warn/kick modes are implemented. | The registered `messages.upsert` listener was emitted with a URL: warn mode deleted and warned; an admin sender was ignored. Kick mode and real group permissions remain unverified. |
| `antitag` | Mention-all/tag-all: message must mention every group participant; configurable delete or kick. | Runtime handler test and existing test cover the full-group trigger, warning/deletion; new test covers kick. Partial mention is not considered tag-all. |
| `antibot` | Bot-like message IDs (including known prefixes and 32-char uppercase hex) and verified-business badge; group admins/owner are meant to be exempt. Modes include delete/warn/kick. | Runtime test exercised a bot-ID kick and admin/owner exemption. Audit found the real dispatcher omitted configured owner numbers; fixed it to pass `ownerNumber` into the handler. This identifies bots by heuristics, not definitive account type. |
| `antibadword` | Words added to the group’s badword list; enforcement supports warn, reply, delete, kick, and off (`none`). | Runtime test added a word, matched a message, exercised kick, and checked admin exemption. Other actions are not individually behavior-tested in this pass. |
| `antinewsletter` | Newsletter invite/forward metadata, newsletter participant context, or channel links; delete/warn/kick, admins/God exempt. | Direct message handler received forwarded-newsletter metadata and deleted/warned; admin exemption tested. Other detection variants and threshold kick are not separately tested. The command registration stub is empty, but `index.js` invokes the real handler directly. |
| `antigroupmention` | Group-status mention posts; delete/revoke, warn, and kick at the configured warning limit. | Handler was called with a status-mention fixture; revoke/delete attempt and warning asserted. Warning-limit removal and live revoke remain unverified. |
| `antipromote` | Reverse a promotion by demoting the target and demote the actor as punishment; bot/owner protections and cooldowns apply. | `group-participants.update` event was emitted; both API calls asserted. A separate rejection-path test found unconditional success wording when updates threw; fixed announcements to report incomplete enforcement instead. Permission behavior is still only mocked. |
| `antidemote` | Restore a demoted target by promoting them and demote the actor as punishment; bot/owner protections and cooldowns apply. | Event-path test asserts target promotion and actor demotion. Failure-path test confirms it no longer claims re-promotion when updates throw. Permission behavior is still only mocked. |
| `antidelete` / `antideletestatus` | Independently enable group, DM, and status scopes (plus legacy all-scope); on a message-revoke update, retrieve the cached original and forward alert/text/media to configured recipient or bot account. | Command/scope and recipient parsing tests pass. The actual `index.js` `messages.update` recovery/forwarding listener was traced but **not exercised end-to-end** in this pass; recovery, duplicate-revoke handling, real message cache coverage, and media delivery remain unverified. Do not treat the toggle test as proof of working recovery. |
| `antiviewonce` | Owner-controlled group/private scopes; recover view-once text/media from incoming upserts and deliver to owner; reaction-based save path also exists. | Registered upsert listener was tested with mocked image download: enabled group scope delivered media to owner while disabled private scope did not. Earlier helper/reaction tests pass. Real media decryption, all Baileys wrapper variants, and WhatsApp delivery are not established here. |
| `anticall` | Reject call offers in `all` mode or when caller JID begins with configured country code(s); ignore other statuses/callers. | Registered `call` event listener tested: matching offer rejected and messaged; nonmatching country and non-offer ignored. Actual telephony behavior is not tested. |

## Important limits

For anti-content rules, all 15 feature keys were exercised through the enforcement function and tested for trigger-to-delete-call behavior. Exemptions/nonmatches and bot-admin failure were also checked, and warn/kick were tested on representative features. The whole mode matrix and warning-limit escalations were not tested independently for every single feature.

For event handlers, mock tests prove that Nexus invokes the expected socket method with the expected arguments. They do not prove that a live socket, WhatsApp server, group role configuration, or device-specific message representation will accept the operation. Anti-delete’s actual `messages.update` integration remains the clearest unclosed test gap.
