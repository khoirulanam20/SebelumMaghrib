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


def tegak(lintang, z0, z1, warna, tumpul=.0009, isi=4):
    """Penampang di bidang xy ditarik tegak, tepi atas dan bawahnya ditumpulkan."""
    L = np.array(lintang)
    n = normal2(L)
    rings = [(z0, tumpul), (z0 + tumpul * .35, tumpul * .35), (z0 + tumpul, 0), *[(z, 0) for z in np.linspace(z0, z1, isi + 2)[1:-1]], (z1 - tumpul, 0), (z1 - tumpul * .35, tumpul * .35), (z1, tumpul)]
    return kisi(np.array([[(*(p - m * d), z) for p, m in zip(L, n)] for z, d in rings]), warna, tutup=True, ujung=True)


def papan(x0, x1, y0, y1, z0, z1, warna, k=.0011, isi=4):
    sudut = [(x1 - k, y1 - k, 0), (x0 + k, y1 - k, 90), (x0 + k, y0 + k, 180), (x1 - k, y0 + k, 270)]
    return tegak([(x + k * np.cos(np.radians(a + d)), y + k * np.sin(np.radians(a + d))) for x, y, a in sudut for d in (0, 30, 60, 90)], z0, z1, warna, k, isi)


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

# ---------- benda di tangan ----------
tegakkan = lambda q: putar_x(q, np.pi / 2, (0, 0, 0))  # (x, y, tebal) jadi menghadap pemain
cat_profil = lambda *b: np.array([W(h) for h, n in b for _ in range(n)])

# selembar uang, dipegang di tepi bawahnya. Yang lain digeser gambarnya di game
ux = np.linspace(-.0575, .0575, 10)
uy = .0032 * np.cos(ux / .0575 * 1.9) + .0009 * np.sin(ux * 90)


def uang_lembar(x, y, z0, z1, k):
    """Muka depan dan belakang, tiga baris titik saja."""
    out = []
    for geser, arah, t in ((-.0005, -1, 1), (.0005, 1, .94)):
        P = np.array([[(a, b + geser + c, h) for a, b in zip(x, y)] for h, c in ((z0, 0), ((z0 + z1) / 2, -.0008), (z1, .0012))])
        u = (x - x[0]) / (x[-1] - x[0])
        if arah > 0:  # sisi belakang dibaca dari arah sebaliknya
            u = 1 - u
        U = np.array([[(k[0] + v * (k[2] - k[0]), h) for v in u] for h in (k[3], (k[1] + k[3]) / 2, k[1])], float)
        out.append(kisi(P, POLOS_PUTIH * t, uv=U, hadap=(0, arah, 0)))
    return out


simpan('uang', *uang_lembar(ux, uy, .006, .062, (4, 404, 204, 502)), jarak=.01)
lx = np.linspace(-.0195, .0195, 4)
simpan('uang_lipat', papan(-.02, .02, -.0044, .0044, -.001, .025, W('#4a7db5'), .002), papan(-.0162, .0198, -.0088, -.0048, .003, .0252, W('#8a6a9c'), .0015),
       *uang_lembar(lx * .88 + .0018, np.full(4, -.0094), .004, .0242, (208, 404, 308, 502))[:1], *uang_lembar(lx, np.full(4, .0049), .0005, .0235, (208, 404, 308, 502))[1:], jarak=.01)
simpan('koin', putaran([(0, -.0014), (.021, -.0014), (.0235, -.0016), (.026, -.0024), (.0295, -.0025), (.031, -.0016), (.031, .0016), (.0295, .0025), (.026, .0024), (.0235, .0016), (.021, .0014), (.0125, .0014), (.0105, .0021), (0, .0023)], 26, V(1, 1, 1)), jarak=.008)

# gelas kecil berisi jamu
KACA, JAMU = W('#d9ecee'), W('#d9a03c')
pg = [(0, -.0285, KACA), (.019, -.0285, KACA), (.0225, -.03, KACA), (.0245, -.0285, KACA), (.0252, -.023, KACA), (.0254, -.0215, JAMU), (.0272, 0, JAMU * 1.05), (.0292, .0245, JAMU * 1.1), (.0294, .026, KACA), (.0312, .047, KACA), (.0316, .0496, KACA * 1.05), (.0304, .0502, KACA * 1.05), (.0295, .0485, KACA), (.0279, .027, KACA * .92), (.0275, .0258, JAMU * .8), (0, .0254, JAMU * .95)]
simpan('gelas', putaran([q[:2] for q in pg], 22, np.array([q[2] for q in pg])), jarak=.03)

# gimbot: layarnya dilukis di kanvas
ABU, TUA = W('#c9c7bf'), W('#33343c')
sudut_bulat = lambda x0, x1, y0, y1, r: [(cx + q * np.cos(np.radians(a + d)), cy + q * np.sin(np.radians(a + d))) for cx, cy, a, q in ((x1 - r[0], y1 - r[0], 0, r[0]), (x0 + r[1], y1 - r[1], 90, r[1]), (x0 + r[2], y0 + r[2], 180, r[2]), (x1 - r[3], y0 + r[3], 270, r[3])) for d in (0, 22.5, 45, 67.5, 90)]
muka_gambar = lambda x0, x1, y0, y1, z, k: kisi(np.array([[(x0, y0, z), (x1, y0, z)], [(x0, y1, z), (x1, y1, z)]]), POLOS_PUTIH, uv=np.array([[(k[0], k[3]), (k[2], k[3])], [(k[0], k[1]), (k[2], k[1])]], float), hadap=(0, 0, 1))


def kancing(x, y, r, z0, z1, warna):
    q = putaran([(r, z0), (r, z1 - .0012), (r * .9, z1 - .0003), (r * .6, z1 - .0004), (0, z1 - .0007)], 14, warna)
    q[0] = q[0] + V(x, y, 0)
    return q


gimbot = [tegak(sudut_bulat(-.037, .037, -.061, .061, (.006, .006, .006, .018)), -.012, .012, ABU, .0022, 0), tegak(sudut_bulat(-.0295, .0295, -.0005, .0525, (.004,) * 4), .0105, .0134, W('#565b6e'), .0008, 0),
          muka_gambar(-.0275, .0275, .0015, .0505, .01355, (564, 232, 696, 346)), tegak(sudut_bulat(-.026, .026, -.054, -.006, (.003,) * 4), -.0132, -.0105, ABU * .86, .0008, 0),
          papan(-.0305, -.0065, -.0265, -.0185, .0108, .0158, TUA, .0012, 0), papan(-.0225, -.0145, -.0345, -.0105, .0108, .0158, TUA, .0012, 0), kancing(.0125, -.0275, .0068, .011, .0165, W('#a02c50')), kancing(.0268, -.0185, .0068, .011, .0165, W('#a02c50'))]
for x in (-.011, .003):
    gimbot.append(pipa([(x, -.0475, .0122), (x + .0085, -.0435, .0122)], .0017, 6, W('#7d7f88')))
for i in range(4):
    gimbot.append(pipa([(.014 + i * .0052, -.0525 + i * .0012, .0116), (.0185 + i * .0052, -.0415 + i * .0012, .0116)], .0011, 4, W('#6c6b68')))
simpan('gimbot', *[tegakkan(q) for q in gimbot], jarak=.012, rata=0)

# senter seng: kepalanya di bawah
SENG, KARETNYA = '#b4bdc2', '#3b4046'
ps = [(0, -.0955), (.018, -.0955), (.0295, -.0975), (.0305, -.103), (.0335, -.1055), (.0358, -.1035), (.0358, -.094), (.0335, -.0885), (.031, -.0815), (.025, -.062), (.0236, -.0565), (.0248, -.0545), (.0248, -.0485), (.0232, -.0465)]
cs = [W('#fff3c4')] * 2 + [W('#e9e2c6')] + [W('#8e979c')] * 5 + [W(SENG)] * 3 + [W('#c8402f')] * 2 + [W(SENG)]
for i in range(6):
    z = -.03 + i * .0125
    ps += [(.0222, z), (.0236, z + .003), (.0236, z + .0075), (.0222, z + .0105)]
    cs += [W(SENG) * .8, W(SENG), W(SENG), W(SENG) * .8]
ps += [(.0222, .052), (.0222, .074), (.0238, .0765), (.0238, .089), (.021, .0945), (0, .096)]
cs += [W(SENG)] * 2 + [W('#8e979c')] * 4
geser = tegakkan(papan(-.0058, .0058, -.024, .004, .021, .0262, W(KARETNYA), .0016, 0))
geser[0] = geser[0] + V(0, 0, -.014)
simpan('senter', putaran(ps, 16, np.array(cs)), geser, jarak=.02)

# joran: batang bambu beruas dan gagang berlilit tali. Gagangnya putih, diberi warna di game
ruas_z = np.concatenate([np.array([0]), .31 + np.cumsum(np.linspace(.285, .165, 10)) - .285, np.array([2.6])])
zb, rb, cb = [0.], [.016], [W('#a87f3c')]
for a, b in zip(ruas_z[1:-1], ruas_z[2:]):
    R = lambda z: np.interp(z, [0, 2.6], [.0158, .0046])
    zb += [a - .008, a - .002, a + .003, a + .009, (a + b) / 2]
    rb += [R(a), R(a) * 1.2, R(a) * 1.14, R(a) * .97, R(a) * .96]
    cb += [W('#b58a45'), W('#8c6429'), W('#d9bb7c'), W('#c9a055'), W('#c09448')]
zb, rb, cb = np.array(zb + [2.6]), rb + [.0044], cb + [W('#b58a45')]
q = pipa(np.stack([.006 * np.sin(zb * 2.3) * (zb > .3), 0 * zb, zb], -1), rb, 8, V(1, 1, 1))
q[3] = np.concatenate([np.repeat(np.array(cb), 8, 0), np.tile(cb[0], (9, 1)), np.tile(cb[-1], (9, 1))])
simpan('joran', q, pipa([(.0055 * np.cos(a), 0, 2.598 + .0055 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 9)[:-1]], .0012, 4, W('#4a4f55'), tutup=True), jarak=.01)
pj = [(0, -.05), (.0165, -.05), (.0205, -.047), (.0205, -.041)]
for i in range(13):
    pj += [(.0184, -.036 + i * .0205), (.0204, -.030 + i * .0205), (.0204, -.0225 + i * .0205)]
pj += [(.0184, .2335), (.0205, .238), (.0205, .246), (.0165, .25), (.013, .2505)]
simpan('joran_gagang', putaran(pj, 14, np.array([V(1, 1, 1) * (.72 if .018 < q[0] < .019 else 1) for q in pj])), jarak=.01)


def kantong(R, isi, karet, c=0.0, pipih=.8):
    """Plastik berisi, lehernya diikat karet, ujungnya mekar."""
    n = 30
    a = np.linspace(0, 2 * np.pi, n + 1)
    pl = W('#e9eef0')
    k = R / .056
    baris = [(0, -.95, isi * .92, 0), (.45, -.9, isi * .95, 0), (.8, -.66, isi, 0), (.97, -.32, isi, .004), (1, .06, isi, .008), (.9, .42, isi, .018), (.74, .62, isi * .97, .04), (.56, .78, pl * .93, .08), (.34, .95, pl * .92, .14), (.2, 1.06, pl * .9, .16)]
    P, C = [], []
    for r, z, w, l in baris:
        g = 1 + l * np.sin(a * 9) + l * .5 * np.sin(a * 4 + 1)
        P.append(np.stack([R * r * g * np.cos(a), R * r * g * np.sin(a) * pipih, np.full(n + 1, c + R * z)], -1))
        C.append(np.tile(w, (n + 1, 1)))
    for r, z, l, w in ((.0098, .0135, .2, .9), (.0092, .03, .2, .95), (.0105, .05, .2, .97), (.018, .066, .2, 1), (.031, .08, .17, 1.03), (.039, .088, .15, 1.05)):
        g = 1 + l * np.sin(a * 9)
        P.append(np.stack([r * g * np.cos(a), r * g * np.sin(a) * .8, c + R * 1.06 + z + .0035 * np.sin(a * 9 + 1) * (r > .03)], -1))
        C.append(np.tile(pl * w, (n + 1, 1)))
    luar = kisi(np.array(P), V(1, 1, 1))
    luar[3] = np.concatenate(C)
    dalam = kisi(np.array(P[:-5:-1]) + V(0, 0, .0006), pl * .8)
    z = c + R * 1.06 + .0065
    ikat = [pipa([(.0135 * np.cos(t), .0118 * np.sin(t), z + h + .0012 * np.sin(t * 2)) for t in np.linspace(0, 2 * np.pi, 15)[:-1]], .0021, 5, karet, tutup=True) for h in (-.0016, .0018)]
    return [luar, dalam, *ikat]


simpan('garam', *kantong(.056, W('#f6f5f0'), W('#c8322a'), .012), jarak=.03)
simpan('gula', *kantong(.066, W('#f0dfb4'), W('#2f7fc0'), 0.), jarak=.03)

# kresek belang, puncak talinya di .285
MERAH_K, PUTIH_K = W('#e04a40'), W('#faf7f0')
LORENG = 24
pk = [(0, .0042), (.05, .0026), (.082, .0035), (.106, .012), (.1255, .03), (.137, .055), (.142, .085), (.1395, .115), (.131, .145), (.12, .17), (.1115, .19), (.1085, .207)]
ak = np.array([(i + d) / LORENG * 2 * np.pi for i in range(LORENG) for d in (0, 1)])
warna_k = np.array([MERAH_K if i % 2 else PUTIH_K for i in range(LORENG) for _ in range(2)])


def dinding(pr, kecil=0.0):
    P = []
    for r, z in pr:
        t = np.clip(z / .205, 0, 1)
        g = 1 + np.sin(ak * 7 + z * 22) * .014 * (1 - t) * (r > .03) + np.sin(ak * 12) * .05 * t ** 2 + np.sin(ak * 5 + 2 + z * 40) * .012 * np.sin(t * np.pi)
        P.append(np.stack([(r - kecil) * g * np.cos(ak), (r - kecil) * g * np.sin(ak) * .72, z + (.006 * np.sin(ak * 5) + .004 * np.sin(ak * 12 + 1)) * (z > .2)], -1))
    return np.array(P)


def belang(P, k):
    q = kisi(P, V(1, 1, 1))
    q[3] = np.tile(warna_k * k, (len(P), 1))
    return q


tali = []
for s in (-1, 1):
    t = np.linspace(0, np.pi, 13)
    h = np.sin(t) ** .7
    q = np.stack([np.cos(t) * .0795, s * (.0455 - .0345 * h), .178 + (.285 - .0015 - .178) * h], -1)
    tali.append(pita(q, np.stack([np.cos(t) * .9 * (1 - h * .6), np.full(13, s * 1.), np.zeros(13)], -1), .0165 - .005 * h ** 1.5, .0013, MERAH_K, 8))
simpan('kresek', belang(dinding(pk), 1), belang(dinding(pk[:5:-1], .0012), .74), *tali, jarak=.05)

# pulpen
pp = [(0, -.064), (.0009, -.0636), (.0016, -.0605), (.0042, -.052), (.0055, -.05), (.0056, .044), (.0062, .0445), (.0062, .067), (.005, .0698), (0, .07)]
cp = [W('#8a8f96')] * 2 + [W('#d8b25a')] * 2 + [W('#2a57a8')] * 6
jepit = papan(-.0016, .0016, -.0092, -.0078, .036, .0675, W('#1f4488'), .0005)
simpan('pulpen', *[putar_x(q, -.5, (0, 0, 0)) for q in (putaran(pp, 12, np.array(cp)), jepit, papan(-.0016, .0016, -.0085, -.004, .064, .0675, W('#1f4488'), .0005))], jarak=.008)

# toples permen: kaca tebal, permen warna-warni, dan tutup beralur
nt = 24
pt = [(0, .032), (.07, .032), (.078, .030), (.0835, .0335), (.0852, .04)] + [(.0852, .062), (.0852, .0835), (.0852, .0845), (.0852, .14), (.083, .153), (.0765, .162), (.0745, .172)]
# isinya dari kanvas, bolak-balik delapan kali keliling
tp = putaran(pt, nt, np.array([W('#d3e7ea') * .95] * 3 + [V(1, 1, 1)] * 4 + [W('#d3e7ea')] * (len(pt) - 7)),
             lambda k, j: (np.where((j >= 3) & (j <= 6), 566 + 128 * np.abs((k * 4) % 2 - 1), 1020), np.where((j >= 3) & (j <= 6), 398 - np.array([0, 6, 27, 48])[np.clip(j - 3, 0, 3)], 508)))
al = np.linspace(0, 2 * np.pi, 53)
tutup_t = kisi(np.array([np.stack([R * (1 + g * np.cos(al * 26)) * np.cos(al), R * (1 + g * np.cos(al * 26)) * np.sin(al), np.full(53, z)], -1) for R, z, g in ((.0755, .168, 0), (.089, .168, 0), (.0915, .1705, .006), (.0915, .1925, .006), (.0885, .1975, 0), (.07, .1992, 0), (.066, .198, 0), (0, .198, 0))]), W('#c8402f'))
simpan('toples', tp, tutup_t, jarak=.05)

# seikat petasan
ikat = []
for i, (x, y) in enumerate([(-.024, 0), (.024, 0), (0, -.04), (0, .04)]):
    w = W('#d83a2c' if i % 2 else '#c22f24')
    q = putaran([(0, -.0145), (.0165, -.015), (.0198, -.0125), (.02, -.006), (.02, .106), (.0198, .1125), (.0165, .115), (.0125, .1115), (0, .111)], 12, np.array([w * .9, w, w, w, w, w, w * 1.05, W('#b89a6a'), W('#a88a5c')]))
    q[0] = q[0] + V(x, y, 0)
    ikat += [q, pipa(lengkung([(x, y, .109), (x * 1.02, y * 1.02, .128), (x * 1.25 + .003, y * 1.2, .145), (x * 1.2 + .006 * (-1) ** i, y * 1.3, .162)], 3), .0026, 5, W('#7a6a4a'))]
al = np.linspace(0, 2 * np.pi, 21)[:-1]
lingkar_ = np.stack([.0455 * np.sign(np.cos(al)) * np.abs(np.cos(al)) ** .9, .0612 * np.sign(np.sin(al)) * np.abs(np.sin(al)) ** .95, np.full(20, .05)], -1)
simpan('petasan', *ikat, *[pipa(lingkar_ + V(0, 0, h), .0034, 4, W('#f0c84a'), tutup=True) for h in (-.006, 0, .006)], jarak=.03)

# tiga permen berbungkus: satu di kepalan, dua menyembul di atasnya. Tidak ada yang ke arah punggung tangan (-x)
bungkusan = []
for i, (x, y, z, w, t) in enumerate([(.012, -.024, .066, '#faf3e2', 1.15), (.022, 0, .032, '#7cc0e8', 1.4), (.004, .012, .066, '#f3b6c4', 2.3)]):
    c = W(w)
    al = np.linspace(0, 2 * np.pi, 21)
    brs = [(-.034, .0135, .22), (-.0285, .0088, .2), (-.0235, .0032, .1), (-.0205, .0055, .05), (-.0165, .0105, 0), (-.009, .0134, 0), (0, .0139, 0), (.009, .0134, 0), (.0165, .0105, 0), (.0205, .0055, .05), (.0235, .0032, .1), (.0285, .0088, .2), (.034, .0135, .22)]
    P = np.array([np.stack([np.full(21, h), R * (1 + g * np.sin(al * 6)) * np.cos(al), R * (1 + g * np.sin(al * 6)) * np.sin(al)], -1) for h, R, g in brs])
    q = kisi(P, lambda T, c=c: c * (1 + .14 * (np.sin(T[:, 0] * 420) > .2) * (np.abs(T[:, 0]) < .018))[:, None] * np.where(np.abs(T[:, 0]) > .022, .96, 1)[:, None])
    R = np.array([[np.cos(t), 0, np.sin(t)], [0, 1, 0], [-np.sin(t), 0, np.cos(t)]])
    bungkusan.append([q[0] @ R.T + V(x, y, z), q[1], q[2], np.clip(q[3], 0, 1), q[4] @ R.T])
simpan('permen', *bungkusan, jarak=.012)

# ---------- simpan ----------
bahan = bpy.data.materials.new('benda')
for o in semua:
    o.data.materials.append(bahan)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format='GLB', export_animations=False, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
from hemat import hemat  # noqa: E402
hemat(sys.argv[-1])
