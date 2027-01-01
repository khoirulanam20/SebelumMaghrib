"""Alat bantu bentuk halus: bentuk ditulis sebagai fungsi jarak (SDF), lalu diubah jadi mesh.

Sumbu Blender: +x kiri tokoh, -y depan, +z atas. Satuan meter.
"""
import bmesh
import bpy
import numpy as np
import openvdb
from mathutils import Vector
from mathutils.bvhtree import BVHTree

V = lambda *a: np.array(a, dtype=np.float32)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def gabung(a, b, k=0.0):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def potong(a, b, k=0.0):
    """a dikurangi b."""
    return -gabung(-a, b, k)


def iris(a, b, k=0.0):
    return -gabung(-a, -b, k)


def elips(p, c, r):
    q = p - V(*c)
    r = V(*r)
    k0 = np.linalg.norm(q / r, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def kerucut(p, a, b, ra, rb):
    """Kapsul dengan dua jari-jari."""
    a, b = V(*a), V(*b)
    d = b - a
    t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)


def balok(p, c, h, r):
    q = np.abs(p - V(*c)) - (V(*h) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


def putar_z(p, c, sudut):
    c = V(*c)
    q = p - c
    s, k = np.sin(sudut), np.cos(sudut)
    return np.stack([k * q[..., 0] + s * q[..., 1], -s * q[..., 0] + k * q[..., 1], q[..., 2]], -1) + c


def jalur(p, titik, jari, normal=None, pipih=1.0):
    """Tabung mengikuti titik-titik. `pipih` < 1 menipiskan ke arah normal."""
    out = None
    for i in range(len(titik) - 1):
        a, b = V(*titik[i]), V(*titik[i + 1])
        d = b - a
        t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
        v = p - a - t[..., None] * d
        r = jari[i] + (jari[i + 1] - jari[i]) * t
        if normal is None:
            e = np.linalg.norm(v, axis=-1) - r
        else:
            n = V(*normal[i])
            h = v @ n
            e = np.sqrt(np.maximum((v * v).sum(-1) - h * h, 0) + (h / pipih) ** 2) - r
        out = e if out is None else np.minimum(out, e)
    return out


def bezier(a, b, c, n):
    t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 2 * V(*a) + 2 * t * (1 - t) * V(*b) + t * t * V(*c)


def lengkung(titik, n):
    """Kurva mulus (Catmull-Rom) lewat semua titik."""
    p = np.array(titik, np.float32)
    p = np.concatenate([2 * p[:1] - p[1:2], p, 2 * p[-1:] - p[-2:-1]])
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for t in np.arange(n) / n:
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [p[-2]]


def _gradien(f, p, e=0.0015):
    g = np.stack([f(p + V(*(e * (i == k) for k in range(3)))) - f(p - V(*(e * (i == k) for k in range(3)))) for i in range(3)], -1)
    return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)


def mesh(nama, f, lo, hi, res, segitiga, lingkar=()):
    """`lingkar` = tinggi-tinggi yang diberi cincin titik tambahan, supaya kainnya menekuk halus di sana."""
    lo, hi = V(*lo), V(*hi)
    n = np.ceil((hi - lo) / res).astype(int) + 1
    ax = [lo[i] + np.arange(n[i], dtype=np.float32) * res for i in range(3)]
    d = np.empty(n, np.float32)
    for i in range(0, n[0], 24):  # dicicil supaya hemat memori
        d[i:i + 24] = f(np.stack(np.meshgrid(ax[0][i:i + 24], ax[1], ax[2], indexing='ij'), -1))
    g = openvdb.FloatGrid(background=1.0)
    g.copyFromArray(np.clip(d / res, -6, 6))
    pts, quads = g.convertToQuads(isovalue=0)
    pts = pts * res + lo
    me = bpy.data.meshes.new(nama)
    me.from_pydata(pts.tolist(), [], quads[:, ::-1].tolist())
    me.update()
    o = bpy.data.objects.new(nama, me)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    tri = len(quads) * 2
    if tri > segitiga:
        m = o.modifiers.new('hemat', 'DECIMATE')
        m.ratio = segitiga / tri
        dg = bpy.context.evaluated_depsgraph_get()
        baru = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        o.modifiers.clear()
        o.data = baru
        me = baru
    if lingkar:
        b = bmesh.new()
        b.from_mesh(me)
        for z in lingkar:
            bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], dist=0.004, plane_co=(0, 0, z), plane_no=(0, 0, 1))
        bmesh.ops.triangulate(b, faces=b.faces[:])
        b.to_mesh(me)
        b.free()
    p = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', p)
    p = p.reshape(-1, 3)
    nrm = _gradien(f, p)
    p = p - nrm * np.clip(f(p), -res, res)[:, None] * 0.8
    nrm = _gradien(f, p, res * 0.6)
    me.vertices.foreach_set('co', p.ravel())
    me.update()
    # pastikan sisi luar menghadap keluar
    ns = np.empty(len(me.polygons) * 3, np.float32)
    me.polygons.foreach_get('normal', ns)
    v0 = np.array([q.vertices[0] for q in me.polygons])
    if (ns.reshape(-1, 3) * nrm[v0]).sum(-1).mean() < 0:
        me.flip_normals()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.normals_split_custom_set_from_vertices(nrm.tolist())
    print(f'BENTUK {nama}: {sum(len(q.vertices) - 2 for q in me.polygons)} segitiga')
    return o


def satukan(nama, *isi):
    """Beberapa objek, atau (titik, muka, normal), jadi satu mesh tanpa disambung. Hasil: objek dan nomor bagian tiap titik."""
    P, F, N, B = [], [], [], []
    for k, q in enumerate(isi):
        if isinstance(q, tuple):
            p, f, n = q
        else:
            p, f, n = titik(q), [list(m.vertices) for m in q.data.polygons], normal_titik(q)
            bpy.data.objects.remove(q)
        mulai = sum(map(len, P))
        P.append(p)
        N.append(n)
        F += [[mulai + i for i in m] for m in f]
        B += [k] * len(p)
    me = bpy.data.meshes.new(nama)
    me.from_pydata(np.concatenate(P).tolist(), [], F)
    me.update()
    me.polygons.foreach_set('use_smooth', [True] * len(F))
    me.normals_split_custom_set_from_vertices(np.concatenate(N).tolist())
    o = bpy.data.objects.new(nama, me)
    bpy.context.collection.objects.link(o)
    print(f'BENTUK {nama}: {sum(len(f) - 2 for f in F)} segitiga')
    return o, np.array(B)


def helaian(nama, daftar, baris=15, keliling=12, rapat=None):
    """Helai rambut: tiap helai satu permukaan mulus. Hasil: objek dan nada warna per titik."""
    P, N, F, UV, C = [], [], [], [], []
    acak = np.random.default_rng(1)
    u = np.arange(keliling) / keliling * 2 * np.pi
    for jalan, lebar, tebal in daftar:
        ts = 1 - (1 - np.linspace(0, 1, baris)) ** 1.35  # lebih rapat di ujung
        pusat = np.array([jalan(t)[0] for t in ts])
        nor = np.array([jalan(t)[1] for t in ts])
        arah = np.array([jalan(min(t + 1e-3, 1))[0] - jalan(max(t - 1e-3, 0))[0] for t in ts])
        arah /= np.linalg.norm(arah, axis=1, keepdims=True)
        sisi = np.cross(arah, nor)
        sisi /= np.linalg.norm(sisi, axis=1, keepdims=True)
        nor = np.cross(sisi, arah)
        x = np.clip((ts - 0.42) / 0.58, 0, 1)
        r = lebar * (0.7 + 0.3 * smoothstep(0, 0.42, ts)) * np.cos(x * np.pi / 2) ** 1.05
        r[-1] = 0
        lengkung = 0.22 * r  # tepi helai turun mengikuti kepala
        c, s = np.cos(u), np.sin(u)
        g = pusat[:, None] + sisi[:, None] * (r[:, None] * c)[..., None] + nor[:, None] * (r[:, None] * tebal * np.sign(s) * np.abs(s) ** 1.15 - lengkung[:, None] * c * c)[..., None]
        if rapat and jalan(1)[0][1] < -.02:  # poni saja; yang jatuh di samping dan belakang tetap menggantung
            g = rapat(g, np.broadcast_to(ts[:, None], g.shape[:2]))
        du = np.roll(g, -1, 1) - np.roll(g, 1, 1)
        dt = np.gradient(g, axis=0)
        n = np.cross(dt, du)
        n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
        if (n * (g - pusat[:, None])).sum(-1)[baris // 2].mean() < 0:
            n = -n
        n[-1] = arah[-1]
        b = sum(len(q) for q in P)
        P.append(g.reshape(-1, 3))
        N.append(n.reshape(-1, 3))
        nada = acak.uniform(0.94, 1.08)
        pinggir = 1 - 0.2 * np.abs(c) ** 5
        C.append(np.broadcast_to(nada * pinggir * (0.86 + 0.2 * ts[:, None]), g.shape[:2]).reshape(-1, 1))
        for i in range(baris - 1):
            for k in range(keliling):
                k2 = (k + 1) % keliling
                a = [b + i * keliling + k, b + i * keliling + k2, b + (i + 1) * keliling + k2, b + (i + 1) * keliling + k]
                t = [(k / keliling, ts[i]), ((k + 1) / keliling, ts[i]), ((k + 1) / keliling, ts[i + 1]), (k / keliling, ts[i + 1])]
                if i == baris - 2:
                    a, t = a[:3], t[:3]
                F.append(a)
                UV.append(t)
    return _jadi_rambut(nama, P, N, F, UV, C)


def _jadi_rambut(nama, P, N, F, UV, C):
    P, N, C = np.concatenate(P), np.concatenate(N), np.concatenate(C)
    me = bpy.data.meshes.new(nama)
    me.from_pydata(P.tolist(), [], F)
    q = F[len(F) // 2]
    if np.cross(P[q[1]] - P[q[0]], P[q[2]] - P[q[0]]) @ N[q[0]] < 0:
        me.flip_normals()
        UV = [[t[0]] + t[:0:-1] for t in UV]
    uv = me.uv_layers.new(name='UVMap')
    uv.data.foreach_set('uv', np.array([v for t in UV for v in t], np.float32).ravel())
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.normals_split_custom_set_from_vertices(N.tolist())
    o = bpy.data.objects.new(nama, me)
    bpy.context.collection.objects.link(o)
    print(f'BENTUK {nama}: {sum(len(f) - 2 for f in F)} segitiga')
    return o, C


def gumpalan(nama, daftar, pusat, jari, baris=14, atas=8, bawah=4, rapat=None):
    """Rambut dari gumpalan yang membungkus kepala: punggungnya cembung halus dengan alur serat, sisi bawahnya rata, ujungnya lancip.
    jalan(t) = (arah dari pusat kepala, tinggi di atas kulit), atau titik lepas untuk jambul. Lebarnya tumbuh menjauhi pangkal seperti juring jeruk."""
    P, N, F, UV, C = [], [], [], [], []
    acak = np.random.default_rng(1)
    c = np.concatenate([np.cos(np.linspace(np.pi, 0, atas + 1)), np.linspace(1, -1, bawah + 1)[1:-1]])  # -1..1 di punggung, lalu balik lewat bawah
    naik = np.concatenate([np.ones(atas + 1), np.zeros(bawah - 1)])
    m = len(c)
    punggung = np.sqrt(np.maximum(1 - c * c, 0)) * (1 + .07 * np.cos(3 * np.pi * c) * (1 - c * c))
    tinggi = np.where(naik > 0, punggung, -.25 * np.sqrt(np.maximum(1 - c * c, 0)))
    luar = lambda n: n / np.linalg.norm(n, axis=-1, keepdims=True)
    for jalan, lebar, tebal in daftar:
        ts = 1 - (1 - np.linspace(0, 1, baris)) ** 1.3  # lebih rapat di ujung
        lepas = not isinstance(jalan(.5), tuple)
        kulit = lambda t: jalan(t) if lepas else pusat + jalan(t)[0] * (jari + jalan(t)[1])
        q = np.array([kulit(t) for t in ts])
        arah = luar(np.array([kulit(min(t + 1e-3, 1)) - kulit(max(t - 1e-3, 0)) for t in ts]))
        nor = luar((q - pusat) * (.35 if lepas else 1) / (1 if lepas else jari ** 2) + (V(0, -.1, 0) if lepas else 0))
        sisi = luar(np.cross(arah, nor))
        nor = np.cross(sisi, arah)
        x = np.clip((ts - .55) / .45, 0, 1)
        jauh = np.linalg.norm((q - q[0]) / jari, axis=1) if not lepas else None  # jarak dari pusaran
        r = lebar * ((.72 + .28 * smoothstep(0, .4, ts)) if lepas else np.clip(.14 + jauh, 0, 1)) * np.cos(x * np.pi / 2) ** .72
        r[-1] = 0
        g = q[:, None] + sisi[:, None] * (r[:, None] * c)[..., None]
        if not lepas:  # kiri kanannya ikut lengkung kepala, jadi tepinya rapat ke helai di sebelahnya
            k = (g - pusat) / jari
            h = np.array([jalan(t)[1] for t in ts])[:, None, None]
            g = pusat + luar(k) * (jari + h)
        g = g + nor[:, None] * (r[:, None] * tebal * tinggi)[..., None]
        if rapat and not lepas and jalan(1)[1] < .024:  # yang memang mencuat keluar dibiarkan
            g = rapat(g, np.broadcast_to(ts[:, None], g.shape[:2]))
        n = np.cross(np.gradient(g, axis=0), np.roll(g, -1, 1) - np.roll(g, 1, 1))
        n = n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
        if (n[:, atas // 2] * nor).sum() < 0:
            n = -n
        n[-1] = luar(arah[-1] + nor[-1])
        b = sum(len(v) for v in P)
        P.append(g.reshape(-1, 3))
        N.append(n.reshape(-1, 3))
        # pangkal dan tepi sedikit lebih gelap: alur di antara gumpalan terbaca tanpa garis
        C.append(np.broadcast_to(acak.uniform(.95, 1.05) * (1 - .22 * np.abs(c) ** 6) * (.72 + .2 * smoothstep(0, .5, ts))[:, None], g.shape[:2]).reshape(-1, 1))
        u = (c + 1) / 2
        for i in range(baris - 1):
            for k in range(m):
                k2 = (k + 1) % m
                a, t = [b + i * m + k, b + i * m + k2, b + (i + 1) * m + k2, b + (i + 1) * m + k], [(u[k], ts[i]), (u[k2], ts[i]), (u[k2], ts[i + 1]), (u[k], ts[i + 1])]
                if i == baris - 2:
                    a, t = a[:3], t[:3]
                F.append(a)
                UV.append(t)
    return _jadi_rambut(nama, P, N, F, UV, C)


def titik(o):
    p = np.empty(len(o.data.vertices) * 3, np.float32)
    o.data.vertices.foreach_get('co', p)
    return p.reshape(-1, 3)


def normal_titik(o):
    n = np.zeros((len(o.data.vertices), 3), np.float32)
    ln = np.empty(len(o.data.loops) * 3, np.float32)
    o.data.corner_normals.foreach_get('vector', ln)
    vi = np.empty(len(o.data.loops), np.int32)
    o.data.loops.foreach_get('vertex_index', vi)
    n[vi] = ln.reshape(-1, 3)
    n[~(np.linalg.norm(n, axis=1) > 0.5)] = (0, 0, 1)  # titik lepas tanpa muka
    return n


def teduh(objek, penutup, jarak=0.16, sinar=72, gelap=(0.42, 0.4, 0.48), warna=None, rata=6, lantai=None):
    """Simpan bayangan lekuk (AO) dikali warna ke warna titik."""
    vs, fs = [], []
    for q in penutup:
        b = len(vs)
        vs += [v.co.copy() for v in q.data.vertices]
        fs += [[b + i for i in f.vertices] for f in q.data.polygons]
    bvh = BVHTree.FromPolygons(vs, fs)
    i = np.arange(sinar) + 0.5
    phi, z = i * 2.399963, np.sqrt(1 - i / sinar)
    r = np.sqrt(1 - z * z)
    arah = np.stack([r * np.cos(phi), r * np.sin(phi), z], -1)
    p, n = titik(objek), normal_titik(objek)
    ao = np.empty(len(p), np.float32)
    for k in range(len(p)):
        nn = n[k]
        t = np.cross(nn, (0, 0, 1) if abs(nn[2]) < 0.9 else (1, 0, 0))
        t /= np.linalg.norm(t)
        m = arah @ np.stack([t, np.cross(nn, t), nn])
        o = Vector((p[k] + nn * 0.004).tolist())
        kena = 0.0
        for a in m.tolist():
            h = bvh.ray_cast(o, Vector(a), jarak)
            if h[0] is not None:
                kena += 1 - h[3] / jarak * 0.8
        ao[k] = 1 - kena / sinar
    if lantai is not None:  # kain yang baru terlihat saat bergerak tidak ikut gelap
        ao = np.maximum(ao, lantai)
    # ratakan ke tetangga supaya tidak bergaris
    e = np.empty(len(objek.data.edges) * 2, np.int32)
    objek.data.edges.foreach_get('vertices', e)
    e = e.reshape(-1, 2)
    for _ in range(rata):
        jml, isi = np.ones(len(p)), ao.astype(float).copy()
        for a, b in ((0, 1), (1, 0)):
            np.add.at(isi, e[:, a], ao[e[:, b]])
            np.add.at(jml, e[:, a], 1)
        ao = (isi / jml).astype(np.float32)
    ao = np.clip(ao * 1.08, 0, 1)[:, None]
    c = V(*gelap) * (1 - ao) + ao
    if warna is not None:
        c = c * warna(p)
    a = objek.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.concatenate([c, np.ones_like(ao)], -1).astype(np.float32).ravel())
    objek.data.color_attributes.active_color = a


def uv_nilai(o, fu, fv):
    """UV kedua untuk menyimpan dua nilai per titik yang dibaca shader game."""
    p = titik(o)
    n = np.stack([fu(p), fv(p)], -1).astype(np.float32)
    vi = np.empty(len(o.data.loops), np.int32)
    o.data.loops.foreach_get('vertex_index', vi)
    o.data.uv_layers.new(name='Nilai').data.foreach_set('uv', n[vi].ravel())


def uv_datar(o, kotak, belakang):
    """UV dari depan. `belakang`: 'atlas' = separuh kanan tekstur, 'pojok' = satu titik polos."""
    x0, x1, z0, z1 = kotak
    p = titik(o)
    uv = o.data.uv_layers.new(name='UVMap')
    for f in o.data.polygons:
        depan = f.normal.y < (0.02 if belakang == 'atlas' else 0.3)
        for li in f.loop_indices:
            q = p[o.data.loops[li].vertex_index]
            u, v = (q[0] - x0) / (x1 - x0), (q[2] - z0) / (z1 - z0)
            if belakang == 'atlas':
                u = u * 0.5 + (0 if depan else 0.5)
            elif not depan:
                u, v = 0.01, 0.01
            uv.data[li].uv = (u, v)
