"""Rebuild the studio from the atlas export. Run via Blender's --python option."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

root = Path(__file__).resolve().parents[1]
work = root / ".dream-loop"
args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
view = args[0] if args else "studio"
width = int(args[1]) if len(args) > 1 else 1120
samples = int(args[2]) if len(args) > 2 else 12
car = "Golf" if view.lower().startswith("golf") else "C3" if view.lower().startswith("c3") else "Almera"
scene = bpy.context.scene
if bpy.app.background or "Maska" not in scene.objects:
    if not bpy.app.background:
        raise RuntimeError("Open the Almera export in a new scene first.")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=str(work / f"{car}.glb"), import_shading="NORMALS")
scene.render.engine = "CYCLES"
devices = bpy.context.preferences.addons["cycles"].preferences
for mode in ["OPTIX", "CUDA", "METAL", "HIP"]:
    try:
        devices.compute_device_type = mode
        devices.refresh_devices()
        if any(d.type == mode for d in devices.devices):
            for d in devices.devices:
                d.use = d.type == mode
            scene.cycles.device = "GPU"
            break
    except (TypeError, RuntimeError):
        pass
scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.008 if samples >= 64 else 0.05
scene.cycles.max_bounces = 9
scene.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
scene.cycles.diffuse_bounces = 4
scene.cycles.glossy_bounces = 5
scene.cycles.transparent_max_bounces = 10
scene.cycles.sample_clamp_indirect = 6
scene.render.resolution_x = width
scene.render.resolution_y = round(width * 0.625)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = -0.55
scene.world = bpy.data.worlds.new("Studio • ambient")
scene.world.use_nodes = True
scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (0.13, 0.143, 0.159, 1)


def material(name, color, roughness, metal=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = roughness
    p.inputs["Metallic"].default_value = metal
    return m


def finish(m, rgb, rough, metallic, coat=0, bump=0):
    nodes, links = m.node_tree.nodes, m.node_tree.links
    bs = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    bs.inputs["Base Color"].default_value = (*rgb, 1)
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Metallic"].default_value = metallic
    bs.inputs["Coat Weight"].default_value = coat
    bs.inputs["Coat Roughness"].default_value = 0.072
    if bump:
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 660
        noise.inputs["Detail"].default_value = 2.8
        tex = nodes.new("ShaderNodeTexCoord")
        links.new(tex.outputs["Object"], noise.inputs["Vector"])
        micro = nodes.new("ShaderNodeBump")
        micro.inputs["Strength"].default_value = 0.43
        micro.inputs["Distance"].default_value = bump
        links.new(noise.outputs["Fac"], micro.inputs["Height"])
        links.new(micro.outputs["Normal"], bs.inputs["Normal"])


# The web model uses a single skin for the windows. Use thin-sheet optics
# rather than a solid volume with two refractive boundaries.
def pane(m, clear=False):
    nodes, links = m.node_tree.nodes, m.node_tree.links
    nodes.clear()
    glass = nodes.new("ShaderNodeBsdfTransparent")
    glass.inputs["Color"].default_value = (0.96, 0.97, 0.99, 1) if clear else (0.51, 0.61, 0.59, 1)
    gloss = nodes.new("ShaderNodeBsdfAnisotropic")
    gloss.inputs["Roughness"].default_value = 0.037 if clear else 0.022
    # The export has mirrored panes. Calculate reflectance for either face.
    facing = nodes.new("ShaderNodeLayerWeight")
    falloff = nodes.new("ShaderNodeMath")
    falloff.operation = "POWER"
    falloff.inputs[1].default_value = 5
    links.new(facing.outputs["Facing"], falloff.inputs[0])
    fresnel = nodes.new("ShaderNodeMath")
    fresnel.operation = "MULTIPLY_ADD"
    fresnel.inputs[1].default_value = 0.84
    fresnel.inputs[2].default_value = 0.044
    links.new(falloff.outputs[0], fresnel.inputs[0])
    mix = nodes.new("ShaderNodeMixShader")
    links.new(fresnel.outputs[0], mix.inputs[0])
    links.new(glass.outputs[0], mix.inputs[1])
    links.new(gloss.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], nodes.new("ShaderNodeOutputMaterial").inputs[0])


presets = {
    "body": ((0.742, 0.742, 0.727), 0.22, 0.095, 0.99, 0.000025),
    "trim": ((0.017, 0.017, 0.018), 0.455, 0.01, 0, 0.0006),
    "black": ((0.005, 0.006, 0.007), 0.51, 0.02, 0, 0.00016),
    "rubber": ((0.022, 0.023, 0.024), 0.61, 0.0, 0, 0.00047),
    "coating": ((0.092, 0.088, 0.08), 0.61, 0.14, 0, 0.0013),
    "casting": ((0.335, 0.33, 0.31), 0.42, 0.66, 0, 0.0011),
    "steel": ((0.23, 0.245, 0.26), 0.36, 0.79, 0, 0.00018),
    "chrome": ((0.82, 0.85, 0.86), 0.114, 1),
    "alloy": ((0.56, 0.575, 0.59), 0.28, 0.78, 0.21, 0.00005),
    "leather": ((0.021, 0.02, 0.02), 0.42, 0, 0, 0.0005),
    "fabric": ((0.055, 0.058, 0.063), 0.91, 0, 0, 0.001),
    "amber": ((0.99, 0.224, 0.018), 0.23, 0.18, 0.7),
    "red": ((0.39, 0.012, 0.008), 0.235, 0.12, 0.43),
}
if car == "Golf":
    presets["body"] = ((0.008, 0.014, 0.084), 0.22, 0.46, 0.98, 0.000025)
if car == "C3":
    presets["body"] = ((0.008, 0.13, 0.43), 0.25, 0.46, 0.98, 0.000025)
shared = {}
for obj in list(scene.objects):
    if obj.type != "MESH":
        continue
    m = obj.data.materials[0]
    key = m.name.split(".")[0]
    if key in shared:
        obj.data.materials[0] = shared[key]
    elif key in presets:
        finish(m, *presets[key])
        shared[key] = m
    elif key in {"glass", "Solar blue automotive glass", "Smoked heated glass", "Neutral smoke solar glass"}:
        pane(m)
        shared[key] = m
    else:
        bs = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bs and bs.inputs["Alpha"].default_value < 0.99:
            pane(m, True)


# Share the atlas's woven upholstery. Project along the seat and backrest,
# wrapping inside the upper-right tile with a small bleed margin.
m = shared["fabric"]
nodes, links = m.node_tree.nodes, m.node_tree.links
fabric = nodes.new("ShaderNodeTexImage")
fabric.image = bpy.data.images.load(str(root / "public" / "materials.jpg"))
coord = nodes.new("ShaderNodeTexCoord")
split = nodes.new("ShaderNodeSeparateXYZ")
links.new(coord.outputs["Object"], split.inputs[0])
length = nodes.new("ShaderNodeMath")
length.operation = "ADD"
links.new(split.outputs[0], length.inputs[0])
links.new(split.outputs[2], length.inputs[1])
uv = nodes.new("ShaderNodeCombineXYZ")
links.new(length.outputs[0], uv.inputs[1])
links.new(split.outputs[1], uv.inputs[0])


def vector(op, value, src):
    node = nodes.new("ShaderNodeVectorMath")
    node.operation = op
    links.new(src, node.inputs[0])
    node.inputs[1].default_value = value
    return node.outputs[0]


scaled = vector("MULTIPLY", (5, 5, 5), uv.outputs[0])
tile = vector("FRACTION", (0, 0, 0), scaled)
links.new(
    vector("ADD", (0.509, 0.509, 0), vector("MULTIPLY", (0.482, 0.482, 0), tile)), fabric.inputs[0]
)
tint = nodes.new("ShaderNodeMixRGB")
tint.blend_type = "MULTIPLY"
tint.inputs[0].default_value = 1
# Match the blue-grey seat cloth exported from the interactive viewer.
tint.inputs[2].default_value = (0.18, 0.31, 0.44, 1)
links.new(fabric.outputs[0], tint.inputs[1])
bs = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
links.new(tint.outputs[0], bs.inputs["Base Color"])
links.new(fabric.outputs[0], next(n for n in nodes if n.type == "BUMP").inputs["Height"])

# Emboss the assumed tire size on the sidewalls. No invented vendor or series.

lettering = material("Sidewall • relief", (0.027, 0.028, 0.029), 0.58)
for tire in list(scene.objects):
    if not tire.name.endswith("/ rubber") or not tire.name.startswith("Koło"):
        continue
    center = tire.matrix_world @ (sum((Vector(c) for c in tire.bound_box), Vector()) / 8)
    side = 1 if center.y > 0 else -1
    text = "" if car == "Golf" else "175/65 R14" if car == "C3" else "185/65 R15"
    for i, letter in enumerate(text):
        if letter == " ":
            continue
        a = (i - (len(text) - 1) * 0.5) * 0.064
        font = bpy.data.curves.new("Size", "FONT")
        font.body = letter
        font.size = 0.0225
        font.extrude = 0.00085
        font.bevel_depth = 0.00019
        font.align_x = "CENTER"
        font.align_y = "CENTER"
        glyph = bpy.data.objects.new("Relief " + letter, font)
        scene.collection.objects.link(glyph)
        glyph.data.materials.append(lettering)
        glyph.location = center + Vector(
            (-side * 0.244 * math.sin(a), side * 0.0922, 0.244 * math.cos(a))
        )
        glyph.rotation_euler = (
            Matrix.Rotation(-side * a, 4, "Y")
            @ Matrix.Rotation(math.pi if side > 0 else 0, 4, "Z")
            @ Matrix.Rotation(math.pi / 2, 4, "X")
        ).to_euler()
        glyph.parent = tire
        glyph.matrix_parent_inverse = tire.matrix_world.inverted()


def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat("-Z", "Y").to_euler()


def light(name, pos, size, power, at=(0, 0, 0.6), color=(1, 1, 1)):
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "RECTANGLE"
    data.size, data.size_y = size
    data.energy = power
    data.color = color
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    if not name.startswith("Bounce"):
        obj.visible_glossy = False
    obj.location = pos
    aim(obj, at)
    return obj


# A continuous sweep avoids a hard horizon behind the paint.
floor = material("Warm grey • cyclorama", (0.049, 0.056, 0.065), 0.285)
curve = [(-15, -0.002), (3.3, -0.002)]
for i in range(1, 33):
    a = math.pi * i / 64
    curve.append((3.3 + 2.7 * math.sin(a), 2.698 - 2.7 * math.cos(a)))
curve.append((6, 12))
mesh = bpy.data.meshes.new("Cyclorama")
mesh.from_pydata(
    [(x, y, z) for y, z in curve for x in (-19, 19)],
    [],
    [(i, i + 1, i + 3, i + 2) for i in range(0, len(curve) * 2 - 2, 2)],
)
obj = bpy.data.objects.new("Studio floor", mesh)
scene.collection.objects.link(obj)
obj.rotation_euler.z = -0.72
obj.data.materials.append(floor)
for face in mesh.polygons:
    face.use_smooth = True
light("Key • overhead", (-1.3, -1.7, 5.5), (5.4, 1.24), 472, color=(1, 0.965, 0.91))
light("Softbox • front", (-4.4, 0.4, 2.7), (1.6, 3.8), 197, (-1.45, 0, 0.49))
light("Rim • cool", (1.0, 2.5, 3.7), (4.5, 0.65), 806, color=(0.86, 0.92, 1))
light("Strip • contour", (2.95, -3.0, 2.65), (4.3, 0.46), 97, (0.3, 0, 1.0))
light("Sweep • background", (1.4, 1.2, 3.0), (4.1, 1.6), 510, (4.1, 4.7, 1.9))
light("Bounce • chrome", (-4.4, -3.3, 1.3), (2.5, 1.0), 82, (-1.6, 0, 0.4))


# Feathered reflection cards on independent glossy rays. The studio lights
# above still determine surface illuminance and cast contact shadows.
def silk(name, pos, size, strength, at):
    bpy.ops.mesh.primitive_plane_add(size=1, location=pos)
    card = bpy.context.object
    card.name = name
    card.scale = (size[0], size[1], 1)
    aim(card, at)
    card.visible_camera = card.visible_diffuse = card.visible_shadow = False
    card.visible_transmission = False
    m = material(name, (1, 1, 1), 1)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    uv = nodes.new("ShaderNodeTexCoord")
    axis = nodes.new("ShaderNodeSeparateXYZ")
    links.new(uv.outputs["UV"], axis.inputs[0])

    def op(mode, first, second=0):
        node = nodes.new("ShaderNodeMath")
        node.operation = mode
        links.new(first, node.inputs[0])
        if isinstance(second, (int, float)):
            node.inputs[1].default_value = second
        else:
            links.new(second, node.inputs[1])
        return node.outputs[0]

    def soft(x, n):
        return op("POWER", op("SINE", op("MULTIPLY", x, math.pi)), n)

    emission = nodes.new("ShaderNodeEmission")
    val = op("MULTIPLY", soft(axis.outputs[0], 0.48), soft(axis.outputs[1], 1.7))
    links.new(op("MULTIPLY", val, strength), emission.inputs[1])
    # Fade to a clear edge so one card cannot cast a dark rectangle
    # across another in the windscreen and the curved lamp lenses.
    overlay = nodes.new("ShaderNodeAddShader")
    links.new(emission.outputs[0], overlay.inputs[0])
    links.new(nodes.new("ShaderNodeBsdfTransparent").outputs[0], overlay.inputs[1])
    links.new(overlay.outputs[0], nodes.get("Material Output").inputs[0])
    card.data.materials.append(m)


silk("Windshield silk", (-0.5, 2.4, 4.0), (6.6, 4.2), 3.7, (0, 0, 0.7))
silk("Shoulder silk", (2.7, -3.6, 2.8), (7.5, 2.1), 4.1, (0.5, 0, 1.0))
silk("Body sweep", (4.2, -2.8, 0.7), (5.4, 0.92), 6.7, (0, 0, 0.6))
silk("Key reflection", (1.4, 0.67, 3.82), (3.4, 0.95), 3.8, (-1.35, 0, 0.8))
silk("Front reflection", (-3.85, 2.85, 1.36), (2.1, 0.61), 4.1, (-1.5, 0, 0.6))
cam = bpy.data.objects.new(f"{car} • studio camera", bpy.data.cameras.new("Studio"))
scene.collection.objects.link(cam)
scene.camera = cam
cam.location = (-7.33, -7.05, 2.42)
cam.data.lens = 80
cam.data.clip_start = 0.01
aim(cam, (-0.155, 0, 0.68))
rear_view = view.endswith("rear") or (car == "Golf" and view.endswith("studio"))
if rear_view:
    # Turn the seamless backdrop around so it stays behind the vehicle.
    scene.objects["Studio floor"].rotation_euler.z += math.pi
    # The front bounce panel intersects the reversed cyclorama.
    scene.objects["Bounce • chrome"].hide_render = True
    light("Rear sweep", (-1.6, -1.5, 3.1), (4.5, 2.0), 470, (-4.2, -4.7, 1.8))
    light("Tailgate fill", (4.8, 1.6, 2.9), (2.1, 3.6), 238, (1.55, 0, .66))
if car == "Golf" and rear_view:
    cam.location = (4.39, 4.65, 2.45)
    cam.data.lens = 45
    aim(cam, (0.39, 0, 0.66))
    silk("Rear rim", (2.95, 4.1, 3.55), (5.0, .85), 4.0, (.7, 0, 1.16))
elif view.endswith("rear"):
    cam.location = (6.6, 6.9, 2.55)
    aim(cam, (.12, 0, .7))
# Inspection shots use the same car and hinges as the hero image.
if view.endswith("cabin"):
    scene.view_settings.exposure = 0.34
    cam.location = (0.191, -0.368, 0.902)
    cam.data.lens = 16.5
    light(
        "Bounce wheel", (0.15, -0.56, 0.98), (0.36, 0.34), 1.3, (-0.34, -0.4, 0.74), (1, 0.95, 0.89)
    )
    aim(cam, (-0.55, -0.177, 0.584))
    light("Cabin softbox", (0.15, 0.16, 1.21), (0.49, 0.39), 16.8, (-0.28, 0, 0.68))
    light("Cabin rim", (-0.34, -1.45, 1.25), (1.2, 0.6), 24, (-0.1, -0.28, 0.6), (0.87, 0.94, 1))
elif view.endswith("engine"):
    hood = scene.objects["Maska"]
    hood.matrix_world = hood.matrix_world @ Matrix.Rotation(1.06, 4, "Y")
    light("Bounce engine", (-1.35, 0.2, 1.92), (1.2, 0.23), 16, (-1.43, 0, 0.6))
    cam.location = (-2.92, -0.43, 2.46)
    cam.data.lens = 43
    aim(cam, (-1.466, 0, 0.608))
    light("Engine fill", (-2.2, 0, 1.36), (0.82, 1.42), 24, (-1.48, 0, 0.64), (0.94, 0.97, 1))
elif view.endswith("chassis"):
    scene.objects["Studio floor"].hide_render = True
    cam.location = (-0.42, -0.57, -5.7)
    cam.data.lens = 44
    aim(cam, (0, 0, 0.25))
    back = (cam.location - Vector((0, 0, 0.25))).normalized()
    right = Vector((0, -1, 0)).cross(back).normalized()
    up = back.cross(right)
    cam.rotation_euler = Matrix((right, up, back)).transposed().to_euler()
    silk("Hoist side", (-1, 1.65, -2), (3.4, 0.72), 5, (0, 0, 0))
    silk("Hoist edge", (1, -1.65, -2), (4.1, 0.42), 4, (0, 0, 0))
    light("Lift left", (-1.9, -1.2, -1.6), (1.8, 0.65), 169, (-1.22, 0, 0.3), (0.95, 0.97, 1))
    light("Lift rear", (1.7, 1.3, -1.85), (2.6, 0.72), 196, (0.95, 0, 0.22), (1, 0.94, 0.88))
    light("Lift fill", (0, 0.1, -3.3), (3.4, 1.6), 135)
scene.render.filepath = str(work / (view + ".png"))
if width >= 2000 and not view.endswith(("cabin", "engine", "chassis")):
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(work / f"{car}-Studio.blend"), compress=True)
bpy.ops.render.render(write_still=True)
