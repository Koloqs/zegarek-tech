"""Build the Golf V five-door exterior with Blender in background mode."""

import bisect
import math
from pathlib import Path

import bpy
from mathutils import Matrix, Vector


ROOT = Path(__file__).resolve().parents[1]
FRONT, REAR = -1.835, 1.871
ROOF_END = 1.510
AXLES = (-1.25, 1.328)
ARCHES = (.365, .365)
BELT = [(FRONT, .842), (-1.66, .871), (-1.20, .920), (-.80, .965),
        (-.08, .952), (.70, .963), (1.30, .977), (1.64, .968), (REAR, .952)]
BASE = [(FRONT, .226), (-1.51, .235), (-.78, .224), (.72, .222),
        (1.47, .226), (REAR, .265)]
WIDTH = [(FRONT, .815), (-1.65, .853), (-1.25, .864), (-.7, .863),
         (.23, .864), (.81, .867), (1.328, .865), (1.66, .849), (REAR, .824)]
TOP = [(-.80, .965), (-.67, 1.104), (-.45, 1.287), (-.215, 1.393),
       (.04, 1.426), (.46, 1.435), (.90, 1.425), (1.20, 1.409),
       (ROOF_END, 1.375), (1.60, 1.303), (1.71, 1.156), (REAR, .952)]
TOP_WIDTH = [(-.80, .827), (-.50, .711), (-.215, .661), (.20, .654),
             (.94, .653), (ROOF_END, .644), (1.68, .719), (REAR, .807)]
UPRIGHT = (0, 1, 0)
FWD, BACK = (-1, 0, 0), (1, 0, 0)


def lerp(a, b, t):
    return a + (b - a) * t


def clamp(t):
    return max(0, min(1, t))


def smooth(t):
    t = clamp(t)
    return t * t * (3 - 2 * t)


def profile(points, x):
    """Interpolate the body stations without overshooting their extrema."""
    i = max(0, min(len(points) - 2, bisect.bisect_right(points, (x, math.inf)) - 1))
    a, ya = points[i]
    b, yb = points[i + 1]
    secant = (yb - ya) / (b - a)

    def tangent(j, xj, yj):
        if j in (0, len(points) - 1):
            return secant
        p, yp = points[j - 1]
        q, yq = points[j + 1]
        left, right = (yj - yp) / (xj - p), (yq - yj) / (q - xj)
        return 2 * left * right / (left + right) if left * right > 0 else 0

    t = clamp((x - a) / (b - a))
    return lerp(ya, yb, smooth(t)) + (b - a) * t * (1 - t) * (
        (1 - t) * tangent(i, a, ya) - t * tangent(i + 1, b, yb)
    )


def xyz(p):
    """Convert x, up, driver-side coordinates to Blender."""
    return Vector((p[0], -p[2], p[1]))


def material(name, color, roughness, metallic=0, coat=0, alpha=1, glow=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, alpha)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    for key, value in {
        'Base Color': (*color, 1), 'Roughness': roughness, 'Metallic': metallic,
        'Coat Weight': coat, 'Coat Roughness': .14, 'Alpha': alpha,
        'Emission Color': (*color, 1), 'Emission Strength': glow,
    }.items():
        shader.inputs[key].default_value = value
    if alpha < 1:
        mat.surface_render_method = 'BLENDED'
        mat.use_transparency_overlap = False
    return mat


def object_data(name, data, parent=None):
    obj = bpy.data.objects.new(name, data)
    exterior.objects.link(obj)
    obj.parent = parent
    return obj


def root(name, pivot=(0, 0, 0)):
    obj = object_data(name, None)
    obj.location = xyz(pivot)
    obj.empty_display_size = .08
    return obj


def mesh(name, parent, points, faces, mat, outward=None, thick=0):
    verts = [xyz(p) for p in points]
    if outward:
        # Use the sum to avoid inferring orientation from a nearly collapsed corner.
        normal = Vector((0, 0, 0))
        for i, j, k, *_ in faces:
            normal += (verts[j] - verts[i]).cross(verts[k] - verts[i])
        if normal.dot(xyz(outward)) < 0:
            faces = [f[::-1] for f in faces]
    data = bpy.data.meshes.new(name)
    data.from_pydata([p - parent.location for p in verts], [], faces)
    data.update()
    obj = object_data(name, data, parent)
    for polygon in data.polygons:
        polygon.use_smooth = True
    data.materials.append(mat)
    if thick:
        mod = obj.modifiers.new('Folded edge', 'SOLIDIFY')
        mod.thickness = thick
    return obj


def patch(name, parent, surface, mat, outward, nx=42, ny=14, thick=0, samples=None):
    columns = samples or [i / nx for i in range(nx + 1)]
    stride = len(columns)
    points = [surface(u, j / ny) for j in range(ny + 1) for u in columns]
    faces = [(a, a + 1, a + stride + 1, a + stride)
             for j in range(ny) for i in range(stride - 1) if (a := j * stride + i) >= 0]
    return mesh(name, parent, points, faces, mat, outward, thick)


def tube(name, parent, points, radius, mat, sides=8):
    path = [Vector(p) for p in points]
    verts = []
    for i, p in enumerate(path):
        tangent = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        reference = Vector((0, 0, 1)) if abs(tangent.z) < .96 else Vector((0, 1, 0))
        u = tangent.cross(reference).normalized()
        v = tangent.cross(u)
        for j in range(sides):
            a = math.tau * j / sides
            verts.append(p + radius * (math.cos(a) * u + math.sin(a) * v))
    faces = [(i*sides+j, i*sides+(j+1)%sides, (i+1)*sides+(j+1)%sides, (i+1)*sides+j)
             for i in range(len(path) - 1) for j in range(sides)]
    n = len(verts)
    faces.extend((tuple(reversed(range(sides))), tuple(range(n - sides, n))))
    return mesh(name, parent, verts, faces, mat)


def oval(name, parent, center, size, mat):
    x, y, z = center
    rx, ry, rz = size
    return patch(name, parent, lambda u,v: (
        x + rx * math.cos(math.tau * u) * math.cos(math.pi * (.998*v - .499)),
        y + ry * math.sin(math.tau * u) * math.cos(math.pi * (.998*v - .499)),
        z + rz * math.sin(math.pi * (.998*v - .499))), mat, None, 36, 16)


def arch_y(x, center, radius):
    return .462 * math.sqrt(max(0, 1 - ((x - center) / radius)**2))


def lower(x):
    return profile(BASE, x) + max(arch_y(x, a, r) for a, r in zip(AXLES, ARCHES))


def width(x, y):
    shape = profile([(.16, -.103), (.25, -.066), (.38, -.035), (.49, -.029),
                     (.63, -.010), (.746, .001), (.85, -.002), (.96, -.030)], y)
    flare = max(.017 * math.exp(-((math.hypot((x-a)/r, (y-profile(BASE,x))/.462)-1.04)/.125)**2)
                for a, r in zip(AXLES, ARCHES))
    return min(.88, profile(WIDTH, x) + shape + flare)


def side(x, y, s, offset=0):
    return x, y, s * (width(x, y) + offset)


def side_patch(name, parent, s, start, end, bottom, top, mat, offset=0, thick=.012):
    samples = {i/74 for i in range(75)}
    a, b = start(0), end(0)
    for center, radius in zip(AXLES, ARCHES):
        for i in range(51):
            u = (center + radius * math.cos(math.pi*i/50) - a) / (b-a)
            if 0 < u < 1:
                samples.add(u)

    def surface(u, v):
        t = lerp(bottom, top, v)
        x = lerp(start(t), end(t), u)
        return side(x, lerp(lower(x), profile(BELT,x), t), s, offset)

    obj = patch(name, parent, surface, mat, (0,0,s), ny=18, thick=thick, samples=sorted(samples))
    if mat == mats['paint']:
        normals = []
        for vert in obj.data.vertices:
            x, _, y = vert.co + parent.location
            dx = (width(x+.001,y)-width(x-.001,y))/.002
            dy = (width(x,y+.001)-width(x,y-.001))/.002
            normals.append(xyz((-dx,-dy,s)).normalized())
        obj.data.normals_split_custom_set_from_vertices(normals)
    return obj


def end_face(front, u, y, offset=0):
    """Wrap each bumper into the common sill and fender sections."""
    a = abs(u)
    edge = FRONT if front else REAR
    stations = ([ (.18,-1.955), (.26,-2.055), (.43,-2.130), (.61,-2.118),
                  (.74,-2.085), (.842,-2.025), (.97,-1.984)] if front else
                [ (.18,1.968), (.27,2.035), (.40,2.074), (.50,2.059),
                  (.58,2.013), (.66,2.023), (.77,2.025), (.87,1.997), (.952,1.954)])
    # A nearly flat fascia blends into a tight tangent corner.
    corner = 1 - math.sqrt(max(0, 1 - a**(3.9 if front else 5.6)))
    x = lerp(profile(stations, y), edge, corner)
    end_y = y + (profile(BASE, edge) - .18) * (1 - smooth((y-.18)/.40)) * a**3
    normal = Vector((-1 if front else 1, 0, math.copysign(a**6 * 2.2, u))).normalized()
    return Vector((x, end_y, u * width(edge, end_y))) + offset * normal


def top_section(u, x):
    center_y = profile(TOP,x) + .045 * (1 - abs(u)**2.4)
    return Vector((x, center_y, profile(TOP_WIDTH,x)*u))


def canopy(x, y, s, offset=0):
    belt = profile(BELT, x)
    height = profile(TOP, x) - belt
    t = clamp((y-belt) / max(.002, height))
    z = lerp(width(x,belt), profile(TOP_WIDTH,x), t) + .012 * math.sin(math.pi*t)
    return Vector((x, y, s*(z+offset)))


def wind(u, v):
    x = lerp(-.80, -.215, v)
    p = top_section(u, x)
    p.x -= .055 * (1-u*u) * (1-v)**1.6
    return p


def rear_section(u, v):
    x = lerp(REAR, ROOF_END, v)
    p = top_section(u, x)
    base = end_face(False, u, .952)
    # The centre of the base meets the hatch steel, the perimeter meets the C-pillar.
    p.x += (base.x-REAR) * (1-v)**1.25
    p.y -= .045 * (1-abs(u)**2.4) * (1-v)**3
    p.z += (base.z-top_section(u,REAR).z) * (1-v)**2
    return p


def raised(point, direction, depth):
    return point + Vector(direction) * depth


def side_window(u, v, s, front_door, offset=0):
    # Shape the opening by moving the stiles independently from the belt and header.
    if front_door:
        x = lerp(lerp(-.739,-.207,v), lerp(.217,.193,v), u)
    else:
        x = lerp(lerp(.284,.258,v), lerp(1.418,1.218,v), u)
    cap = max(0, 1-u/.105, 1-(1-u)/.104)**2
    y = lerp(profile(BELT,x)+.016+.009*cap, profile(TOP,x)-.036-.034*cap, v)
    return canopy(x,y,s,offset)


def side_windows(door, s, front_door):
    direction = (0, 0, s)
    opening = lambda u,v,offset=0: side_window(u,v,s,front_door,offset)

    patch('Solar tint side pane '+door.name, door,
          lambda u,v: opening(u,v,-.003), mats['glass'], direction, 44, 21)
    for label, a, b, c, d in (
        ('Belt weatherstrip',0,1,0,.033), ('Upper sash',0,1,.957,1),
        ('Leading run channel',0,.024,0,1), ('Trailing run channel',.976,1,0,1),
    ):
        patch(label+' '+door.name, door, lambda u,v: opening(lerp(a,b,u),lerp(c,d,v),.003),
              mats['satin'], direction, 34, 16, .006)
    if not front_door:
        tube('Rear drop-glass divider '+door.name, door,
             [opening(lerp(.752,.813,v/24),v/24,.004) for v in range(25)], .009, mats['satin'])
        return

    sail = [canopy(x,y,s,.007) for x,y in [(-.734,.983),(-.52,.977),(-.548,1.136),(-.594,1.133)]]
    mesh('Door mirror sail '+door.name, door, sail, [(0,1,2,3)], mats['satin'], direction, .010)
    oval('Mirror pedestal '+door.name,door,(-.558,1.030,s*.814),(.055,.032,.069),mats['satin'])
    oval('Body-color mirror cap '+door.name,door,(-.575,1.062,s*.895),(.111,.062,.105),mats['paint'])
    oval('Mirror glazing gasket '+door.name,door,(-.486,1.055,s*.902),(.020,.051,.092),mats['black'])
    oval('Mirror glass '+door.name,door,(-.465,1.056,s*.902),(.004,.040,.076),mats['mirror'])
    oval('Mirror indicator '+door.name,door,(-.578,1.042,s*.981),(.071,.011,.012),mats['opal'])


def body_sides():
    fenders = root('frontFenders')
    quarters = root('rearQuarterPanels')
    frame = root('sillsAndFrames')
    wheelhouses = root('wheelhouses')
    for s, suffix in ((1,'L'),(-1,'R')):
        dir_side = (0,0,s)

        def leading(t):
            return -.869 + .070 * smooth(t)

        def middle(t):
            return .220 + .035*t

        def trailing(t):
            return .890 + .553 * smooth(t) + .022 * math.sin(math.pi*t)

        side_patch('Front wing '+suffix,fenders,s,lambda _t:FRONT,leading,0,1,mats['paint'])
        side_patch('Rear quarter '+suffix,quarters,s,trailing,lambda _t:REAR,0,1,mats['paint'])
        side_patch('Box sill '+suffix,frame,s,leading,trailing,0,.088,mats['paint'])
        side_patch('Lower rocker trim '+suffix,frame,s,lambda t:leading(t)+.031,
                   lambda t:trailing(t)-.031,.019,.052,mats['satin'],.002,.005)

        def rolled_sill(u,v):
            x = lerp(leading(0)+.017,trailing(0)-.014,u)
            y = profile(BASE,x)
            roll = smooth(min(u,1-u)/.078)
            return (x,y-.039*math.sin(math.pi*v)**.8*roll,
                    s*lerp(width(x,y)+.002,.608,v))

        patch('Rolled painted rocker return '+suffix,frame,rolled_sill,mats['paint'],(0,-1,s*.4),
              68,16,.009)
        side_patch('Rocker aperture flange '+suffix,frame,s,leading,trailing,.085,.100,mats['satin'],-.015)
        for front_door, a, b, hinge in (
            (True,leading,middle,(-.767,.731,s*.754)),
            (False,middle,trailing,(.238,.737,s*.776)),
        ):
            door = root('door'+('F' if front_door else 'R')+suffix, hinge)
            side_patch('Outer door pressing '+door.name,door,s,lambda t:a(t)+.0036,
                       lambda t:b(t)-.0039,.097,1,mats['paint'],thick=.018)
            side_patch('Inner door stamping '+door.name,door,s,lambda t:a(t)+.021,
                       lambda t:b(t)-.020,.113,.973,mats['fold'],-.038,.014)
            hx = b(.85) - .145
            hy = profile(BELT,hx)-.102
            hz = width(hx,hy)
            oval('Recessed handle pocket '+door.name,door,(hx,hy,s*(hz-.004)),(.076,.030,.011),mats['fold'])
            oval('Painted pull handle '+door.name,door,(hx,hy+.003,s*(hz+.012)),(.070,.014,.017),mats['paint'])
            if front_door:
                oval('Handle lock cylinder '+suffix,door,(hx-.054,hy+.003,s*(hz+.022)),(.006,.007,.004),mats['chrome'])
            side_windows(door,s,front_door)

        for center, radius, label in zip(AXLES, ARCHES, ('Front','Rear')):
            def arch(u,v):
                t = math.pi*u
                x = center - radius*math.cos(t)
                y = profile(BASE,x) + .462*math.sin(t)
                return x, y + .005*v, s*lerp(width(x,y),.547,v)

            patch(label+' turned wheel lip '+suffix,wheelhouses,arch,mats['fold'],(0,-1,s*.15),62,7)
            patch(label+' plastic wheel liner '+suffix,wheelhouses,
                  lambda u,v: raised(Vector(arch(u,lerp(.23,1,v))),(0,-1,0),.006),
                  mats['rubber'],(0,-1,0),62,8,.005)

        # The B-pillar and rear quarter stay fixed when the door roots rotate.
        patch('Fixed B-pillar '+suffix,frame,lambda u,v: canopy(
              lerp(lerp(.217,.193,v),lerp(.284,.258,v),u),lerp(.961,1.399,v),s,-.003),
              mats['satin'],dir_side,14,30,.030)

    fuel_x, fuel_y = 1.572, .852
    fuel = lambda u,v: side(fuel_x+.089*u,fuel_y+.073*v,-1,.0013)
    fuel_outline = [fuel(math.cos(i*math.tau/64),math.sin(i*math.tau/64)) for i in range(65)]
    tube('Fuel flap shutline',quarters,fuel_outline,.002,mats['black'])
    return quarters


def glass_area(label, parent, surface, direction, bounds):
    u0,u1,v0,v1 = bounds
    patch(label+' tinted glass',parent,lambda u,v: surface(lerp(-u0,u0,u),lerp(v0,v1,v)),
          mats['glass'],direction,58,40)
    for s in (-1,1):
        patch(label+' edge frit '+str(s),parent,lambda u,v:surface(s*lerp(u0,u1,u),v),
              mats['satin'],direction,12,35,.006)
    for title, a, b in [('Base',0,v0),('Header',v1,1)]:
        patch(label+' '+title+' frit',parent,lambda u,v:surface(lerp(-u0,u0,u),lerp(a,b,v)),
              mats['satin'],direction,50,8,.006)


def canopy_and_glass(hatch):
    roof, pillars, windshield = root('roof'), root('pillarsAndQuarterGlass'), root('windshield')
    patch('Crowned steel roof',roof,lambda u,v:top_section(2*u-1,lerp(-.215,ROOF_END,v)),
          mats['paint'],UPRIGHT,58,60,.019)
    for s in (-1,1):
        side_dir = (0,0,s)
        # Roof rail and C-pillar edges follow the sweep of the side glass.
        def c_pillar(u,v):
            a = side_window(.994,v,s,False,-.002)
            a.y -= .025 * (1-v)**6
            b = rear_section(s,v)
            p = a.lerp(b,u)
            p.z = lerp(canopy(p.x,p.y,s).z,b.z,u**6)
            return p

        def a_pillar(u,v):
            a = side_window(.006,v,s,True,-.004)
            b = wind(s,v)
            p = a.lerp(b,u)
            p.z = lerp(canopy(p.x,p.y,s,-.003).z,b.z,u**5)
            return p

        patch('Broad painted C-pillar '+str(s),pillars,c_pillar,mats['paint'],side_dir,48,38,.016)
        patch('Side roof rail '+str(s),pillars,lambda u,v:canopy(
              (x:=lerp(-.793,ROOF_END,u)),max(profile(BELT,x),profile(TOP,x)-.060*v),s),
              mats['paint'],side_dir,78,10,.011)
        patch('Painted A-pillar '+str(s),pillars,a_pillar,mats['paint'],side_dir,16,43,.013)
        # Body-colored rear window gutter closes the roof-to-quarter transition.
        patch('Hatch aperture gutter '+str(s),pillars,lambda u,v:rear_section(
              s*lerp(lerp(.793,.987,smooth(v)),1,u),v),mats['paint'],BACK,20,43,.013)
        tube('Roof seam '+str(s),roof,[top_section(s*.943,lerp(-.209,ROOF_END-.015,i/64))
             for i in range(65)],.0021,mats['satin'])

    glass_area('Laminated windshield',windshield,wind,(-1,1,0),(.944,1,.064,.963))

    def rear_glass(u,v):
        return rear_section(u * lerp(.786,.980,smooth(v)),v)

    glass_area('Heated rear window',hatch,rear_glass,(1,1,0),(.946,1,.068,.955))
    for row in range(1,10):
        v = .073 + row*.086
        tube('Rear demister trace '+str(row),hatch,[raised(rear_glass(lerp(-.925,.925,j/38),v),
             (-1,-.28,0),.0014) for j in range(39)],.00052,mats['wire'],5)
    for i,(a,b) in enumerate(((-.88,-.10),(-.054,.79))):
        blade = lambda u: raised(wind(lerp(a,b,u),.046+.022*u),(-1,1,0),.007)
        tube('Front wiper blade '+str(i),windshield,[blade(i/24) for i in range(25)],.0052,mats['rubber'])
        tube('Front wiper arm '+str(i),windshield,[raised(wind(lerp(a,b,.14),.018),(-1,1,0),.007),
             raised(wind(lerp(a,b,.30),.040),(-1,1,0),.010),blade(.55)],.0046,mats['satin'])
    for label,a,b,c,d,r in [('Rear wiper arm',.02,-.48,.080,.127,.008),
                           ('Rear wiper blade',-.70,.13,.106,.108,.007)]:
        tube(label,hatch,[raised(rear_glass(lerp(a,b,i/24),lerp(c,d,i/24)),(1,.34,0),.020)
             for i in range(25)],r,mats['satin'])

    def spoiler(u,v):
        u = 2*u-1
        p = rear_glass(u*.992, lerp(.952,1,v))
        return raised(p,(1,.25,0),(.018+.069*math.sin(math.pi*v)**.65)*(1-.27*abs(u)**6))

    patch('Painted roof spoiler',hatch,spoiler,mats['paint'],(1,1,0),60,16,.023)
    patch('High-mounted red brake light',hatch,lambda u,v:raised(
          spoiler(lerp(.318,.682,u),lerp(.33,.56,v)),(1,-.30,0),.003),mats['red'],BACK,36,7,.004)
    oval('Roof antenna base',roof,(1.085,1.459,0),(.046,.015,.022),mats['satin'])
    tube('Flexible roof antenna',roof,[(1.084,1.465,0),(1.132,1.534,0),(1.265,1.685,0)],.0032,mats['satin'])


def trim_shape(label, parent, surface, material_key, outward, u0, u1, bottom, top, depth, corner=.14):
    def point(u,v):
        x = lerp(u0,u1,u)
        end = max(0,1-u/corner,1-(1-u)/corner)
        fraction = .5 + (v-.5)*math.sqrt(max(.035,1-end*end))
        y0 = bottom(x) if callable(bottom) else bottom
        y1 = top(x) if callable(top) else top
        return surface(x,lerp(y0,y1,fraction),depth)

    return patch(label,parent,point,mats[material_key],outward,52,15,.003)


def lettering(name,parent,position,message,size,key,normal,horizontal):
    data = bpy.data.curves.new(name,'FONT')
    data.body = message
    data.align_x = 'CENTER'
    data.align_y = 'CENTER'
    data.size = size
    data.extrude = .00045
    data.bevel_depth = .00025
    obj = object_data(name,data,parent)
    obj.location = xyz(position)-parent.location
    obj.rotation_euler = Matrix((xyz(horizontal),xyz(UPRIGHT),xyz(normal))).transposed().to_euler()
    data.materials.append(mats[key])
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj.select_set(False)


def registration(parent, front, level):
    def face(u, y, d):
        point = end_face(front, u, y, d)
        if not front:
            # Keep the rigid plate and its lettering on one plane above the curved bumper.
            point.x = 2.071 + d - .15 * (y - level)
        return point
    normal = FWD if front else BACK
    for name,key,half,height,d in [('Plate carrier','black',.299,.054,.006),
                                  ('White GOLF plate','plate',.279,.049,.012)]:
        trim_shape(name,parent,face,key,normal,-half,half,level-height,level+height,d,.039)
    lettering('GOLF legend',parent,face(0,level,.014 if front else .017),'GOLF',.065,'ink',normal,(0,0,1 if front else -1))
    for u in (-.249,.249):
        oval('Plate screw '+str(u),parent,face(u,level+.026,.015),(.003,.0024,.0024),mats['silver'])


def vw_roundel(parent,front,level,radius,base_depth):
    center = end_face(front,0,level,base_depth)
    d = -1 if front else 1
    oval('VW dark roundel base',parent,center,(.009,radius*1.03,radius*1.03),mats['black'])

    def in_badge(h,v,depth):
        return (center.x + d*depth,center.y+radius*v,center.z+radius*h)

    tube('VW chrome rim',parent,[in_badge(.949*math.cos(i*math.tau/72),.949*math.sin(i*math.tau/72),.010)
         for i in range(73)],radius*.068,mats['chrome'],10)
    for name, points in [('V',[(-.48,.75),(0,-.055),(.48,.75)]),
                         ('W',[(-.78,.44),(-.394,-.609),(0,-.17),(.394,-.609),(.78,.44)])]:
        tube('VW polished '+name,parent,[in_badge(h,v,.012) for h,v in points],radius*.075,mats['chrome'],10)


def front_clip(hood):
    bumper, lamps = root('frontBumper'), root('headlights')
    face = lambda u,y,d=0:end_face(True,u,y,d)

    def hood_surface(u,v):
        p = face(u,.842)
        q = wind(u,0)
        x = lerp(p.x,q.x,v)
        y = lerp(p.y,q.y,v)
        y += .022*math.sin(math.pi*v)*(1-u*u)
        y += .012 * math.exp(-((abs(u)-.67)/.10)**2) * math.sin(math.pi*v)
        y += (profile(BELT,x)-lerp(.842,.965,v))*abs(u)**4
        return Vector((x,y,lerp(p.z,q.z,v)))

    patch('Pressed bonnet crown',hood,lambda u,v:hood_surface(lerp(-.957,.957,u),lerp(.008,.994,v)),
          mats['paint'],UPRIGHT,72,48,.017)
    patch('Bonnet inner folded panel',hood,lambda u,v:raised(
          hood_surface(lerp(-.89,.89,u),lerp(.06,.94,v)),(0,-1,0),.024),mats['fold'],(0,-1,0),42,24,.009)
    fenders = bpy.data.objects['frontFenders']
    for s in (-1,1):
        patch('Wing top flange '+str(s),fenders,lambda u,v:hood_surface(s*lerp(.966,1,u),v),
              mats['paint'],UPRIGHT,9,47,.012)

    fascia_samples = [(1-math.cos(i*math.pi/116))/2 for i in range(117)]
    patch('Front bumper cover',bumper,lambda u,v:face(2*u-1,lerp(.18,.842,v)),
          mats['paint'],FWD,ny=43,thick=.014,samples=fascia_samples)
    trim_shape('Radiator grille surround',bumper,face,'satin',FWD,-.475,.475,.657,.839,.007,.12)
    trim_shape('Recessed upper grille',bumper,face,'black',FWD,-.443,.443,.676,.825,.009,.12)
    for y in (.698,.731,.766,.800):
        tube('Upper grille crossbar '+str(y),bumper,[face(lerp(-.424,.424,i/52),y,.017)
             for i in range(53)],.006,mats['satin'])
    tube('Top grille bright line',bumper,[face(lerp(-.451,.451,i/52),.823,.014)
         for i in range(53)],.0036,mats['chrome'])
    vw_roundel(bumper,True,.763,.068,.033)
    trim_shape('Lower air intake',bumper,face,'black',FWD,-.543,.543,.259,.414,.008,.135)
    for y in (.286,.320,.355,.388):
        tube('Lower intake fin '+str(y),bumper,[face(lerp(-.505,.505,i/50),y,.014)
             for i in range(51)],.005,mats['satin'])
    for s in (-1,1):
        wrapped = lambda u,y,d:face(s*u,y,d)
        trim_shape('Corner intake '+str(s),bumper,wrapped,'black',FWD,.627,.938,.261,.420,.007,.18)
        for y in (.290,.325,.360,.392):
            tube('Corner intake fin '+str(s)+' '+str(y),bumper,[wrapped(lerp(.653,.916,i/28),y,.017)
                 for i in range(29)],.004,mats['satin'])
        p = wrapped(.774,.334,.020)
        oval('Front fog lamp '+str(s),bumper,p,(.012,.035,.038),mats['opal'])

        bottom = lambda u: .680 + .046 * smooth((u-.59)/.40)
        top = lambda u: .839 + .009 * math.sin(clamp((u-.46)/.53)*math.pi)
        trim_shape('Swept headlamp gasket '+str(s),lamps,wrapped,'black',FWD,.469,.995,bottom,top,.006,.136)
        trim_shape('Reflector housing '+str(s),lamps,wrapped,'dark_silver',FWD,.486,.988,
                   lambda u:bottom(u)+.008,lambda u:top(u)-.007,.010,.143)
        for c,r in ((.616,.052),(.773,.056),(.903,.034)):
            optic(lamps,'Headlight projector '+str(s)+' '+str(c),wrapped,c,.763+(c-.65)*.069,
                  r,.029,'silver','opal' if c>.88 else 'dark_silver',FWD)
        trim_shape('Clear headlamp cover '+str(s),lamps,wrapped,'clear',FWD,.488,.990,
                   lambda u:bottom(u)+.008,lambda u:top(u)-.006,.030,.144)
    registration(bumper,True,.522)


def optic(parent,name,surface,u,y,r,depth,key,core,outward):
    """Layer an optic on the curved lens with a raised radial reflector."""
    def point(a, radius, offset):
        return surface(u+radius*math.cos(a)/.81,y+radius*math.sin(a),offset)

    patch(name+' reflector',parent,lambda a,v:point(a*math.tau,lerp(.002,r,v),
          depth+.009*math.cos(v*math.pi/2)),mats[key],outward,48,10)
    tube(name+' outer ring',parent,[point(i*math.tau/64,r*.956,depth+.003)
         for i in range(65)],.0028,mats[key])
    patch(name+' center',parent,lambda a,v:point(a*math.tau,lerp(.0004,r*.385,v),
          depth+.009+.004*(1-v*v)),mats[core],outward,36,7)


def rear_clip(hatch,quarters):
    bumper, lamps = root('rearBumper'), root('taillights')
    face = lambda u,y,d=0:end_face(False,u,y,d)
    fascia_samples = [(1-math.cos(i*math.pi/116))/2 for i in range(117)]
    for name,key,a,b in [('Charcoal lower valance','satin',.18,.323),('Painted bumper skin','paint',.327,.578)]:
        patch(name,bumper,lambda u,v:face(2*u-1,lerp(a,b,v)),mats[key],BACK,
              ny=26,thick=.017,samples=fascia_samples)
    tube('Rear bumper lower seam',bumper,[face(lerp(-1,1,i/96),.325,.0006) for i in range(97)],
         .0023,mats['black'])
    patch('Recess behind tailgate lower shutline',bumper,lambda u,v:face(lerp(-.735,.735,u),
          lerp(.572,.607,v),-.018),mats['black'],BACK,60,8,.008)
    registration(bumper,False,.480)
    for s in (-1,1):
        wrapped = lambda u,y,d=0:face(s*u,y,d)
        hatch_edge = lambda y: lerp(.708,.784,smooth((y-.582)/.370))
        patch('Painted outer lamp pocket '+str(s),quarters,lambda u,v:wrapped(
              lerp(hatch_edge(y:=lerp(.583,.952,v))+.004,1,u),y),mats['paint'],BACK,38,38,.014)
        ybottom = lambda u: .707 + .024*(1-smooth((u-.64)/.34))
        ytop = lambda u: .939 - .026*smooth((u-.79)/.195)
        for inboard in (True,False):
            parent = hatch if inboard else lamps
            a,b = (.550,.746) if inboard else (.750,1.014)
            # At the outer corner the lamp lens runs onto the quarter panel.
            def end_lens(u,y,d):
                if u <= 1:
                    return wrapped(u,y,d*.72)
                return Vector(side(REAR-4.1*(u-1),y,s,d*.72))

            label = ('Hatch' if inboard else 'Quarter')+' tail lamp '+str(s)
            corner = .084 if inboard else .128
            trim_shape(label+' perimeter seal',parent,end_lens,'black',BACK,a,b,ybottom,ytop,.005,corner)
            trim_shape(label+' red polycarbonate',parent,end_lens,'red',BACK,a+.006,b-.004,
                       lambda u:ybottom(u)+.006,lambda u:ytop(u)-.006,.013,corner)
            trim_shape(label+' brake section',parent,end_lens,'ruby',BACK,a+.013,b-.007,
                       lambda u:ybottom(u)+.011,lambda u:ybottom(u)+.052,.016,.155)
            center = .647 if inboard else .853
            optic(parent,label+' circular optic',end_lens,center,.820,.063 if inboard else .068,.020,
                  'optic','rose' if inboard else 'lens_clear',BACK)
            if not inboard:
                for i in range(4):
                    tube('Optic side flute '+str(s)+' '+str(i),parent,[end_lens(
                         lerp(.939,1.007,j/22),.757+i*.023+.008*math.sin(math.pi*j/22),.018)
                         for j in range(23)],.0020,mats['ruby'])
        trim_shape('Bumper reflector '+str(s),bumper,wrapped,'reflector',BACK,.766,.936,.344,.369,.005,.17)

    def hatch_skin(u,v):
        y = lerp(.585,.952,v)
        return face(lerp(-1,1,u)*lerp(.708,.784,smooth((y-.582)/.370)),y)

    patch('Tailgate steel pressing',hatch,hatch_skin,mats['paint'],BACK,84,38,.016)
    patch('Tailgate inner folded steel',hatch,lambda u,v:raised(hatch_skin(lerp(.035,.965,u),lerp(.03,.94,v)),
          FWD,.023),mats['fold'],FWD,64,28,.012)
    vw_roundel(hatch,False,.842,.059,.011)
    lettering('GOLF hatch badge',hatch,face(.524,.659,.009),'GOLF',.036,'chrome',BACK,(0,0,-1))
    lettering('1.6 hatch badge',hatch,face(-.535,.664,.010),'1.6',.036,'chrome',BACK,(0,0,-1))
    for s in (-1,1):
        x,y = 1.622,1.051
        p = canopy(x,y,s,.009)
        lettering('Tour C-pillar emblem '+str(s),quarters,p,'TOUR',.031,'chrome',(0,0,s),(s,0,0))

def build():
    global exterior, mats
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    exterior = bpy.data.collections.new('Golf V | Exterior')
    scene.collection.children.link(exterior)
    mats = {
        'paint': material('Deep navy metallic clearcoat',(.0065,.014,.065),.273,.52,.45),
        'fold': material('Navy folded steel',(.014,.031,.077),.39,.38),
        'satin': material('Graphite exterior trim',(.013,.017,.024),.52,.06),
        'black': material('Deep black recess',(.004,.005,.008),.79),
        'rubber': material('EPDM weatherseal',(.008,.010,.013),.73),
        'glass': material('Neutral smoke solar glass',(.031,.048,.057),.146,.10,.35,.49),
        'clear': material('Clear headlamp polycarbonate',(.58,.68,.74),.105,.02,.44,.27),
        'chrome': material('Bright VW chrome',(.70,.75,.80),.18,.94,.18),
        'silver': material('Polished reflector silver',(.53,.58,.64),.23,.86,.21),
        'mirror': material('Smoked exterior mirror silver',(.145,.183,.212),.31,.86,.13),
        'dark_silver': material('Dark chrome reflector',(.181,.211,.25),.24,.82),
        'opal': material('Frosted circular optic',(.59,.62,.65),.23,.37,.31),
        'red': material('Red optical polycarbonate',(.43,.007,.015),.27,.18,.38,glow=.04),
        'ruby': material('Ruby fluted reflector',(.25,.004,.009),.28,.15,.39,glow=.05),
        'optic': material('Circular red light guide',(.64,.014,.027),.24,.15,.38,glow=.06),
        'rose': material('Tinted reverse optic',(.52,.23,.26),.23,.40,.36),
        'lens_clear': material('Smoked clear tail-lamp optic',(.39,.34,.34),.26,.33,.31),
        'reflector': material('Dark red bumper reflector',(.24,.007,.012),.33,.16,.28),
        'plate': material('White ceramic number plate',(.82,.85,.86),.32,.08),
        'ink': material('Plate legend',(.012,.017,.026),.43),
        'wire': material('Fine copper demister traces',(.18,.083,.05),.41,.2),
    }
    hood = root('hood',(-.804,.983,0))
    hatch = root('hatch',(ROOF_END,1.399,0))
    quarters = body_sides()
    canopy_and_glass(hatch)
    front_clip(hood)
    rear_clip(hatch,quarters)
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.length_unit = 'METERS'
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                space = area.spaces.active
                space.shading.type = 'MATERIAL'
                space.region_3d.view_rotation = xyz((4,2.6,-5.7)).to_track_quat('Z','Y')
                space.region_3d.view_location = xyz((0,.75,0))
                space.region_3d.view_distance = 6.0
                space.overlay.show_overlays = False
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'.dream-loop/Golf-Body.blend'))
    bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/golf.glb'),export_format='GLB',
                              export_apply=True,export_yup=True,export_extras=False)


if __name__ == '__main__':
    build()
