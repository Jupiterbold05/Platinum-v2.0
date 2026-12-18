# Weirdos World source of truth

The authoritative baseline is Claude's uploaded archive:
`WeirdosWorld_fixes_2026-09-28.zip`

The current files are that Claude baseline with these targeted additions:
- manager collection resolves against the owner's business document;
- AI manager spending is limited to the business treasury;
- manager withdrawals create EFCC cases with recovery and enforcement;
- all remaining manager-operated business commands resolve against the owner's business document;
- farm/livestock operations, exports/imports, drug production, city contracts, and logistics carrier operations use the business treasury for manager expenses;
- business guide and regression checks document those additions.
- public business listings support owner-set prices, minimum player-level requirements, eligible-player purchase, and safe ownership transfer;
- `sellcrypto <coin> all` liquidates a player's entire available holding of the selected coin;
- command reference and in-game help document the complete manager, loan-consent, business-sale, marketplace, liquidation, and crypto workflows.

The superseded pre-Claude canonical backup was removed and must not be used as a future baseline.
- aggressive AI manager mode protects an operating reserve and performs real production, staffing, export, logistics, airport, and upgrade operations at collection;
- creator administration commands use bounded allowlists, mention/reply/raw-ID resolution, and durable creatorAudit records;
