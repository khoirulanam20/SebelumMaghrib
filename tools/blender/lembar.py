"""Gambar lembar uji badan dan cari kulit yang tembus kain. Dijalankan sesudah tools/cek-badan.mjs --tulis FOLDER:
blender -b --factory-startup -P tools/blender/lembar.py -- FOLDER [tokoh,tokoh] [pose,pose] [sudut,sudut] [jarak] [tinggi pusat, atau x/y/z]
"""
import json
import sys
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

a = sys.argv[sys.argv.index('--') + 1:]
folder = a[0]
isi, raw = json.load(open(f'{folder}/lembar.json')), open(f'{folder}/lembar.bin', 'rb').read()
ada = lambda k, d: a[k].split(',') if len(a) > k and a[k] != '-' else d
TOKOH = ada(1, list(dict.fromkeys(q['siapa'] for q in isi)))
POSE = ada(2, list(dict.fromkeys(q['pose'] for q in isi if not q['pose'].startswith('tangan'))))
SUDUT = [float(v) for v in ada(3, ['0', '90', '180'])]
JARAK, TENGAH = float(ada(4, ['1.25'])[0]), [float(v) for v in ada(5, ['0.68'])[0].split('/')]
PX, PUSAT, PZ = TENGAH if len(TENGAH) == 3 else (0, TENGAH[0], 0)
WARNA = dict(kulit=(.93, .66, .47), lengan_kulit=(.93, .66, .47), kepala=(.93, .66, .47), wajah=(.93, .66, .47), kaus=(.95, .93, .86), kemeja=(.45, .62, .85), blus=(.9, .6, .7), lengan_panjang=(.35, .5, .75),
             celana=(.35, .42, .62), celana_panjang=(.35, .37, .45), rok=(.4, .5, .75), rok_panjang=(.55, .35, .3), tas=(.35, .55, .35), rambut=(.2, .14, .13), kerudung=(.95, .85, .6), sandal=(.5, .3, .2), benda=(.45, .28, .16))


def warna(nama, tulang):
    n = nama.replace('anak_', '').replace('dewasa_lengan', 'kulit').replace('dewasa_kaki', 'kulit').replace('dewasa_', '')
    if n in ('kaus', 'kemeja', 'blus') and tulang.startswith('lengan'):
        return (.85, .3, .25) if n == 'kaus' else tuple(v * .82 for v in WARNA[n])
    return WARNA.get(n, WARNA['rambut'])


def data(q):
    p = np.frombuffer(raw, np.float32, q['titik'] * 3, q['di']).reshape(-1, 3)
    return p, np.frombuffer(raw, np.uint32, q['segitiga'] * 3, q['di'] + q['titik'] * 12).reshape(-1, 3)


kumpul = {}
for q in isi:
    if q['siapa'] in TOKOH and (q['pose'] in POSE or q['pose'] == 'diam'):
        kumpul.setdefault((q['siapa'], q['pose']), []).append(q)

# ---------- kulit yang tembus: di pose berdiri tertutup kain, di pose ini tidak ----------
KULIT, KAIN = ('kulit', 'anak_kulit', 'dewasa_lengan', 'dewasa_kaki'), ('kaus', 'kemeja', 'blus', 'lengan_panjang', 'celana', 'rok', 'kerudung', 'celana_panjang', 'rok_panjang', 'anak_kaus', 'anak_celana', 'anak_rok')


def tertutup(qs):
    v, f = [], []
    for q in qs:
        if q['nama'] in KAIN:
            p, i = data(q)
            f += (i + len(v)).tolist()
            v += p.tolist()
    b, hasil = BVHTree.FromPolygons(v, f), {}
    for q in qs:
        if q['nama'] in KULIT:
            p, i = data(q)
            n, m = np.zeros_like(p), np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]])
            for k in range(3):
                np.add.at(n, i[:, k], m)
            n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
            hasil[q['nama']] = np.array([b.ray_cast(Vector(x.tolist()), Vector(y.tolist()), .03)[0] is not None for x, y in zip(p, n)])
    return hasil


for t in TOKOH:
    acu = tertutup(kumpul[t, 'diam'])
    for u in POSE:
        kini = tertutup(kumpul[t, u])
        baris = []
        for q in kumpul[t, u]:
            if q['nama'] in KULIT:
                buka = acu[q['nama']] & ~kini[q['nama']]
                s = {}
                for k in np.nonzero(buka)[0]:
                    s[q['tulang'][k]] = s.get(q['tulang'][k], 0) + 1
                if s:
                    baris.append(f"{q['nama']} {s} dari {int(acu[q['nama']].sum())}")
        print('TEMBUS', t, '|', u, '|', '; '.join(baris) or 'tidak ada')
if JARAK <= 0:
    sys.exit()

# ---------- gambar ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light, sc.display.shading.color_type, sc.display.shading.show_cavity, sc.display.shading.show_shadows = 'STUDIO', 'VERTEX', True, True
sc.display.shading.cavity_type = 'BOTH'
sc.display.render_aa = '8'
sc.world = bpy.data.worlds.new('w')
sc.world.color = (.8, .8, .8)
sc.view_settings.view_transform, sc.view_settings.exposure = 'Standard', 0.9
baris = [(t, s) for t in TOKOH for s in SUDUT]
for y, (t, s) in enumerate(baris):
    c, d = np.cos(np.radians(s)), np.sin(np.radians(s))
    for x, u in enumerate(POSE):
        for q in kumpul[t, u]:
            p, i = data(q)
            p = p - np.array([PX, 0, PZ], np.float32)
            depan = np.stack([p[:, 0] * c - p[:, 2] * d, p[:, 1] - PUSAT], -1)
            i = i[(np.abs(depan[i] / (JARAK * .5, JARAK * .56)).max((1, 2)) < 1)]  # yang keluar dari petaknya dibuang
            p = np.stack([p[:, 0] * c - p[:, 2] * d + x * JARAK, -(p[:, 0] * d + p[:, 2] * c), p[:, 1] - y * JARAK * 1.12], -1)
            me = bpy.data.meshes.new('m')
            me.from_pydata(p.tolist(), [], i.tolist())
            me.polygons.foreach_set('use_smooth', [True] * len(i))
            w = np.array([(*warna(q['nama'], b), 1) for b in (q['tulang'] or [''] * len(p))], np.float32)
            w[:, :3] **= 2.2
            me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', w.ravel())
            sc.collection.objects.link(bpy.data.objects.new('o', me))
L, T = JARAK * len(POSE), JARAK * 1.12 * len(baris)
k = bpy.data.cameras.new('k')
k.type, k.ortho_scale, k.clip_end = 'ORTHO', max(L, T), 50
o = bpy.data.objects.new('k', k)
o.location, o.rotation_euler = ((len(POSE) - 1) / 2 * JARAK, -20, PUSAT - (len(baris) - 1) / 2 * JARAK * 1.12), (np.pi / 2, 0, 0)
sc.collection.objects.link(o)
sc.camera = o
skala = min(1900 / L, 1900 / T)
sc.render.resolution_x, sc.render.resolution_y = int(L * skala), int(T * skala)
sc.render.filepath = f'{folder}/lembar.png'
bpy.ops.render.render(write_still=True)
