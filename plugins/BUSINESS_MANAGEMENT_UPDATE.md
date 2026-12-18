# Weirdos World — Business Management Update

## What was completed

The uploaded `WeirdosWorld_fixes_2026-09-28.zip` was audited and merged into the canonical source. The update includes:

- AI maintenance managers for sabotage repair, consumable restocking, crop harvesting, livestock feeding, finished drug collection, and aircraft servicing.
- AI growth managers for treasury-funded profitable crop/livestock production, drug production, restaurant menu/pricing, staff hiring, upgrades, airport routes, aircraft, and route assignment.
- Human manager contracts with acceptance, daily pay, firing, resignation, and manager status.
- Business-owned treasury accounts funded only by the owner.
- Airport fleet, routes, bookings, maintenance reserves, aircraft condition, cancellations, and operating P&L.
- Restaurant menus, prices, visits, dining together, ratings, popularity, and restaurant staff.
- Manager collection support against the business owner's document.
- Safe AI budgeting: AI managers cannot spend the owner's personal wallet.
- EFCC enforcement for explicit manager withdrawals from business treasuries.

## Commands

### Business and treasury

- `biz types` — list business types and economics.
- `biz buy <type>` — buy a business in the current city.
- `biz panel` — view owned businesses, staff, status, and projected income.
- `biz upgrade <biz_id>` — upgrade a business.
- `biz value <biz_id>` — AI-style fair-value range and liquidation estimate.
- `biz sell <biz_id> @buyer <price>` — owner creates a two-day sale offer; buyer accepts with `biz sale accept <biz_id>` or declines with `biz sale decline <biz_id>`.
- `biz liquidate <biz_id> confirm` — permanently remove the business and receive the AI-estimated recovery.
- `biz list <biz_id> <price> [min_player_level]` — owner lists a business publicly.
- `biz listings [type]` — browse public listings sorted by price.
- `biz buylisting <biz_id>` — buy a public listing if the buyer meets the minimum level, wallet, and business-slot requirements.
- `biz unlist <biz_id>` — remove an unsold public listing.
- `collect [biz_id]` — settle earnings or losses with a P&L report.
- `dayreport [biz_id]` — view current and closed business periods.
- `fundbiz <biz_id> <amount>` — owner-only deposit into the business treasury.
- `automanager <biz_id> on` — AI maintenance: repairs, restocking, harvesting, feeding, drug-batch collection, and aircraft servicing.
- `automanager <biz_id> growth` — AI maintenance plus treasury-funded production, restaurant tuning, hiring, upgrades, and airport expansion.
- `automanager <biz_id> off` — disable the AI manager.
- `wallet` — existing player command for wallet and bank balance.
- `bizwallet <biz_id>` — show the business treasury and airport maintenance reserve.

AI runs immediately before `collect`; it is not a background process. AI spending is limited to the business treasury. It does not silently charge the owner's personal wallet. Every AI action is recorded in the business treasury ledger, collection history, and the new management audit trail.
Every enabled AI collection is billed at 4% of collection revenue, with a minimum fee of $25,000. The business treasury pays first; any uncovered remainder is deducted from the collection settlement.
When staff quit during evaluation, AI growth attempts to rehire a replacement in the same collection if the treasury can afford the sign-on fee plus 24 hours of salary.

### Human managers

- `manager offer <biz_id> @player <dailyPay>` — offer a management contract using a real WhatsApp mention. Raw account form is also supported: `manager offer <biz_id> <phone_number> <dailyPay>`.
- `manager accept <biz_id>` — accept a pending offer.
- `manager decline <biz_id>` — decline a pending offer.
- `manager status <biz_id>` — view manager, AI manager, treasury, recent treasury entries, Meth Lab production state, latest AI run, and latest AI fee.
- `manager history <biz_id> [page]` — view the durable owner/human-manager/AI-manager action audit. `manager audit` and `manager actions` are aliases.
- `manager fire <biz_id>` — owner removes the active manager.
- `manager quit <biz_id>` — active manager resigns.

An active manager can operate the business using treasury funds, including `collect`, `hire`, `fire`, `restock`, `payfine`, `biz upgrade`, complete airport operations (aircraft, routes, assignment, servicing, reserves, bookings, and cancellations), restaurant staff/menu/pricing, farm planting/harvesting, livestock purchases/feeding, drug production/collection, farm and drug exports, nightclub imports, city supply contracts, and logistics carrier operations. Business income is credited to the owner; the manager receives the agreed daily pay from the business treasury when the business is profitable and funded.

### Farm monitoring

- `crops <biz_id>` shows all currently planted plots, seed type, growing/ready/withered state, time remaining, expected yield, and estimated value.
- `harvest <biz_id>` collects ready plots into the farm's produce inventory.
- `produceinv` summarizes produce and harvest-ready plots across the player's farms.

### Player loans

- `lend @player <amount> [interest%]` creates an offer only. It does not transfer cash or create debt.
- `placcept @lender` transfers the funds and activates the debt only after the borrower consents.
- `pldecline @lender` rejects the offer with no financial effect.
- `myloans` shows pending offers as well as active/defaulted loans.

All business operation handlers now resolve the owner's business document for active managers. Operating expenses use the business treasury; owner wallet debits remain owner-only. Shipment posters and settlement records retain the owner identity even when a manager posts the job.

### EFCC business-fund enforcement

- `bizwithdraw <biz_id> <amount>` — active human manager withdraws business treasury money. This is an explicit audited diversion, not an ordinary stock purchase or business expense.
- `efcc cases [biz_id]` — owner views cases; an accused manager views their liabilities.
- `efcc pursue <case_id>` — owner starts enforcement. Available accused-wallet cash is seized, a 20% penalty is owed, the accused is jailed for 30 minutes, and any unpaid balance remains an EFCC liability.

Every withdrawal creates a case ID, owner-side case record, manager-side liability, business treasury ledger entry, and player financial-history entries.

### Statements and taxes

- `statement [page]` — full financial ledger and totals. Cash in/out covers every logged wallet or bank movement. Earned income excludes internal transfers, deposits, withdrawals, refunds, loans, escrow, and asset movements. Taxes and drains count as cash out when charged.
- `income` — live projected hourly income/drain view; it is not a historical ledger.
- `history` — gameplay action history; use `manager history` for business management actions.
- `toggleeconomy` — canonical creator-only master switch for all taxes and drains at once, including property tax, wealth tax, gear maintenance, faction dues, income tax, VAT, IRS cycles, gambling tax, and related economic drains.
- `toggledrains`, `toggletax`, and `togglewealthdrain` — legacy aliases that now synchronize the same master switch and are not independent controls.
- `econdrains` / `drains` — show the current unified state and projected hourly costs.

Property tax is the hourly charge based on the value and quantity of owned property. Wealth tax is the hourly progressive charge based on wallet plus bank balance. Both are now persisted to the financial statement when they execute, including drain-only logins.

### Crypto accounting

- `buycrypto` is recorded as cash out and increases the weighted average cost basis.
- `sellcrypto` records the full net sale proceeds as cash in, but only realized profit after cost basis and exchange fees increases earned income. This prevents returning principal from being counted as new earnings.
- `sellcrypto <coin> all` sells the entire available holding of that coin, for example `sellcrypto BTC all`.
- `wirecrypto` and `paycrypto` are recorded as non-income crypto transfers. They do not inflate earned-income totals.
- `cryptopnl` shows current holdings, cost basis, unrealized P&L, and projected sale proceeds. `statement` shows the realized sale entries and current crypto portfolio summary.

### Airport

- `airport routes [biz_id]`
- `airport status <biz_id>`
- `airport fleet <biz_id>`
- `airport buyaircraft <biz_id> <model>`
- `airport openroute <biz_id> <route_code>`
- `airport closeroute <biz_id> <route_code>`
- `airport assign <biz_id> <aircraft_id> <route_code>`
- `airport unassign <biz_id> <aircraft_id> <route_code>`
- `airport service <biz_id> <aircraft_id>`
- `airport bookings <biz_id>`
- `airport maintain <biz_id> <amount>`
- `airport cancel <biz_id> <booking_id>`

### Restaurant

- `restaurant list`
- `restaurant status <biz_id>`
- `restaurant menu <biz_id> [street|family|premium|omakase]`
- `restaurant price <biz_id> <0.75-1.80>`
- `restaurant visit <biz_id>`
- `restaurant dine <biz_id> @player`
- `restaurant review <biz_id> <1-5>`
- `restaurant hire <biz_id> @player <chef|server|host|sommelier>`
- `restaurant fire <biz_id> @player <role>`

## Deployment notes

- Set `MONGO_URI` before starting the bot. The business, economy, and core modules now refuse to use embedded database credentials.
- Run the bot with the four JavaScript modules in the archive in the same plugin layout expected by the existing deployment (`torn.js`, `economy.js`, `biz.js`, and `location_war.js`).
- The archive also contains the canonical regression validator. Run it before deployment.
- Existing MongoDB documents do not require a migration for the new optional business fields; missing fields are initialized lazily when the related commands run.


## Aggressive AI and creator controls

- `automanager <biz_id> aggressive` is the explicit proactive mode; `growth` remains a compatibility alias and `on` remains maintenance-only.
- Aggressive AI evaluates on each `collect`, protects an operating reserve, then performs real production, harvesting, feeding, restocking, staffing replacement, upgrades, exports, logistics, airport route/fleet work, and service operations from the business treasury.
- Completed and skipped decisions are recorded with policy, reserve, spend, fee, and reason. AI fees remain mandatory and are charged through the existing business settlement.
- Creator controls now include bounded `setstat`, `setstats`, `settalent`, `setskill`, `deposit`, `withdraw`, `setbalance`, `playeradmin`, `creatorlog`, `clearstatus`, and one-shot audited `force` actions.
- Creator mutations accept replies, mentions, and raw RPG account IDs, and are persisted in each target player’s `creatorAudit` history.
