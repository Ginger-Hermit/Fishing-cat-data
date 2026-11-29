-- FISHING DOCK: one Script. Put it in ServerScriptService. Press Play.
local Players = game:GetService("Players")
local Debris = game:GetService("Debris")

local FISH = {
	{name = "Sardine",        value = 5,   weight = 50},
	{name = "Bass",           value = 12,  weight = 30},
	{name = "Salmon",         value = 25,  weight = 14},
	{name = "Golden Koi",     value = 80,  weight = 5},
	{name = "Treasure Shark", value = 250, weight = 1},
}
local RODS = {
	{name = "Stick Rod",   wait = 5, luck = 1, price = 0},
	{name = "Wood Rod",    wait = 4, luck = 2, price = 60},
	{name = "Steel Rod",   wait = 3, luck = 3, price = 200},
	{name = "Golden Rod",  wait = 2, luck = 5, price = 700},
}

-- World -------------------------------------------------------------
local function part(name, size, pos, color, material)
	local p = Instance.new("Part")
	p.Name, p.Size, p.Position = name, size, pos
	p.Color, p.Material = color, material or Enum.Material.Wood
	p.Anchored = true
	p.Parent = workspace
	return p
end

local old = workspace:FindFirstChild("Baseplate")
if old then old:Destroy() end

-- Real swimmable water (Terrain), with waves
local T = workspace.Terrain
T:FillBlock(CFrame.new(0, -4, 0), Vector3.new(400, 6, 400), Enum.Material.Water)
T.WaterColor = Color3.fromRGB(30, 150, 190)
T.WaterTransparency = 0.5
T.WaterWaveSize = 0.35
T.WaterWaveSpeed = 12
T.WaterReflectance = 0.6
part("SeaFloor", Vector3.new(400, 2, 400), Vector3.new(0, -8, 0), Color3.fromRGB(194, 178, 128), Enum.Material.Sand)

for i = 0, 7 do -- dock planks
	part("Plank", Vector3.new(10, 1, 6), Vector3.new(0, 0, -i * 6), Color3.fromRGB(139, 94, 60))
end
for i = 0, 7 do
	for _, x in ipairs({-4.5, 4.5}) do
		part("Post", Vector3.new(1, 8, 1), Vector3.new(x, -3, -i * 6), Color3.fromRGB(90, 60, 40))
	end
end
part("Beach", Vector3.new(40, 1, 30), Vector3.new(0, 0, 21), Color3.fromRGB(230, 210, 150), Enum.Material.Sand)

local spawn = Instance.new("SpawnLocation")
spawn.Size, spawn.Position, spawn.Anchored = Vector3.new(6, 1, 6), Vector3.new(0, 1, 14), true
spawn.Color, spawn.Neutral = Color3.fromRGB(255, 200, 80), true
spawn.Parent = workspace

local sky = Instance.new("Sky"); sky.Parent = game:GetService("Lighting")

local function stand(name, pos, color, label, action, hold)
	local p = part(name, Vector3.new(4, 5, 4), pos, color)
	local b = Instance.new("BillboardGui")
	b.Size, b.StudsOffset, b.AlwaysOnTop = UDim2.new(0, 160, 0, 40), Vector3.new(0, 4, 0), true
	b.Parent = p
	local t = Instance.new("TextLabel")
	t.Size, t.BackgroundTransparency = UDim2.new(1, 0, 1, 0), 1
	t.Text, t.TextScaled, t.Font = label, true, Enum.Font.FredokaOne
	t.TextColor3, t.TextStrokeTransparency = Color3.new(1, 1, 1), 0
	t.Parent = b
	local pp = Instance.new("ProximityPrompt")
	pp.ActionText, pp.ObjectText, pp.HoldDuration = action, label, hold or 0
	pp.MaxActivationDistance = 12
	pp.RequiresLineOfSight = false
	pp.Parent = p
	return pp
end

local fishPrompt = stand("FishSpot", Vector3.new(0, 3, -42), Color3.fromRGB(60, 160, 90), "Fishing Spot", "Cast line")
local sellPrompt = stand("SellStand", Vector3.new(-10, 3, 16), Color3.fromRGB(220, 170, 40), "Sell Fish", "Sell all")
local rodPrompt  = stand("RodShop", Vector3.new(10, 3, 16), Color3.fromRGB(170, 70, 70), "Rod Shop", "Buy next rod")

-- Player data -------------------------------------------------------
local busy = {}

local function say(player, text, color)
	local char = player.Character
	local head = char and char:FindFirstChild("Head")
	if not head then return end
	local old = head:FindFirstChild("Say"); if old then old:Destroy() end
	local b = Instance.new("BillboardGui")
	b.Name, b.Size, b.StudsOffset, b.AlwaysOnTop = "Say", UDim2.new(0, 240, 0, 40), Vector3.new(0, 3, 0), true
	local t = Instance.new("TextLabel")
	t.Size, t.BackgroundTransparency, t.Text = UDim2.new(1, 0, 1, 0), 1, text
	t.TextScaled, t.Font = true, Enum.Font.FredokaOne
	t.TextColor3, t.TextStrokeTransparency = color or Color3.new(1, 1, 1), 0
	t.Parent = b
	b.Parent = head
	Debris:AddItem(b, 3)
end

Players.PlayerAdded:Connect(function(player)
	local ls = Instance.new("Folder"); ls.Name = "leaderstats"; ls.Parent = player
	local coins = Instance.new("IntValue"); coins.Name = "Coins"; coins.Parent = ls
	local fish = Instance.new("IntValue"); fish.Name = "Fish"; fish.Parent = ls
	player:SetAttribute("Rod", 1)
	player:SetAttribute("FishValue", 0)
end)

-- Fishing -----------------------------------------------------------
local function rollFish(luck)
	local pool, total = {}, 0
	for i, f in ipairs(FISH) do
		local w = f.weight
		if i >= 3 then w = w * luck end -- better rod = rarer fish more often
		total += w
		pool[i] = w
	end
	local r = math.random() * total
	for i, f in ipairs(FISH) do
		r -= pool[i]
		if r <= 0 then return f end
	end
	return FISH[1]
end

fishPrompt.Triggered:Connect(function(player)
	if busy[player] then return end
	busy[player] = true
	local rod = RODS[player:GetAttribute("Rod")]
	say(player, "Waiting for a bite...")
	task.wait(rod.wait + math.random() * 2)
	if player.Parent then
		local f = rollFish(rod.luck)
		player.leaderstats.Fish.Value += 1
		player:SetAttribute("FishValue", player:GetAttribute("FishValue") + f.value)
		say(player, "Caught " .. f.name .. "! ($" .. f.value .. ")", Color3.fromRGB(255, 230, 90))
	end
	busy[player] = nil
end)

sellPrompt.Triggered:Connect(function(player)
	local v = player:GetAttribute("FishValue")
	if v <= 0 then say(player, "No fish to sell!", Color3.fromRGB(255, 120, 120)) return end
	player.leaderstats.Coins.Value += v
	player.leaderstats.Fish.Value = 0
	player:SetAttribute("FishValue", 0)
	say(player, "Sold for $" .. v, Color3.fromRGB(120, 255, 140))
end)

rodPrompt.Triggered:Connect(function(player)
	local n = player:GetAttribute("Rod")
	local nxt = RODS[n + 1]
	if not nxt then say(player, "Best rod already!", Color3.fromRGB(255, 230, 90)) return end
	local coins = player.leaderstats.Coins
	if coins.Value < nxt.price then
		say(player, nxt.name .. " costs $" .. nxt.price, Color3.fromRGB(255, 120, 120))
		return
	end
	coins.Value -= nxt.price
	player:SetAttribute("Rod", n + 1)
	say(player, "Got the " .. nxt.name .. "!", Color3.fromRGB(120, 255, 140))
end)
