"""Build the 2002–05 C3 exterior. Run with Blender in factory background mode."""
import bisect
import math
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / ".dream-loop"
FRONT, REAR = -1.605, 1.650
AXLES = (-1.213, 1.247)
RADIUS = (0.353, 0.345)
TOP = [(-.770, .960), (-.664, 1.105), (-.482, 1.270),
       (-.242, 1.397), (.020, 1.459), (.335, 1.477),
       (.625, 1.455), (.840, 1.409), (1.016, 1.353),
       (1.218, 1.247), (1.405, 1.105), (1.538, .983), (REAR, .931)]
TOP_WIDTH = [(-.770, .754), (-.51, .686), (-.242, .621),
             (.16, .600), (.55, .599), (1.016, .594),
             (1.28, .621), (1.50, .696), (REAR, .740)]
WIDTH = [(FRONT, .748), (-1.405, .798), (-1.205, .812),
         (-.88, .814), (-.58, .816), (.10, .818),
         (.70, .817), (1.12, .821), (1.32, .816), (REAR, .764)]
BELT = [(FRONT, .772), (-1.415, .809), (-1.12, .892),
        (-.770, .959), (-.35, .960), (.25, .956),
        (.84, .953), (1.22, .954), (1.47, .943), (REAR, .931)]
BASE = [(FRONT, .228), (-1.4, .229), (-.8, .222), (.55, .219),
        (1.25, .235), (REAR, .237)]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
body = bpy.data.collections.new("C3 | Exterior")
scene.collection.children.link(body)


def lerp(a, b, t):
    return a + (b - a) * t


def clamp(t):
    return min(1., max(0., t))


def ease(t):
    t = clamp(t)
    return t * t * (3 - 2 * t)


def profile(points, x):
    """Shape-preserving cubic interpolation for body stations."""
    i = max(0, min(len(points) - 2, bisect.bisect_right(points, (x, math.inf)) - 1))
    a, ya = points[i]
    b, yb = points[i + 1]
    span = b - a
    secant = (yb - ya) / span

    def tangent(j, xj, yj):
        if j == 0 or j == len(points) - 1:
            return secant
        p, yp = points[j - 1]
        q, yq = points[j + 1]
        da, db = (yj - yp) / (xj - p), (yq - yj) / (q - xj)
        if da * db <= 0:
            return 0.
        return 2 * da * db / (da + db)

    t = clamp((x - a) / span)
    return lerp(ya, yb, ease(t)) + span * t * (1 - t) * (
        (1 - t) * tangent(i, a, ya) - t * tangent(i + 1, b, yb)
    )


def xyz(point):
    """Three (x, up, driver) to Blender (x, passenger, up)."""
    x, y, z = point
    return Vector((x, -z, y))


def material(name, rgb, rough, metallic=0, coat=0, alpha=1, emission=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, alpha)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    for slot, val in {
        "Base Color": (*rgb, 1), "Metallic": metallic, "Roughness": rough,
        "Coat Weight": coat, "Coat Roughness": .11, "Alpha": alpha,
        "Emission Color": (*rgb, 1), "Emission Strength": emission,
    }.items():
        b.inputs[slot].default_value = val
    if alpha < 1:
        m.surface_render_method = 'BLENDED'
        m.use_transparency_overlap = False
    return m


paint = material("Mauritius blue | metallic clearcoat", (.042, .193, .445), .242, .52, .55)
paint_inside = material("Blue | folded steel", (.025, .097, .225), .39, .36)
rubber = material("EPDM | matte black", (.011, .015, .020), .76)
plastic = material("Textured graphite", (.012, .015, .020), .49, .04)
black = material("Grille | deep shadow", (.005, .008, .012), .84)
satin = material("Satin window surround", (.012, .017, .024), .42, .09)
glass = material("Solar blue automotive glass", (.024, .053, .071), .105, .055, .38, .56)
chrome = material("Bright chrome", (.63, .70, .77), .19, .94, .22)
silver = material("Lamp reflector | polished aluminium", (.35, .39, .44), .245, .83, .20)
black_chrome = material("Lamp reflector | dark chrome", (.105, .13, .16), .27, .79)
clear = material("Headlamp clear polycarbonate", (.67, .81, .89), .11, .0, .6, .28)
frost = material("Opal turn-lens flutes", (.45, .53, .59), .27, .20, .26)
ruby_cover = material("Rear optic | tinted cover", (.43, .003, .009), .14, .06, .48, .24)
rear_glass = material("Smoked heated glass", (.014, .039, .05), .112, .02, .38, .69)
red = material("Rear lens | ruby", (.50, .009, .019), .18, .24, .56, emission=.09)
red_dark = material("Rear lens | red optic", (.22, .005, .012), .28, .19, .45)
rose = material("Rear lens | reversing optic", (.56, .26, .27), .19, .37, .44)
plate_bg = material("Registration | ceramic", (.72, .76, .78), .32, .14)
plate_ink = material("Registration | navy", (.016, .031, .091), .45)
wire = material("Heated backlight | traces", (.16, .095, .072), .41, .18)


def create(name, data, parent=None):
    obj = bpy.data.objects.new(name, data)
    body.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def root_node(name, hinge=(0, 0, 0)):
    obj = create(name, None)
    if hinge != (0, 0, 0):
        obj.empty_display_type = 'PLAIN_AXES'
        obj.empty_display_size = .085
    obj.location = xyz(hinge)
    return obj


def mesh(name, parent, verts, faces, mat, outward, thickness=0, bevel=0, smooth=True):
    points = [xyz(v) for v in verts]
    probe = next((f for f in faces if (points[f[1]] - points[f[0]]).cross(
        points[f[2]] - points[f[1]]).length_squared > 1e-14), None)
    if outward and probe:
        a, b, c = [points[index] for index in probe[:3]]
        if (b - a).cross(c - b).dot(xyz(outward)) < 0:
            faces = [f[::-1] for f in faces]
    offset = parent.location.copy()
    data = bpy.data.meshes.new(name)
    data.from_pydata([v - offset for v in points], [], faces)
    data.update()
    obj = create(name, data, parent)
    for polygon in data.polygons:
        polygon.use_smooth = smooth
    data.materials.append(mat)
    if thickness:
        m = obj.modifiers.new("Panel return", 'SOLIDIFY')
        m.thickness = thickness
    if bevel:
        m = obj.modifiers.new("Soft edge", 'BEVEL')
        m.width = bevel
        m.segments = 2
    return obj


def patch(name, parent, fn, mat, outward, nx=32, ny=12, thickness=0, xs=None,
          edge_normals=None):
    samples = xs if xs is not None else [i / nx for i in range(nx + 1)]
    verts = [fn(u, j / ny) for j in range(ny + 1) for u in samples]
    stride = len(samples)
    faces = [(a, a + 1, a + stride + 1, a + stride)
             for j in range(ny) for i in range(stride - 1) if (a := j * stride + i) >= 0]
    obj = mesh(name, parent, verts, faces, mat, outward, thickness)
    if edge_normals:
        normals = [(0, 0, 0)] * len(verts)
        for j in range(ny + 1):
            for i, u in ((0, samples[0]), (stride - 1, samples[-1])):
                x, y, z = verts[j * stride + i]
                normal = edge_normals(u, x, y, z)
                if normal:
                    normals[j * stride + i] = xyz(normal).normalized()
        obj.data.normals_split_custom_set_from_vertices(normals)
    return obj


def tube(name, parent, points, radius, mat, sides=8):
    path = [Vector(v) for v in points]
    verts = []
    for i, p in enumerate(path):
        tangent = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        initial = Vector((0, 0, 1)) if abs(tangent.z) < .94 else Vector((0, 1, 0))
        v = tangent.cross(initial).normalized()
        w = tangent.cross(v)
        verts.extend(tuple(p + radius * (math.cos(a) * v + math.sin(a) * w))
                     for j in range(sides) if (a := j * math.tau / sides) >= 0)
    faces = [((i + 1) * sides + j, (i + 1) * sides + (j + 1) % sides,
              i * sides + (j + 1) % sides, i * sides + j)
             for i in range(len(path) - 1) for j in range(sides)]
    faces.extend((tuple(reversed(range(sides))), tuple(range(len(verts) - sides, len(verts)))))
    return mesh(name, parent, verts, [f[::-1] for f in faces], mat, None)


def sphere(name, parent, center, size, mat, tilt=0):
    c = center
    verts = []
    for j in range(1, 12):
        lat = math.pi * (j / 12 - .5)
        for i in range(32):
            a = math.tau * i / 32
            x = size[0] * math.cos(lat) * math.cos(a)
            y = size[1] * math.cos(lat) * math.sin(a)
            z = size[2] * math.sin(lat)
            verts.append((c[0]+x, c[1]+y*math.cos(tilt)-z*math.sin(tilt),
                          c[2]+y*math.sin(tilt)+z*math.cos(tilt)))
    faces = [(32*j+i, 32*j+(i+1)%32, 32*(j+1)+(i+1)%32, 32*(j+1)+i)
             for j in range(10) for i in range(32)]
    faces += [tuple(reversed(range(32))), tuple(range(320,352))]
    return mesh(name, parent, verts, faces, mat, (0, 0, -1))


def station_samples(start, end):
    stations = {i / 80 for i in range(81)}
    for center, r in zip(AXLES, RADIUS):
        for i in range(41):
            x = center + r * math.cos(math.pi * i / 40)
            u = (x - start) / (end - start)
            if 0 < u < 1:
                stations.add(u)
    return sorted(stations)


def lower(x):
    bottom = profile(BASE, x)
    return bottom + max(.418 * math.sqrt(max(0., 1 - ((x - a) / r) ** 2))
                        for a, r in zip(AXLES, RADIUS))


def body_width(x, y):
    b = profile(BELT, x)
    # Shoulder crown, pinched rocker, and fading pressed wheel brows.
    section = profile([(.20, -.091), (.27, -.047), (.39, -.015), (.54, -.005),
                       (.66, .005), (.74, .004), (.83, -.010), (.98, -.050)],
                      lerp(y, y + .97 - b, .34))
    flare = max(.019 * math.exp(-((math.hypot((x-a)/r, (y-profile(BASE,x))/.418)-1.04)/.109)**2)
                for a, r in zip(AXLES, RADIUS))
    return min(.8315, profile(WIDTH, x) + section + flare)


def side_skin(x, y, sign, offset=0):
    return x, y, sign * (body_width(x, y) + offset)


def side_normal(x, y, sign):
    a, b = max(FRONT, x-.001), min(REAR, x+.001)
    dx = (body_width(b, y) - body_width(a, y)) / (b-a)
    dy = (body_width(x, y+.001) - body_width(x, y-.001)) / .002
    return -dx, -dy, sign


def clip_edge_normal(u, x, y, z):
    return side_normal(x, y, math.copysign(1, z))


def side_panel(name, parent, sign, left, right, t0, t1, mat, thickness=0, xs=None,
               clip_edge=None):
    def point(u, v):
        t = lerp(t0, t1, v)
        x = lerp(left(t), right(t), u)
        return side_skin(x, lerp(lower(x), profile(BELT,x), t), sign)
    def edge_normals(u, x, y, z):
        if u == clip_edge:
            return side_normal(x, y, sign)
        return None

    return patch(name, parent, point, mat, (0, 0, sign), 72, 20, thickness, xs,
                 edge_normals if clip_edge is not None else None)


def canopy_side(x, y, sign, offset=0):
    bottom = profile(BELT, x)
    top = profile(TOP, x)
    width = body_width(x, bottom)
    t = clamp((y - bottom) / max(.002, top - bottom))
    z = lerp(width, profile(TOP_WIDTH, x), t) + .008 * math.sin(math.pi * t)
    # At the two deck intersections the roof and door skin share the belt.
    z = lerp(width, z, ease((top - bottom) / .055))
    return x, y, sign * (z + offset)


def face(front, u, v, offset=0):
    """Wrapped bumper/closure surface, continuous with the side at |u| = 1."""
    a = abs(u)
    edge = FRONT if front else REAR
    side_y = lerp(profile(BASE,edge), profile(BELT,edge), v)
    if front:
        center_y = lerp(.184, .827, v)
        center_x = profile([(0, -1.810), (.08, -1.879), (.23, -1.905), (.35, -1.906),
                            (.54, -1.904), (.74, -1.876), (1, -1.788)], v)
    else:
        center_y = lerp(.207, .955, v)
        center_x = profile([(0, 1.786), (.11, 1.861), (.32, 1.907), (.49, 1.897),
                            (.61, 1.901), (.75, 1.876), (1, 1.765)], v)
    y = lerp(center_y, side_y, ease(a ** 1.42))
    x = lerp(center_x, edge, a ** (4.1 if front else 4.5))
    # Offset follows the corner normal, keeping moldings attached at the wraps.
    normal = Vector((-1 if front else 1, 0, math.copysign(a ** 3 * 1.7, u))).normalized()
    t = clamp((a-.82)/.18)
    corner = min(a,.82)+.18*(t+t*t-t*t*t)
    width = body_width(edge, side_y)
    width -= side_normal(edge, side_y, 1)[0] * (x-edge) * ease((a-.80)/.20)
    p = Vector((x, y, math.copysign(corner * width, u))) + offset * normal
    return tuple(p)


def crown(front, u, t):
    if front:
        nose = Vector(face(True, u, 1))
        x = lerp(nose.x, -.770 - .047 * (1 - abs(u)**2), t)
        start_y, end_y = profile(BELT,FRONT), profile(BELT,-.770)
        side_y = profile(BELT, x)
        y = lerp(nose.y, .988 - .029 * abs(u)**2, t)
        y += .013 * math.sin(math.pi*t) * (1-abs(u)**3)
        y += (side_y-lerp(start_y,end_y,t)) * abs(u)**3 * ease(t/.18)
        width = body_width(-.770,end_y)
        z = lerp(nose.z,u*width,t)
        z += u * abs(u)**2 * (body_width(x,side_y)
                              - lerp(body_width(FRONT,start_y),width,t)) * ease(t/.18)
        return x, y, z
    raise ValueError("Use the canopy surface for the rear crown")


def greenhouse(u, x, edge_flow=0):
    """Transverse sections shared by windshield, roof and rear glass."""
    side_y = profile(TOP, x)
    side = canopy_side(x, side_y, 1)
    crown_height = profile([(-.770, .029), (-.50, .060), (-.242, .051),
                            (.10, .043), (.335, .043), (.65, .054),
                            (1.016, .057), (1.30, .047), (REAR, .024)], x)
    crown_weight = 1 - abs(u)**2.4
    return x + edge_flow * (1-abs(u)**2), side_y + crown_height*crown_weight, u*side[2]


def wind(u, t):
    x = lerp(-.770, -.242, t)
    p = list(greenhouse(u, x, -.047 * (1-t)**1.5))
    if t < .32:
        start = crown(True, u, 1)
        p[1] += (start[1] - greenhouse(u, -.770, -.047)[1]) * (1-ease(t/.32))
        p[2] += (start[2] - greenhouse(u, -.770, -.047)[2]) * (1-ease(t/.32))
    return tuple(p)


def backlight(u, t):
    x = lerp(REAR, 1.016, t)
    p = list(greenhouse(u, x, .115 * (1-t)**1.5))
    if t < .35:
        start = face(False, u, 1)
        base = greenhouse(u, REAR, .115)
        for i in range(3):
            p[i] += (start[i] - base[i]) * (1-ease(t/.35))
    return tuple(p)


def highlight(point, direction, distance):
    return tuple(Vector(point) + distance * Vector(direction))


def paint_sides():
    front_wings = root_node("frontFenders")
    rear_wings = root_node("rearQuarterPanels")
    rails = root_node("sillsAndFrames")
    arch = root_node("wheelhouses")
    for s, suffix in ((1, "L"), (-1, "R")):
        direction = (0, 0, s)

        def leading(t):
            return -.802 + .078 * ease(t)

        def middle(t):
            return .204 + .060 * t - .019 * math.sin(math.pi*t)

        def trailing(t):
            return .917 + .230 * ease(t) + .039 * math.sin(math.pi*t)

        def fixed(x):
            return lambda _t: x

        def shifted(fn, delta):
            return lambda t: fn(t) + delta

        opening = .105
        seam = .004
        side_panel("Front pressed wing " + suffix, front_wings, s, fixed(FRONT), leading,
                   0, 1, paint, .017, station_samples(FRONT, -.77), clip_edge=0)
        side_panel("Rear pressed quarter " + suffix, rear_wings, s, trailing, fixed(REAR),
                   0, 1, paint, .017, station_samples(.92, REAR), clip_edge=1)
        side_panel("Compound rocker " + suffix, rails, s, leading, trailing, 0, opening,
                   paint, .017)
        # Rolled painted sill return below the door shut line.
        def folded_sill(u,v):
            x = lerp(-.839, .881, u)
            y = lower(x)
            p = side_skin(x, y, s)
            return (x, y-.054*math.sin(math.pi*v*.65),
                    p[2]-s*(.106*v*v-.006*math.sin(math.pi*v)))
        patch("Sill return "+suffix, rails, folded_sill, paint, (0,-.45,s), 58, 12, .005)
        side_panel("Aperture flange " + suffix, rails, s, leading, trailing, .101, .107,
                   rubber, .02)

        doors = [
            (root_node("doorF" + suffix, (-.767, .731, s*.754)), leading, middle, True),
            (root_node("doorR" + suffix, (.238, .737, s*.776)), middle, trailing, False)
        ]
        for door, a, b, front in doors:
            side_panel("Pressed door skin " + door.name, door, s, shifted(a,seam), shifted(b,-seam),
                       opening+.004, 1, paint, .019)
            def inner(u, v):
                t = lerp(opening+.020, .970, v)
                x = lerp(a(t)+.018, b(t)-.019, u)
                y = lerp(lower(x), profile(BELT,x), t)
                return side_skin(x, y, s, -.037 + .008*(2*u-1)**4)
            patch("Inner door stamping " + door.name, door, inner, paint_inside,
                  (0, 0, -s), 30, 12, .009)
            # Molding follows the side bulge and terminates with rounded ends.
            def rubstrip(u, v):
                x = lerp(a(.44)+.048, b(.44)-.041 if front else .933, u)
                radius = math.sqrt(max(.003, 1-max(0, 1-u/.050, 1-(1-u)/.050)**2))
                y = .482 + .018 * (x + .4) + (v-.5)*.064*radius
                bump=.0035+.010*math.sin(math.pi*v)**.65*radius
                return side_skin(x,y,s,min(bump,.835-body_width(x,y)))
            patch("Door rub strip " + door.name, door, rubstrip, plastic, direction, 42, 10, .005)
            hx = b(.85)-(.140 if front else .145)
            hy = profile(BELT,hx)-.104
            hz = body_width(hx, hy)
            sphere("Stamped pull pocket " + door.name, door, (hx,hy,s*(hz-.008)),
                   (.066,.041,.013), paint_inside)
            sphere("Lift handle " + door.name, door, (hx,hy-.002,s*(hz+.007)),
                   (.066,.018,.016), plastic)
            if front:
                sphere("Lock cylinder " + door.name, door, (hx-.045,hy-.001,s*(hz+.020)),
                       (.007,.010,.0035), chrome)
            windows(door, front, s)
            tube("Inner belt weatherstrip " + door.name,door,
                 [side_skin(x, profile(BELT,x)-.002,s,-.014)
                  for i in range(43) if (x:=lerp(a(1)+.012,b(1)-.012,i/42))],.006,rubber)

        # The outer lips return into the wheel opening, clear of the separate tires.
        for center, radius, tag in zip(AXLES, RADIUS, ("front", "rear")):
            def arch_point(u, v):
                angle = math.pi*u
                x = center - radius*math.cos(angle)
                y = profile(BASE,x) + .418*math.sin(angle)
                return x, y+.014*v, s*lerp(body_width(x,y), .564, v)
            patch(f"Folded {tag} arch {suffix}", arch, arch_point, paint_inside,
                  (0,-1,s*.12), 72, 5)
            def well(u, v):
                angle=math.pi*u
                x=center-(radius+.018)*math.cos(angle)
                y=profile(BASE,x)+.018+.432*math.sin(angle)
                return x, y, s*lerp(.565,.493,v)
            patch(f"{tag.title()} wheel tub {suffix}", arch, well, rubber,
                  (0,-1,0),56,6,.007)

            def liner(u, v):
                x,y,z = arch_point(u, 1)
                return x, y- .017*v, z-s*.032*v
            patch(f"{tag.title()} arch liner {suffix}", arch, liner, rubber, (0,-1,0), 64, 3)
        sx = -.981
        sy = .785
        sz = body_width(sx,sy)
        sphere("Side indicator gasket " + suffix, front_wings, (sx,sy,s*sz),
               (.035,.020,.008), rubber)
        sphere("Side indicator lens " + suffix, front_wings, (sx,sy,s*(sz+.007)),
               (.030,.016,.009), frost)

        # Fixed inboard B-post remains in place when either hinged door opens.
        patch("Boxed B-post " + suffix, rails,
              lambda u,v: canopy_side(.264+.042*(u-.5), lerp(.945,1.458,v), s,-.029),
              paint_inside, direction, 8, 24, .032)
        patch("Roof aperture flange " + suffix, rails,
              lambda u,v: canopy_side(lerp(-.67,1.335,u),
                   profile(TOP,lerp(-.67,1.335,u))-.035*v, s,-.022),
              rubber, direction, 64, 5, .012)

        for end, group, x1, seam_y in [(FRONT,front_wings,AXLES[0]-.284,.529),
                                      (REAR,rear_wings,AXLES[1]+.224,.569)]:
            points=[]
            for j in range(24):
                x=lerp(end,x1,j/23)
                y=lerp(seam_y, lower(x1)+.005,ease(j/23))
                points.append(side_skin(x,y,s,.0014))
            tube("Bumper shut line " + str(end) + suffix,group,points,.0021,rubber)


def window_surface(s, a, b, u, v, offset=0, base_gap=.014, top_gap=.028, rounded=True):
    x = lerp(a,b,u)
    low = profile(BELT,x)+base_gap
    high = profile(TOP,x)-top_gap
    if rounded:
        cap = (max(0., 1-u/.093, 1-(1-u)/.083))**2
        high -= .044*cap
        low += .015*cap
    return canopy_side(x, lerp(low, max(low+.004,high), v), s, offset)


def window_panel(name, parent, s, a, b, side_separation=None, moving=False):
    direction=(0,0,s)
    # A thin bezel bounds a single, transparent sheet. The bezel itself is hollow.
    pane=lambda u,v: window_surface(s,a,b,u,v, -.003)
    def frame(u,v):
        return window_surface(s,a,b,u,v,.002, .008, .023)
    glazing_parent = parent
    if moving:
        glazing_parent = create("window" + parent.name.removeprefix("door"), None, parent)
    glazing=patch(name + " glass", parent, lambda u,v:pane(lerp(.016,.984,u),lerp(.028,.972,v)),
          glass,direction,42,19)
    glazing.parent=glazing_parent
    for title, u0,u1,v0,v1 in (
        ("belt seal",0,1,0,.061),("header seal",0,1,.944,1),
        ("leading stile",0,.033,.061,.944),("trailing stile",.968,1,.061,.944)
    ):
        patch(name + " " + title, parent,
              lambda u,v:frame(lerp(u0,u1,u),lerp(v0,v1,v)), satin,direction,32,12,.008)
    if side_separation:
        tube(name+" divider",parent,[pane(lerp(side_separation,side_separation+.083,j/21),
             lerp(.03,.97,j/21)) for j in range(22)],.010,satin)


def windows(door, front, s):
    if front:
        window_panel("Front door",door,s,-.694,.230,.22, moving=True)
    else:
        window_panel("Rear door",door,s,.291,1.089,moving=True)
    if not front:
        return

    # Mirror sail mounts to the door window frame.
    sdir=(0,0,s)
    coords=[(-.673, .977),(-.495, .977),(-.581, 1.102),(-.618, 1.101)]
    mesh("Mirror sail " + door.name,door,[canopy_side(x,y,s,.006) for x,y in coords],
         [(0,1,2,3)],plastic,sdir,.018)
    sphere("Mirror stem " + door.name,door,(-.572,1.038,s*.797),
           (.056,.032,.069),plastic,.19*s)
    sphere("Mirror housing " + door.name,door,(-.572,1.071,s*.874),
           (.089,.056,.104),plastic,.10*s)
    sphere("Mirror seat " + door.name,door,(-.500,1.071,s*.879),
           (.019,.047,.093),rubber,.10*s)
    sphere("Mirror silver " + door.name,door,(-.485,1.073,s*.880),
           (.007,.040,.082),chrome,.10*s)


def roof_and_glass(hatch):
    roof = root_node("roof")
    pillars = root_node("pillarsAndQuarterGlass")
    windshield = root_node("windshield")
    patch("Arched roof pressing",roof,lambda u,v:greenhouse(2*u-1,lerp(-.242,1.016,v)),
          paint,(0,1,0),50,50,.019)
    for s in (1,-1):
        direction=(0,0,s)
        # The roof rail and swept A-post are one continuous painted stamping.
        for name, a,b,lo in [("A-post",-.770,-.665,.002),
                             ("Canopy side rail",-.665,1.419,.024),
                             ("Sweep of C-pillar",1.417,REAR,.002)]:
            def rail(u,v):
                x=lerp(a,b,u)
                y=profile(TOP,x)
                low=profile(BELT,x) if lo<.01 else max(profile(BELT,x),y-lo)
                return canopy_side(x,lerp(low,y,v),s)
            patch(name+str(s),pillars,rail,paint,direction,66,8,.014)
        patch("Black B-post cap "+str(s),pillars,
              lambda u,v:canopy_side(lerp(.220,.303,u),
                  lerp(profile(BELT,lerp(.220,.303,u))+.003,
                       profile(TOP,lerp(.220,.303,u))-.024,v),s,-.004),
              satin,direction,12,24,.013)
        patch("Rear sash "+str(s),pillars,
              lambda u,v:canopy_side(lerp(1.070,1.147,u),
                  lerp(profile(BELT,lerp(1.070,1.147,u))+.003,
                       profile(TOP,lerp(1.070,1.147,u))-.024,v),s,-.004),
              satin,direction,12,22,.010)
        window_panel("Fixed quarter "+str(s),pillars,s,1.131,1.421)
        patch("Paint below quarter "+str(s),pillars,
              lambda u,v:canopy_side(lerp(1.085,1.425,u),
                  profile(BELT,lerp(1.085,1.425,u))+.018*v,s),
              paint,direction,30,4)
        tube("Roof ditch seal "+str(s),roof,
             [greenhouse(s*.906,lerp(-.234,1.015,i/65)) for i in range(66)],.0024, satin)

    def fitted_glass(name, parent, surface, low_width, high_width, v0,v1, normal):
        def width(t):
            return lerp(low_width,high_width,ease(t))
        def point(u,v):
            return surface((2*u-1)*width(v),v)
        patch(name+" glazing",parent,
              lambda u,v:point(u,lerp(v0,v1,v)),rear_glass if parent == hatch else glass,normal,52,45)
        for sign in (-1,1):
            patch(name+" frit "+str(sign),parent,
                  lambda u,v:surface(sign*lerp(width(v),1,u),v),
                  satin,normal,10,40,.009)
        for start,end in ((0,v0),(v1,1)):
            patch(name+" header / lower frit "+str(start),parent,
                  lambda u,v:point(u,lerp(start,end,v)),satin,normal,52,8,.009)

    fitted_glass("Windshield",windshield,wind,.953,.929,.078,.961,(0,1,0))
    # Hatch glass and an inset perimeter. The outboard strips belong to the body.
    def rear_glazing(u,v):
        width=lerp(.865,1.,ease(v))
        return backlight(u*width,v)
    fitted_glass("Heated rear window",hatch,rear_glazing,.956,.925,.074,.963,(1,0,0))
    for s in (-1,1):
        patch("Backlight gutter "+str(s),pillars,
              lambda u,v:backlight(s*lerp(lerp(.865,1.,ease(v)),1,u),v),
              paint,(1,0,0),12,38,.012)
    for i in range(1,10):
        v=.08+i*.086
        tube("Rear demister trace "+str(i),hatch,
             [highlight(rear_glazing(lerp(-.928,.928,j/42),v),(-1,-.4,0),.0014)
              for j in range(43)],.00052,wire,5)

    # Both blades park nearly parallel at the base of the windshield.
    for i, (start, end) in enumerate(((-.86, -.11), (-.055, .80))):
        def blade(u):
            return highlight(wind(lerp(start,end,u),.062+.024*u),(-1,1,0),.009)

        tube("Front wiper blade "+str(i),windshield,
             [blade(j/30) for j in range(31)],.006,rubber)
        pivot=lerp(start,end,.18)
        arm=[highlight(wind(pivot,.013),(-1,1,0),.008),
             highlight(wind(lerp(start,end,.36),.035),(-1,1,0),.010),
             blade(.53)]
        tube("Front wiper arm "+str(i),windshield,arm,.005,plastic)
    for name,u0,u1,v0,v1,r in [("Rear wiper arm",.07,-.29,.078,.143,.011),
                                ("Rear wiper blade",-.53,.18,.124,.139,.009)]:
        tube(name,hatch,[highlight(rear_glazing(lerp(u0,u1,j/24),lerp(v0,v1,j/24)),
                       (1,.45,0),.014) for j in range(25)],r,plastic)
    patch("Tailgate spoiler overhang",hatch,lambda u,v:highlight(
          rear_glazing(lerp(-.95,.95,u),lerp(.948,.994,v)),(1,.28,0),.020*math.sin(math.pi*v)**.6),
          paint,(1,1,0),42,10,.020)
    patch("High brake light",hatch,lambda u,v:highlight(
          rear_glazing(lerp(-.245,.245,u),lerp(.927,.945,v)),(1,.35,0),.009),
          red_dark,(1,0,0),32,5,.004)
    sphere("Antenna foot",roof,(.815,1.468,0),(.053,.016,.026),plastic)
    tube("Flexible aerial",roof,[(.815,1.478,0),(.861,1.540,0),(.948,1.671,0)],.0037,plastic)

def round_face(name, parent, surface, mat, outward, u0, u1, bottom, top, offset,
               corner=.16, nx=42, ny=12):
    """Wrap a radiused molding, insert or lamp around the fascia."""
    def point(u,v):
        cap=max(0.,1-u/corner,1-(1-u)/corner)
        round_scale=math.sqrt(max(.004,1-cap*cap))
        low,high=bottom(u),top(u)
        y=(low+high)/2+(v-.5)*(high-low)*round_scale
        rise=offset(u,v) if callable(offset) else offset
        return surface(lerp(u0,u1,u),y,rise)
    return patch(name,parent,point,mat,outward,nx,ny)


def lens_front(s, u, v, depth):
    z=s*lerp(.492,.995,u)
    lo=profile([(0,.696),(.22,.685),(.65,.705),(1,.774)],u)
    hi=profile([(0,.700),(.22,.866),(.57,.988),(.82,.991),(1,.800)],u)
    return face(True,z,lerp(lo,hi,v),depth)


def front_lighting():
    lamps=root_node("headlights")
    for s, mark in ((1,"L"),(-1,"R")):
        direction=(-1,0,s*.32)
        patch("Headlamp back housing "+mark,lamps,
              lambda u,v:lens_front(s,u,v,.008),black_chrome,direction,55,18,.004)
        patch("Bright bezel "+mark,lamps,
              lambda u,v:lens_front(s,lerp(.025,.985,u),lerp(.052,.95,v),.012),
              silver,direction,48,18)

        for i,(center,cy,ru,rv) in enumerate(((.545,.548,.188,.362),(.769,.579,.133,.317))):
            def optic(angle,r):
                theta=angle*math.tau
                x=center+ru*math.cos(theta)*r
                y=cy+rv*math.sin(theta)*r
                # A shallow focal bowl under each clear cover, with radial reflector facets.
                depth=.016+.007*r*r+.00085*math.cos(22*theta)*r
                return lens_front(s,x,y,depth)
            patch("Faceted headlight bowl "+mark+str(i),lamps,
                  lambda u,v:optic(u,lerp(.03,1,v)),silver,direction,81,12)
            patch("Reflector edge "+mark+str(i),lamps,
                  lambda u,v:optic(u,lerp(.92,1,v)),chrome,direction,54,4)
            patch("Bulb shield "+mark+str(i),lamps,
                  lambda u,v:highlight(optic(u,lerp(.026,.22,v)),direction,.0015),
                  frost,direction,32,6)
            bulb=lens_front(s,center,cy,.019)
            sphere("Halogen capsule "+mark+str(i),lamps,bulb,(.004,.008,.008),frost)
        patch("Fluted turn signal bed "+mark,lamps,
              lambda u,v:lens_front(s,lerp(.16,.947,u),lerp(.080,.215,v),.014),
              frost,direction,45,7)
        for k in range(28):
            u=lerp(.17,.936,k/27)
            tube("Turn-signal optic "+mark+str(k),lamps,
                 [lens_front(s,u,lerp(.091,.204,j/7),.0155) for j in range(8)],
                 .00095,silver,5)
        patch("Clear formed polycarbonate "+mark,lamps,
              lambda u,v:lens_front(s,u,v,.010+.021*(math.sin(math.pi*u)*math.sin(math.pi*v))**.35),
              clear,direction,56,22)
        border=[lens_front(s,i/44,0,.009) for i in range(45)]
        border += [lens_front(s,1,i/12,.009) for i in range(1,13)]
        border += [lens_front(s,1-i/44,1,.009) for i in range(1,45)]
        border += [lens_front(s,0,1-i/12,.009) for i in range(1,13)]
        tube("Headlamp perimeter seal "+mark,lamps,border,.003,satin)

        def fog(u,v,depth):
            return face(True,s*(.689+.049*u),.234+.075*v,depth)
        patch("Fog lamp recess "+mark,lamps,
              lambda u,v:fog(math.cos(u*math.tau)*v,math.sin(u*math.tau)*v,.007),
              black,direction,40,9)
        patch("Fog reflector "+mark,lamps,
              lambda u,v:fog(.82*math.cos(u*math.tau)*v,.82*math.sin(u*math.tau)*v,.009+.011*v*v),
              chrome,direction,40,10)
        patch("Fog clear cover "+mark,lamps,
              lambda u,v:fog(.78*math.cos(u*math.tau)*v,.78*math.sin(u*math.tau)*v,.031-.009*v*v),
              clear,direction,40,8)


def graphic_plate(parent, front, v, name):
    direction=(-1,0,0) if front else (1,0,0)
    surface=lambda u,h,d:face(front,u,h,d)
    for label, half_width, half_height, height, mat in (
        ("Housing",.228,.067,.006,plastic),("Pressed white plate",.213,.056,.011,plate_bg)
    ):
        round_face(name+" "+label,parent,surface,mat,direction,-half_width,half_width,
                   lambda u:v-half_height,lambda u:v+half_height,height,.061)
    p=face(front,0,v,.014)
    lettering(name+" registration",parent,front,p,"C3  ·  02",.054,plate_ink)
    for u in (-.188,.188):
        p=face(front,u,v+.028,.013)
        sphere(name+" rivet "+str(u),parent,p,(.0026,.0023,.0023),silver)


def lettering(name,parent,front,position,message,size,mat):
    data=bpy.data.curves.new(name,'FONT')
    data.body=message
    data.align_x='CENTER'
    data.align_y='CENTER'
    data.size=size
    data.extrude=.00065
    data.bevel_depth=.0003
    obj=create(name,data,parent)
    obj.location=xyz(position)-parent.location
    # Font local axes: horizontal, up, then the face normal.
    from mathutils import Matrix
    h=xyz((0,0,1 if front else -1))
    v=xyz((0,1,0))
    n=h.cross(v)
    obj.rotation_euler=Matrix((h,v,n)).transposed().to_euler()
    data.materials.append(mat)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj.select_set(False)


def badge(parent,front,height,width):
    direction=(-1,0,0) if front else (1,0,0)
    for i in range(2):
        level=height+i*.061
        vertices=[(-1.,0),(-1.,.017),(0.,.079),(1.,.017),(1.,0.),(0.,.053)]
        points=[face(front,u*width,level+v,.020 if front else .012) for u,v in vertices]
        points+= [face(front,0,level+.066,.030 if front else .020)]
        mesh("Raised chrome chevron "+str(i),parent,points,
             [(0,1,6,5),(1,2,6),(2,3,6),(3,4,5,6)],chrome,direction,.003,.0015,
             smooth=False)


def front_clip(hood):
    bumper=root_node("frontBumper")
    wings=bpy.data.objects["frontFenders"]
    upper=lambda u,v,d:face(True,u,v,d)
    direction=(-1,0,0)
    patch("Wraparound front bumper",bumper,
          lambda u,v:face(True,2*u-1,v),paint,direction,100,64,.020,
          edge_normals=clip_edge_normal)

    # The hood follows the same compound surface as the fenders, divided by shut gaps.
    def hood_edge(t):
        return lerp(.493,.921,t)-.030*math.sin(math.pi*t)
    patch("Crowned bonnet skin",hood,
          lambda u,v:crown(True,(2*u-1)*(hood_edge(v)-.005),lerp(.008,.994,v)),
          paint,(0,1,0),58,44,.017)
    patch("Bonnet inner pressing",hood,
          lambda u,v:highlight(crown(True,(2*u-1)*hood_edge(v)*.84,lerp(.089,.96,v)),
                               (0,-1,0),.036+.013*math.sin(math.pi*u)*math.sin(math.pi*v)),
          paint_inside,(0,-1,0),42,30,.010)
    for s in (-1,1):
        patch("Bonnet flank "+str(s),wings,
              lambda u,v:crown(True,s*lerp(hood_edge(v)+.005,1,u),v),
              paint,(0,1,0),38,46,.015)
        tube("Front corner gasket "+str(s),bumper,
             [face(True,s*lerp(.991,.811,j/24),lerp(.551,.686,j/24),.0008)
              for j in range(25)],.0012,satin)
        p=crown(True,s*.66,.89)
        sphere("Screenwash jet "+str(s),hood,highlight(p,(0,1,0),.003),
               (.013,.006,.008),plastic)

        round_face("Front impact insert "+str(s),bumper,
                   lambda u,v,d:face(True,s*u,v,d),plastic,(-1,0,s*.32),.420,.993,
                   lambda u:.387+.079*u,lambda u:.491+.105*u,
                   lambda u,v:.004+.014*math.sin(math.pi*v)**.7,.12)

    for name,left,right,bottom,top in (
        ("Main grille",-.493,.493,lambda u:.675+.042*(2*u-1)**2,
         lambda u:.955-.043*(2*u-1)**2),
        ("Lower intake",-.614,.614,lambda u:.101+.055*(2*u-1)**2,
         lambda u:.270-.032*(2*u-1)**2)
    ):
        round_face(name+" black recess",bumper,upper,black,direction,left,right,bottom,top,.003,.14)
        rows=4 if name=="Main grille" else 3
        for i in range(rows):
            t=(i+1)/(rows+1)
            lo=lambda u:lerp(bottom(u),top(u),t)-.015
            hi=lambda u:lerp(bottom(u),top(u),t)+.015
            round_face(name+" body-color louver "+str(i),bumper,upper,paint,direction,
                       left*.956,right*.956,lo,hi,
                       lambda u,v:.009+.013*math.sin(math.pi*v),.042,54,8)
        if rows==3:
            for i in range(-4,5):
                u=i*.119
                tube("Lower intake vertical web "+str(i),bumper,
                     [face(True,u,lerp(.142,.224,j/14),.008) for j in range(15)],.007,plastic)
    graphic_plate(bumper,True,.352,"Front")
    badge(bumper,True,.756,.097)
    front_lighting()


def tail_lens(s,u,v,depth):
    """Tall asymmetric lamp spans the lower quarter and the base of the backlight."""
    left=profile([(0,.737),(.28,.778),(.51,.845),(.71,.877),(.88,.926),(1,.968)],v)
    right=profile([(0,.963),(.36,.981),(.58,.988),(.76,.986),(.91,.981),(1,.984)],v)
    z=s*lerp(left,right,u)
    if v<.64:
        return face(False,z,lerp(.552,1,v/.64),depth)
    return highlight(backlight(z,(v-.64)*1.25),(1,.26,s*.15),depth)


def rear_clip(hatch):
    bumper=root_node("rearBumper")
    quarters=bpy.data.objects["rearQuarterPanels"]
    lights=root_node("taillights")
    direction=(1,0,0)

    def hatch_width(v):
        return profile([(.55,.739),(.70,.781),(.84,.821),(1,.865)],v)

    patch("Wraparound rear bumper",bumper,
          lambda u,v:face(False,2*u-1,v*.542),paint,direction,96,39,.019,
          edge_normals=clip_edge_normal)
    patch("Tailgate outer stamping",hatch,
          lambda u,v:face(False,(2*u-1)*hatch_width(lerp(.552,1,v)),lerp(.552,1,v)),
          paint,direction,64,42,.017)
    patch("Tailgate inner stamping",hatch,
          lambda u,v:face(False,(2*u-1)*hatch_width(v)*.86,lerp(.589,.961,v),-.032),
          paint_inside,(-1,0,0),42,30,.008)
    for s,mark in ((1,"L"),(-1,"R")):
        patch("Quarter end cap "+mark,quarters,
              lambda u,v:face(False,s*lerp(hatch_width(lerp(.543,1,v))+.004,1,u),
                              lerp(.543,1,v)),paint,(1,0,s*.4),35,42,.015,
              edge_normals=lambda u,x,y,z:clip_edge_normal(u,x,y,z) if u == 1 else None)
        patch("Tail lamp gasket "+mark,lights,
              lambda u,v:tail_lens(s,u,v,.007),black,(1,0,s*.3),27,64)
        for i,(a,b,mat) in enumerate(((.009,.193,red_dark),(.195,.295,red),
                                      (.297,.400,rose),(.402,.474,red_dark),
                                      (.476,.991,red))):
            patch("Tail lamp chamber "+mark+str(i),lights,
                  lambda u,v:tail_lens(s,lerp(.034,.966,u),lerp(a,b,v),
                      .013+.005*math.sin(math.pi*u)*math.sin(math.pi*v)),
                  mat,(1,0,s*.3),28,22,.002)
        for k in range(14):
            tube("Rear lens vertical flute "+mark+str(k),lights,
                 [tail_lens(s,lerp(.063,.936,k/13),lerp(.026,.56,j/29),
                            .018+.001*math.sin(math.pi*k/13))
                  for j in range(30)],.00062,red,5)
        # A continuous clear lens covers the entire reflector stack.
        patch("Rear polycarbonate cover "+mark,lights,
              lambda u,v:tail_lens(s,lerp(.018,.982,u),lerp(.006,.995,v),
                  .020+.006*math.sin(math.pi*u)*math.sin(math.pi*v)),
              ruby_cover,(1,0,s*.3),42,68)
    round_face("Rear wraparound impact molding",bumper,
               lambda u,v,d:face(False,u,v,d),plastic,direction,-1,1,
               lambda u:.315+.078*(2*u-1)**4,lambda u:.454+.059*(2*u-1)**4,
               lambda u,v:.009+.015*math.sin(math.pi*v),.080,128,18)
    # Pressed relief just above the lower valance.
    tube("Rear valance reveal",bumper,
         [face(False,u,.108-.055*(abs(u)/.71)**6,.001) for u in
          [lerp(-.71,.71,i/92) for i in range(93)]], .0022, paint_inside, 6)
    round_face("Rear plate recess",hatch,lambda u,v,d:face(False,u,v,d),paint_inside,direction,
               -.273,.273,lambda u:.612,lambda u:.811,.0018,.11)
    round_face("Tailgate lift grip",hatch,lambda u,v,d:face(False,u,v,d),plastic,direction,
               -.262,.262,lambda u:.776,lambda u:.810,
               lambda u,v:.006+.014*math.sin(math.pi*v),.13)
    graphic_plate(hatch,False,.695,"Rear")
    badge(hatch,False,.824,.071)
    lettering("CITROËN emblem",hatch,False,face(False,.487,.789,.011),
              "CITROËN",.028,chrome)
    lettering("C3 emblem",hatch,False,face(False,-.497,.789,.012),"C3",.043,chrome)


def build():
    hood=root_node("hood",(-.804,.983,0))
    hatch=root_node("hatch",(1.008,1.399,0))
    paint_sides()
    roof_and_glass(hatch)
    front_clip(hood)
    rear_clip(hatch)
    WORK.mkdir(exist_ok=True)
    bpy.context.preferences.filepaths.save_version=0
    scene.unit_settings.system='METRIC'
    scene.unit_settings.length_unit='METERS'
    # Make the saved scene open directly in a useful exterior view.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.shading.type='MATERIAL'
                space.region_3d.view_rotation=xyz((-4,2.4,6)).to_track_quat('Z','Y')
                space.region_3d.view_distance=6.4
                space.region_3d.view_location=xyz((0,.74,0))
                space.overlay.show_overlays=False
    bpy.ops.wm.save_as_mainfile(filepath=str(WORK/"C3-Body.blend"))
    bpy.ops.export_scene.gltf(filepath=str(ROOT/"public/c3.glb"),export_format='GLB',
                              export_apply=True,export_yup=True,export_extras=False)


if __name__=="__main__":
    build()
