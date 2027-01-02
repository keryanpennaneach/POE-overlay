-- Serveur de calcul Path of Building 2 pour l'overlay (sans fenêtre).
-- Lit une requête JSON par ligne sur l'entrée standard, répond une ligne JSON.
--   {"cmd":"build", "level":11, "class":"Deadeye", "passives":["projectiles8",...], "items":{"Gloves":"Item Class: ..."}, "skills":["Ice Shot 8/0  1\nRapid Attacks I 1/0  1"], "main":"Ice Shot"}
--   {"cmd":"compare", "slot":"Gloves", "text":"Item Class: ..."}
local function strip(path)
	local f = io.open(path, "rb"); if not f then return nil, "cannot open " .. path end
	local s = f:read("*a"); f:close(); return (s:gsub("^#[^\n]*", ""))
end
local _loadfile = loadfile
function loadfile(path, ...)
	if not path then return _loadfile(path, ...) end
	local s, e = strip(path); if not s then return nil, e end
	return loadstring(s, "@" .. path)
end
function dofile(path) local fn = assert(loadfile(path)); return fn() end
local realRead = io.read
io.read = function() return nil end
package.preload["lua-utf8"] = function()
	return { reverse = string.reverse, match = string.match, gsub = string.gsub, sub = string.sub, find = string.find, len = string.len,
		lower = string.lower, upper = string.upper, char = string.char, byte = string.byte,
		next = function(s, i) i = (i or 0) + 1; if i > #s then return nil end return i, s:byte(i) end }
end
-- les messages de PoB ne doivent pas polluer la sortie JSON
local realPrint = print
print = function() end
ConPrintf = function() end

dofile("HeadlessWrapper.lua")
io.read = realRead
local swept
local json = require("dkjson")

local function reply(t) io.stdout:write(json.encode(t), "\n"); io.stdout:flush() end

local STATS = { "FullDPS", "TotalDPS", "CombinedDPS", "Life", "EnergyShield", "Evasion", "Armour", "Mana", "Spirit",
	"FireResist", "ColdResist", "LightningResist", "ChaosResist", "MovementSpeedMod", "Str", "Dex", "Int", "ReqStr", "ReqDex", "ReqInt",
	"EffectiveMovementSpeedMod", "CritChance", "Speed", "TotalEHP" }
local function pick(out)
	local r = {}
	for _, k in ipairs(STATS) do if type(out[k]) == "number" then r[k] = out[k] end end
	return r
end

-- dégâts d'un allié (sbire, compagnon, Squire) : le moteur les range à part, on les compte avec ceux du perso
local function dmg(out)
	local m = out.Minion and out.Minion.CombinedDPS or 0
	if m > 0 and not out.ovAlly then out.ovAlly = m; out.CombinedDPS = (out.CombinedDPS or 0) + m end
	return out
end
local function calculator()
	local f, base = build.calcsTab:GetMiscCalculator()
	return function(...) return dmg(f(...)) end, dmg(base)
end
-- deux sets d'armes : set d'un emplacement, et set avec lequel un groupe de gemmes tape (1 sauf s'il ne marche qu'avec le 2)
local SWAP = { "Weapon 1 Swap", "Weapon 2 Swap" }
local function slotSet(slot) return slot:find(" Swap$") and 2 or slot:find("^Weapon %d$") and 1 or nil end
local function hasSwap() for _, n in ipairs(SWAP) do local s = build.itemsTab.slots[n]; if s and (s.selItemId or 0) > 0 then return true end end return false end
local function setOfGroup(g) return build.skillsTab:GetSocketGroupWeaponSet(g) end
-- dégâts d'un groupe ; s'il ne fait rien avec le set 1 mais tape avec le set 2, il est rangé dans le set 2
local function groupDps(f, i, swap)
	local ok, o = pcall(f, { mainSocketGroup = i }, true); local d = ok and o.CombinedDPS or 0
	local g = build.skillsTab.socketGroupList[i]
	if swap and d <= 0 and g.set1 ~= false then
		local ok2, o2 = pcall(f, { mainSocketGroup = i, weaponSet = 2 }, true)
		if ok2 and (o2.CombinedDPS or 0) > 0 then g.set1 = false; d = o2.CombinedDPS end
	end
	return d
end
local function gname(g) return g.ovName or (g.gemList[1] and g.gemList[1].nameSpec) end

-- Squire (Knight) : PoB ne le calcule pas. On le décrit comme un compagnon qui porte ses objets et utilise ses gemmes,
-- avec les règles des données du jeu : niveau du perso - 1, attributs = 6 par niveau de Summon Squire + qualité
-- + 25 par gemme demandant l'attribut (50 si elle n'en demande qu'un), +20 % de dégâts par compétence différente.
local SQ, SQSET = "SquireCompanionPlayer", 77
local SQUSES = { ["Weapon 1"] = true, ["Weapon 2"] = true, Helmet = true, ["Body Armour"] = true, Gloves = true, Boots = true }
local function newMod(...) return modLib.createMod(...) end
local SQT = {}   -- compétences du Squire : niveau de base et données d'origine
-- « +N to Level of all Melee Skills » sur un objet du Squire monte ses propres gemmes
local function allyLevels()
	local IT = build.itemsTab; local set = IT.itemSets[SQSET]; if not set then return end
	for _, t in ipairs(SQT) do
		local add = 0
		for slot in pairs(SQUSES) do
			local i = IT.items[set[slot].selItemId]
			for _, m in ipairs(i and i.modList or {}) do
				local v = m.name == "GemProperty" and m.value
				if type(v) == "table" and v.key == "level" and t.gem and calcLib.gemIsType(t.gem, v.keyword) then add = add + v.value end
			end
		end
		local L = math.min(math.max(t.L + add, 1), #t.src.levels)
		t.e.levels[1] = copyTable(t.src.levels[L]); t.e.levels[1].levelRequirement = 0
		for j, st in ipairs(t.src.statSets) do t.e.statSets[j].levels[1] = st.levels[L] or st.levels[#st.levels] end
	end
end
local function addAlly(a, level)
	SQT = {}
	local D, IT = build.data, build.itemsTab
	local sq = D.skills[SQ]; if not sq then return { "Summon Squire" } end
	local gemBy, lost = {}, {}
	for _, g in pairs(D.gems) do gemBy[g.name] = gemBy[g.name] or g end
	-- ses objets
	if not IT.itemSets[SQSET] then IT:NewItemSet(SQSET, "Squire"); table.insert(IT.itemSetOrderList, SQSET) end
	for slot, text in pairs(a.items or {}) do
		local item = SQUSES[slot] and new("Item"):Item(text)
		if item and item.base then IT:AddItem(item, true); IT.itemSets[SQSET][slot].selItemId = item.id else table.insert(lost, slot) end
	end
	-- ses gemmes : attributs et compétences
	local at, n, todo = { Str = 0, Dex = 0, Int = 0 }, 0, {}
	for _, grp in ipairs(a.skills or {}) do
		local first
		for l in grp:gmatch("[^\n]+") do
			local name, lv = l:match("^(.-) (%d+)/")
			local g = name and (gemBy[name] or gemBy[name:gsub(" Support$", "")])
			if g then
				local w = {}; for _, k in ipairs({ "Str", "Dex", "Int" }) do if (g["req" .. k] or 0) > 0 then table.insert(w, k) end end
				for _, k in ipairs(w) do at[k] = at[k] + (#w == 1 and 50 or 25) end
				if not first then first = true; n = n + 1; table.insert(todo, { name = name, lv = tonumber(lv) or 1, eff = g.grantedEffect or D.skills[g.grantedEffectId], sup = grp:match("\n(.+)$") }) end
			elseif name then table.insert(lost, name) end
		end
	end
	local LM = {}; for _, k in ipairs({ "Str", "Dex", "Int" }) do table.insert(LM, newMod("MinionModifier", "LIST", { mod = newMod(k, "BASE", nil) })) end
	sq.statSets[1].statMap.additional_all_attributes = LM
	sq.minionHasItemSet, sq.minionUses, sq.minionList = true, SQUSES, {}
	sq.statSets[1].baseMods = { newMod("SkillData", "LIST", { key = "minionLevelIsPlayerLevel", value = math.max(1, level - 1) }) }
	for i, t in ipairs(todo) do
		if t.eff then
			-- la gemme garde le niveau indiqué (sans cela le moteur prend le plus haut niveau permis au sbire)
			local sid, mid = "OvSquireSkill" .. i, "OvSquire" .. i
			local e = {}; for k, v in pairs(t.eff) do e[k] = v end
			local L = math.min(math.max(t.lv, 1), #e.levels); e.id, e.levels, e.statSets = sid, { copyTable(t.eff.levels[L]) }, {}
			e.levels[1].levelRequirement = 0
			for j, st in ipairs(t.eff.statSets) do local c = {}; for k, v in pairs(st) do c[k] = v end; c.levels = { st.levels[L] or st.levels[#st.levels] }; e.statSets[j] = c end
			D.skills[sid] = e
			D.minions[mid] = { name = "Squire", monsterTags = {}, life = 1, fireResist = 30, coldResist = 30, lightningResist = 30, chaosResist = 0, companionFireResist = 30, companionColdResist = 30, companionLightningResist = 30, companionChaosResist = 0,
				damage = 1, damageSpread = 0.2, attackTime = 1, attackRange = 11, accuracy = 1, critChance = 5, baseMovementSpeed = 37, skillList = { sid }, monsterCategory = "Humanoid", limit = "ActiveSquireLimit",
				modList = { newMod("Str", "BASE", at.Str, "Squire"), newMod("Dex", "BASE", at.Dex, "Squire"), newMod("Int", "BASE", at.Int, "Squire"), newMod("Damage", "MORE", 20 * n, "Squire") } }
			table.insert(sq.minionList, mid)
			table.insert(SQT, { e = e, src = t.eff, L = t.lv, gem = gemBy[t.name] })
			build.skillsTab:PasteSocketGroup(("skillId:" .. SQ .. " Summon Squire %d/%d  1%s"):format(a.gem or 1, a.q or 0, t.sup and "\n" .. t.sup or ""))
			local G = build.skillsTab.socketGroupList; G = G[#G]
			G.ovName = "Squire : " .. t.name
			local gi = G.gemList[1]; if gi then gi.skillMinion, gi.skillMinionItemSet = mid, SQSET; gi.skillMinionCalcs, gi.skillMinionItemSetCalcs = mid, SQSET end
		end
	end
	-- certaines compétences (à étapes, à charges) lisent les réglages de la gemme : on en donne une neutre à celles du Squire
	local C = build.calcsTab.calcs
	if not C.ovAlly then
		C.ovAlly = C.createActiveSkill
		C.createActiveSkill = function(e, ...) if not e.srcInstance and tostring(e.grantedEffect.id):find("^OvSquireSkill") then e.srcInstance = { level = 1, quality = 0 } end return C.ovAlly(e, ...) end
	end
	allyLevels()
	return lost
end

-- les supports posés sur une compétence du Squire se jugent sur cette compétence, pas sur « Summon Squire »
local canSup = calcLib.canGrantedEffectSupportActiveSkill
function calcLib.canGrantedEffectSupportActiveSkill(e, sk)
	local sm = sk.summonSkill
	if sm and sm.activeEffect.grantedEffect.id == SQ then sk.summonSkill = nil; local r = canSup(e, sk); sk.summonSkill = sm; return r end
	if sk.activeEffect.grantedEffect.id == SQ and not e.hidden then return false end
	return canSup(e, sk)
end

local nodeByName
-- même classe et mêmes passifs que la dernière fois : on garde l'arbre (les trois quarts du temps) et on vide seulement objets et gemmes
local kept, keptKey
local function reuse(req)
	local key = not req.ally and (req.class or "Ranger") .. "|" .. table.concat(req.passives or {}, ",") or nil
	local same = key and kept == build and keptKey == key
	kept, keptKey = nil, key   -- remis à la fin du calcul : après une erreur, on repart de zéro
	if not same then return false end
	wipeGlobalCache()
	local IT, ST = build.itemsTab, build.skillsTab
	for _, s in pairs(IT.slots) do if not s.nodeId then s:SetSelItemId(0) end end
	wipeTable(IT.items); wipeTable(IT.itemOrderList)
	ST:SetDisplayGroup(); wipeTable(ST.socketGroupList); ST:ResetUndo()
	return true
end
local function doBuild(req)
	local same = reuse(req)
	if not same then newBuild() end
	build.characterLevel = req.level or 1
	build.characterLevelAutoMode = false
	local spec = build.spec
	if not nodeByName then
		nodeByName = {}
		for id, node in pairs(spec.nodes) do if node.iname or node.stringId then nodeByName[node.iname or node.stringId] = id end end
	end
	local hashes, missing = {}, {}
	for _, n in ipairs(req.passives or {}) do
		local id = nodeByName[n]
		if id then table.insert(hashes, id) else table.insert(missing, n) end
	end
	if not same then
		spec:ImportFromNodeList(req.class or "Ranger", nil, nil, 0, hashes, {}, {}, {})
		spec:BuildAllDependsAndPaths()
	end
	for slot, text in pairs(req.items or {}) do
		local item = new("Item"):Item(text)
		if item and item.base then
			build.itemsTab:AddItem(item, true)
			local s = build.itemsTab.slots[slot]
			if s then s:SetSelItemId(item.id) end
		end
	end
	for i, grp in ipairs(req.skills or {}) do build.skillsTab:PasteSocketGroup(grp) end
	local allyLost = req.ally and addAlly(req.ally, req.level or 1) or nil
	-- pénalité de résistance de l'acte, bonus de quêtes et autres lignes en plus
	build.configTab.input.resistancePenalty = req.resPenalty or -60
	build.configTab.input.customMods = req.customMods or ""
	build.configTab:BuildModList()
	build.mainSocketGroup = 1
	if req.main then
		for i, g in ipairs(build.skillsTab.socketGroupList) do
			if gname(g) == req.main then build.mainSocketGroup = i end
		end
	end
	build.buildFlag = true
	runCallback("OnFrame")
	local main, all = req.main, nil
	local swap = hasSwap()
	if swap and not req.prefs and (build.calcsTab.mainOutput.CombinedDPS or 0) <= 0 and groupDps(calculator(), build.mainSocketGroup, true) > 0 then build.buildFlag = true; runCallback("OnFrame") end
	-- sort principal : le premier de la liste qui fait des dégâts, sinon celui qui en fait le plus
	if req.prefs then
		local calcFunc = calculator()
		local best, bestI, by = 0, nil, {}
		all = {}
		-- seulement les sorts lus par l'overlay (le moteur ajoute de lui-même le tir de base de l'arme)
		local mine = {}; for _, x in ipairs(req.skills or {}) do local n = x:match("^(.-) %d+/"); if n then mine[n] = true end end
		if req.ally then for _, g in ipairs(build.skillsTab.socketGroupList) do if g.ovName then mine[g.ovName] = true end end end
		main = nil
		-- un sort préféré qui fait des dégâts suffit : inutile de calculer tous les autres
		local idx = {}; for i, g in ipairs(build.skillsTab.socketGroupList) do local n = gname(g); if n and mine[n] and not idx[n] then idx[n] = i end end
		for _, p in ipairs(req.prefs) do
			if idx[p] and not by[p] then by[p] = { idx[p], groupDps(calcFunc, idx[p], swap) }; if by[p][2] > 0 then break end end
		end
		local found = false; for _, v in pairs(by) do if v[2] > 0 then found = true end end
		for i, g in ipairs(build.skillsTab.socketGroupList) do
			local n = gname(g)
			if not found and n and mine[n] then
				local d = groupDps(calcFunc, i, swap)
				table.insert(all, { n = n, dps = d }); by[n] = { i, d }
				if d > best and not n:find("^Herald") then best, bestI, main = d, i, n end
			end
		end
		for _, p in ipairs(req.prefs) do if by[p] and by[p][2] > 0 then bestI, main = by[p][1], p break end end
		if bestI then build.mainSocketGroup = bestI; build.buildFlag = true; runCallback("OnFrame") end
	end
	local o = build.calcsTab.mainOutput; dmg(o)
	-- le Squire, même quand c'est encore le perso qui tape : ses dégâts par compétence et ses attributs
	local sq
	if req.ally then
		sq = { skills = {} }; local f = calculator()
		for i, g in ipairs(build.skillsTab.socketGroupList) do if g.ovName then
			local ok, x = pcall(f, { mainSocketGroup = i }, true); local m = ok and x.Minion
			if m then table.insert(sq.skills, { n = g.ovName, dps = m.CombinedDPS or 0 }); sq.attr = { Str = m.Str, Dex = m.Dex, Int = m.Int } end
		end end
	end
	-- texte des nœuds pris : l'overlay en tire ce qui rend une stat inutile (noeuds.js)
	local tree = {}
	local seen = {}
	local function add(n) if n and not seen[n] and n.sd and #n.sd > 0 then seen[n] = true; table.insert(tree, { n = n.dn, l = n.sd }) end end
	for _, n in pairs(spec.allocNodes) do add(n) end
	-- un nœud pris mais détaché du reste (un passif manque dans le journal) compte quand même
	for _, id in ipairs(hashes) do add(spec.nodes[id]) end
	kept = keptKey and build or nil
	return { ok = true, base = pick(o), tree = tree, set = setOfGroup(build.skillsTab.socketGroupList[build.mainSocketGroup]), ally = o.ovAlly, squire = sq, allyLost = allyLost, missing = missing, groups = #build.skillsTab.socketGroupList, main = main, all = all }
end

local doCompare
-- objet pour le Squire : on le lui met, on recalcule, on remet l'ancien
local function doCompareAlly(req)
	local IT = build.itemsTab; local set = IT.itemSets[SQSET]; local s = set and set[req.slot]
	if not s then return { ok = false, err = "pas de Squire" } end
	local item = new("Item"):Item(req.text)
	if not item or not item.base then return { ok = false, err = "objet non reconnu" } end
	-- sans les sockets : req.ref = la pièce portée, sans ce que donnent ses runes
	local ref = req.ref and new("Item"):Item(req.ref); if ref and not ref.base then ref = nil end
	-- une arme à deux mains n'a pas de deuxième main : l'autre arme (ou le bouclier) est posée le temps de l'essai, et l'inverse
	local two = function(i) return i and i.base and i.base.tags and (i.base.tags.twohand or i.base.type == "Quarterstaff" or i.base.type == "Staff") end
	local other = req.slot == "Weapon 1" and set["Weapon 2"] or req.slot == "Weapon 2" and set["Weapon 1"] or nil; local oOld = other and other.selItemId
	local bare = false   -- bouclier ou 2e arme donnés alors qu'il tient une arme à deux mains : il la lâche, donc plus de dégâts
	local function put(i) IT:AddItem(i, true); s.selItemId = i.id
		if other then other.selItemId = oOld; local w1 = req.slot == "Weapon 1" and i or IT.items[oOld]; if req.slot == "Weapon 1" and two(w1) then other.selItemId = 0 end; if req.slot == "Weapon 2" and two(w1) then bare = true end end
	end
	local function out(i) IT.items[i.id] = nil; for k = #IT.itemOrderList, 1, -1 do if IT.itemOrderList[k] == i.id then table.remove(IT.itemOrderList, k) end end end
	local function run() allyLevels(); local f = calculator(); local o, by = f({}, true), {}
		for i, g in ipairs(build.skillsTab.socketGroupList) do if g.ovName then local ok, x = pcall(f, { mainSocketGroup = i }, true); by[g.ovName] = ok and x.CombinedDPS or 0 end end
		-- le perso tape encore lui-même : on mesure quand même le Squire, sur sa compétence la plus forte
		local g = build.skillsTab.socketGroupList[build.mainSocketGroup]; local p = pick(o)
		if not (g and g.ovName) then p.CombinedDPS = 0; for _, v in pairs(by) do p.CombinedDPS = math.max(p.CombinedDPS, v) end end
		return p, by end
	local old = s.selItemId
	local ok, base, b, nw, n = pcall(function()
		if ref then put(ref) end
		local b1, b2 = run()
		put(item)
		local n1, n2 = run()
		if bare then n1.CombinedDPS = 0; for k in pairs(n2) do n2[k] = 0 end end
		return b1, b2, n1, n2
	end)
	s.selItemId = old; if other then other.selItemId = oOld end; out(item); if ref then out(ref) end; allyLevels()
	if not ok then return { ok = false, err = tostring(base) } end
	local skills = {}
	local want = type(req.all) == "table" and {} or nil; if want then for _, x in ipairs(req.all) do want[x] = true end end
	for k, v in pairs(b) do if v > 0 and (not want or want[k]) then table.insert(skills, { n = k, base = v, new = n[k] or 0 }) end end
	return { ok = true, base = base, new = nw, skills = skills }
end

function doCompare(req)
	if req.ally then return doCompareAlly(req) end
	local item = new("Item"):Item(req.text)
	if not item or not item.base then return { ok = false, err = "objet non reconnu" } end
	local calcFunc, base = calculator()
	local ref = req.ref and new("Item"):Item(req.ref); if ref and not ref.base then ref = nil end
	-- arme d'un set : on calcule avec ce set, et avec un sort qui s'en sert (le principal s'il le peut)
	local L, ws, main = build.skillsTab.socketGroupList, hasSwap() and slotSet(req.slot) or slotSet(req.slot) == 2 and 2 or nil, nil
	local function o3(t) t.weaponSet = ws; t.mainSocketGroup = t.mainSocketGroup or main; return t end
	if ws and setOfGroup(L[build.mainSocketGroup]) ~= ws then
		local try = function(i) local ok, x = pcall(calcFunc, { mainSocketGroup = i, weaponSet = ws, repSlotName = req.slot, repItem = item }, true); return ok and x.CombinedDPS or 0 end
		local best = try(build.mainSocketGroup); main = best > 0 and build.mainSocketGroup or nil
		if not main then for i, g in ipairs(L) do if gname(g) and not (g.source or g.sourceItem) and setOfGroup(g) == ws then local d = try(i); if d > best then best, main = d, i end end end end
	end
	if ref then base = calcFunc(o3({ repSlotName = req.slot, repItem = ref }), true) elseif ws then base = calcFunc(o3({}), true) end
	local out = calcFunc(o3({ repSlotName = req.slot, repItem = item }), true)
	local skills
	if req.all then
		skills = {}
		local want = type(req.all) == "table" and {} or nil; if want then for _, n in ipairs(req.all) do want[n] = true end end
		for i, g in ipairs(L) do
			local n = gname(g)
			if n and (not want or want[n]) and (not ws or i == main or setOfGroup(g) == ws) then
				local ok1, b = pcall(calcFunc, { mainSocketGroup = i, weaponSet = ws, repSlotName = ref and req.slot or nil, repItem = ref }, true)
				local ok2, o = pcall(calcFunc, { mainSocketGroup = i, weaponSet = ws, repSlotName = req.slot, repItem = item }, true)
				if ok1 and ok2 and (b.CombinedDPS or 0) > 0 then table.insert(skills, { n = n, base = b.CombinedDPS, new = o.CombinedDPS or 0 }) end
			end
		end
	end
	return { ok = true, base = pick(base), new = pick(out), skills = skills, set = ws, with = main and gname(L[main]) or nil }
end

-- noeuds les plus rentables : chaque noeud atteignable en 1 à 5 points, gain par point
local function pct(a, b) return (b and b ~= 0) and ((a or 0) / b - 1) * 100 or 0 end
local function doNodes(req)
	local calcFunc, base = calculator()
	local res = {}
	for id, node in pairs(build.spec.nodes) do
		local d = node.pathDist or 1000
		if not node.alloc and d >= 1 and d <= (req.maxDist or 5) and node.path and not node.ascendancyName and node.type ~= "ClassStart" and node.type ~= "Mastery" and node.modKey ~= "" and not tostring(node.iname or ""):find("^QuestFlag") then
			local set = {}; for _, n in pairs(node.path) do set[n] = true end
			local out = calcFunc({ addNodes = set })
			local dps, ehp = pct(out.CombinedDPS, base.CombinedDPS), pct(out.TotalEHP, base.TotalEHP)
			if dps > 0.05 or ehp > 0.05 then
				table.insert(res, { id = node.iname or tostring(id), name = node.dn, dist = d, dps = dps, ehp = ehp, stats = node.sd, notable = node.type == "Notable" or node.isNotable })
			end
		end
	end
	local byD, byE = {}, {}
	for _, r in ipairs(res) do table.insert(byD, r); table.insert(byE, r) end
	table.sort(byD, function(a, b) return a.dps / a.dist > b.dps / b.dist end)
	table.sort(byE, function(a, b) return a.ehp / a.dist > b.ehp / b.dist end)
	local function top(t, n) local o = {}; for i = 1, math.min(n, #t) do o[i] = t[i] end return o end
	local guide = {}
	for _, n in ipairs(req.guide or {}) do
		local id = nodeByName[n]; local node = id and build.spec.nodes[id]
		if node and not node.alloc then
			local set = {}; for _, x in pairs(node.path or { node }) do set[x] = true end
			local out = calcFunc({ addNodes = set })
			table.insert(guide, { id = n, name = node.dn, dist = node.pathDist, dps = pct(out.CombinedDPS, base.CombinedDPS), ehp = pct(out.TotalEHP, base.TotalEHP), stats = node.sd })
			if #guide >= 3 then break end
		end
	end
	return { ok = true, dps = top(byD, 5), ehp = top(byE, 5), guide = guide }
end
-- supports : pour la compétence principale, quel support (parmi ceux proposés) rapporte le plus
local function doSupports(req)
	local cur = doBuild(req.build)
	local baseDps = (cur.base or {}).CombinedDPS or 0
	local groups = req.build.skills or {}
	local mi = req.mainIndex or 1
	local g = groups[mi]; if not g then return { ok = false, err = "pas de groupe" } end
	local lines = {}; for l in g:gmatch("[^\n]+") do table.insert(lines, l) end
	local sockets = req.sockets or (#lines - 1)
	local out = {}
	for _, cand in ipairs(req.cands or {}) do
		local has = false; for i = 2, #lines do if lines[i]:find(cand, 1, true) == 1 then has = true end end
		if not has then
			local best, bestRep = -1e9, nil
			local tries = {}
			if #lines - 1 < sockets then table.insert(tries, 0) end
			for i = 2, #lines do table.insert(tries, i) end
			for _, rep in ipairs(tries) do
				local L = {}; for i, l in ipairs(lines) do L[i] = l end
				if rep == 0 then table.insert(L, cand .. " 1/0  1") else L[rep] = cand .. " 1/0  1" end
				local b2 = {}; for k, v in pairs(req.build) do b2[k] = v end
				local sk = {}; for i, x in ipairs(groups) do sk[i] = x end; sk[mi] = table.concat(L, "\n"); b2.skills = sk
				local r = doBuild(b2)
				local d = pct((r.base or {}).CombinedDPS, baseDps)
				if d > best then best, bestRep = d, rep end
			end
			table.insert(out, { name = cand, dps = best, replace = bestRep and bestRep > 0 and lines[bestRep]:match("^(.-) %d+/") or nil })
		end
	end
	doBuild(req.build)
	table.sort(out, function(a, b) return a.dps > b.dps end)
	return { ok = true, list = out, baseDps = baseDps }
end

-- lecture d'un build exporté (XML) : objets portés, sorts et supports, passifs
local WSLOT = { "Weapon 1", "Weapon 2", "Helmet", "Body Armour", "Gloves", "Boots", "Amulet", "Ring 1", "Ring 2", "Belt", "Weapon 1 Swap", "Weapon 2 Swap" }
local function doImport(req)
	local function lines(list) local o = {}; for _, ml in ipairs(list or {}) do if not ml.disabled then
		local l = ml.range and itemLib.applyRange(ml.line, ml.range) or ml.line
		for x in l:gmatch("[^\n]+") do table.insert(o, { l = x, p = ml.prefix, s = ml.suffix, c = ml.custom, d = ml.desecrated, f = ml.fractured, k = ml.crafted, r = ml.rune }) end end end return o end
	if not req.xml:find("<PathOfBuilding2?[ >]") then return { ok = false, err = "xml" } end
	kept = nil   -- l'import remplace l'arbre et les réglages : le calcul suivant repart de zéro
	loadBuildFromXML(req.xml, "import")
	if not build or not build.itemsTab then return { ok = false, err = "build" } end
	local res = { ok = true, level = build.characterLevel, class = build.spec.curClassName, asc = build.spec.curAscendClassName, items = {}, skills = {}, passives = {} }
	for _, name in ipairs(WSLOT) do
		local s = build.itemsTab.slots[name]; local i = s and build.itemsTab.items[s.selItemId]
		if i and i.base then
			local o = { type = i.type or i.base.type, rarity = i.rarity, title = i.title, base = i.baseName, pre = i.namePrefix, suf = i.nameSuffix, q = i.quality, il = i.itemLevel, lvl = i.requirements and i.requirements.level,
				sockets = i.itemSocketCount or 0, corrupted = i.corrupted, mirrored = i.mirrored, implicit = lines(i.implicitModLines), enchant = lines(i.enchantModLines), rune = lines(i.runeModLines), explicit = lines(i.explicitModLines), affixes = {} }
			local w = i.weaponData and i.weaponData[1]
			if w and i.base.weapon then o.weapon = { pmin = w.PhysicalMin, pmax = w.PhysicalMax, crit = w.CritChance, aps = w.AttackRate, firemin = w.FireMin, firemax = w.FireMax, coldmin = w.ColdMin, coldmax = w.ColdMax, lightmin = w.LightningMin, lightmax = w.LightningMax, chaosmin = w.ChaosMin, chaosmax = w.ChaosMax } end
			if i.armourData and i.base.armour then o.armour = { ev = i.armourData.Evasion, ar = i.armourData.Armour, es = i.armourData.EnergyShield } end
			for _, side in ipairs({ "prefixes", "suffixes" }) do for _, a in ipairs(i[side] or {}) do
				local m = a.modId and a.modId ~= "None" and i.affixes and i.affixes[a.modId]
				if m then
					local rg, L = itemLib.getModLineRanges and itemLib.getModLineRanges(m, a.range or 0.5), {}
					for k, line in ipairs(m) do for x in itemLib.applyRange(line, rg and rg[k] or (type(a.range) == "number" and a.range or 0.5)):gmatch("[^\n]+") do table.insert(L, x) end end
					table.insert(o.affixes, { id = a.modId, t = m.type, n = m.affix, l = L, d = a.desecrated, f = a.fractured, k = a.crafted })
				end
			end end
			res.items[name] = o
		end
	end
	for _, g in ipairs(build.skillsTab.socketGroupList) do
		local o
		if not g.source and g.enabled ~= false then for _, gem in ipairs(g.gemList) do
			local e = gem.gemData and gem.gemData.grantedEffect or gem.grantedEffect
			if e and not e.fromItem then
				if e.support then if o then table.insert(o.sup, gem.nameSpec) end
				elseif not o then o = { n = gem.nameSpec, l = gem.level, q = gem.quality, sup = {}, default = gem.gemData and gem.gemData.tags and gem.gemData.tags.default or nil } end
			end
		end end
		if o then table.insert(res.skills, o) end
	end
	for id, n in pairs(build.spec.allocNodes) do
		if n.type ~= "ClassStart" and n.type ~= "AscendClassStart" and (n.iname or n.stringId) then table.insert(res.passives, n.iname or n.stringId) end
	end
	res.dps = build.calcsTab.mainOutput and build.calcsTab.mainOutput.CombinedDPS
	return res
end

reply({ ready = true })
for line in io.lines() do
	local ok, res = pcall(function()
		local req = json.decode(line)
		if not req then return { ok = false, err = "json" } end
		if req.cmd == "build" then return doBuild(req)
		elseif req.cmd == "compare" then return doCompare(req)
		elseif req.cmd == "nodes" then return doNodes(req)
		elseif req.cmd == "supports" then return doSupports(req)
		elseif req.cmd == "import" then return doImport(req)
		elseif req.cmd == "ping" then return { ok = true } end
		return { ok = false, err = "cmd" }
	end)
	if not ok then res = { ok = false, err = tostring(res) } end
	res.id = (json.decode(line) or {}).id
	reply(res)
	-- premier calcul envoyé : on rend la mémoire du chargement, puis on la rend plus tôt que le réglage d'origine de PoB (400)
	if not swept and res.ok then swept = true; collectgarbage("setpause", 130); collectgarbage() end
end
