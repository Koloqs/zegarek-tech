"""Render isolated C3 exterior previews. Load C3-Body.blend before running.

Usage: blender -b .dream-loop/C3-Body.blend --python scripts/c3_studio.py -- front rear side open
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

WORK = Path(__file__).resolve().parents[1] / ".dream-loop"
scene = bpy.context.scene


def p(coords):
    x,y,z=coords
    return Vector((x,-z,y))


def aim(obj,target):
    obj.rotation_euler=(p(target)-obj.location).to_track_quat('-Z','Y').to_euler()


def softbox(name, at, target, power, color, size, size_y):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=power
    data.color=color
    data.shape='RECTANGLE'
    data.size=size
    data.size_y=size_y
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    obj.location=p(at)
    aim(obj,target)


def material(name,rgb,rough,metal=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    node=m.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value=(*rgb,1)
    node.inputs['Roughness'].default_value=rough
    node.inputs['Metallic'].default_value=metal
    return m


def revolved(name, x, s, rings, mat):
    verts=[p((x+r*math.cos(j*math.tau/88),.30+r*math.sin(j*math.tau/88),s*z))
           for r,z in rings for j in range(88)]
    faces=[(88*i+j,88*i+(j+1)%88,88*(i+1)+(j+1)%88,88*(i+1)+j)
           for i in range(len(rings)-1) for j in range(88)]
    if s<0:
        faces=[f[::-1] for f in faces]
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth=True


def disc_slots(x,s,mat):
    verts=[]
    for i in range(12):
        def spot(r,rad,delta):
            a=math.tau*i/12+delta
            return p((x+r*math.cos(a),.30+r*math.sin(a),s*rad))
        verts.extend([spot(.111,.801,-.102),spot(.115,.802,.10),spot(.172,.801,.064),
                      spot(.177,.800,-.031),spot(.152,.804,-.089)])
    mesh=bpy.data.meshes.new('Preview wheel ventilation')
    mesh.from_pydata(verts,[],[tuple(range(i,i+5)) for i in range(0,len(verts),5)])
    obj=bpy.data.objects.new('Preview wheel ventilation',mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(mat)


def preview_wheels():
    tire=material('Preview | rubber',(.017,.020,.023),.60)
    cover=material('Preview | silver wheel cover',(.53,.56,.59),.31,.53)
    black=material('Preview | slot',(.023,.026,.031),.65)
    for x in (-1.213,1.247):
        for s in (-1,1):
            revolved('Preview tire',x,s,[(.187,.618),(.247,.621),(.282,.644),(.292,.674),
                     (.298,.698),(.298,.723),(.295,.753),(.281,.785),(.259,.800),
                     (.222,.806),(.191,.798),(.181,.785),(.187,.618)],tire)
            for a in range(4):
                z=.691+a*.017
                revolved('Preview tread groove',x,s,[(.2979,z-.0018),(.2986,z),
                                                    (.2979,z+.0018)],black)
            revolved('Preview silver wheel cover',x,s,[(.001,.804),(.066,.804),(.080,.808),
                     (.093,.806),(.112,.797),(.153,.798),(.176,.794),(.190,.782),(.194,.771)],cover)
            disc_slots(x,s,black)


def setup():
    scene.render.engine='CYCLES'
    prefs=bpy.context.preferences.addons['cycles'].preferences
    for mode in ('OPTIX','CUDA'):
        try:
            prefs.compute_device_type=mode
            prefs.refresh_devices()
            if any(d.type==mode for d in prefs.devices):
                for device in prefs.devices:
                    device.use=device.type==mode
                scene.cycles.device='GPU'
                break
        except (RuntimeError,TypeError):
            continue
    scene.cycles.samples=24
    scene.cycles.adaptive_threshold=.035
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=7
    scene.cycles.transparent_max_bounces=12
    scene.render.resolution_x=1440
    scene.render.resolution_y=904
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGB'
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=-.34
    scene.world=bpy.data.worlds.new('Studio | fill')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.24,.27,.31,1)
    scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.38
    softbox('Overhead strip',(-.32,4.6,1.32),(0,.7,0),900,(.94,.97,1),6.1,2.4)
    softbox('Side strip',(.10,2.25,4.0),(0,.6,0),530,(.88,.94,1),5.4,1.05)
    softbox('Front softbox',(-4.3,2.55,1.6),(-1.3,.5,0),385,(1,.91,.79),3.0,2.4)
    softbox('Rear softbox',(4.5,2.7,.3),(1.2,.6,0),445,(1,.93,.84),3.5,2)
    softbox('Opposite rim',(0,3,-3),(.25,.8,0),725,(.73,.84,1),5.5,.9)
    bpy.ops.mesh.primitive_plane_add(size=360, location=(0,0,-.007))
    bpy.context.object.name='Preview studio floor'
    bpy.context.object.data.materials.append(material('Studio | blue grey floor',(.117,.139,.174),.58))
    preview_wheels()
    cam=bpy.data.cameras.new('Studio camera')
    obj=bpy.data.objects.new('Studio camera',cam)
    scene.collection.objects.link(obj)
    scene.camera=obj
    cam.lens=55
    cam.clip_end=440


def preview(view):
    positions={
        'front':((-5.45,2.48,5.63),(-.10,.75,0)),
        'rear':((5.19,2.47,5.60),(.03,.76,0)),
        'side':((0,1.45,7.8),(0,.76,0)),
        'open':((-4.55,3.05,6.51),(-.05,.90,0)),
    }
    hinge_angles={'hood':-47,'hatch':59,'doorFL':-44,'doorFR':37,'doorRL':-31,'doorRR':29}
    for name,degrees in hinge_angles.items():
        joint=bpy.data.objects[name]
        joint.rotation_euler=(0,0,0)
        joint.rotation_euler.z=math.radians(degrees) if view=='open' else 0
        if name in ('hood','hatch'):
            joint.rotation_euler=(0,-math.radians(degrees) if view=='open' else 0,0)
    at,target=positions[view]
    scene.camera.location=p(at)
    aim(scene.camera,target)
    scene.render.filepath=str(WORK/f"C3-{view}.png")
    bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    setup()
    views=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['front','rear','side','open']
    for view in views:
        preview(view)
