-- GOOFY MAP: second Script. Put it in ServerScriptService next to FishingDock. Press Play.
local function make(shape, name, size, cf, color, mat)
	local p = Instance.new("Part")
	p.Shape, p.Name, p.Size, p.CFrame = shape, name, size, cf
	p.Color, p.Material, p.Anchored = color, mat or Enum.Material.SmoothPlastic, true
	p.Parent = workspace
	return p
end
local B, S, C = Enum.PartType.Block, Enum.PartType.Ball, Enum.PartType.Cylinder
local function rgb(r, g, b) return Color3.fromRGB(r, g, b) end
local function at(x, y, z, rx, ry, rz)
	return CFrame.new(x, y, z) * CFrame.Angles(math.rad(rx or 0), math.rad(ry or 0), math.rad(rz or 0))
end

local function sign(text, cf)
	local p = make(B, "Sign", Vector3.new(10, 5, 1), cf, rgb(255, 240, 200), Enum.Material.Wood)
	local g = Instance.new("SurfaceGui"); g.Face = Enum.NormalId.Front; g.Parent = p
	local t = Instance.new("TextLabel")
	t.Size, t.BackgroundTransparency, t.Text = UDim2.new(1, 0, 1, 0), 1, text
	t.TextScaled, t.Font, t.TextColor3 = true, Enum.Font.FredokaOne, rgb(120, 40, 160)
	t.Parent = g
end

-- Island (grass blob behind the beach) ------------------------------
make(C, "Island", Vector3.new(4, 90, 90), at(0, -1.5, 62, 0, 0, 90), rgb(110, 200, 90), Enum.Material.Grass)
make(C, "Sand ring", Vector3.new(3, 100, 100), at(0, -2, 62, 0, 0, 90), rgb(235, 215, 150), Enum.Material.Sand)
-- keep grass on top of sand
make(C, "Island top", Vector3.new(1, 88, 88), at(0, 0.6, 62, 0, 0, 90), rgb(110, 200, 90), Enum.Material.Grass)

-- Wobbly trees (crooked trunk, round blobby top, googly eyes) --------
local function tree(x, z, lean)
	make(B, "Trunk", Vector3.new(2, 14, 2), at(x, 7, z, 0, 0, lean), rgb(150, 100, 60), Enum.Material.Wood)
	local top = make(S, "Leaves", Vector3.new(11, 11, 11), at(x - lean * 0.5, 16, z), rgb(60 + math.random(0, 80), 190, 70))
	for _, ex in ipairs({-1.8, 1.8}) do
		make(S, "Eye", Vector3.new(2.4, 2.4, 2.4), at(x - lean * 0.5 + ex, 17, z + 4.8), rgb(255, 255, 255))
		make(S, "Pupil", Vector3.new(1, 1, 1), at(x - lean * 0.5 + ex + math.random(-5, 5) / 10, 17, z + 5.8), rgb(0, 0, 0))
	end
end
for i, p in ipairs({{-26, 44}, {26, 46}, {-30, 70}, {30, 74}, {-8, 88}, {12, 92}}) do
	tree(p[1], p[2], (i % 2 == 0 and 12 or -12))
end

-- Giant rubber duck -------------------------------------------------
make(S, "Duck body", Vector3.new(16, 14, 18), at(0, 8, 68), rgb(255, 220, 40))
make(S, "Duck head", Vector3.new(9, 9, 9), at(0, 18, 62), rgb(255, 220, 40))
make(B, "Beak", Vector3.new(5, 1.5, 4), at(0, 17, 57.5), rgb(255, 130, 20))
for _, ex in ipairs({-2, 2}) do
	make(S, "Eye", Vector3.new(1.6, 1.6, 1.6), at(ex, 20, 58), rgb(0, 0, 0))
end
sign("DUCK HQ (no fish allowed)", at(0, 4, 48))

-- Crooked lighthouse ------------------------------------------------
local lx, lz = 42, 60
for i = 0, 5 do
	local col = (i % 2 == 0) and rgb(255, 80, 80) or rgb(255, 255, 255)
	make(C, "Tower", Vector3.new(5, 12 - i, 12 - i), at(lx + i * 1.6, 3 + i * 5, lz, 0, 0, 90), col)
end
local lamp = make(S, "Lamp", Vector3.new(6, 6, 6), at(lx + 10, 34, lz), rgb(255, 255, 140), Enum.Material.Neon)
local light = Instance.new("PointLight"); light.Range, light.Brightness = 40, 3; light.Parent = lamp
sign("It's not leaning. YOU are.", at(lx - 4, 4, lz - 12, 0, 20, 0))

-- Giant mushrooms ---------------------------------------------------
local function shroom(x, z, s)
	make(C, "Stem", Vector3.new(6 * s, 3 * s, 3 * s), at(x, 3 * s, z, 0, 0, 90), rgb(250, 240, 220))
	make(S, "Cap", Vector3.new(10 * s, 5 * s, 10 * s), at(x, 6.5 * s, z), rgb(230, 50, 120))
	for _, d in ipairs({{-2, 1}, {2, -1}, {0, 3}}) do
		make(S, "Dot", Vector3.new(1.5 * s, 1.5 * s, 1.5 * s), at(x + d[1] * s, 8.5 * s, z + d[2] * s), rgb(255, 255, 255))
	end
end
shroom(-44, 40, 1.5); shroom(-50, 58, 1); shroom(-38, 80, 2)

-- Bounce pads (boing!) ----------------------------------------------
local function bounce(x, z)
	local p = make(C, "Boing", Vector3.new(1, 8, 8), at(x, 1, z, 0, 0, 90), rgb(255, 120, 220), Enum.Material.Neon)
	local busy = false
	p.Touched:Connect(function(hit)
		local hrp = hit.Parent and hit.Parent:FindFirstChild("HumanoidRootPart")
		if hrp and not busy then
			busy = true
			hrp.AssemblyLinearVelocity = Vector3.new(0, 90, 0)
			task.wait(0.6)
			busy = false
		end
	end)
end
bounce(-14, 36); bounce(14, 36); bounce(0, 30)

-- Fish statue + spinning donut --------------------------------------
make(S, "Fish statue", Vector3.new(14, 8, 5), at(-18, 6, 38), rgb(90, 170, 255), Enum.Material.Marble)
make(B, "Fish tail", Vector3.new(1, 8, 8), at(-25.5, 6, 38, 0, 0, 45), rgb(90, 170, 255), Enum.Material.Marble)
sign("Big Fish Says Hi", at(-18, 3, 33))

local donut = make(C, "Donut", Vector3.new(3, 12, 12), at(20, 16, 40, 0, 0, 90), rgb(255, 170, 200))
task.spawn(function()
	local a = 0
	while true do
		a += 2
		donut.CFrame = at(20, 16 + math.sin(math.rad(a * 3)) * 3, 40, a, 0, 90)
		task.wait(0.03)
	end
end)
