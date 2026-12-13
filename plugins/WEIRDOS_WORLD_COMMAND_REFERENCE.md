# Weirdos World — Complete Command Reference

> Generated from the command registrations in `torn.js`, `economy.js`, `biz.js`, and `location_war.js`. Commands may still enforce owner, manager, governor, creator, location, cooldown, or resource requirements.

## Quick start

1. `joinrpg` — create or activate your RPG account.
2. `help` or `guide` — in-game help.
3. `biz types` — inspect businesses.
4. `biz buy <type>` — buy a business.
5. `fundbiz <biz_id> <amount>` — seed the business treasury.
6. `automanager <biz_id> aggressive` — let the AI actively operate and grow the business during collection (growth remains an alias).
7. `collect <biz_id>` — run the business cycle and settle P&L.
8. `wallet` — show the player's wallet and bank balance. `bizwallet <biz_id>` — show a business treasury.

### Creator financial controls

Creator-only target-player controls accept any of these target forms: reply to the
target's message, mention the target, or enter the raw account number (for example
`23412345678`). Examples: `wallet 23412345678`, `bank deposit 23412345678 1000`,
`bank withdraw 23412345678 1000`, `wire 23412345678 2348084644182 1000`, or reply
to a player's message with `bank deposit 1000`. Normal players continue to affect
only their own account.

## Reading the business systems

- **Business ID:** Every business has an ID such as `biz_1790851799078`. Copy the ID from `biz panel` and use it in business commands.
- **Farm crops:** Planting starts a timed crop plot. Run `crops <biz_id>` to see what is planted, whether each plot is growing/ready/withered, how long remains, expected yield, and estimated sale value. Run `harvest <biz_id>` only when a plot is ready.
- **Business treasury:** `bizwallet <biz_id>` shows money available for operating expenses. `fundbiz` is owner-only; human and AI managers cannot fund the treasury from their personal wallets.
- **AI manager:** AI is not a continuous background worker. `automanager ...` configures it, and `collect <biz_id>` is the event that runs decisions. Aggressive mode protects an operating reserve, then performs real maintenance, harvest/feed, production, restocking, staffing, upgrades, exports, logistics, and airport actions from the business treasury. Each completed or skipped action, purchase, hire, upgrade, route, harvest, shipment, reserve, and fee is recorded.
- **Human manager:** An owner sends an offer, the invited player accepts it, and only then can they operate the business. Use a real WhatsApp mention or a raw RPG phone/account number in the offer command.
- **Public sale versus direct sale:** `biz sell` targets one named buyer; `biz list` publishes the business to all eligible players. Both require a buyer-side acceptance or purchase action.
- **Liquidation:** `biz liquidate ... confirm` permanently removes the business. The AI recovery estimate is a guide, not a resale guarantee.

## Statements and unified drains

- `statement [page]` shows wallet/bank movement history, lifetime cash in/out, earned income, passive income, business snapshots, business treasury, active shipments, investments, and recent management activity. **Cash in/out is broader than earned income**: deposits, withdrawals, transfers, refunds, loans, escrow, and asset movements are cash flow but not earned income. Property tax, wealth tax, gear maintenance, faction dues, hospital discharge fees, VAT, and other recorded drains appear as cash out when they execute.
- `manager history <biz_id> [page]` is the detailed action audit for the business. It separates `AI manager`, `human manager`, `owner`, and system actions.
- AI aggressive mode replaces staff who quit when the business treasury can afford the sign-on fee plus 24 hours of salary; the replacement is recorded in collection output and manager history.
- `income` is a live projected hourly view; it is not a historical statement.
- `history` is the player gameplay-action log; it is not the financial ledger.
- `toggleeconomy` is the canonical creator-only master switch. Turning it off suspends property tax, wealth tax, gear maintenance, faction dues, income tax, VAT, IRS cycles, gambling tax, and related economic drains together.
- `toggledrains`, `toggletax`, and `togglewealthdrain` are legacy aliases that now mirror the same master state; none is independent.
- `econdrains` shows the current master state and projected hourly costs. `drains` shows the hourly player drain breakdown.
- Crypto purchases are cash out and crypto sale proceeds are cash in, but only **realized profit after the weighted cost basis and exchange fee** counts as earned income. Crypto transfers/payments are cash-flow annotations, not earned income. Use `cryptopnl` for unrealized P&L and `statement` for realized sale history.
- `sellcrypto <coin> all` sells the entire available holding of that coin. Example: `sellcrypto BTC all`.

## Creator administration playbook

Creator commands are restricted to the two configured creator accounts. They accept a reply, a real WhatsApp mention, or a raw RPG account number. Every mutation records creator ID, target, command, before/after values, and timestamp in `creatorAudit`; no arbitrary MongoDB field paths are accepted.

- `setstat @player <str|def|dex|spd> <amount>` — set one bounded combat stat.
- `setstats @player <str> <def> <dex> <spd>` — set all four combat stats together.
- `settalent @player <talent_id> <level 0-10> [xp]` — set or remove a catalog talent.
- `setskill @player <hunting|fishing> <amount>` — set a supported progression skill.
- `deposit @player <amount> [wallet|bank]` — credit funds; `withdraw` debits only available funds. `setbalance` is an explicit testing/admin override.
- `playeradmin @player` — inspect balances, level, stats, skills, status, talents, and audit count.
- `creatorlog [@player]` — view recent creator changes.
- `clearstatus @player` — clear custody and audit status.
- `force @player <allowlisted action> ...` — one-shot audited creator control for the same safe actions; it does not create persistent impersonation.

## AI manager playbook

### Enable and operate
- `automanager <biz_id> on` — maintenance mode.
- `automanager <biz_id> aggressive` — maintenance plus active production, farm expansion, drug production, restaurant tuning, staffing replacement, upgrades, airport expansion, exports, and logistics. `growth` is a compatibility alias.
- `automanager <biz_id> off` — disable automation.
- The AI runs before `collect`; it does not run continuously in the background.
- AI actions use only the business treasury and are written to the treasury ledger and collection history.
- Every enabled AI collection charges 4% of collection revenue, with a minimum fee of $25,000. The business treasury pays first; any remainder is deducted from the collection settlement and shown in management history.
- AI maintenance includes sabotage repair, consumable restocking, crop harvesting, livestock feeding, finished drug collection, weak-aircraft servicing, and necessary operating preparation.
- Aggressive mode additionally plants profitable crops, buys profitable livestock within capacity, starts the highest-value affordable drug cycle, tunes restaurant menu/pricing, replaces departed staff, upgrades businesses, expands airport routes/fleet, and protects a short-term operating reserve before growth spending.
- Aggressive mode also posts stocked farm and Meth Lab exports to the best available destination. An AI-managed logistics fleet can accept compatible open jobs, schedule pickup/transit, deliver when due, and credit logistics earnings to the business treasury using existing shipment settlement rules.
- Use `manager status <biz_id>`, `biz panel`, `dayreport <biz_id>`, and `collect <biz_id>` to inspect results. For Meth Labs, `manager status` also shows whether production is idle, active, or ready to collect, plus the last AI run and fee.

### Owner and human-manager workflow
- Owner: `fundbiz <biz_id> <amount>`.
- Owner: `manager offer <biz_id> @player <dailyPay>` or `manager offer <biz_id> <phone_number> <dailyPay>` — the first form uses a real WhatsApp mention; the second uses the player's RPG phone/account ID.
- Candidate: `manager accept <biz_id>` or `manager decline <biz_id>`.
- Either operator: `collect <biz_id>` to run settlement.
- Owner: `manager fire <biz_id>`; manager: `manager quit <biz_id>`.
- Owner: `efcc cases <biz_id>` and `efcc pursue <case_id>` for explicit manager withdrawals.
- Owner or active manager: `manager history <biz_id> [page]` — audit human-manager, AI-manager, owner, treasury, staffing, production, configuration, upgrade, and fee actions.

## Business command runbook

### Core business, treasury, and staff
| Command | Use |
|---|---|
| `biz types` | Business catalogue, level economics, and requirements. |
| `biz buy <type>` | Buy a business in the current city. |
| `biz panel` / `biz status` | View businesses, staff, treasury, status, and projected income. |
| `biz value <biz_id>` | AI-style fair-value range and liquidation estimate. |
| `biz sell <biz_id> @buyer <price>` | Owner creates a two-day player-to-player sale offer. |
| `biz sale accept <biz_id>` / `biz sale decline <biz_id>` | Buyer accepts or declines a sale offer. No transfer occurs until acceptance. |
| `biz liquidate <biz_id> confirm` | Permanently remove the business and receive the AI-estimated recovery. |
| `biz list <biz_id> <price> [min_player_level]` | Owner lists a business publicly for eligible buyers. |
| `biz listings [type]` | Browse public business listings sorted by price. |
| `biz buylisting <biz_id>` | Purchase a public listing if you meet its level, wallet, and business-slot requirements. |
| `biz unlist <biz_id>` | Owner removes a public listing without transferring ownership. |
| `biz upgrade <biz_id>` | Upgrade a business. |
| `collect [biz_id]` | Run the business cycle and settle earnings/losses. |
| `dayreport [biz_id]` | View current and historical P&L. |
| `fundbiz <biz_id> <amount>` | Owner-only treasury deposit. |
| `bizinv <biz_id>` | View business inventory. |
| `restock <biz_id> <item> <qty>` | Purchase operating supplies. |
| `hire <biz_id> <role>` | Hire business staff. |
| `fire <biz_id> <role>` | Dismiss staff. |
| `payfine <biz_id>` | Pay an outstanding business fine. |
| `repairbiz <biz_id>` | Immediately repair sabotage. |
| `manager offer <biz_id> @player <dailyPay>` or `manager offer <biz_id> <phone_number> <dailyPay>` | Offer a human manager contract using a real mention or raw RPG account number. |
| `manager accept <biz_id>` | Accept an offer. |
| `manager decline <biz_id>` | Decline an offer. |
| `manager status <biz_id>` | View manager, AI, treasury, and ledger status. |
| `manager history <biz_id> [page]` | View the durable management audit trail. `manager audit` and `manager actions` are aliases. |
| `manager fire <biz_id>` | Owner removes the manager. |
| `manager quit <biz_id>` | Manager resigns. |

### Player-to-player loans
| Command | Use |
|---|---|
| `lend @player <amount> [interest%]` | Send a loan offer; no cash or debt moves yet. |
| `placcept @lender` | Borrower explicitly accepts a pending offer. |
| `pldecline @lender` | Borrower declines a pending offer. |
| `myloans` | View pending offers, active loans, and defaults. |
| `plrepay @lender <amount|all>` | Repay an accepted loan. |
| `plrecover @borrower` | Lender-triggered recovery check for an overdue loan. |

### Public business marketplace

- Public listings are created by the owner with `biz list <biz_id> <price> [min_player_level]`.
- Buyers browse with `biz listings [type]` and purchase with `biz buylisting <biz_id>`.
- Eligibility is checked at purchase time: the buyer must meet the listed minimum player level, have enough normal wallet cash, and have an available business slot.
- Public purchase transfers the business and its operating assets to the new owner. AI and human-manager assignments are disabled on transfer so the new owner can configure them safely.
- Owners can remove an unsold listing with `biz unlist <biz_id>`. The AI valuation remains available through `biz value <biz_id>`.
| `bizwithdraw <biz_id> <amount>` | Explicit manager withdrawal; creates an EFCC case. |
| `efcc cases [biz_id]` | View recovery cases. |
| `efcc pursue <case_id>` | Pursue wallet seizure, penalty, jail, and remaining liability. |

### Farm and production
| Command | Use |
|---|---|
| `market seeds` | Browse seed catalogue. |
| `market animals` | Browse livestock catalogue. |
| `plant <biz_id> <seed> <qty>` | Plant crops. |
| `crops <biz_id>` | View every planted plot, seed type, growth state, time remaining, expected yield, and estimated value. This is the command to see crops currently planted in a farm. |
| `harvest <biz_id>` | Move ready crop output into the farm's produce inventory; growing plots remain untouched. |
| `buyanimal <biz_id> <type>` | Purchase livestock using the farm treasury when operated by a manager, or the owner wallet when operated by the owner. |
| `animals <biz_id>` | View livestock, feeding state, production progress, and pending animal produce. |
| `feed <biz_id>` | Buy/feed the required livestock feed and reset animals that are becoming unproductive. |
| `buyfertilizer <type> <qty>` | Buy fertilizer supplies for future crop yield improvements. |
| `fertilize <biz_id> [type]` | Apply fertilizer to growing crops to improve their eventual yield. |
| `trainanimal <biz_id> <type>` | Train eligible livestock to improve production or farm performance. |
| `farmexport <biz_id> <item> <qty> <city>` | Post harvested farm produce for a logistics shipment to the selected city. |
| `produceinv` | Show produce across all owned farms and which crops are ready to harvest or export. |

### Airport
| Command | Use |
|---|---|
| `airport routes [biz_id]` | Browse available routes, opening fees, route status, and destination information. |
| `airport status <biz_id>` | View operations, supplies, reserve, and bookings. |
| `airport fleet <biz_id>` | View aircraft condition and assignments. |
| `airport buyaircraft <biz_id> <model>` | Purchase an aircraft. |
| `airport openroute <biz_id> <route_code>` | Open a route. |
| `airport closeroute <biz_id> <route_code>` | Close a route. |
| `airport assign <biz_id> <aircraft_id> <route_code>` | Assign aircraft to a route. |
| `airport unassign <biz_id> <aircraft_id> <route_code>` | Remove a dedicated assignment. |
| `airport service <biz_id> <aircraft_id>` | Service aircraft from the maintenance reserve. |
| `airport bookings <biz_id>` | View recent reservations. |
| `airport maintain <biz_id> <amount>` | Fund the maintenance reserve. |
| `airport cancel <biz_id> <booking_id>` | Cancel a booking. |

### Restaurant and hospitality
| Command | Use |
|---|---|
| `restaurant list` | Browse restaurants. |
| `restaurant status <biz_id>` | View restaurant status. |
| `restaurant menu <biz_id> [street|family|premium|omakase]` | Change menu. |
| `restaurant price <biz_id> <0.75-1.80>` | Change price multiplier. |
| `restaurant visit <biz_id>` | Visit a restaurant. |
| `restaurant dine <biz_id> @player` | Dine together. |
| `restaurant review <biz_id> <1-5>` | Leave a review. |
| `restaurant hire <biz_id> @player <role>` | Hire restaurant staff. |
| `restaurant fire <biz_id> @player <role>` | Fire restaurant staff. |

### Logistics, exports, and market
| Command | Use |
|---|---|
| `logisticsboard [all]` | Browse open shipment jobs that a logistics fleet can carry. |
| `acceptjob <id>` | Commit a logistics fleet to an available shipment. |
| `pickupjob <id>` | Collect the shipment at its source city and begin transit. |
| `deliverjob <id>` | Complete delivery at the destination and settle the carrier payment. |
| `cancelshipment <id>` | Cancel an eligible open shipment. |
| `myshipments` | View posted and carried shipments. |
| `pendingexports` | View pending export/import shipments. |
| `acceptedjobs` | View accepted and in-transit jobs. |
| `demandmap <item>` | Compare city demand prices. |
| `drugexport <biz_id> <drug> <qty> <city>` | Post meth-lab production for export. |
| `clubimport <biz_id> <item> <qty>` | Request nightclub supply import. |
| `bribecustoms <shipment_id>` | Attempt to release seized cargo. |
| `citycontract <biz_id> <item> <qty> <city>` | Fulfil an NPC city shortage. |
| `marketboard [city]` | Browse market orders. |
| `marketorders` | View posted orders and deliveries. |
| `marketpost <biz_id> <item> <qty> <max_price>` | Post a market order. |
| `marketfill <order_id> <biz_id> <qty>` | Fill an order. |
| `marketcancel <order_id>` | Cancel an untouched order. |
| `marketexpire <order_id>` | Close an expired order. |

## All registered commands

### torn.js

| Command | Registered description |
|---|---|
| `joinrpg` | Join the RPG |
| `history` | View last 20 actions |
| `gamestats` | Dev stats |
| `setgamechat` | [Creator] Set this group as the RPG game chat |
| `unsetgamechat` | [Creator] Remove this group as the RPG game chat |
| `gamechatstatus` | [Creator] Show which group is set as the RPG game chat |
| `cleartimers` | [Creator] Clear timers — all for self, jail/hospital/travel for others |
| `setname` | Change your username |
| `talentcatalog` | talentcatalog — List every base and fusion talent with effects |
| `talents` | talents — View unique talents, rarity, fusion, and progression |
| `talent` | talent info\|upgrade\|train\|use\|history\|catalog\|spin\|combine\|leaderboard |
| `vitals` | vitals — View health, energy, needs, crime heat, and life state |
| `care` | care sleep\|shower\|eat\|party — Manage life needs |
| `makeout` | makeout — Adult-only non-graphic affection with your spouse |
| `sex` | sex — Adult-only non-graphic private intimacy with your spouse |
| `intimacy` | intimacy status\|history — View private relationship state |
| `catchup` | catchup status\|claim\|use — Comeback support for new or struggling players |
| `profile` | Show your RPG profile |
| `compare` | compare @player1 @player2 — Full stats comparison |
| `gamble` | Casino Games |
| `sellproperty` | Sell property back to store |
| `sellitem` | Sell items or animals |
| `fish` | Fish in local waters, manage rods, or view fishing skill |
| `hunt` | Hunt, track, or manage hunting gear |
| `search` | Search area for loot |
| `beg` | Beg for money on the streets |
| `bankrob` | Attempt to rob the central bank (High Risk) |
| `bounty` | Bounty commands |
| `rentout` | Rent out a property you own |
| `rentals` | View available properties to rent |
| `rent` | Rent a listed property |
| `travel` | Travel to a new country |
| `marry` | Propose marriage to a player |
| `propose` | Propose marriage to a player |
| `accept` | Accept a marriage proposal |
| `divorce` | Divorce your spouse (wife takes 50% of combined assets) |
| `crime` | Attempt a crime |
| `work` | Do a job for safe money |
| `train` | Train a stat |
| `obby` | obby — Run an obstacle course (trains endurance + labor) |
| `attack` | Attack another player |
| `shop` | View shop items |
| `buy` | Buy an item |
| `movein` | Move into a house you own |
| `unequip` | Unequip a weapon or gear slot |
| `use` | Use an item (use <item> [qty]) |
| `kidnap` | Kidnap another player |
| `demandransom` | Set a ransom demand for your captive |
| `payransom` | Pay your ransom to be released |
| `escape` | Attempt to escape captivity |
| `release` | Release your captive |
| `factiondiplomacy` | factiondiplomacy status\|propose\|accept\|break <faction> |
| `cityraid` | cityraid board\|start\|join\|resolve — Cooperative city emergencies |
| `legacy` | legacy status\|build <type> <city> — Build institutions that outlive a character |
| `citymemory` | citymemory <city> — View what players have done to a city |
| `contract` | contract board\|post\|accept\|complete\|cancel — Player-created escrow contracts |
| `intel` | intel status\|scan @player\|city <city> — Intelligence and investigation |
| `seasonboard` | View current season leaderboard and score |
| `discover` | discover — Search the current city for a seasonal secret |
| `captive` | captive status\|pressure\|guard @player — Manage a captive |
| `hospitalcare` | hospitalcare status\|surgery\|therapy — Choose a treatment plan |
| `rescue` | Attempt to rescue a kidnapped player |
| `gamelog` | View the global game event log |
| `chronicle` | View your personal story, recent operations, and active crisis |
| `crisis` | View the active world crisis or crisis act <choice> |
| `rivalry` | rivalry status \| rivalry challenge @player |
| `companytakeover` | companytakeover status\|propose\|vote\|execute\|withdraw — Board hostile takeover |
| `companyrivalry` | companyrivalry status\|challenge\|accept\|action\|end — Corporate competition |
| `factionrole` | factionrole view\|set <role> @player — Assign operational faction roles |
| `faction` | Faction commands |
| `auction` | Auction commands |
| `forbes` | Richest players |
| `cryptoadmin` | [Creator] cryptoadmin set\|change\|float\|reset\|list — Control crypto prices |
| `stockadmin` | [Creator] stockadmin set\|change\|float\|reset\|list — Control stock prices |
| `godmode` | [Creator] Grant a creator account every supported maxed game asset and progression |
| `crypto` | View live crypto market prices and 24h movement |
| `cryptopnl` | cryptopnl — View crypto holdings, cost basis, unrealised P&L, and projected sale proceeds |
| `buycrypto` | Buy Crypto |
| `sellcrypto <coin> <amount|all>` | Sell a crypto amount or the entire holding, e.g. `sellcrypto BTC all`. |
| `crimes` | List all crimes including advanced |
| `heist` | Attempt an advanced crime |
| `recipes` | View all crafting recipes |
| `craft` | Craft an item |
| `company` | company list\|create\|status\|history\|invest\|withdraw\|close\|shutdown\|liquidate\|ipo\|hire\|offer\|accept\|jobs\|resign |
| `stocks` | View the stock market |
| `stockresearch` | stockresearch <ticker> — Research fundamentals, dividend, and city exposure |
| `buystock` | Buy shares in a company |
| `sellstock` | Sell shares in a company |
| `transferstock` | transferstock <TICKER> @player <shares> — Transfer player-company shares |
| `cryptoboard` | cryptoboard [coin] — Top crypto holders |
| `wipefinances` | [Creator] wipefinances @player — Wipe all finances, keep stats |
| `portfolio` | View your stock portfolio P&L |
| `stockpnl` | View stock holdings, cost basis, P&L, and projected sale proceeds |
| `myshop` | Manage your player shop listings |
| `listitem` | List an item in the player market |
| `playermarket` | playermarket [item] — Browse the player market without the business-market name collision |
| `buyitem` | Buy from the player market |
| `cancellist` | Cancel a market listing and reclaim your item |
| `taxinfo` | View your IRS tax status |
| `taxrates` | View all tax brackets |
| `paytax` | Pay your tax bill |
| `evadetax` | Attempt to evade your taxes (risky) |
| `irsaudit` | Creator: Force IRS audit on a player |
| `taxleader` | Top taxpayers leaderboard |
| `scratch` | Buy a scratch card |
| `scratchodds` | View scratch card prize table |
| `giveplayer` | Creator: Give cash to any player |
| `resetplayer` | Creator: Full wipe a player account |
| `setlevel` | Creator: Set a player level and audit the before/after state |
| `setstat` / `setstats` | Creator: Set one or all four combat stats with bounds |
| `settalent` | Creator: Set a catalog talent level and optional XP |
| `setskill` | Creator: Set hunting or fishing progression |
| `deposit` / `withdraw` / `setbalance` | Creator: Adjust or explicitly set wallet/bank balances with audit records |
| `playeradmin` / `creatorlog` | Creator: Inspect player state or creator audit history |
| `clearstatus` | Creator: Clear custody and audit flags |
| `force` | Creator: One-shot audited control using the allowlisted admin actions |
| `emergencytax` | [Creator] Apply one-time emergency tax to drain extreme balances |
| `toggleeconomy` | [Creator] Canonical toggle for all taxes, VAT, wealth drains, and economic drains together |
| `togglewealthdrain` | [Creator] Legacy alias for the unified tax and drain toggle |
| `wipetax` | Creator: Wipe a player tax record |
| `fixtures` | View upcoming football fixtures |
| `matchodds` | View full odds for a match |
| `bet` | Place a football bet |
| `betacca` | Place an accumulator bet |
| `mybets` | View football bets with won/lost/pending summary and payout details |
| `results` | View recent football results |
| `standings` | View league standings table |
| `betleader` | Top football bettors leaderboard |
| `factioncrime` | Commit a crime with your faction |
| `inflate` | Multiply all expenses (Creator only) |
| `resetinflation` | Reset all prices to base (Creator only) |
| `prestige` | Prestige: reset your account for a permanent badge |
| `econindex` | Live economy dashboard |
| `economy` | Live economy dashboard |
| `marketstatus` | Live market status |
| `income` | Full real-time income & drain breakdown |
| `richlist` | Top cash earners (lifetime total earned) |
| `battleboard` | Top players by power, stats and battle record |
| `drains` | See your hourly drain costs |
| `weather` | Check weather conditions in all cities |
| `age` | Check your in-game age |
| `lend` | lend @player <amount> [interest%/hr] — Lend money to another player |
| `plrepay` | plrepay @lender <amount\|all> — Repay a player-to-player loan |
| `myloans` | View all loans you gave and received |
| `plrecover` | plrecover @borrower — Trigger a scheduled recovery check on an overdue player loan |
| `creditscore` | Check your credit score and loan eligibility |
| `news` | Read the Weirdos World news feed |
| `social` | social profile\|friends\|invite\|accept\|hangout\|gift\|apologize\|argue\|chat @player |
| `school` | School — enroll, study, take exams, view degrees |
| `career` | career list \| apply <company> \| status \| resign |
| `clockin` | Clock in to work and collect your daily pay |
| `car` | car buy\|list\|tune\|select\|mycar\|sell — Car system |
| `race` | race solo \| create [fee] \| join <id> \| odds <id> \| bet <id> <runner> <amount> \| result <id> \| start <id> \| status \| leaderboard |
| `president` | president info\|run\|vote\|pardon\|setevent |
| `factionlist` | Browse all factions and their details |
| `factionrecruit` | factionrecruit open\|close\|apply\|accept\|kick |
| `factionlevel` | View faction level, XP and perks |
| `factionheist` | factionheist plan\|go — Coordinated faction crime |
| `factionterritory` | Claim or view city territory |
| `toggletax` | [Creator] Toggle all tax and VAT on/off |
| `casinostats` | casinostats — View casino limits and personal gambling record |
| `highlow` | highlow <amount> <higher\|lower> — Card guessing game |
| `adopt` | adopt — Adopt a child (no marriage required) |
| `children` | View your children and their status |
| `transferchild` | transferchild <childname> @coparent — Transfer custody of a child |
| `childsupport` | childsupport @coparent <amount> — Pay child support |
| `feedchild` | Feed one of your children ($500) |
| `playwithchild` | Spend time with your child (raises happiness) |
| `schoolchild` | Send your child to school to advance their education |
| `childcareer` | childcareer <childname> <career>\|apply\|clockin\|status\|resign\|list |
| `childpayday` | childpayday <childname> — Collect income from your working child |
| `namechild` | Rename one of your children |
| `childactivate` | childactivate <name> — Activate a graduated child as an active player |
| `childstatus` | childstatus\|childprofile <name> — View full active child profile |
| `childactivity` | childactivity <name> — View independent child decisions and outcomes |
| `childattack` | childattack <childname> @player — Send child to attack someone |
| `childrob` | childrob <childname> @player — Send child to rob someone |
| `childcrime` | childcrime <childname> <crime> — Commit a crime with your child |
| `childfaction` | childfaction <childname> — Add/remove child from your faction |
| `childgift` | childgift <childname> <amount> — Send money to your child |
| `childtrain` | childtrain <childname> <stat> — Train a stat for your child |
| `childevent` | childevent <childname> — Enter child into a random event for rewards |
| `childchallenge` | childchallenge <yourchild> @player <theirchild> — Child vs child duel |
| `childretire` | childretire <childname> — Retire your child from active play |
| `familytree` | familytree [@player] — View your family relationships |
| `mychildren` | mychildren — Full overview of all your children |
| `blackjack` | blackjack <amount> — play blackjack against the dealer |
| `dicegame` | dicegame <amount> — Roll 5 dice for poker hands |
| `missions` | View your mission list and progress |
| `daily` | View and claim your daily challenges |
| `achievements` | View all achievements |
| `bountyboard` | View all active bounties \| bountyboard post @player <amount> [reason] |
| `rehab` | Check addiction status or enter rehab |
| `jailstatus` | View jail options while incarcerated |
| `jailwork` | Work while jailed for sentence reduction |
| `lawyercall` | Call your lawyer for 50% sentence reduction (once per sentence) |
| `visitjail` | Visit a jailed friend and boost their morale |
| `blackmarket` | Browse illegal black market items |
| `deal` | Buy from the black market |
| `sharedhome` | sharedhome status \| sharedhome <house_id> — Set a home shared by both spouses |
| `jointbank` | jointbank <deposit\|withdraw\|balance> <amount> — Shared account with spouse |
| `spouseperks` | View all active marriage perks |
| `mycasino` | mycasino setup\|setedge\|stats — Run your own casino |
| `visitcasino` | visitcasino @owner <amount> — Gamble at another player\ |
| `season` | Check current seasonal event bonuses |
| `referral` | referral code \| referral stats — Your referral program |
| `usecode` | usecode <referral_code> — Enter a friend\ |
| `craftlist` | View all available crafting recipes |
| `craftx` | Craft an expanded recipe (craftx <recipe>) |
| `npcvendor` | Check for underground vendor in your city |
| `league` | league join\|bracket\|bet\|leaderboard — Underground Fighting League |
| `offshore` | offshore deposit\|withdraw\|balance — Bank secretly abroad |
| `callawyer` | callawyer @player — Ask a friend with a Law degree to represent you in jail |
| `lawyer` | lawyer accept\|decline — Respond to a lawyer request |
| `callnurse` | callnurse @player — Ask a friend with Nursing degree to treat you |
| `nurse` | nurse accept\|decline — Respond to a nurse request |
| `helpbailout` | helpbailout @player <amount> — Pay someone elses jail bail |
| `casinoleaderboard` | casinoleaderboard [biggest\|wins\|played\|streak\|returned] — casino rankings |
| `druglab` | druglab brew <recipe> \| recipes \| status — Criminal drug operation |
| `pawn` | pawn <item> [qty] — Sell items instantly at 40–65% of market value |
| `trivia` | trivia — Answer a limited-risk rotating question for cash |
| `triviastats` | triviastats — View trivia attempts, losses, rewards, and question rotation |
| `wantedlist` | Top 10 most wanted criminals right now |
| `prisongang` | prisongang form\|join\|list\|tax — Organise while in jail |
| `lottery` | lottery buy [qty] \| jackpot \| draw (creator) |
| `gym` | gym join\|status — Gym membership for 2× training gains |
| `hustle` | Street hustle — flip goods in your city for quick cash |
| `notoriety` | View your city reputation scores |
| `leaderboard` | leaderboard — overall, rich, spent, tax, strong, talentmasters, and all rankings |
| `talentmasters` | talentmasters — Highest-level talent holders |
| `senditem` | senditem @player <item> [qty] — Quick item send (see also: gift) |
| `spy` | spy @player — Pay to reveal stats & location |
| `duel` | duel @player <bet> — Challenge to a wagered fight |
| `trade` | trade @player <myitem> <qty> for <theiritem> <qty> [pay <cash>] [ask <cash>] — Escrowed PvP exchange |
| `protect` | protect @player — Be their bodyguard (absorbs 50% next attack) |
| `tutor` | tutor @player <stat> <fee> \| tutor accept \| tutor decline |
| `mugshot` | mugshot @player — View their crime record and rep |
| `sabotage` | sabotage @player — Damage their property or business income |
| `socialrep` | socialrep — Your social reputation and top social players |
| `guide` | guide [topic] — Full game guide and command reference |
| `help` | help [topic] — Game guide (alias: guide) |
| `troops` | View your military troops |
| `troop` | troop help\|classes\|recruit\|research\|tactic\|raid\|status\|disband |

### economy.js

| Command | Registered description |
|---|---|
| `wallet` | Check your wallet and bank balance |
| `bankbal` | Check finances (alias: wallet) |
| `stash` | View your inventory or stash category |
| `econinv` | View inventory (alias: stash) |
| `gears` | View all equipped gear and combat bonuses |
| `networth` | Full mark-to-market net worth and asset breakdown |
| `countdown` | See all your active cooldowns |
| `timers` | See cooldowns (alias: countdown) |
| `pettrain` | Train your pet to make it stronger |
| `trainpet` | Train your pet (alias: pettrain) |
| `pizzajob` | Work at a pizza place (Roblox) |
| `workatpizza` | Pizza job (alias: pizzajob) |
| `luxury` | luxury status \| luxury buy <asset> \| luxury sell <asset> |
| `collection` | collection [@player] — Public luxury collection and wealth flex |
| `flex` | flex [@player] — Show off a luxury collection |

### biz.js

| Command | Registered description |
|---|---|
| `automanager` | automanager <biz_id> on\|growth\|off — AI-run restocking/repairs, or full growth spending |
| `biz` | Business system — panel / buy / upgrade / types |
| `restaurant` | restaurant list\|status\|menu\|price\|visit\|dine\|review |
| `airport` | airport <status\|routes\|bookings\|maintain\|cancel> <biz_id> |
| `market` | Farmers market & supply shop |
| `plant` | plant <biz_id> <seed> <qty> — Plant crop seeds |
| `crops` | crops <biz_id> — View crop growth progress |
| `harvest` | harvest <biz_id> — Collect ready crops to inventory |
| `buyanimal` | buyanimal <biz_id> <type> — Add livestock to your farm |
| `animals` | animals <biz_id> — View livestock status and pending produce |
| `feed` | feed <biz_id> — Feed all livestock on your farm |
| `restock` | restock <biz_id> <item> <qty> — Buy supplies for a business |
| `bizinv` | bizinv <biz_id> — View business inventory |
| `sellproduce` | sellproduce <biz_id> — Farm produce must be exported via logistics |
| `hire` | hire <biz_id> <role> — Add staff to a business |
| `fire` | fire <biz_id> <role> — Dismiss a staff member |
| `payfine` | payfine <biz_id> — Pay outstanding business fines |
| `fundbiz` | fundbiz <biz_id> <amount> — Owner-only: deposit into the business treasury |
| `bizwithdraw` | bizwithdraw <biz_id> <amount> — Manager withdrawal (audited by EFCC) |
| `efcc` | efcc cases\|pursue <case_id> — Recover misappropriated business funds |
| `manager` | manager offer\|accept\|decline\|fire\|quit\|status <biz_id> [@player] [dailyPay] |
| `collect` | collect [biz_id?] — Claim earnings with full P&L breakdown |
| `dayreport` | dayreport [biz_id?] — 7-day profit/loss history |
| `logisticsboard` | Browse open shipment jobs for your current city |
| `farmexport` | farmexport <biz_id> <item> <qty> <city> — Post farm export for logistics |
| `drugexport` | drugexport <biz_id> <drug> <qty> <city> — Export meth lab produce via logistics |
| `clubimport` | clubimport <biz_id> <item> <qty> — Request nightclub supply import via logistics |
| `acceptjob` | acceptjob <id> — Accept a logistics job (then travel to pick it up) |
| `pickupjob` | pickupjob <id> — Pick up goods (must be in source city) |
| `deliverjob` | deliverjob <id> — Complete delivery (must be in destination city) |
| `cancelshipment` | cancelshipment <id> — Cancel your open shipment (5 min window) |
| `myshipments` | Your full logistics dashboard — orders posted + jobs you are carrying |
| `demandmap` | demandmap <item> — See city demand prices for any farm produce |
| `pendingexports` | View your pending export/import shipments and delivery status |
| `acceptedjobs` | View all shipments in progress — accepted and in-transit |
| `produceinv` | View all produce across your farms ready for export |
| `bribecustoms` | bribecustoms <shipment_id> — Bribe customs to release seized shipment |
| `drugmanufacture` | drugmanufacture <biz_id> <drug> — Start drug production in your meth lab |
| `drugcollect` | drugcollect <biz_id> — Collect finished drug batch |
| `citycontract` | citycontract <biz_id> <item> <qty> <city> — Fulfil an NPC city shortage |
| `marketpost` | marketpost <biz_id> <item> <qty> <max_price> — Post an escrowed market order |
| `marketboard` | marketboard [city] — Browse open market orders |
| `marketfill` | marketfill <order_id> <biz_id> <qty> — Fill an order from business inventory |
| `marketcancel` | marketcancel <order_id> — Cancel an untouched market order |
| `marketexpire` | marketexpire <order_id> — Close an expired order and refund remaining escrow |
| `marketorders` | marketorders — View your posted orders and active market deliveries |
| `repairbiz` | repairbiz <biz_id> — Pay to restore a sabotaged business immediately |

### location_war.js

| Command | Registered description |
|---|---|
| `cities` | List all cities and governance |
| `cityinfo` | cityinfo [city] — View city governance & war status |
| `pledgecity` | pledgecity <city> — Declare your home city |
| `earninfluence` | Spend $50k to gain notoriety in your current city |
| `governor` | Governor hub — city status + every governor command |
| `runcity` | Run for Governor of your current city |
| `cityvote` | cityvote @player — Vote in your city election |
| `warfund` | View your city war fund and distribute winnings |
| `declarewar` | declarewar <city> — [Governor] Declare war on another city |
| `warstatus` | View active war scoreboard |
| `warattack` | warattack @player — Attack an enemy during active war |
| `allianceoffer` | allianceoffer <city> — [Governor] Offer alliance |
| `allianceaccept` | allianceaccept <city> — [Governor] Accept alliance offer |
| `alliancebreak` | alliancebreak — [Governor] Break current alliance |
| `sniperhire` | sniperhire @player — Anonymously hire a sniper to hit someone |
| `snipershield` | Buy a 24h bodyguard to protect against snipers |
| `buyfertilizer` | buyfertilizer <type> <qty> — Buy fertilizer for your farm |
| `fertilize` | fertilize <biz_id> [type] — Apply fertilizer to all growing crops |
| `trainanimal` | trainanimal <biz_id> <type> — Train livestock to improve production |
| `exportproduce` | exportproduce <biz_id> <item> <qty> <city> — Export farm produce |
| `randomevents` | View recent random events across your businesses |
| `treasury` | treasury [city] — View state or national treasury |
| `treasuryspend` | treasuryspend <amount> <reason> — Spend from treasury (Gov/President only) |
| `treasuryembezzle` | treasuryembezzle <amount> — Steal from treasury (Governor/President only) |
| `treasurysubsidy` | treasurysubsidy <amount> — Distribute treasury funds to all city citizens |
| `treasurysettax` | treasurysettax <rate%> — Set city income tax rate (Governor only) |
| `treasuryaudit` | treasuryaudit [city\|national] — View treasury spending history |
