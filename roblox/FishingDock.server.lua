-- GLOWTIDE COVE (cave look + Fish Index). One Script in ServerScriptService. Press Play.
-- Delete GoofyMap from Studio: it doesn't fit the cave.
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

-- Look ---------------------------------------------------------------
for _, o in ipairs(Lighting:GetChildren()) do
	if o:IsA("Sky") or o:IsA("Atmosphere") then o:Destroy() end
end
Lighting.ClockTime = 0
Lighting.Brightness = 0.6
Lighting.Ambient = rgb(40, 100, 110)
Lighting.OutdoorAmbient = rgb(40, 100, 110)
Lighting.FogColor = rgb(8, 45, 60)
Lighting.FogStart, Lighting.FogEnd = 40, 220
local atm = Instance.new("Atmosphere"); atm.Density, atm.Color = 0.35, rgb(20, 120, 140); atm.Parent = Lighting
local cc = Instance.new("ColorCorrectionEffect"); cc.TintColor, cc.Saturation = rgb(190, 255, 255), 0.2; cc.Parent = Lighting
local bloom = Instance.new("BloomEffect"); bloom.Intensity, bloom.Threshold = 0.6, 1.2; bloom.Parent = Lighting

local world = Instance.new("Model"); world.Name = "World"; world.Parent = workspace
local function part(name, size, pos, color, mat, shape, rot)
	local p = Instance.new("Part")
	p.Name, p.Size, p.Color = name, size, color
	p.Material = mat or Enum.Material.Slate
	p.Shape = shape or Enum.PartType.Block
	p.CFrame = CFrame.new(pos) * (rot or CFrame.new())
	p.Anchored, p.TopSurface, p.BottomSurface = true, Enum.SurfaceType.Smooth, Enum.SurfaceType.Smooth
	p.Parent = world
	return p
end
local function glow(p, range, bright)
	local l = Instance.new("PointLight"); l.Range, l.Brightness, l.Color = range, bright, rgb(255, 190, 100); l.Parent = p
end
local old = workspace:FindFirstChild("Baseplate"); if old then old:Destroy() end

-- Cave room: ground around a pool
local ROCK, FLOOR = rgb(20, 70, 80), rgb(40, 110, 110)
part("GroundFront", Vector3.new(120, 10, 55), Vector3.new(0, -5, 32.5), FLOOR, Enum.Material.Cobblestone)
part("GroundBack", Vector3.new(120, 10, 8), Vector3.new(0, -5, -56), FLOOR, Enum.Material.Cobblestone)
part("GroundLeft", Vector3.new(35, 10, 57), Vector3.new(-42.5, -5, -23.5), FLOOR, Enum.Material.Cobblestone)
part("GroundRight", Vector3.new(35, 10, 57), Vector3.new(42.5, -5, -23.5), FLOOR, Enum.Material.Cobblestone)
part("PoolFloor", Vector3.new(50, 2, 57), Vector3.new(0, -8, -23.5), rgb(30, 90, 95), Enum.Material.Sand)
part("WallBack", Vector3.new(128, 60, 4), Vector3.new(0, 20, -60), ROCK)
part("WallFront", Vector3.new(128, 60, 4), Vector3.new(0, 20, 60), ROCK)
part("WallLeft", Vector3.new(4, 60, 128), Vector3.new(-60, 20, 0), ROCK)
part("WallRight", Vector3.new(4, 60, 128), Vector3.new(60, 20, 0), ROCK)
part("Ceiling", Vector3.new(128, 4, 128), Vector3.new(0, 50, 0), ROCK)
for i = 1, 14 do -- stalactites
	local h = math.random(6, 14)
	part("Stalactite", Vector3.new(h, 3, 3), Vector3.new(math.random(-50, 50), 48 - h / 2, math.random(-50, 50)), rgb(30, 90, 100),
		Enum.Material.Slate, Enum.PartType.Cylinder, CFrame.Angles(0, 0, math.rad(90)))
end

local T = workspace.Terrain
T:FillBlock(CFrame.new(0, -4, -23.5), Vector3.new(50, 7, 57), Enum.Material.Water)
T.WaterColor, T.WaterTransparency = rgb(30, 150, 170), 0.6
T.WaterWaveSize, T.WaterWaveSpeed, T.WaterReflectance = 0.25, 8, 0.3

-- Pier with glowing lanterns and a fishing platform
for i = 0, 6 do
	part("Plank", Vector3.new(8, 1, 6), Vector3.new(0, -0.5, 3 - i * 6), rgb(120, 85, 55), Enum.Material.Wood)
	if i % 2 == 0 then
		for _, x in ipairs({-4.5, 4.5}) do
			part("PierPost", Vector3.new(1, 9, 1), Vector3.new(x, -3.5, 3 - i * 6), rgb(70, 60, 40), Enum.Material.Wood)
			local lamp = part("Lantern", Vector3.new(1.6, 1.6, 1.6), Vector3.new(x, 1.5, 3 - i * 6), rgb(255, 190, 90), Enum.Material.Neon, Enum.PartType.Ball)
			glow(lamp, 16, 2)
		end
	end
end
part("FishPlatform", Vector3.new(14, 1, 10), Vector3.new(0, -0.5, -39), rgb(90, 130, 125), Enum.Material.Slate)
for _, e in ipairs({{14, 0.4, 0.4, 0, -44}, {14, 0.4, 0.4, 0, -34}, {0.4, 0.4, 10, -7, -39}, {0.4, 0.4, 10, 7, -39}}) do
	part("Glow", Vector3.new(e[1], e[2], e[3]), Vector3.new(e[4], 0.1, e[5]), rgb(255, 200, 120), Enum.Material.Neon)
end

-- Seaweed, lily pads, crates, boat
local function seaweed(x, z, base)
	local h = math.random(8, 16)
	for s = 0, 2 do
		part("Seaweed", Vector3.new(0.8, h / 3, 0.8), Vector3.new(x + s * 0.4, base + (s + 0.5) * h / 3, z), rgb(60, 170 + s * 20, 70),
			Enum.Material.Grass, nil, CFrame.Angles(0, 0, math.rad(8 * (s + 1) * (x % 2 == 0 and 1 or -1))))
	end
end
for i = 1, 10 do seaweed(math.random(-22, 22), math.random(-50, -10), -7) end
for i = 1, 14 do seaweed(math.random(-56, 56), math.random(10, 56), 0) end
for i = 1, 8 do
	local x, z = math.random(-22, 22), math.random(-30, -8)
	part("LilyPad", Vector3.new(0.3, 5, 5), Vector3.new(x, -0.4, z), rgb(60, 180, 90), Enum.Material.Grass, Enum.PartType.Cylinder, CFrame.Angles(0, 0, math.rad(90)))
	part("Flower", Vector3.new(1.2, 1.2, 1.2), Vector3.new(x, 0.2, z), rgb(255, 150, 220), Enum.Material.SmoothPlastic, Enum.PartType.Ball)
end
part("Boat", Vector3.new(7, 2, 13), Vector3.new(-14, -0.6, -12), rgb(70, 90, 50), Enum.Material.Wood, Enum.PartType.Ball)
part("Crate", Vector3.new(5, 5, 5), Vector3.new(-48, 2.5, 20), rgb(150, 115, 70), Enum.Material.Wood)
part("Crate", Vector3.new(4, 4, 4), Vector3.new(-44, 2, 24), rgb(140, 105, 60), Enum.Material.Wood)

-- Jellyfish (float and bob)
local jellies = {}
for i = 1, 5 do
	local m = Instance.new("Model"); m.Name = "Jelly"
	local body = Instance.new("Part")
	body.Shape, body.Size, body.Color, body.Material, body.Transparency = Enum.PartType.Ball, Vector3.new(7, 5, 7), rgb(255, 170, 230), Enum.Material.Neon, 0.35
	body.Anchored, body.CanCollide = true, false; body.Parent = m
	glow(body, 22, 2)
	for k = 0, 3 do
		local t = Instance.new("Part")
		t.Size, t.Color, t.Material, t.Transparency = Vector3.new(0.5, 6, 0.5), rgb(255, 170, 230), Enum.Material.Neon, 0.5
		t.CFrame = body.CFrame * CFrame.new(math.cos(k * 1.57) * 2, -5, math.sin(k * 1.57) * 2)
		t.Anchored, t.CanCollide = true, false; t.Parent = m
	end
	m.PrimaryPart = body
	m.Parent = world
	jellies[i] = {m = m, x = -45 + i * 20, y = 14 + (i % 3) * 5, z = -10 - i * 6, ph = i}
end
task.spawn(function()
	local t = 0
	while true do
		t += 0.03
		for _, j in ipairs(jellies) do
			j.m:PivotTo(CFrame.new(j.x + math.sin(t + j.ph) * 3, j.y + math.sin(t * 1.5 + j.ph) * 2, j.z))
		end
		task.wait(0.03)
	end
end)

-- Signs, stands, board ---------------------------------------------
local function label(parent, text, size, offset)
	local b = Instance.new("BillboardGui")
	b.Size, b.StudsOffset, b.AlwaysOnTop = UDim2.new(0, size, 0, 40), Vector3.new(0, offset, 0), true
	b.Parent = parent
	local t = Instance.new("TextLabel")
	t.Size, t.BackgroundTransparency, t.Text, t.TextScaled = UDim2.new(1, 0, 1, 0), 1, text, true
	t.Font, t.TextColor3, t.TextStrokeTransparency = Enum.Font.FredokaOne, rgb(255, 255, 255), 0
	t.Parent = b
end
local function surfaceText(p, text, color)
	local g = Instance.new("SurfaceGui"); g.Face = Enum.NormalId.Back; g.Parent = p
	local t = Instance.new("TextLabel")
	t.Size, t.BackgroundTransparency, t.Text, t.TextScaled = UDim2.new(1, 0, 1, 0), 1, text, true
	t.Font, t.TextColor3, t.TextStrokeTransparency = Enum.Font.FredokaOne, color, 0
	t.Parent = g
end
local title = part("Title", Vector3.new(44, 10, 1), Vector3.new(0, 34, -57.5), rgb(10, 35, 45), Enum.Material.SmoothPlastic)
surfaceText(title, "GLOWTIDE COVE", rgb(255, 255, 255))
local board = part("IndexBoard", Vector3.new(26, 15, 1), Vector3.new(-30, 14, -57.5), rgb(45, 15, 25), Enum.Material.SmoothPlastic)
surfaceText(board, "CATCH BOOK", rgb(255, 210, 80))
for _, e in ipairs({{26, 1, 0, 7.5}, {26, 1, 0, -7.5}}) do
	part("BoardGlow", Vector3.new(e[1], 0.5, 1.2), Vector3.new(-30, 14 + e[4], -57.5), rgb(255, 150, 110), Enum.Material.Neon)
end

local function prompt(parent, action, object, dist)
	local pp = Instance.new("ProximityPrompt")
	pp.ActionText, pp.ObjectText, pp.MaxActivationDistance, pp.RequiresLineOfSight = action, object, dist or 12, false
	pp.Parent = parent
	return pp
end
local function stand(name, pos, color, text, action)
	local p = part(name, Vector3.new(4, 5, 4), pos, color, Enum.Material.SmoothPlastic)
	label(p, text, 170, 4)
	return prompt(p, action, text)
end
local fishSpot = part("FishSpot", Vector3.new(3, 3, 3), Vector3.new(0, 1.5, -39), rgb(255, 255, 255))
fishSpot.Transparency, fishSpot.CanCollide = 1, false
label(fishSpot, "Fishing Spot", 170, 3)
local fishPrompt = prompt(fishSpot, "Cast line", "Fishing Spot")
local sellPrompt = stand("SellStand", Vector3.new(-14, 2.5, 22), rgb(220, 170, 40), "Sell Fish", "Sell all")
local rodPrompt = stand("RodShop", Vector3.new(14, 2.5, 22), rgb(170, 70, 70), "Rod Shop", "Buy next rod")
local indexPrompt = prompt(board, "Open / close", "Catch Book", 25)

local sp = Instance.new("SpawnLocation")
sp.Size, sp.Position, sp.Anchored, sp.Neutral = Vector3.new(6, 1, 6), Vector3.new(0, 0.5, 40), true, true
sp.Color = rgb(255, 190, 90); sp.Material = Enum.Material.Neon; sp.Parent = world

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
		g.rows[i].Text = string.format('<font color="#%s">%s</font>  <font color="#aaaaaa">%s  %s</font>', r.c:ToHex(), name, odds, f[2])
	end
end

local function makePanel(player)
	local gui = Instance.new("ScreenGui"); gui.Name, gui.ResetOnSpawn, gui.Enabled = "IndexGui", false, false
	local f = Instance.new("Frame")
	f.Size, f.AnchorPoint, f.Position = UDim2.new(0, 340, 0, 430), Vector2.new(0.5, 0.5), UDim2.new(0.5, 0, 0.5, 0)
	f.BackgroundColor3, f.BackgroundTransparency = rgb(40, 18, 25), 0.1
	f.Parent = gui
	Instance.new("UICorner", f).CornerRadius = UDim.new(0, 12)
	local st = Instance.new("UIStroke", f); st.Color, st.Thickness = rgb(255, 150, 110), 2
	local title = Instance.new("TextLabel")
	title.Size, title.BackgroundTransparency, title.TextScaled = UDim2.new(1, 0, 0, 40), 1, true
	title.Font, title.TextColor3 = Enum.Font.FredokaOne, rgb(255, 210, 80)
	title.Parent = f
	local sc = Instance.new("ScrollingFrame")
	sc.Size, sc.Position, sc.BackgroundTransparency = UDim2.new(1, -10, 1, -50), UDim2.new(0, 5, 0, 45), 1
	sc.CanvasSize, sc.ScrollBarThickness = UDim2.new(0, 0, 0, #FISH * 34), 6
	sc.Parent = f
	local ll = Instance.new("UIListLayout"); ll.Padding = UDim.new(0, 2); ll.Parent = sc
	local rows = {}
	for i = 1, #FISH do
		local r = Instance.new("TextLabel")
		r.Size, r.BackgroundColor3, r.BackgroundTransparency = UDim2.new(1, -8, 0, 32), rgb(30, 35, 60), 0.3
		r.RichText, r.TextScaled, r.Font = true, true, Enum.Font.GothamBold
		r.TextXAlignment, r.TextColor3 = Enum.TextXAlignment.Left, rgb(255, 255, 255)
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
	t.Font, t.TextColor3, t.TextStrokeTransparency = Enum.Font.FredokaOne, color or rgb(255, 255, 255), 0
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
local WP = CFrame.new(15, -0.4, -46)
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
