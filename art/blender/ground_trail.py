"""Conform the island trail to the authored plateau before GLB export.

Run with Blender opening photography-hero-lowpoly.blend in the background.
"""

import os

import bpy


ROOT = "/Users/joelloh/Documents/photography-website"
ART = os.path.join(ROOT, "art", "blender")
CHECKPOINTS = os.path.join(ART, "checkpoints")
OUT = os.path.join(ROOT, "public", "models", "hero")
MASTER = os.path.join(ART, "photography-hero-lowpoly.blend")
CHECKPOINT = os.path.join(CHECKPOINTS, "15-trail-grounding.blend")
ISLAND_FILE = os.path.join(OUT, "floating-island.glb")


path = bpy.data.objects.get("ISL_Winding_Dirt_Path")
plateau = bpy.data.objects.get("ISL_Grass_Plateau")
island_collection = bpy.data.collections.get("HERO_Island")
if not path or not plateau or not island_collection:
    raise RuntimeError("Expected island path, plateau, and HERO_Island collection")

# The previous strip was authored as a horizontal ribbon, so it hovered above
# the lower portions of the gently crowned plateau. Project each trail vertex
# downward onto the plateau and retain a small clearance for clean shading.
for modifier in list(path.modifiers):
    if modifier.type == "SHRINKWRAP" and modifier.name.startswith("Trail ground"):
        path.modifiers.remove(modifier)

modifier = path.modifiers.new("Trail ground conform", "SHRINKWRAP")
modifier.target = plateau
modifier.wrap_method = "PROJECT"
modifier.use_project_z = True
modifier.use_negative_direction = True
modifier.offset = 0.018

bpy.context.view_layer.objects.active = path
path.select_set(True)
bpy.ops.object.modifier_apply(modifier=modifier.name)

os.makedirs(CHECKPOINTS, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=CHECKPOINT)
bpy.ops.wm.save_as_mainfile(filepath=MASTER)

bpy.ops.object.select_all(action="DESELECT")
for obj in island_collection.all_objects:
    obj.hide_set(False)
    obj.select_set(True)

bpy.ops.export_scene.gltf(
    filepath=ISLAND_FILE,
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_yup=True,
    export_materials="EXPORT",
    export_animations=False,
)

bpy.ops.object.select_all(action="DESELECT")
bpy.ops.wm.save_as_mainfile(filepath=MASTER)
print({"checkpoint": CHECKPOINT, "island": ISLAND_FILE, "path_modifiers": len(path.modifiers)})
