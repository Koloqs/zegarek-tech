"""One repeat of the C3 wheel cover, in metres. Run in Blender or via MCP."""
import json
import math
from pathlib import Path
import bpy

root = Path(__file__).resolve().parents[1]
# A rolled slot surrounded by a smoothly crowned pressed face.
vertices, faces = [], []
count = 24
for index in range(count):
    angle = math.tau * index / count
    u, v = math.cos(angle), math.sin(angle)
    edge = max(abs(u), abs(v))
    for radius, theta, depth in [
        (.118 + .074*u/edge, .5*math.tau/16*v/edge, 0),
        (.146 + .033*u, .081*v, .0006),
        (.146 + .029*u, .069*v, -.001),
        (.146 + .027*u, .057*v, -.004),
        (.146 + .025*u, .052*v, -.016),
    ]:
        vertices.append((radius*math.cos(theta), radius*math.sin(theta),
                         .106 - .014*(radius/.192)**2 + depth))
    a, b = 5*index, 5*((index+1)%count)
    for k in range(4):
        faces.append((a+k, b+k, b+k+1, a+k+1))

mesh = bpy.data.meshes.new("C3 | turbine sector")
mesh.from_pydata(vertices, [], faces)
mesh.update()
mesh.calc_loop_triangles()
output = {
    "positions": [round(x, 6) for p in mesh.vertices for x in p.co],
    "indices": [v for tri in mesh.loop_triangles for v in tri.vertices],
}
(root / "src" / "wheelCover.json").write_text(json.dumps(output, separators=(",", ":"))+"\n")
print(len(mesh.vertices), len(mesh.loop_triangles))
bpy.data.meshes.remove(mesh)
