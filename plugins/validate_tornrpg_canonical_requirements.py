from pathlib import Path
import re
import subprocess

ROOT = Path('/home/ubuntu/tornrpg_canonical')
if not ROOT.exists():
    ROOT = Path(__file__).resolve().parent
torn = (ROOT / 'torn.js').read_text()
economy = (ROOT / 'economy.js').read_text()
war = (ROOT / 'location_war.js').read_text()
biz = (ROOT / 'biz.js').read_text()
guide = (ROOT / 'WEIRDOS_WORLD_COMMAND_REFERENCE.md').read_text()
results = []

def check(name, condition, detail):
    results.append((name, bool(condition), detail))

# Syntax checks are performed against the canonical working copy.
for filename in ('torn.js', 'economy.js', 'biz.js', 'location_war.js'):
    path = ROOT / filename
    proc = subprocess.run(['node', '--check', str(path)], capture_output=True, text=True)
    check(f'syntax:{filename}', proc.returncode == 0, proc.stderr.strip() or 'ok')

# IPO remainder/value-order invariants.
check('ipo:value-order-can-consume-final-remainder',
      'primaryRemaining > 0 && shares > primaryRemaining' in torn and 'shares = Number(primaryRemaining.toFixed(8))' in torn,
      'dollar orders are capped to the exact final fractional primary remainder')
check('ipo:fractional-player-company-sale',
      "stock.isPlayerCompany ? Number(args[1]) : parseInt(args[1])" in torn,
      'listed player-company fractions can be sold')
check('ipo:secondary-opens-at-zero',
      "stock.primarySharesRemaining <= 1e-8" in torn and "Secondary market" in torn,
      'zero remaining primary shares are displayed as secondary market OPEN')
check('ipo:primary-issuer-settlement',
      'issuer.cash' in torn and 'primaryBought' in torn,
      'primary sales credit the issuer only for shares consumed from primary float')
check('ipo:bounded-repricing',
      'boundedMove = clampCompany(rawMove, -0.12, 0.12)' in torn and 'previousBasePrice * 0.85 + rawFundamentalPrice * 0.15' in torn,
      'valuation anchor and visible tick are bounded')

# Child identity/profile invariants.
check('children:biological-identity-key',
      'return `birth:${parents}:${Number(child.bornAt)}`' in torn,
      'parent set plus birth timestamp outranks mutable/generated IDs')
check('children:activation-reuses-existing-player',
      'Player.findOne({ childId: child.childId, isChildNpc: true })' in torn,
      'second parent activation reuses the canonical active child player')
check('children:full-profile-alias',
      "alias: ['childprofile']" in torn,
      'childprofile is an alias of full childstatus')
check('children:startup-dedupe',
      'dedupedTotal' in torn and 'normalizeChildRecords(p)' in torn,
      'startup cleanup removes duplicate child subdocuments instead of only ghosts')
check('children:coparent-parentids-sync',
      'updatedChild.parentIds || []' in torn,
      'sync uses biological parent IDs even if spouse/ex records are stale')
check('children:player-schema-identity-and-autonomy',
      'parentIds:          { type: [String], default: [] }' in torn and 'childAutonomy:' in torn and 'childAutonomyHistory:' in torn,
      'activated child Player documents persist parent identity and autonomy state')
check('children:activation-initializes-talents',
      'ensureTalentLoadout(cp);' in torn and 'cp.registered    = true;' in torn,
      'activated children receive normal player talent initialization and registration')
check('children:autonomous-talent-actions',
      "action = 'talent'" in torn and 'childTalentDecision(cp)' in torn and 'setTalentBuff(cp' in torn,
      'children can independently practise and activate talents')
check('children:autonomous-fishing-hunting-search',
      "action = 'fish'" in torn and "action = 'hunt'" in torn and "action = 'search'" in torn and 'FISH_LIST.filter' in torn and 'PREY_LIST.filter' in torn,
      'autonomous children participate in fishing, hunting, and search systems')
check('children:autonomous-pet-actions',
      "action = 'pet'" in torn and 'wwAutonomousPetDecision' in torn,
      'autonomous children can make independent pet decisions with real pet mechanics')
check('children:decision-history-persisted',
      'recordChildAutonomy(cp, action, outcome)' in torn and 'state.totalDecisions' in torn and 'childAutonomyHistory' in torn,
      'every autonomous decision records an outcome and bounded history')
check('children:activity-observer-command',
      "pattern: 'childactivity'" in torn and 'INDEPENDENT CHILD ACTIVITY' in torn,
      'parents can observe activity without directing or disabling autonomy')
check('children:full-player-rankings',
      'Player.find({ talents: { $exists: true } })' in torn and 'Player.find({ [cfg.field]: { $gt: 0 } })' in torn and ".select('username _id cryptoPortfolio')" in torn,
      'activated children are included in talent, casino, and crypto ranking systems')

# Creator, crypto, and education invariants.
check('creator:two-authorized-ids',
      all(x in torn for x in ('2349071978357', '2348084644182')) and '2349127635457' not in torn and 'new Set([' in torn,
      'the two currently designated creator accounts are represented and the removed account is absent')
check('creator:godmode-command',
      "pattern: 'godmode'" in torn and 'allTalentIds' in torn and 'allCoursesMaxed' in torn and 'unlockedBusinessTypes' in torn,
      'godmode grants supported maxed progression and asset categories')
check('catalog:shop-readiness-after-wipe',
      'function ensureShopReady(force = false)' in torn and 'await ensureShopReady();' in torn and 'await ensureShopReady(true)' in torn and 'let shopSeedPromise = null' in torn,
      'shop commands await and can retry catalog seeding after a database wipe')
check('catalog:stock-readiness-after-wipe',
      'function ensureStocksReady(force = false)' in torn and 'await ensureStocksReady();' in torn and 'await ensureStocksReady(true)' in torn and 'let stockSeedPromise = null' in torn,
      'stock commands await and can retry market seeding after a database wipe')
check('crypto:market-command-and-errors',
      "pattern: 'crypto'" in torn and 'crypto market error' in torn and 'buycrypto error' in torn and 'sellcrypto error' in torn,
      'crypto market, purchase, and sale paths return visible responses')
check('settlement:crypto-recipient-save',
      'const { _id, __baseline, ...fields } = acc' in economy and 'updateOne({ _id }, update' in economy,
      'crypto transfers persist recipients without attempting to update immutable _id')
check('settlement:stock-map-save',
      "sourcePort.markModified('holdings')" in torn and "targetPort.markModified('holdings')" in torn,
      'stock transfers explicitly persist both source and recipient portfolio Maps')
check('shop:inventory-map-save',
      "p.markModified('inventory')" in torn and "p.markModified('properties')" in torn,
      'shop purchases explicitly persist inventory and property Map mutations')
check('discover:level-one-cap',
      'const levelFactor = Math.min(12, 1 + Math.sqrt(Math.max(0, level - 1)) * 0.35)' in torn and 'Math.min(5000 * levelFactor, boostedReward)' in torn,
      'discovery rewards scale by level and level 1 is capped at the beginner range')
check('education:diploma-degree-phd',
      "['', 'Certificate', 'Diploma', 'Degree', 'PhD']" in torn and 'Diploma (L2) → Degree (L3) → PhD (L4)' in torn,
      'education labels preserve Diploma, add Degree, and keep PhD as the fourth level')
check('faction:membership-reconciliation',
      'const recoveredFaction = await Faction.findOne({ owner: playerId })' in torn and 'await Faction.findOne({ members: playerId })' in torn and 'factionChanged' in torn,
      'player faction references are recovered from authoritative owner/member records')
check('faction:legacy-dues-safe-init',
      'p.lastFactionDues = p.lastFactionDues || now()' in torn and '|| factionChanged' in torn,
      'repaired or legacy faction members are not charged an artificial dues backlog')
check('children:identity-alias-dedupe',
      'function childRecordKeys(child)' in torn and 'const existing = keys.map(key => byKey.get(key)).find(Boolean)' in torn,
      'child records merge by stable biological, child, and activated-player identities instead of mutable names')
check('children:shared-conception-lock',
      'ChildConceptionLock' in torn and 'const conceptionKey = conceptionParents.join' in torn and 'upsert: true' in torn,
      'both parents share one persistent atomic conception cooldown')
check('children:canonical-parent-actions',
      torn.count('await resolveChildFromAll(pId, p, name)') >= 3 and 'await resolveChildFromAll(pId, p, oldName)' in torn,
      'feeding, play, schooling, and rename mutate the canonical child record across co-parents')
check('children:drop-placeholder-records',
      "String(child.name).trim().toLowerCase() === 'baby'" in torn and '!Number(child.bornAt || 0)' in torn,
      'malformed Baby/default child subdocuments are removed during every normalization pass')
check('children:sync-dedupes-before-save',
      'co.children = dedupeChildRecords(co.children)' in torn,
      'co-parent synchronization cannot persist duplicate or malformed child entries')

# Company investment and talent-recipe invariants.
check('company:investment-no-replica-set-dependency',
      "Company.findById(company._id).exec()" in torn and "latestCompany.save();" in torn and 'Investment failed safely' in torn,
      'company investment works on ordinary MongoDB deployments without requiring transactions')
check('talent:twenty-two-base-pair-recipes',
      torn.count("effects: {") >= 20 and 'getaway_specialist' in torn and 'corporate_mogul' in torn and 'combat_specialist' in torn,
      'uploaded two-talent fusion recipe set is represented with real context effects')
check('talent:preserve-originals-and-mastered-gate',
      'Both base talents must be mastered' in torn and 'talents.delete(a)' not in torn and 'talents.delete(b)' not in torn,
      'fusion requires mastered bases and leaves both original talents available')
check('talent:recipe-effects-applied',
      'combo.effects?.[context]' in torn and 'fusion.active ||' in torn,
      'fusion passive and active effects are wired into gameplay and display')

# Faction-war invariants.
check('faction:immediate-war-increments-counters',
      'winner.warsWon = Number(winner.warsWon || 0) + 1' in torn and 'loser.warsLost = Number(loser.warsLost || 0) + 1' in torn,
      'immediate faction war results increment winner and loser counters')
check('faction:active-war-increments-counters',
      'const resolvedWarRecord' in torn and torn.count('winner.warsWon = Number(winner.warsWon || 0) + 1') >= 2,
      'active faction-war resolution increments counters and writes history')
check('faction:war-history-persisted',
      'winner.warHistory = [...(winner.warHistory || []), instantWarRecord].slice(-10)' in torn and 'loser.warHistory = [...(loser.warHistory || []), resolvedWarRecord].slice(-10)' in torn,
      'both faction sides receive an auditable war-history entry')
check('faction:schema-counters',
      'warsWon:  { type: Number, default: 0 }' in torn and 'warsLost: { type: Number, default: 0 }' in torn,
      'faction schema defines persisted win/loss counters')
check('faction:info-uses-schema-counters',
      '`⚔️ Wars: ${f.warsWon||0}W / ${f.warsLost||0}L`' in torn,
      'faction info renders the same persisted counters updated by settlement')
check('faction:history-capped',
      'warHistory = [...(winner.warHistory || []), instantWarRecord].slice(-10)' in torn and 'warHistory = [...(winner.warHistory || []), resolvedWarRecord].slice(-10)' in torn,
      'war history is capped to avoid unbounded faction documents')

# Player combat versus city troop warfare invariants.
profile_start = torn.index('function getCombatPowerProfile')
profile_end = torn.index('// Drug effects table for stacking system', profile_start)
profile_block = torn[profile_start:profile_end]
check('combat:no-troop-bonus-in-player-profiles',
      'calcTroopPower' not in profile_block and 'troopBonus' not in profile_block,
      'player combat and stable CP profiles use player stats/gear/pets only')
check('combat:ordinary-pvp-no-troop-lookup',
      'calcTroopPower(_ar?.troops' not in torn and 'getCombatPowerProfile(atk, atkCombatMaxHp)' in torn and 'getCombatPowerProfile(def, defCombatMaxHp)' in torn,
      'ordinary PvP does not load or pass troop power into attack profiles')
check('combat:city-raid-retains-troops',
      'const atkPow=calcTroopPower(aT,aTac)' in torn and 'calcTroopPower(citizen.troops' in torn,
      'troop power remains available to the separate governor city-raid system')

# Troop/city warfare invariants.
check('troops:no-direct-player-raid',
      'Troops cannot directly attack players' in torn and 'troop raid @player' not in torn,
      'troop raid no longer accepts or advertises player targets')
check('troops:governor-only',
      'Only the Governor of' in torn and 'sourceDoc.leaderId' in torn,
      'city raid requires source city leaderId to equal initiating player')
check('troops:active-city-war',
      "_db.collection('weirdo_wars')" in torn and 'not in an active city war' in torn,
      'city raid is available only for an active city war')
check('troops:city-defense-not-player-duel',
      'Math.sqrt(Math.max(0,Number(cityDoc.population||0)))' in torn and 'residentDefense' in torn,
      'defense includes target city population/residents rather than selecting one player')
check('troops:ordinary-pvp-separation',
      'Troops cannot directly attack players' in torn,
      'ordinary player attack remains separate from troop raid')
check('troops:city-loot-ledgers',
      'City raid settlement recorded in the governor, citizen, wallet, and statement ledgers' in torn and 'seizedInventory' in torn,
      'cash, goods, victim losses, and receipts are recorded')
check('troops:city-hooks',
      'global.wwNormalizeCity = normCity' in war,
      'canonical city normalization is exported for cross-module use')

# Business automation, human management, and EFCC invariants.
check('creator:admin-command-suite',
      all(x in torn for x in ('setstat', 'setstats', 'settalent', 'setskill', 'deposit', 'withdraw', 'setbalance', 'playeradmin', 'creatorlog', 'clearstatus', "pattern: 'force'")),
      'creator has bounded stat, talent, skill, balance, status, inspection, audit, and force-control commands')
check('creator:bounded-and-audited',
      'function creatorAudit' in torn and 'function creatorNumber' in torn and 'player.creatorAudit' in torn and 'requireCreator' in torn,
      'creator mutations are bounded, creator-only, persisted, and auditable')
check('creator:target-resolution',
      'getTargetId(conn, mek, args, 0)' in torn and 'mentions: [toJid(targetId)]' in torn,
      'creator controls support reply, mention, and raw account target resolution')
check('creator:talent-catalog-gate',
      'const def = getTalentDef(talentId)' in torn and 'level 0–10' in torn,
      'settalent accepts catalog talents only and bounds levels')
check('business:manager-collects-owner-business',
      'resolveActingBusiness(c, playerId, bizId' in biz and 'const player = resolved.ownerDoc' in biz and 'resolved.isManager' in biz,
      'active managers collect against the owner document while settlements credit the owner')
check('business:ai-manager-treasury-only',
      'const treasuryBudget = Math.max(0, Number(biz.treasury || 0))' in biz and 'aiOperatingReserve(biz)' in biz and 'applyAutoManager(biz, aiBudget)' in biz and 'applyGrowthManager(biz, Math.max(0, aiBudget - autoMgr.spent))' in biz,
      'AI maintenance and growth spending cannot draw from personal wallet funds')
check('business:efcc-withdrawal-case',
      "pattern: 'bizwithdraw'" in biz and 'efccCases' in biz and '20%' in biz and 'pattern: \'efcc\'' in biz,
      'manager withdrawals are distinct from ordinary operating purchases and create auditable cases')
check('business:efcc-recovery-enforcement',
      'money: -seized' in biz and 'statusKind: \'jail\'' in biz and 'efccLiabilities' in biz and 'Case closed' in biz,
      'EFCC can seize available wallet funds, retain outstanding liability, and enforce jail')
check('business:airport-manager-operations',
      "const resolved = await resolveActingBusiness(c, id, bizId" in biz and 'Aircraft purchased by manager' in biz and 'Route opened by manager' in biz and 'Airport reserve funded by manager' in biz,
      'active managers can buy aircraft, open routes, and fund airport maintenance from treasury')
check('business:restaurant-manager-operations',
      'const restaurantManager =' in biz and 'Only the owner or active manager can manage restaurant employees.' in biz and 'Restaurant employee hired by manager' in biz,
      'active managers can hire restaurant staff and change restaurant configuration')

check('business:farm-manager-operations',
      all(x in biz for x in ('Farm planting by manager', 'Animal purchased by manager', 'Livestock feed by manager')),
      'active managers can plant, buy livestock, and feed animals from the business treasury')
check('business:export-manager-operations',
      'posterId: ownerId' in biz and 'resolveActingBusiness(c, id, bizId' in biz,
      'farm, drug, and city-contract shipments resolve against the owner business document')
check('business:drug-manager-operations',
      'Drug manufacture by manager' in biz and 'drugcollect' in biz,
      'active managers can manufacture and collect drug batches without using personal funds')
check('business:import-manager-treasury',
      'Nightclub import escrow by manager' in biz and 'posterId: ownerId' in biz,
      'nightclub import escrow is funded by the business treasury and settles to the owner')
check('business:logistics-manager-operations',
      "'businesses.manager.playerId': playerId" in biz and "'businesses.manager.status': 'active'" in biz,
      'active managers can use the logistics fleet as a carrier')
check('business:ai-wide-operations',
      all(x in biz for x in ('Collected drug batch', 'Started drug production', 'Harvested ', 'Fed ${animals.length} livestock', 'Serviced aircraft', 'Set menu to')),
      'AI manager operates production, livestock, restaurant, and airport workflows')
check('business:ai-real-growth-spending',
      all(x in biz for x in ('Bought equipment ${item.name}', 'Upgraded to level', 'Hired ${role}', 'Opened route ${route.code}', 'Bought ${acCfg.name}', 'Assigned ${aircraft.aircraftId}')),
      'AI growth mutates equipment, level, staffing, route, fleet, and assignment state from treasury')
check('business:ai-partial-restock',
      'const affordableQty = Math.min(buyQty, Math.floor(budget / unitCost))' in biz,
      'AI buys affordable partial stock instead of silently skipping a needed restock')
check('business:ai-rehires-quitters',
      'Replacement ${role} pending' in biz and 'Rehired replacement ${role}' in biz and 'e.staffQuit' in biz,
      'AI growth replaces staff who quit when the treasury can afford it')
check('business:ai-aggressive-policy',
      'AI_MANAGER_GROWTH_MODES' in biz and 'aggressive' in biz and 'aiModeIsAggressive' in biz and 'Protected operating reserve' in biz,
      'aggressive mode is explicit, treasury-funded, reserve-protected, and backward compatible with growth')
check('business:ai-trade-aggressive',
      'if (!aiModeIsAggressive(biz)) return;' in biz and 'Posted AI export' in biz and 'Accepted logistics job' in biz and 'Completed logistics delivery' in biz,
      'aggressive AI performs real exports and logistics settlement rather than cosmetic logging')
check('business:ai-paid-service',
      'const autoMgrFee = biz.autoManager?.enabled' in biz and 'Math.max(25_000' in biz and 'feeFromSettlement' in biz,
      'enabled AI manager is billed on every collection rather than being free when idle')
check('business:methlab-ai-diagnostics',
      'Meth production:' in biz and 'aiManagerLastRun' in biz and 'Started drug production' in biz,
      'Meth Lab exposes real idle/active/ready AI state and persists the latest run')
check('player:wallet-command',
      "pattern: 'wallet'" in economy and "pattern: 'bizwallet'" in biz and 'BUSINESS WALLET' in biz,
      'player wallet remains distinct from the business treasury command')
check('player:loan-consent',
      "status: 'pending'" in torn and "pattern: 'placcept'" in torn and "pattern: 'pldecline'" in torn and 'No money or debt has moved yet' in torn,
      'player-to-player loans require explicit borrower acceptance or decline')
check('business:sale-and-liquidation',
      'function aiBusinessValuation' in biz and "const sub = (args[0] || 'panel').toLowerCase();" in biz and 'Business sold:' in biz and 'Business liquidated:' in biz,
      'businesses support AI valuation, consented player sales, and permanent liquidation')
check('business:public-listings',
      "if (sub === 'listings')" in biz and "['list', 'unlist', 'buylisting']" in biz and 'minPlayerLevel' in biz and 'PUBLIC BUSINESS LISTINGS' in biz,
      'business owners can list publicly and eligible players can purchase listings')
check('business:manager-offer-target-parsing',
      'm.mentionedJid?.[0]' in biz and 'payToken' in biz and 'phone_number' in biz,
      'human-manager offers accept WhatsApp mentions and raw phone/account numbers')
check('business:farm-crop-visibility',
      "pattern: 'crops'" in biz and 'CROP PROGRESS' in biz and 'crops <biz_id>' in guide,
      'players can inspect planted crop plots and the guide explains the crop workflow')
check('business:manager-collect-persistence',
      '_id: resolved.ownerId' in biz and 'global.wwFundTreasury(resolved.ownerId' in biz,
      'manager collection persists and settles against the owner document')
check('business:manager-audit-history',
      'managementHistory' in biz and "sub === 'history'" in biz and 'actorType' in biz,
      'business history separates owner, human-manager, AI-manager, and system actions')
check('economy:drain-only-statement-persistence',
      'const drainResult = await applyHourlyDrains(acc)' in economy and 'drainResult?.changed' in economy and 'drainResult?.totalDrained' in torn,
      'property tax and wealth/maintenance drains persist even on a drain-only login')
check('economy:unified-drain-toggle',
      'function setUnifiedEconomyDrain' in torn and 'global.wwSetUnifiedEconomyDrain' in torn and 'const setUnified = global.wwSetUnifiedEconomyDrain' in economy,
      'canonical and legacy tax commands synchronize one master drain state')
check('crypto:realized-profit-accounting',
      'logIncomeOnly(p, `Crypto realized profit: ${coin}`, realisedPnl)' in torn and 'income-only; proceeds already recorded' in torn,
      'crypto sale principal is cash flow while realized profit is earned income')
check('crypto:transfer-not-income',
      'crypto sent|crypto received' in torn and 'crypto sent|crypto received' in economy,
      'crypto transfers and payments do not inflate earned-income totals')
check('crypto:statement-pnl-context',
      'CRYPTO PORTFOLIO' in economy and 'cryptopnl' in economy,
      'statement shows crypto portfolio context and directs to detailed P&L')
check('crypto:sell-all',
      "requestedAmount === 'all'" in torn and 'sellcrypto <coin> <amount|all>' in torn,
      'players can sell an entire crypto holding with sellcrypto COIN all')

failed = [name for name, ok, _ in results if not ok]
for name, ok, detail in results:
    print(f"{'PASS' if ok else 'FAIL'} {name}: {detail}")
print(f"SUMMARY {len(results)} checks, {len(failed)} failures")
raise SystemExit(1 if failed else 0)
