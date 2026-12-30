"""Krat kayu bertekstur: contoh jalur tekstur dari Blender ke game."""
import os
import sys
import bpy
import numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)
N = 256
v, u = np.mgrid[0:N, 0:N] / N
r = np.random.default_rng(2)
papan = np.floor(v * 4)
geser = r.uniform(0, 9, 4)[papan.astype(int)]
serat = sum(np.sin((v * f + 0.05 * np.sin(u * 6.283 * k + geser)) * 6.283 + geser * k) for f, k in [(24, 1), (37, 2), (61, 3)]) / 3
nada = r.uniform(.88, 1.08, 4)[papan.astype(int)]
celah = np.clip(np.minimum((v * 4) % 1, 1 - (v * 4) % 1) / .06, .35, 1)
rgb = np.array([.72, .47, .27]) * (nada * (1 + serat * .07) * celah)[..., None]
img = bpy.data.images.new('papan', N, N)
img.pixels.foreach_set(np.concatenate([rgb, np.ones((N, N, 1))], -1).astype(np.float32).ravel())
img.pack()
mat = bpy.data.materials.new('papan')
mat.use_nodes = True
tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
tex.image = img
mat.node_tree.links.new(tex.outputs[0], next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])


def kotak(ukuran, pos):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    o = bpy.context.object
    o.scale = ukuran
    bpy.ops.object.transform_apply(location=True)
    m = o.modifiers.new('tumpul', 'BEVEL')
    m.width, m.segments = .008, 2
    bpy.ops.object.modifier_apply(modifier='tumpul')
    o.data.materials.append(mat)
    return o


bagian = [kotak((.44, .34, .3), (0, 0, .17))]
for x in (-.215, .215):
    for y in (-.165, .165):
        bagian.append(kotak((.05, .05, .36), (x, y, .18)))
for o in bagian:
    o.select_set(True)
bpy.context.view_layer.objects.active = bagian[0]
bpy.ops.object.join()
bpy.context.object.name = 'krat'
print('BENTUK krat')
bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format='GLB', export_yup=True)
