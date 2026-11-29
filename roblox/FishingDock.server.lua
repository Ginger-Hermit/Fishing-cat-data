-- GLOWTIDE COVE (cave look + Fish Index). One Script in ServerScriptService. Press Play.
local Players = game:GetService("Players")
local Lighting = game:GetService("Lighting")
local Debris = game:GetService("Debris")
local function rgb(r, g, b) return Color3.fromRGB(r, g, b) end

-- Fish ---------------------------------------------------------------
local RAR = {
	Plain    = {c = rgb(210, 210, 210), v = 5,    rank = 1},
	Shiny  = {c = rgb(110, 220, 110), v = 12,   rank = 2},
	Glowing      = {c = rgb(90, 160, 255),  v = 30,   rank = 3},
	Dazzling      = {c = rgb(190, 110, 255), v = 90,   rank = 4},
	Fabled = {c = rgb(255, 190, 60),  v = 300,  rank = 5},
	Wondrous    = {c = rgb(255, 80, 90),   v = 1000, rank = 6},
	Lost    = {c = rgb(150, 150, 170), v = 5000, rank = 7},
}
-- Level 1 Catch Book: 12 fish. Fill it to unlock the dive.
local FISH = {
	{"Guppy", "Plain", 30}, {"Anchovy", "Plain", 28}, {"Goby", "Plain", 25},
	{"Tench", "Shiny", 15}, {"Wrasse", "Shiny", 13}, {"Blowfish", "Shiny", 11},
	{"Trout", "Glowing", 6}, {"Marlin", "Glowing", 5}, {"Moon Jelly", "Glowing", 4},
	{"Cuttlefish", "Dazzling", 2.5}, {"Lanternfish", "Dazzling", 1.5},
	{"Sunfish", "Fabled", 1},
}
local totalW = 0
for _, f in ipairs(FISH) do totalW += f[3] end

local RODS = {
	{name = "Stick Rod",  wait = 5, luck = 1,   price = 0},
	{name = "Wood Rod",   wait = 4, luck = 1.5, price = 80},
	{name = "Steel Rod",  wait = 3, luck = 2.5, price = 300},
	{name = "Golden Rod", wait = 2, luck = 4,   price = 1000},
}

-- Look: sunset at sea ---------------------------------------------
for _, o in ipairs(Lighting:GetChildren()) do
	if o:IsA("Atmosphere") or o:IsA("PostEffect") then o:Destroy() end
end
Lighting.ClockTime = 16.5
Lighting.Brightness = 2.5
Lighting.Ambient = rgb(140, 130, 120)
Lighting.OutdoorAmbient = rgb(150, 140, 130)
Lighting.FogColor = rgb(200, 220, 240)
Lighting.FogStart, Lighting.FogEnd = 400, 2000
local atm = Instance.new("Atmosphere")
atm.Density, atm.Color, atm.Decay, atm.Glare, atm.Haze = 0.25, rgb(255, 225, 200), rgb(120, 170, 230), 0.2, 0.4
atm.Parent = Lighting
local cc = Instance.new("ColorCorrectionEffect"); cc.TintColor, cc.Saturation = rgb(255, 250, 240), 0.1; cc.Parent = Lighting

local world = Instance.new("Model"); world.Name = "World"; world.Parent = workspace
local function part(name, size, pos, color, mat, shape, rot)
	local p = Instance.new("Part")
	p.Name, p.Size, p.Color = name, size, color
	p.Material = mat or Enum.Material.SmoothPlastic
	p.Shape = shape or Enum.PartType.Block
	p.CFrame = CFrame.new(pos) * (rot or CFrame.new())
	p.Anchored, p.TopSurface, p.BottomSurface = true, Enum.SurfaceType.Smooth, Enum.SurfaceType.Smooth
	p.Parent = world
	return p
end
local function glow(p, range, bright)
	local l = Instance.new("PointLight"); l.Range, l.Brightness, l.Color = range, bright, rgb(255, 210, 150); l.Parent = p
end
local function label(parent, text, size, offset)
	local base = parent.Position + Vector3.new(0, 0, 3)
	local post = part("SignPost", Vector3.new(0.4, offset, 0.4), base + Vector3.new(0, offset / 2 - 1, 0), rgb(95, 65, 40), Enum.Material.Wood)
	local board = part("SignBoard", Vector3.new(math.max(4, #text * 0.55), 1.6, 0.3), base + Vector3.new(0, offset - 1, 0), rgb(170, 125, 80), Enum.Material.WoodPlanks)
	post.CanCollide, board.CanCollide = false, false
	for _, face in ipairs({Enum.NormalId.Front, Enum.NormalId.Back}) do
		local g = Instance.new("SurfaceGui"); g.Face = face; g.Parent = board
		local t = Instance.new("TextLabel")
		t.Size, t.BackgroundTransparency, t.Text, t.TextScaled = UDim2.new(1, 0, 1, 0), 1, text, true
		t.Font, t.TextColor3 = Enum.Font.Fondamento, rgb(60, 35, 15)
		t.Parent = g
	end
end
local function surfaceText(p, text, color)
	for _, face in ipairs({Enum.NormalId.Back, Enum.NormalId.Front}) do
		local g = Instance.new("SurfaceGui"); g.Face = face; g.Parent = p
		local t = Instance.new("TextLabel")
		t.Size, t.BackgroundTransparency, t.Text, t.TextScaled = UDim2.new(1, 0, 1, 0), 1, text, true
		t.Font, t.TextColor3, t.TextStrokeTransparency = Enum.Font.Fondamento, color, 0
		t.Parent = g
	end
end
local function prompt(parent, action, object, dist)
	local pp = Instance.new("ProximityPrompt")
	pp.ActionText, pp.ObjectText, pp.MaxActivationDistance, pp.RequiresLineOfSight = action, object, dist or 12, false
	pp.Parent = parent
	return pp
end
local old = workspace:FindFirstChild("Baseplate"); if old then old:Destroy() end
for _, o in ipairs(workspace:GetDescendants()) do if o:IsA("SpawnLocation") then o:Destroy() end end

-- Sea and beach
local SAND, WOOD, DARK = rgb(240, 215, 160), rgb(150, 105, 65), rgb(95, 65, 40)
local T = workspace.Terrain
T:FillBlock(CFrame.new(0, -7, -145), Vector3.new(600, 12, 310), Enum.Material.Water)
T:FillBlock(CFrame.new(0, -16, -145), Vector3.new(600, 6, 310), Enum.Material.Sand) -- sea bed
T:FillBlock(CFrame.new(0, -6, 60), Vector3.new(240, 12, 100), Enum.Material.Sand) -- beach
for i = -6, 6 do T:FillBall(Vector3.new(i * 18, -9, 12 + math.random(-4, 4)), 9, Enum.Material.Sand) end -- soft shore
for i = -5, 5 do T:FillBall(Vector3.new(i * 24, 4, 108), 22, Enum.Material.Grass) end -- hills behind
for i = 1, 6 do T:FillBall(Vector3.new(math.random(-100, 100), -2, math.random(70, 90)), 6, Enum.Material.Grass) end
T.WaterColor, T.WaterTransparency = rgb(40, 190, 210), 0.4
T.WaterWaveSize, T.WaterWaveSpeed, T.WaterReflectance = 0.4, 10, 0.5

-- Pier with shell string-lights
for i = 0, 7 do
	local z = 7 - i * 6
	part("Plank", Vector3.new(8, 1, 6), Vector3.new(0, -0.5, z), WOOD, Enum.Material.WoodPlanks)
	for _, x in ipairs({-4.5, 4.5}) do
		part("PierPost", Vector3.new(1, 14, 1), Vector3.new(x, -5, z), DARK, Enum.Material.Wood)
		local shell = part("ShellLight", Vector3.new(1.2, 1.2, 1.2), Vector3.new(x, 2.6, z), rgb(255, 235, 200), Enum.Material.Neon, Enum.PartType.Ball)
		if i % 2 == 0 then glow(shell, 14, 1.5) end
	end
end
for _, x in ipairs({-4.5, 4.5}) do
	part("Rope", Vector3.new(0.2, 0.2, 48), Vector3.new(x, 2.1, -14), rgb(200, 170, 120), Enum.Material.Fabric)
end
part("FishDeck", Vector3.new(14, 1, 10), Vector3.new(0, -0.5, -43), WOOD, Enum.Material.WoodPlanks)

-- Sign arch over the pier
part("ArchPost", Vector3.new(1, 11, 1), Vector3.new(-5, 5, 12), DARK, Enum.Material.Wood)
part("ArchPost", Vector3.new(1, 11, 1), Vector3.new(5, 5, 12), DARK, Enum.Material.Wood)
surfaceText(part("SignBoard", Vector3.new(14, 3, 0.6), Vector3.new(0, 9.5, 12), WOOD, Enum.Material.WoodPlanks), "GLOWTIDE COVE", rgb(255, 245, 220))

-- Whale bones on the sand
local BONE = rgb(245, 240, 225)
for i = 0, 7 do
	local x = -62 + i * 4
	part("Spine", Vector3.new(3, 1.5, 1.5), Vector3.new(x, 0.8, 45), BONE, Enum.Material.Marble)
	local h = 8 - math.abs(i - 3.5)
	for _, s in ipairs({-1, 1}) do
		part("Rib", Vector3.new(0.8, h, 0.8), Vector3.new(x, h / 2, 45 + s * 2.5), BONE, Enum.Material.Marble, nil, CFrame.Angles(math.rad(s * 20), 0, 0))
	end
end
part("Skull", Vector3.new(7, 4, 5), Vector3.new(-32, 2, 45), BONE, Enum.Material.Marble)

-- Coral arch
for i = 0, 10 do
	local a = math.rad(i * 18)
	part("Coral", Vector3.new(2.5, 2.5, 2.5), Vector3.new(45 + math.cos(a) * 8, math.sin(a) * 10, 35),
		rgb(255, 120, 100):Lerp(rgb(255, 190, 120), (i % 3) / 3), Enum.Material.Sand, Enum.PartType.Ball)
end

-- Palms
local function palm(x, z)
	for s = 0, 4 do
		part("PalmTrunk", Vector3.new(1.4, 3, 1.4), Vector3.new(x + s * 0.5, 1.5 + s * 2.8, z), rgb(140, 100, 60), Enum.Material.Wood, nil, CFrame.Angles(0, 0, math.rad(-8)))
	end
	for k = 0, 4 do
		local a = math.rad(k * 72)
		part("Leaf", Vector3.new(9, 0.3, 2), Vector3.new(x + 2.5 + math.cos(a) * 4, 14, z + math.sin(a) * 4), rgb(70, 160, 70), Enum.Material.Grass, nil, CFrame.Angles(0, -a, math.rad(-15)))
	end
end
palm(-30, 62); palm(30, 64); palm(62, 50)

-- Floating message bottles
local bottles = {}
for i = 1, 6 do
	local b = part("Bottle", Vector3.new(2, 0.8, 0.8), Vector3.new(0, 0, 0), rgb(120, 200, 150), Enum.Material.Glass, Enum.PartType.Cylinder)
	b.Transparency, b.CanCollide = 0.3, false
	local x = math.random(-40, 40); if math.abs(x) < 10 then x += 20 end
	bottles[i] = {p = b, x = x, z = math.random(-70, -10), ph = i}
end
task.spawn(function()
	local t = 0
	while true do
		t += 0.05
		for _, b in ipairs(bottles) do
			b.p.CFrame = CFrame.new(b.x, -0.9 + math.sin(t + b.ph) * 0.3, b.z) * CFrame.Angles(0, b.ph, math.rad(math.sin(t + b.ph) * 12))
		end
		task.wait(0.05)
	end
end)

-- Clam stands, Captain's Desk, fishing spot -------------------------
local FLAT = CFrame.Angles(0, 0, math.rad(90))
local function clam(name, pos, color, text, action)
	local base = part(name, Vector3.new(2, 8, 8), pos, color, Enum.Material.SmoothPlastic, Enum.PartType.Cylinder, FLAT)
	part(name .. "Lid", Vector3.new(1, 8, 8), pos + Vector3.new(0, 3, 3), color:Lerp(rgb(255, 255, 255), 0.3), Enum.Material.SmoothPlastic, Enum.PartType.Cylinder,
		CFrame.Angles(math.rad(-55), 0, 0) * FLAT)
	part("Pearl", Vector3.new(1.8, 1.8, 1.8), pos + Vector3.new(0, 1.8, 0), rgb(255, 250, 240), Enum.Material.Glass, Enum.PartType.Ball)
	label(base, text, 170, 6)
	return prompt(base, action, text)
end
local sellPrompt = clam("SellClam", Vector3.new(-16, 1, 26), rgb(255, 160, 180), "Sell Fish", "Sell all")
local rodPrompt = clam("RodClam", Vector3.new(16, 1, 26), rgb(255, 205, 110), "Rod Shop", "Buy next rod")

local desk = part("CaptainsDesk", Vector3.new(7, 1, 4), Vector3.new(0, 3, 26), WOOD, Enum.Material.WoodPlanks)
for _, l in ipairs({{-3, -1.5}, {3, -1.5}, {-3, 1.5}, {3, 1.5}}) do
	part("DeskLeg", Vector3.new(0.6, 2.5, 0.6), Vector3.new(l[1], 1.25, 26 + l[2]), DARK, Enum.Material.Wood)
end
part("BookCover", Vector3.new(3.2, 0.3, 2.4), Vector3.new(0, 3.65, 26), rgb(140, 40, 40), Enum.Material.Fabric)
part("BookPages", Vector3.new(3, 0.3, 2.2), Vector3.new(0, 3.9, 26), rgb(245, 235, 205), Enum.Material.Fabric)
label(desk, "Catch Book", 170, 4)
local indexPrompt = prompt(desk, "Open / close", "Catch Book", 12)

local fishSpot = part("FishSpot", Vector3.new(3, 3, 3), Vector3.new(0, 1.5, -43), rgb(255, 255, 255))
fishSpot.Transparency, fishSpot.CanCollide = 1, false
label(fishSpot, "Fishing Spot", 170, 3)
local fishPrompt = prompt(fishSpot, "Cast line", "Fishing Spot")

local sp = Instance.new("SpawnLocation")
sp.Size, sp.Position, sp.Anchored, sp.Neutral = Vector3.new(6, 1, 6), Vector3.new(0, 0.5, 45), true, true
sp.Color, sp.Material = SAND, Enum.Material.Sand
sp.Parent = world

-- Players / Index ----------------------------------------------------
local caught, busy, guis = {}, {}, {}

local function luckOf(player)
	local n = 0
	for _ in pairs(caught[player] or {}) do n += 1 end
	return RODS[player:GetAttribute("Rod")].luck, n
end

local function refreshPanel(player)
	local g = guis[player]; if not g then return end
	local luck, n = luckOf(player)
	g.title.Text = string.format("CATCH BOOK  %d/%d   Rod luck x%.1f", n, #FISH, luck)
	for i, f in ipairs(FISH) do
		local r = RAR[f[2]]
		local odds = "1 in " .. tostring(math.floor(totalW / f[3] + 0.5))
		local name = caught[player][f[1]] and f[1] or "???"
		g.rows[i].Text = string.format('<font color="#%s">%s</font>  <font color="#7a6040">%s  %s</font>', r.c:Lerp(rgb(0, 0, 0), 0.4):ToHex(), name, odds, f[2])
	end
end

local function makePanel(player)
	local gui = Instance.new("ScreenGui"); gui.Name, gui.ResetOnSpawn, gui.Enabled = "IndexGui", false, false
	local f = Instance.new("Frame")
	f.Size, f.AnchorPoint, f.Position = UDim2.new(0, 340, 0, 430), Vector2.new(0.5, 0.5), UDim2.new(0.5, 0, 0.5, 0)
	f.BackgroundColor3, f.BackgroundTransparency = rgb(240, 228, 195), 0
	f.Parent = gui
	Instance.new("UICorner", f).CornerRadius = UDim.new(0, 12)
	local st = Instance.new("UIStroke", f); st.Color, st.Thickness = rgb(120, 85, 50), 3
	local title = Instance.new("TextLabel")
	title.Size, title.BackgroundTransparency, title.TextScaled = UDim2.new(1, 0, 0, 40), 1, true
	title.Font, title.TextColor3 = Enum.Font.Fondamento, rgb(90, 50, 20)
	title.Parent = f
	local sc = Instance.new("ScrollingFrame")
	sc.Size, sc.Position, sc.BackgroundTransparency = UDim2.new(1, -10, 1, -50), UDim2.new(0, 5, 0, 45), 1
	sc.CanvasSize, sc.ScrollBarThickness = UDim2.new(0, 0, 0, #FISH * 34), 6
	sc.Parent = f
	local ll = Instance.new("UIListLayout"); ll.Padding = UDim.new(0, 2); ll.Parent = sc
	local rows = {}
	for i = 1, #FISH do
		local r = Instance.new("TextLabel")
		r.Size, r.BackgroundColor3, r.BackgroundTransparency = UDim2.new(1, -8, 0, 32), rgb(225, 210, 170), 0.5
		r.RichText, r.TextScaled, r.Font = true, true, Enum.Font.Fondamento
		r.TextXAlignment, r.TextColor3 = Enum.TextXAlignment.Left, rgb(60, 35, 15)
		r.Parent = sc
		rows[i] = r
	end
	gui.Parent = player:WaitForChild("PlayerGui")
	guis[player] = {gui = gui, title = title, rows = rows}
end

local function setup(player)
	caught[player] = {}
	local ls = Instance.new("Folder"); ls.Name = "leaderstats"; ls.Parent = player
	local coins = Instance.new("IntValue"); coins.Name = "Coins"; coins.Parent = ls
	local fish = Instance.new("IntValue"); fish.Name = "Fish"; fish.Parent = ls
	player:SetAttribute("Rod", 1)
	player:SetAttribute("FishValue", 0)
	makePanel(player)
	refreshPanel(player)
end
Players.PlayerAdded:Connect(setup)
for _, p in ipairs(Players:GetPlayers()) do task.spawn(setup, p) end
Players.PlayerRemoving:Connect(function(p) caught[p], busy[p], guis[p] = nil, nil, nil end)

local function say(player, text, color)
	local head = player.Character and player.Character:FindFirstChild("Head")
	if not head then return end
	local o = head:FindFirstChild("Say"); if o then o:Destroy() end
	local b = Instance.new("BillboardGui")
	b.Name, b.Size, b.StudsOffset, b.AlwaysOnTop = "Say", UDim2.new(0, 260, 0, 40), Vector3.new(0, 3, 0), true
	local t = Instance.new("TextLabel")
	t.Size, t.BackgroundTransparency, t.Text, t.TextScaled = UDim2.new(1, 0, 1, 0), 1, text, true
	t.Font, t.TextColor3, t.TextStrokeTransparency = Enum.Font.Fondamento, color or rgb(255, 255, 255), 0
	t.Parent = b; b.Parent = head
	Debris:AddItem(b, 3)
end

local function rollFish(luck)
	local w, total = {}, 0
	for i, f in ipairs(FISH) do
		w[i] = f[3] * (RAR[f[2]].rank >= 3 and luck or 1)
		total += w[i]
	end
	local r = math.random() * total
	for i, f in ipairs(FISH) do
		r -= w[i]
		if r <= 0 then return f end
	end
	return FISH[1]
end

fishPrompt.Triggered:Connect(function(player)
	if busy[player] or not caught[player] then return end
	busy[player] = true
	say(player, "Waiting for a bite...")
	task.wait(RODS[player:GetAttribute("Rod")].wait + math.random() * 2)
	if player.Parent then
		local f = rollFish((luckOf(player)))
		local r = RAR[f[2]]
		player.leaderstats.Fish.Value += 1
		player:SetAttribute("FishValue", player:GetAttribute("FishValue") + r.v)
		local new = not caught[player][f[1]]
		caught[player][f[1]] = true
		say(player, (new and "NEW! " or "") .. f[1] .. " (" .. f[2] .. ") $" .. r.v, r.c)
		if new then
			refreshPanel(player)
			if select(2, luckOf(player)) == #FISH then
				task.delay(3, say, player, "Catch Book full! Dive into the whirlpool", rgb(120, 220, 255))
			end
		end
	end
	busy[player] = nil
end)

sellPrompt.Triggered:Connect(function(player)
	local v = player:GetAttribute("FishValue")
	if not v or v <= 0 then say(player, "No fish to sell!", rgb(255, 120, 120)) return end
	player.leaderstats.Coins.Value += v
	player.leaderstats.Fish.Value = 0
	player:SetAttribute("FishValue", 0)
	say(player, "Sold for $" .. v, rgb(120, 255, 140))
end)

rodPrompt.Triggered:Connect(function(player)
	local n = player:GetAttribute("Rod")
	local nxt = RODS[n + 1]
	if not nxt then say(player, "Best rod already!", rgb(255, 230, 90)) return end
	local coins = player.leaderstats.Coins
	if coins.Value < nxt.price then say(player, nxt.name .. " costs $" .. nxt.price, rgb(255, 120, 120)) return end
	coins.Value -= nxt.price
	player:SetAttribute("Rod", n + 1)
	refreshPanel(player)
	say(player, "Got the " .. nxt.name .. "!", rgb(120, 255, 140))
end)

indexPrompt.Triggered:Connect(function(player)
	local g = guis[player]; if not g then return end
	g.gui.Enabled = not g.gui.Enabled
	if g.gui.Enabled then
		refreshPanel(player)
		task.delay(15, function() if g.gui.Parent then g.gui.Enabled = false end end)
	end
end)

-- Go Deeper whirlpool (opens when the Catch Book is full) ---------
local WP = CFrame.new(15, -0.8, -44)
local whirl = part("Whirlpool", Vector3.new(0.4, 8, 8), WP.Position, rgb(90, 200, 255), Enum.Material.Neon, Enum.PartType.Cylinder, CFrame.Angles(0, 0, math.rad(90)))
whirl.CanCollide, whirl.Transparency = false, 0.3
label(whirl, "Go Deeper", 170, 3)
local divePrompt = prompt(whirl, "Dive", "Go Deeper", 14)
task.spawn(function()
	local a = 0
	while true do
		a += 4
		whirl.CFrame = WP * CFrame.Angles(0, math.rad(a), 0) * CFrame.Angles(0, 0, math.rad(90))
		task.wait(0.03)
	end
end)
divePrompt.Triggered:Connect(function(player)
	local _, n = luckOf(player)
	if n < #FISH then
		say(player, "Fill your Catch Book first! (" .. n .. "/" .. #FISH .. ")", rgb(255, 120, 120))
		return
	end
	say(player, "Book full! Kelp Maze comes next batch", rgb(120, 255, 140))
end)
