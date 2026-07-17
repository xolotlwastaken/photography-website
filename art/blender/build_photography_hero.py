import bpy
import math
import os
from mathutils import Vector

ROOT = "/Users/joelloh/Documents/photography-website"
ART = os.path.join(ROOT, "art/blender")
CHECK = os.path.join(ART, "checkpoints")
PREV = os.path.join(ART, "previews")
OUT = os.path.join(ROOT, "public/models/hero")
for p in (ART, CHECK, PREV, OUT):
    os.makedirs(p, exist_ok=True)

def clean_scene():
    if bpy.context.object and bpy.context.object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for c in list(bpy.data.collections):
        if c.name != bpy.context.scene.collection.name:
            bpy.data.collections.remove(c)
    for d in (bpy.data.meshes, bpy.data.curves, bpy.data.armatures, bpy.data.cameras,
              bpy.data.lights, bpy.data.materials, bpy.data.actions):
        for x in list(d):
            if x.users == 0:
                d.remove(x)

def coll(name):
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c

def move_to(obj, collection):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    collection.objects.link(obj)

def mat(name, color, rough=.72, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*color, 1)
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = metallic
    return m

def apply_mat(o, material):
    if hasattr(o.data, 'materials'):
        o.data.materials.append(material)

def cube(name, loc, scale, material, collection, bevel=.08, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o=bpy.context.object; o.name=name; o.scale=scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod=o.modifiers.new('Intentional_Edge_Bevel','BEVEL'); mod.width=bevel; mod.segments=1
        bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=mod.name)
    apply_mat(o,material); move_to(o,collection)
    return o

def ico(name, loc, scale, material, collection, subdiv=1, rot=(0,0,0)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=1, location=loc, rotation=rot)
    o=bpy.context.object; o.name=name; o.scale=scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    apply_mat(o,material); move_to(o,collection)
    for p in o.data.polygons: p.use_smooth=False
    return o

def cyl(name, loc, radius, depth, material, collection, vertices=8, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot)
    o=bpy.context.object; o.name=name; apply_mat(o,material); move_to(o,collection)
    return o

def cone(name, loc, r1, r2, depth, material, collection, vertices=8, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o=bpy.context.object; o.name=name; apply_mat(o,material); move_to(o,collection)
    return o

def custom_mesh(name, verts, faces, material, collection):
    me=bpy.data.meshes.new(name+'_Mesh'); me.from_pydata(verts, [], faces); me.update()
    o=bpy.data.objects.new(name,me); collection.objects.link(o); apply_mat(o,material)
    for p in me.polygons: p.use_smooth=False
    return o

def aim(obj, target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()

def render(path, res=(1600,900), samples=32):
    sc=bpy.context.scene
    sc.render.resolution_x,resx=res[0],res[0]
    sc.render.resolution_y=res[1]
    sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG'
    sc.render.filepath=path
    if hasattr(sc,'eevee'): sc.eevee.taa_render_samples=samples
    bpy.ops.render.render(write_still=True)

def checkpoint(n):
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(CHECK,n), copy=True)

clean_scene()
scene=bpy.context.scene
scene.name='Photography_Hero_LowPoly'
scene.unit_settings.system='METRIC'
scene.render.engine='BLENDER_EEVEE'
scene.render.film_transparent=False
scene.world.color=(0.055,0.065,0.06)
scene.view_settings.look='AgX - Medium High Contrast'

C_CHAR=coll('HERO_Photographer'); C_CAM=coll('HERO_Camera'); C_ISL=coll('HERO_Island')
C_CLD=coll('HERO_Clouds'); C_PROP=coll('HERO_Props'); C_LGT=coll('HERO_Lighting'); C_SET=coll('HERO_RenderSetup')

IVORY=mat('MAT_Warm_Ivory',(0.82,0.76,0.62),.74)
SKIN=mat('MAT_Skin_Warm',(0.63,0.39,0.27),.78)
CHARCOAL=mat('MAT_Charcoal',(0.075,0.085,0.08),.67)
BLACK=mat('MAT_Camera_Black',(0.018,0.022,0.021),.48,.08)
OLIVE=mat('MAT_Muted_Olive',(0.25,0.31,0.18),.84)
OLIVE2=mat('MAT_Olive_Light',(0.38,0.43,0.25),.82)
ROCK=mat('MAT_Warm_Rock',(0.35,0.22,0.15),.9)
ROCK2=mat('MAT_Rock_Highlight',(0.47,0.31,0.20),.87)
CREAM=mat('MAT_Cloud_Cream',(0.91,0.87,0.76),.9)
HAIR=mat('MAT_Hair_Deep_Brown',(0.09,0.055,0.035),.8)
LENS=mat('MAT_Lens_Glass',(0.025,0.05,0.055),.23,.28)
ACCENT=mat('MAT_Brass_Accent',(0.42,0.28,0.11),.5,.22)

# Camera and lighting setup
bpy.ops.object.camera_add(location=(11,-18,9.2)); hero_cam=bpy.context.object; hero_cam.name='CAM_Hero_16x9'; move_to(hero_cam,C_SET)
hero_cam.data.lens=55; aim(hero_cam,(1.7,0,2.0)); scene.camera=hero_cam
for name,loc,energy,size,color in [
    ('LGT_Warm_Key',(3,-5,12),1300,5.0,(1.0,.76,.56)),
    ('LGT_Soft_Fill',(-7,-2,7),800,6.0,(.56,.68,1.0)),
    ('LGT_Rim',(6,4,8),1050,4.0,(1.0,.88,.65))]:
    bpy.ops.object.light_add(type='AREA',location=loc); l=bpy.context.object; l.name=name; l.data.energy=energy; l.data.shape='DISK'; l.data.size=size; l.data.color=color; aim(l,(1.5,0,2)); move_to(l,C_LGT)

# Stage 1 blockout
block_top=ico('BLOCKOUT_Island',(2,0,0.5),(4.1,3.1,.75),OLIVE,C_ISL,2)
block_body=cone('BLOCKOUT_Island_Rock',(2,0,-1.55),3.35,.55,4.2,ROCK,C_ISL,9)
block_head=ico('BLOCKOUT_Character',(2.65,0,4.2),(.55,.5,.62),SKIN,C_CHAR,1)
block_body_char=cube('BLOCKOUT_Character_Body',(2.65,0,3.0),(.55,.38,.9),IVORY,C_CHAR,.12)
render(os.path.join(PREV,'01-composition-blockout-1600x900.png'),(1600,900),24)
checkpoint('01-lowpoly-blockout.blend')
for o in [block_top,block_body,block_head,block_body_char]: bpy.data.objects.remove(o,do_unlink=True)

# Stage 2: character, built as a clean angular mascot
parts=[]
parts += [
    ico('CHR_Head',(2.75,-.05,4.75),(.61,.55,.68),SKIN,C_CHAR,2),
    ico('CHR_Hair_Crown',(2.75,.01,5.12),(.62,.55,.37),HAIR,C_CHAR,1),
    cube('CHR_Hair_Fringe',(2.75,-.51,5.10),(.41,.08,.06),HAIR,C_CHAR,.035,rot=(math.radians(-8),0,0)),
    cone('CHR_Neck',(2.75,0,4.15),.22,.26,.45,SKIN,C_CHAR,8),
    cone('CHR_Jacket_Torso',(2.75,0,3.35),.72,.52,1.45,IVORY,C_CHAR,8),
    cube('CHR_Shirt_Insert',(2.75,-.59,3.55),(.25,.07,.48),CHARCOAL,C_CHAR,.035),
    cone('CHR_Pants_Hips',(2.75,0,2.46),.62,.69,.48,CHARCOAL,C_CHAR,8),
]
# Minimal editorial face
for side in (-1,1):
    parts.append(ico('CHR_Eye_L' if side<0 else 'CHR_Eye_R',(2.75+side*.205,-.545,4.83),(.035,.025,.045),CHARCOAL,C_CHAR,1))
for side in (-1,1):
    parts.append(ico('CHR_Ear_L' if side<0 else 'CHR_Ear_R',(2.75+side*.59,-.02,4.78),(.12,.10,.18),SKIN,C_CHAR,1))
nose=cone('CHR_Nose',(2.75,-.59,4.66),.055,.025,.15,SKIN,C_CHAR,6,rot=(math.radians(90),0,0)); parts.append(nose)
mouth=cube('CHR_Mouth',(2.75,-.61,4.51),(.10,.018,.018),CHARCOAL,C_CHAR,.01); parts.append(mouth)
# Limbs have tapered segments and readable mitt hands
limb_specs=[
('Arm_Upper_L',(2.02,0,3.55),.22,.28,.92,IVORY,(0,math.radians(-12),math.radians(-10))),
('Arm_Lower_L',(1.82,-.08,2.85),.18,.22,.72,IVORY,(math.radians(-8),math.radians(-10),math.radians(-8))),
('Arm_Upper_R',(3.48,0,3.55),.22,.28,.92,IVORY,(0,math.radians(12),math.radians(10))),
('Arm_Lower_R',(3.68,-.08,2.85),.18,.22,.72,IVORY,(math.radians(-8),math.radians(10),math.radians(8))),
('Leg_Upper_L',(2.39,0,1.83),.28,.34,1.08,CHARCOAL,(0,0,math.radians(-2))),
('Leg_Lower_L',(2.38,0,1.00),.23,.28,.86,CHARCOAL,(0,0,math.radians(1))),
('Leg_Upper_R',(3.11,0,1.83),.28,.34,1.08,CHARCOAL,(0,0,math.radians(2))),
('Leg_Lower_R',(3.12,0,1.00),.23,.28,.86,CHARCOAL,(0,0,math.radians(-1))),]
for nm,loc,r1,r2,dep,ma,ro in limb_specs: parts.append(cone('CHR_'+nm,loc,r1,r2,dep,ma,C_CHAR,7,ro))
for nm,loc in [('Hand_L',(1.72,-.12,2.43)),('Hand_R',(3.78,-.12,2.43))]: parts.append(ico('CHR_'+nm,loc,(.24,.20,.25),SKIN,C_CHAR,1))
for nm,loc in [('Shoe_L',(2.38,-.18,.45)),('Shoe_R',(3.12,-.18,.45))]: parts.append(cube('CHR_'+nm,loc,(.31,.49,.19),BLACK,C_CHAR,.09))

# Armature, rigid low-poly bone parenting, and named attachment point
bpy.ops.object.armature_add(enter_editmode=True, location=(0,0,0)); rig=bpy.context.object; rig.name='RIG_Photographer'; rig.data.name='RIGDATA_Photographer'; move_to(rig,C_CHAR)
eb=rig.data.edit_bones; eb.remove(eb[0])
bone_defs={
'Root':((2.75,0,.35),(2.75,0,.75),None),'Hips':((2.75,0,.75),(2.75,0,2.55),'Root'),'Spine':((2.75,0,2.35),(2.75,0,4.15),'Hips'),'Head':((2.75,0,4.15),(2.75,0,5.25),'Spine'),
'UpperArm.L':((2.55,0,3.9),(2.02,0,3.35),'Spine'),'Forearm.L':((2.02,0,3.35),(1.72,-.1,2.45),'UpperArm.L'),
'UpperArm.R':((2.95,0,3.9),(3.48,0,3.35),'Spine'),'Forearm.R':((3.48,0,3.35),(3.78,-.1,2.45),'UpperArm.R'),
'Thigh.L':((2.45,0,2.45),(2.39,0,1.45),'Hips'),'Shin.L':((2.39,0,1.45),(2.38,0,.52),'Thigh.L'),
'Thigh.R':((3.05,0,2.45),(3.11,0,1.45),'Hips'),'Shin.R':((3.11,0,1.45),(3.12,0,.52),'Thigh.R'),
'Camera.Hand':((3.78,-.1,2.45),(3.78,-.45,2.20),'Forearm.R')}
for n,(h,t,p) in bone_defs.items():
    b=eb.new(n); b.head=h; b.tail=t
    if p: b.parent=eb[p]
bpy.ops.object.mode_set(mode='OBJECT')

attach=bpy.data.objects.new('ATTACH_Camera_Hand',None); C_CHAR.objects.link(attach); attach.empty_display_type='PLAIN_AXES'; attach.empty_display_size=.18
attach.parent=rig; attach.parent_type='BONE'; attach.parent_bone='Camera.Hand'; attach.location=(0,0,0)

def bone_parent(obj,bone):
    world=obj.matrix_world.copy(); obj.parent=rig; obj.parent_type='BONE'; obj.parent_bone=bone; obj.matrix_world=world
bone_map={'CHR_Head':'Head','CHR_Hair_Crown':'Head','CHR_Hair_Fringe':'Head','CHR_Eye_L':'Head','CHR_Eye_R':'Head','CHR_Ear_L':'Head','CHR_Ear_R':'Head','CHR_Nose':'Head','CHR_Mouth':'Head','CHR_Neck':'Spine','CHR_Jacket_Torso':'Spine','CHR_Shirt_Insert':'Spine','CHR_Pants_Hips':'Hips',
'CHR_Arm_Upper_L':'UpperArm.L','CHR_Arm_Lower_L':'Forearm.L','CHR_Hand_L':'Forearm.L','CHR_Arm_Upper_R':'UpperArm.R','CHR_Arm_Lower_R':'Forearm.R','CHR_Hand_R':'Forearm.R','CHR_Leg_Upper_L':'Thigh.L','CHR_Leg_Lower_L':'Shin.L','CHR_Shoe_L':'Shin.L','CHR_Leg_Upper_R':'Thigh.R','CHR_Leg_Lower_R':'Shin.R','CHR_Shoe_R':'Shin.R'}
for o in parts:
    if o.name in bone_map: bone_parent(o,bone_map[o.name])

def make_action(name, end, poses):
    act=bpy.data.actions.new(name); rig.animation_data_create(); rig.animation_data.action=act
    for pb in rig.pose.bones: pb.rotation_mode='XYZ'; pb.rotation_euler=(0,0,0); pb.location=(0,0,0); pb.scale=(1,1,1)
    rig.location=(0,0,0)
    for frame,data in poses:
        for bone,channel,val in data:
            if bone=='OBJECT':
                setattr(rig,channel,val); rig.keyframe_insert(data_path=channel,frame=frame)
            else:
                pb=rig.pose.bones[bone]; setattr(pb,channel,val); pb.keyframe_insert(data_path=channel,frame=frame)
    act.frame_start=1; act.frame_end=end
    rig.animation_data.action=None
    return act

R=lambda x: math.radians(x)
actions=[]
actions.append(make_action('Idle',48,[(1,[('Spine','rotation_euler',(0,0,R(-1)))]),(24,[('Spine','rotation_euler',(R(1.5),0,R(1))),('Head','rotation_euler',(0,R(-2),0))]),(48,[('Spine','rotation_euler',(0,0,R(-1))),('Head','rotation_euler',(0,0,0))])]))
actions.append(make_action('TakePhoto',72,[(1,[('UpperArm.L','rotation_euler',(0,0,0)),('UpperArm.R','rotation_euler',(0,0,0))]),(20,[('UpperArm.L','rotation_euler',(R(-55),R(-8),R(-28))),('Forearm.L','rotation_euler',(R(-55),0,R(-18))),('UpperArm.R','rotation_euler',(R(-62),R(8),R(30))),('Forearm.R','rotation_euler',(R(-58),0,R(18)))]),(38,[('Head','rotation_euler',(R(-4),0,0)),('Spine','rotation_euler',(R(-2),0,0))]),(42,[('Spine','rotation_euler',(R(1),0,0))]),(72,[('UpperArm.L','rotation_euler',(0,0,0)),('Forearm.L','rotation_euler',(0,0,0)),('UpperArm.R','rotation_euler',(0,0,0)),('Forearm.R','rotation_euler',(0,0,0)),('Head','rotation_euler',(0,0,0))])]))
actions.append(make_action('Wave',52,[(1,[('UpperArm.R','rotation_euler',(0,0,0))]),(12,[('UpperArm.R','rotation_euler',(R(-20),0,R(105))),('Forearm.R','rotation_euler',(0,0,R(42)))]),(22,[('Forearm.R','rotation_euler',(0,R(18),R(25)))]),(32,[('Forearm.R','rotation_euler',(0,R(-18),R(48)))]),(52,[('UpperArm.R','rotation_euler',(0,0,0)),('Forearm.R','rotation_euler',(0,0,0))])]))
actions.append(make_action('Surprised',28,[(1,[('Spine','rotation_euler',(0,0,0))]),(8,[('Spine','rotation_euler',(R(-9),0,0)),('Head','rotation_euler',(R(7),0,0)),('UpperArm.L','rotation_euler',(0,0,R(-16))),('UpperArm.R','rotation_euler',(0,0,R(16)))]),(28,[('Spine','rotation_euler',(0,0,0)),('Head','rotation_euler',(0,0,0)),('UpperArm.L','rotation_euler',(0,0,0)),('UpperArm.R','rotation_euler',(0,0,0))])]))
actions.append(make_action('PickedUp',44,[(1,[('OBJECT','location',(0,0,0))]),(12,[('OBJECT','location',(0,0,.35)),('Thigh.L','rotation_euler',(R(8),0,R(-5))),('Thigh.R','rotation_euler',(R(-6),0,R(5))),('UpperArm.L','rotation_euler',(0,0,R(-8))),('UpperArm.R','rotation_euler',(0,0,R(8)))]),(28,[('OBJECT','location',(0,0,.40)),('Spine','rotation_euler',(0,0,R(3)))]),(44,[('OBJECT','location',(0,0,.35)),('Spine','rotation_euler',(0,0,R(-2)))])]))
actions.append(make_action('Land',40,[(1,[('OBJECT','location',(0,0,.42))]),(12,[('OBJECT','location',(0,0,0)),('Hips','rotation_euler',(R(12),0,0)),('Thigh.L','rotation_euler',(R(-18),0,0)),('Thigh.R','rotation_euler',(R(-18),0,0)),('Shin.L','rotation_euler',(R(28),0,0)),('Shin.R','rotation_euler',(R(28),0,0))]),(24,[('OBJECT','location',(0,0,.06)),('Hips','rotation_euler',(R(4),0,0))]),(40,[('OBJECT','location',(0,0,0)),('Hips','rotation_euler',(0,0,0)),('Thigh.L','rotation_euler',(0,0,0)),('Thigh.R','rotation_euler',(0,0,0)),('Shin.L','rotation_euler',(0,0,0)),('Shin.R','rotation_euler',(0,0,0))])]))
# Preserve all clips as muted NLA strips for GLB export
rig.animation_data_create()
for i,a in enumerate(actions):
    tr=rig.animation_data.nla_tracks.new(); tr.name=a.name; st=tr.strips.new(a.name,1,a); st.name=a.name; tr.mute=True
scene.frame_set(1)
checkpoint('02-lowpoly-character.blend')

# Stage 3: separate mirrorless camera
cam_parts=[]
cam_parts.append(cube('CAM_Body',(3.02,-1.00,3.05),(.58,.28,.40),BLACK,C_CAM,.11))
cam_parts.append(cube('CAM_Grip',(3.54,-.97,3.00),(.21,.31,.34),CHARCOAL,C_CAM,.09))
cam_parts.append(cube('CAM_Viewfinder',(2.92,-.99,3.49),(.22,.24,.13),BLACK,C_CAM,.055))
cam_parts.append(cube('CAM_TopControl',(3.30,-1.02,3.48),(.13,.15,.06),ACCENT,C_CAM,.035))
cam_parts.append(cyl('CAM_LensBarrel',(3.02,-1.42,3.06),.33,.55,BLACK,C_CAM,12,rot=(math.radians(90),0,0)))
cam_parts.append(cyl('CAM_LensGlass',(3.02,-1.71,3.06),.255,.035,LENS,C_CAM,12,rot=(math.radians(90),0,0)))
cam_parts.append(cube('CAM_RearScreen',(3.02,-.705,3.02),(.34,.035,.22),LENS,C_CAM,.025))
for x in (2.50,3.56): cam_parts.append(cyl('CAM_StrapAnchor_L' if x<3 else 'CAM_StrapAnchor_R',(x,-.99,3.26),.055,.14,ACCENT,C_CAM,8,rot=(0,math.radians(90),0)))
checkpoint('03-lowpoly-camera.blend')

# Stage 4: asymmetrical faceted island
rings=[
[(-2.5,-2.1,.15),(-.5,-2.75,.15),(1.75,-2.45,.15),(3.55,-1.3,.15),(3.9,.55,.15),(2.65,2.25,.15),(.5,2.75,.15),(-1.7,2.35,.15),(-3.25,1.0,.15)],
[(-2.25,-1.8,-.55),(-.45,-2.25,-.7),(1.45,-2.1,-.55),(3.0,-1.1,-.65),(3.2,.45,-.6),(2.15,1.8,-.55),(.45,2.25,-.7),(-1.45,1.95,-.55),(-2.75,.8,-.65)],
[(-1.55,-1.25,-2.0),(-.2,-1.55,-2.35),(1.05,-1.35,-2.05),(2.0,-.7,-1.8),(2.1,.3,-2.1),(1.4,1.15,-2.0),(.25,1.5,-2.4),(-1.0,1.25,-2.0),(-1.9,.5,-1.85)],
[(-.6,-.5,-3.75),(0,-.68,-4.15),(.55,-.42,-3.8),(.7,.15,-3.7),(.35,.55,-4.05),(-.25,.55,-3.9),(-.75,.15,-3.7),(-.6,-.25,-3.8),(-.6,-.5,-3.75)]]
# offset x +1.6
verts=[(x+1.6,y,z) for ring in rings for x,y,z in ring]
faces=[]; n=9
faces.append(tuple(range(n-1,-1,-1)))
for r in range(3):
    for i in range(n): faces.append((r*n+i,r*n+(i+1)%n,(r+1)*n+(i+1)%n,(r+1)*n+i))
island=custom_mesh('ISL_Faceted_Underside',verts,faces,ROCK,C_ISL)
topverts=[(x+1.6,y,z+.08) for x,y,z in rings[0]]+[(1.6,0,.42)]
topfaces=[]
for i in range(n): topfaces.append((i,(i+1)%n,n))
top=custom_mesh('ISL_Grass_Crown',topverts,topfaces,OLIVE,C_ISL)
path=custom_mesh('ISL_Path_Platform',[(-.3,-1.25,.25),(3.45,-1.05,.25),(3.05,.7,.25),(.15,.85,.25)],[(0,1,2,3)],OLIVE2,C_ISL)
# rock facet accents
for i,(loc,sc) in enumerate([((-1.2,-.9,-.8),(.6,.35,.7)),((4.05,.1,-.9),(.5,.42,.8)),((2.6,1.85,-1.05),(.55,.38,.75))]): ico('ISL_RockFacet_%02d'%(i+1),loc,sc,ROCK2,C_ISL,1)
checkpoint('04-lowpoly-island.blend')

# Stage 5: distinct clustered clouds
cloud_sets=[('Cloud_A',(-4.4,2.5,5.1),[(0,0,0,(1.25,.6,.55)),(1.0,0,.1,(.8,.5,.65)),(-1.0,.05,.05,(.7,.45,.48))]),
('Cloud_B',(6.0,2.8,6.1),[(0,0,0,(1.0,.55,.48)),(.75,.05,.15,(.65,.42,.56)),(-.75,0,.15,(.7,.4,.6))]),
('Cloud_C',(-5.8,-.5,1.4),[(0,0,0,(1.4,.55,.48)),(1.1,.05,.1,(.75,.38,.45)),(-1.05,0,.05,(.65,.35,.4))]),
('Cloud_D',(7.0,-.2,2.1),[(0,0,0,(1.15,.5,.52)),(.9,0,.12,(.7,.4,.55)),(-.8,.05,.08,(.7,.38,.45))])]
for base,origin,lobes in cloud_sets:
    for j,(dx,dy,dz,sc) in enumerate(lobes): ico('%s_Lobe_%02d'%(base,j+1),(origin[0]+dx,origin[1]+dy,origin[2]+dz),sc,CREAM,C_CLD,1,rot=(0,R(j*13),R(j*17)))
checkpoint('05-lowpoly-clouds.blend')

# Stage 6 checkpoint after rig/actions are fully integrated
checkpoint('06-lowpoly-rigged.blend')

# Stage 7 props, final lighting and previews
trunk=cyl('PROP_Tree_Trunk',(4.15,1.0,1.05),.20,1.65,ROCK2,C_PROP,7)
for i,(loc,sc) in enumerate([((4.15,1.0,2.0),(1.0,.8,1.1)),((3.7,1.0,1.8),(.72,.62,.78)),((4.55,1.05,1.78),(.68,.6,.74))]): ico('PROP_Tree_Canopy_%02d'%(i+1),loc,sc,OLIVE2,C_PROP,1)
for i,(loc,sc) in enumerate([((-.35,.85,.55),(.42,.35,.35)),((.1,1.05,.48),(.28,.26,.28)),((-.65,.45,.42),(.24,.2,.22))]): ico('PROP_Rock_%02d'%(i+1),loc,sc,ROCK2,C_PROP,1)
# small editorial sign/frame prop
cube('PROP_Portfolio_Frame',(1.0,1.25,1.25),(.58,.09,.46),IVORY,C_PROP,.07,rot=(R(-6),0,R(-8)))
cube('PROP_Frame_Inset',(1.0,1.15,1.25),(.42,.035,.30),CHARCOAL,C_PROP,.025,rot=(R(-6),0,R(-8)))

render(os.path.join(PREV,'07-hero-1920x1080.png'),(1920,1080),48)
render(os.path.join(PREV,'07-hero-1440x900.png'),(1440,900),40)
# Portrait framing moves camera slightly back/up while retaining left text field
orig_loc=hero_cam.location.copy(); orig_rot=hero_cam.rotation_euler.copy(); orig_lens=hero_cam.data.lens
hero_cam.location=(12.5,-22,10.8); hero_cam.data.lens=61; aim(hero_cam,(1.4,0,2.0))
render(os.path.join(PREV,'07-hero-768x1024.png'),(768,1024),40)
render(os.path.join(PREV,'07-hero-390x844.png'),(390,844),40)
hero_cam.location=orig_loc; hero_cam.rotation_euler=orig_rot; hero_cam.data.lens=orig_lens

checkpoint('07-lowpoly-final.blend')

# Extra requested review angles
def angle_render(name,loc,target=(2.7,0,2.8),res=(900,900)):
    old=hero_cam.location.copy(),hero_cam.rotation_euler.copy(),hero_cam.data.lens
    hero_cam.location=loc; hero_cam.data.lens=58; aim(hero_cam,target); render(os.path.join(PREV,name),res,32)
    hero_cam.location,hero_cam.rotation_euler,hero_cam.data.lens=old
angle_render('02-character-front.png',(2.75,-11,3.1))
angle_render('02-character-side.png',(12,0,3.1))
angle_render('02-character-back.png',(2.75,11,3.1))
angle_render('02-character-three-quarter.png',(9,-9,5.2))
angle_render('03-camera-closeup.png',(3,-5.2,3.5),(3,-1,3.1))
angle_render('04-island-three-quarter.png',(10,-13,7),(1.6,0,-.5),(1200,900))
angle_render('04-island-underside.png',(9,-12,-3),(1.6,0,-1.4),(1200,900))

# Save final master before export
master=os.path.join(ART,'photography-hero-lowpoly.blend')
bpy.ops.wm.save_as_mainfile(filepath=master)

def select_collection(collection, include_children=True):
    bpy.ops.object.select_all(action='DESELECT')
    for o in collection.all_objects:
        o.hide_set(False); o.select_set(True)
    if collection==C_CHAR:
        rig.select_set(True)
        for o in C_CHAR.all_objects: o.select_set(True)

def export_collection(collection, filename, animations=False):
    select_collection(collection)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,filename), export_format='GLB', use_selection=True,
        export_apply=True, export_yup=True, export_materials='EXPORT', export_animations=animations,
        export_nla_strips=animations, export_frame_range=False)

export_collection(C_CHAR,'photographer.glb',True)
export_collection(C_CAM,'camera.glb',False)
export_collection(C_ISL,'floating-island.glb',False)
export_collection(C_CLD,'clouds.glb',False)
export_collection(C_PROP,'props.glb',False)
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=master)

def tris_for(collection):
    dg=bpy.context.evaluated_depsgraph_get(); total=0
    for o in collection.all_objects:
        if o.type=='MESH':
            eo=o.evaluated_get(dg); me=eo.to_mesh(); total+=sum(len(p.vertices)-2 for p in me.polygons); eo.to_mesh_clear()
    return total

result={
 'master':master,
 'exports':{f:os.path.getsize(os.path.join(OUT,f)) for f in ['photographer.glb','camera.glb','floating-island.glb','clouds.glb','props.glb']},
 'triangles':{'photographer':tris_for(C_CHAR),'camera':tris_for(C_CAM),'floating-island':tris_for(C_ISL),'clouds':tris_for(C_CLD),'props':tris_for(C_PROP)},
 'materials':{c.name:len({m.name for o in c.all_objects if o.type=='MESH' for m in o.data.materials}) for c in [C_CHAR,C_CAM,C_ISL,C_CLD,C_PROP]},
 'actions':[a.name for a in actions],
 'objects':len(bpy.data.objects),
 'checkpoints':len([f for f in os.listdir(CHECK) if f.endswith('.blend')]),
 'previews':len([f for f in os.listdir(PREV) if f.endswith('.png')])}
