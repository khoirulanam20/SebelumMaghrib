"""Benda kecil yang dipegang atau dilihat dari dekat. Jalankan lewat `npm run models benda`.

Sumbu Blender: -y menghadap pemain, +z atas. UV menunjuk ke kanvas di src/world/bendaHalus.ts (1024 x 512, titik nol di kiri atas).
"""
import os
import sys
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bentuk import *  # noqa: E402,F403
from rinci import *  # noqa: E402,F403

bpy.ops.wm.read_factory_settings(use_empty=True)
semua = []


def simpan(nama, *isi, jarak=.05, rata=1, gelap=(.5, .44, .46)):
    o = jadikan(nama, *isi)
    teduh(o, [o], jarak=jarak, rata=rata, gelap=gelap, sinar=48, warna=lambda p, c=np.concatenate([q[3] for q in isi]): c)
    semua.append(o)
    return o


# ---------- mangkok, piring, sendok ----------
PUTIH, MERAH = W('#f8f5ec'), W('#c8382e')
luar = lengkung([(.046, 0, .0095), (.066, 0, .016), (.083, 0, .03), (.094, 0, .048), (.0995, 0, .066)], 2)
dalam = lengkung([(.0955, 0, .064), (.089, 0, .046), (.077, 0, .03), (.056, 0, .018), (.028, 0, .0128)], 2)
kaki = [(0, .005), (.033, .005), (.036, .001), (.0385, 0), (.042, .0008), (.0435, .005)]
bibir = [(.1012, .0695), (.1006, .0722), (.0985, .0722), (.0968, .069)]
profil = kaki + [(q[0], q[2]) for q in luar] + bibir + [(q[0], q[2]) for q in dalam] + [(0, .0125)]
i0, i1 = len(kaki), len(kaki) + len(luar) - 1


def uv_mangkok(k, j):
    """Gambar ayam jago melingkar di dinding luar."""
    t = np.clip((j - i0) / (i1 - i0), 0, 1)
    return np.where((j >= i0) & (j <= i1), k * 1024, 1020), np.where((j >= i0) & (j <= i1), 127 - t * 126, 508)


simpan('mangkok', putaran(profil, 32, PUTIH, uv_mangkok), jarak=.14)
pr = [(0, .003), (.044, .003), (.047, 0), (.051, .0006), (.055, .003), (.075, .0085), (.09, .0145), (.0945, .0172), (.0952, .0188), (.0935, .0196), (.089, .0182), (.074, .012), (.057, .0072), (.05, .006), (.025, .0056), (0, .0056)]
cat_piring = np.array([PUTIH] * len(pr))
cat_piring[9:11] = W('#3f78ae')
simpan('piring', putaran(pr, 36, cat_piring), jarak=.03)

# isi mangkok bakso: kuah, mi, daun bawang, dan bawang goreng
r = np.random.default_rng(4)
rk = np.array([0, .02, .04, .058, .074, .084, .0905])
kuah = putaran([(a, .0585 + .0012 * (a / .09) ** 6) for a in rk[::-1]], 32, np.array([W('#c98f4a') * (1.05 if a < .07 else .9) for a in rk[::-1]]))
mi = []
for i in range(9):
    a, x0, y0 = r.uniform(0, 6.28), *(r.uniform(-.035, .035, 2))
    t = np.linspace(-1, 1, 15)
    q = np.stack([x0 + np.cos(a) * t * .042 - np.sin(a) * np.sin(t * 5 + i) * .009, y0 + np.sin(a) * t * .042 + np.cos(a) * np.sin(t * 5 + i) * .009, .0585 + .0045 * np.cos(t * 3.4 + i * 1.7)], -1)
    mi.append(pipa(q, .0021, 4, W('#f0d06a') * r.uniform(.94, 1.06)))
tabur = []
for i in range(22):
    a, d = r.uniform(0, 6.28), .078 * np.sqrt(r.uniform(.02, 1))
    c = (np.cos(a) * d, np.sin(a) * d, .0605)
    tabur.append(cincin(c, .0036, .0013, W('#6fae3e') * r.uniform(.85, 1.1), r.uniform(-.5, .5)) if i % 3 else gumpal(c, (.0042, .0022, .0014), W('#8a5526'), i, 4, 5))
simpan('isi_bakso', kuah, *mi, *tabur, jarak=.02)
simpan('pentol', gumpal((0, 0, 0), (.024, .024, .0232), lambda p: W('#a98873') * (1 + .07 * derau(p * 260))[:, None], 3, 10, 14, .035), jarak=.02)
a_ = np.linspace(0, np.pi / 2, 8)
gunung = putaran([(.0745 * np.sin(t), .0455 + .0175 * np.cos(t)) for t in a_[::-1]], 28, V(1, 1, 1))
gunung[2] = 859 + gunung[0][:, :2] * V(1, -1) * 2000
gunung[2][:, 1] += 290 - 859
simpan('isi_biji', gunung, *[gumpal((np.cos(a) * d, np.sin(a) * d, .0625 - d * d * 3.2), (.0046, .0036, .003), W('#f6d258') * r.uniform(.85, 1.05), i, 4, 6) for i, (a, d) in enumerate((r.uniform(0, 6.28), .062 * np.sqrt(r.uniform(0, 1))) for _ in range(26))], jarak=.015)


def sendok():
    """Tegak: cekungannya di (0, 0, .115) menghadap -y, gagangnya turun."""
    z = np.concatenate([np.linspace(-.035, .078, 12), np.linspace(.084, .1408, 15)])
    sc = np.clip((z - .09) / .0515, 0, 1)
    lebar = np.where(z < .09, np.interp(z, [-.035, -.031, -.02, .06, .078, .09], [.002, .0042, .0048, .0026, .003, .0068]), np.maximum(.0185 * np.sqrt(np.clip(1 - ((z - .1145) / .0272) ** 2, .001, 1)), .0015))
    cekung = .0075 * np.sin(np.clip(sc, 0, 1) * np.pi) ** .8 * (z > .085)
    v = np.concatenate([np.linspace(-1, 1, 9), np.linspace(1, -1, 9)])
    belakang = np.r_[np.zeros(9), np.ones(9)] * np.r_[np.sin(np.linspace(0, np.pi, 9)) * .6 + .4, np.sin(np.linspace(0, np.pi, 9)) * .6 + .4]
    P = np.array([[(l * b, c * (1 - b * b) + .0018 * k - .0009, h) for b, k in zip(v, belakang)] for h, l, c in zip(z, lebar, cekung)])
    return kisi(P, W('#ccd2d8'), tutup=True, ujung=True)


simpan('sendok', sendok(), jarak=.015)

# ---------- buku utang ----------
SAMPUL, PITA, KERTAS = W('#7c2f2c'), W('#4f1d1c'), W('#f3ead2')
TENGAH = .064


def tegak(lintang, z0, z1, warna, tumpul=.0009):
    """Penampang di bidang xy ditarik tegak, tepi atas dan bawahnya ditumpulkan."""
    L = np.array(lintang)
    n = normal2(L)
    rings = [(z0, tumpul), (z0 + tumpul * .35, tumpul * .35), (z0 + tumpul, 0), *[(z, 0) for z in np.linspace(z0, z1, 6)[1:-1]], (z1 - tumpul, 0), (z1 - tumpul * .35, tumpul * .35), (z1, tumpul)]
    return kisi(np.array([[(*(p - m * d), z) for p, m in zip(L, n)] for z, d in rings]), warna, tutup=True, ujung=True)


def papan(x0, x1, y0, y1, z0, z1, warna, k=.0011):
    sudut = [(x1 - k, y1 - k, 0), (x0 + k, y1 - k, 90), (x0 + k, y0 + k, 180), (x1 - k, y0 + k, 270)]
    return tegak([(x + k * np.cos(np.radians(a + d)), y + k * np.sin(np.radians(a + d))) for x, y, a in sudut for d in (0, 30, 60, 90)], z0, z1, warna, k)


def lembar_uv(x, y, z, kotak, warna, arah=-1):
    """Permukaan bergambar: x (n), y (n) penampang, z dua tinggi. `kotak` = x0, y0, x1, y1 piksel."""
    n = len(x)
    zz = np.linspace(z[0], z[1], 9)
    P = np.array([[(a, b, h) for a, b in zip(x, y)] for h in zz])
    u = (np.array(x) - min(x)) / (max(x) - min(x))
    U = np.stack([np.broadcast_to(kotak[0] + u * (kotak[2] - kotak[0]), (9, n)), np.broadcast_to((kotak[3] - np.linspace(0, 1, 9) * (kotak[3] - kotak[1]))[:, None], (9, n))], -1)
    return kisi(P, warna, uv=U, hadap=(0, arah, 0))


POLOS_PUTIH = V(1, 1, 1)
Z0, Z1 = TENGAH - .076, TENGAH + .076
t = np.radians(np.linspace(90, 270, 11))
punggung = [(-.0475 - .0075 * np.cos(np.radians(a)) ** 0 * np.cos(np.radians(a - 180)) * 1.0, .0146 * np.sin(np.radians(a))) for a in np.linspace(90, 270, 11)]
halaman = [(x, y) for x, y in [(-.047, .0112), (0, .0114), (.0485, .0112), (.0478, .006), (.0472, 0), (.0478, -.006), (.0485, -.0112), (0, -.0114), (-.047, -.0112)]]
depan_x = np.linspace(-.0385, .0525, 7)
buku = [
    papan(-.049, .054, -.0148, -.0118, Z0, Z1, SAMPUL), papan(-.049, .054, .0118, .0148, Z0, Z1, SAMPUL),
    tegak([(-.0475 - .0068 * np.sin(np.radians(a)), .0151 * np.cos(np.radians(a))) for a in np.linspace(0, 180, 13)] + [(-.0475 - .004 * np.sin(np.radians(a)), .0118 * np.cos(np.radians(a))) for a in np.linspace(180, 0, 13)], Z0, Z1, PITA, .0006),
    papan(-.0488, -.0395, -.0153, -.0147, Z0 + .0004, Z1 - .0004, PITA, .0003), papan(-.0488, -.0395, .0147, .0153, Z0 + .0004, Z1 - .0004, PITA, .0003),
    lembar_uv(depan_x, [-.01535] * 7, (Z0 + .0016, Z1 - .0016), (2, 130, 190, 396), POLOS_PUTIH),
]
# blok kertas: garis-garis lembarannya dari kanvas
for a, b in zip(halaman[2:6], halaman[3:7]):
    U = [[(602, 130 + (a[1] + .0115) / .023 * 90), (602, 130 + (b[1] + .0115) / .023 * 90)], [(690, 130 + (a[1] + .0115) / .023 * 90), (690, 130 + (b[1] + .0115) / .023 * 90)]]
    buku.append(kisi(np.array([[(*a, Z0 + .004), (*b, Z0 + .004)], [(*a, Z1 - .004), (*b, Z1 - .004)]]), KERTAS, uv=np.array(U, float), hadap=(1, 0, 0)))
for z, s in ((Z0 + .004, -1), (Z1 - .004, 1)):
    x = np.linspace(-.047, .048, 5)
    P = np.array([[(a, b, z) for a in x] for b in (-.0114, .0114)])
    U = np.array([[(602 + k * 22, v) for k in range(5)] for v in (130, 220)], float)
    buku.append(kisi(P, KERTAS, uv=U, hadap=(0, 0, s)))
simpan('buku_utang', *buku, jarak=.02)

x = np.array([.0008, .003, .007, .013, .021, .031, .043, .056, .07, .084, .096, .0985])
h = np.array([.0005, .0055, .0095, .0122, .0135, .0134, .0122, .0102, .0082, .0066, .0058, .0056])
buka = [papan(-.103, -.0065, .0072, .0102, TENGAH - .075, TENGAH + .075, SAMPUL), papan(.0065, .103, .0072, .0102, TENGAH - .075, TENGAH + .075, SAMPUL), papan(-.009, .009, .0078, .0112, TENGAH - .0748, TENGAH + .0748, PITA, .0009)]
for s in (-1, 1):
    for geser, turun, gambar in ((0, 0, True), (.0022, .0026, False), (.0036, .005, False)):
        px, py = x * (1 + geser / .0985) if not gambar else x, .0035 - h + turun
        za, zb = TENGAH - .0705 - geser * .3, TENGAH + .0705 + geser * .3
        q = lembar_uv(px * s, py, (za, zb), (202, 130, 378, 396) if s < 0 else (382, 130, 558, 396), POLOS_PUTIH if gambar else KERTAS * .96)
        if not gambar:
            q[2][:] = (1020, 508)
        buka.append(q)
    # sisi luar dan atas bawah blok kertasnya
    U = np.array([[(602, 130), (602, 220)], [(690, 130), (690, 220)]], float)
    buka.append(kisi(np.array([[(s * .099, -.0018, TENGAH - .0705), (s * .1, .0074, TENGAH - .0705)], [(s * .099, -.0018, TENGAH + .0705), (s * .1, .0074, TENGAH + .0705)]]), KERTAS, uv=U, hadap=(s, 0, 0)))
    for z, k in ((TENGAH - .0706, -1), (TENGAH + .0706, 1)):
        P = np.array([[(s * a, .0036 - b, z) for a, b in zip(x, h)], [(s * a, .0074, z) for a in x]])
        buka.append(kisi(P, KERTAS, uv=np.array([[(602 + i * 7, v) for i in range(len(x))] for v in (130, 200)], float), hadap=(0, 0, k)))
simpan('buku_terbuka', *buka, jarak=.014)

# ---------- tas terbuka: asalnya di tengah mulut tas, saku depannya menghadap -y ----------
ISI = lambda p: balok(p, (0, 0, -.118), (.1245, .0585, .1495), .044)


def tas_buka(p):
    y, z = p[..., 1], p[..., 2]
    d = gabung(balok(p, (0, 0, -.13), (.1345, .068, .1445), .05), elips(p, (0, -.004, -.16), (.134, .076, .13)), .03)
    d = potong(iris(d, z, .006), ISI(p), .005)
    saku = gabung(balok(p, (0, -.082, -.192), (.098, .03, .064), .024), balok(p, (0, -.096, -.145), (.1, .023, .0165), .009), .002)
    d = gabung(d, potong(saku, ISI(p)), .006)
    for s in (-1, 1):
        d = gabung(d, potong(balok(p, (s * .136, 0, -.205), (.02, .036, .056), .014), ISI(p)), .005)
    # penutup yang terlipat ke luar
    a = .2
    q = np.stack([p[..., 0], (y + .08) * np.cos(a) - (z + .002) * np.sin(a), (y + .08) * np.sin(a) + (z + .002) * np.cos(a)], -1)
    sudut = np.hypot(np.maximum(np.abs(q[..., 0]) - .05, 0), np.maximum(-q[..., 2] - .03, 0)) - .066
    d = gabung(d, iris(balok(q, (0, 0, -.045), (.118, .0062, .052), .006), sudut, .004), .005)
    return d


o = mesh('tas_badan', tas_buka, (-.17, -.15, -.29), (.17, .09, .02), .0042, 5000)
p, n = titik(o), normal_titik(o)
di_dalam = (ISI(p) < .004) & (p[:, 2] < -.004)
cat = np.where(di_dalam[:, None], .42, 1.0)
badan = (p, [list(f.vertices) for f in o.data.polygons], np.full((len(p), 2), (1020., 508.)), np.repeat(cat, 3, 1) * V(1, 0, 0), n)
bpy.data.objects.remove(o)
a = np.linspace(0, 2 * np.pi, 73)[:-1]
bentuk_bibir = np.stack([.1275 * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .5, .0625 * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .62, np.full(72, .0006)], -1)
ris = lambda c: c * V(1, 0, 0)
bagian = [badan, pipa(bentuk_bibir, .0042, 8, V(.62, 0, 0), tutup=True), pipa(bentuk_bibir + V(0, 0, .0042), .0017, 6, V(.9, .92, 0), tutup=True)]
a = np.linspace(-1, 1, 40)
bagian.append(pipa(np.stack([.112 * np.sin(a * 1.45) ** 1, -.09 - .0085 * np.cos(a * 1.45) * 0 - .02 * np.cos(a * 1.45), -.004 - .088 * np.cos(a * 1.45)], -1) + V(0, .0035, -.004), .0019, 6, V(.9, .92, 0)))
for s in (-1, 1):
    q = lengkung([(s * .05, .064, -.02), (s * .058, .098, -.05), (s * .07, .112, -.11), (s * .084, .102, -.18), (s * .096, .066, -.235)], 7)
    bagian.append(pita(q, [(0, 1, .15)] * len(q), .0175, .0048, V(.74, 0, 0)))
    bagian.append(pita(q[20:25], [(0, 1, .15)] * 5, .0205, .0068, V(.8, .9, 0)))
bagian.append(pipa([(-.03 + .06 * k / 12, .066, .004 + .024 * np.sin(k / 12 * np.pi)) for k in range(13)], .0055, 8, V(.74, 0, 0)))
bagian.append(pita([(-.022, -.1275, -.2), (-.011, -.1288, -.2), (0, -.1291, -.2), (.011, -.1288, -.2), (.022, -.1275, -.2)], [(0, -1, 0)] * 5, .0145, .0022, V(1.0, .95, 0)))
bagian.append(pipa([(-.085 + .17 * k / 12, -.1195 - .002 * np.sin(k / 12 * np.pi), -.1615) for k in range(13)], .0017, 6, V(.9, .92, 0)))
bagian.append(pita([(.07, -.1225, -.163), (.07, -.1245, -.172), (.07, -.1245, -.184)], [(0, -1, 0)] * 3, .0042, .0018, V(.85, .95, 0)))
o = simpan('tas_terbuka', *bagian, jarak=.07, rata=2)
kemas(o)

P = lambda *q: papan(*q)
simpan('isi_tas', *[putar_x(q, .09, (0, .03, -.1)) for q in (papan(-.07, .1, .026, .0295, -.235, .012, W('#3f7fb8')), papan(-.068, .098, .0155, .026, -.233, .008, W('#f5ecd4')), papan(-.07, .1, .012, .0155, -.235, .012, W('#3f7fb8')), papan(-.07, -.058, .0112, .0303, -.2352, .0122, W('#2b5b88')))],
       papan(-.055, .085, -.012, -.006, -.235, -.014, W('#d9584c')), papan(-.053, .083, -.006, .002, -.233, -.018, W('#f5ecd4')),
       pipa([(-.1, -.02, -.2), (-.093, -.021, -.03), (-.0905, -.0213, .012)], .0042, 6, W('#f2b632')), pipa([(-.0905, -.0213, .012), (-.0898, -.0214, .028)], np.array([.0042, .0006]), 6, W('#e9c99a')), jarak=.06)

# ---------- simpan ----------
bahan = bpy.data.materials.new('benda')
for o in semua:
    o.data.materials.append(bahan)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format='GLB', export_animations=False, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
from hemat import hemat  # noqa: E402
hemat(sys.argv[-1])
