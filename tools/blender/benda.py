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

# ---------- yuyu dan ikan ----------
G = lambda x, y, z: V(x, -z, y)  # sumbu game (y atas, z depan) ke sumbu Blender
lunak = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
campur = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]


def batang(titik_, r, sisi, warna, gerak=(0, 0)):
    """Pipa tanpa tutup, ujungnya runcing. `gerak` = fase dan bobot untuk bahanGerak() di game, dititipkan di UV."""
    q = pipa([G(*p) for p in titik_], np.array(r), sisi, warna)
    n = len(titik_) * sisi
    q = [q[0][:n], [f for f in q[1] if max(f) < n], q[2][:n].astype(float), q[3][:n], q[4][:n]]
    q[2][:] = 0
    if gerak[0] is not None and len(np.shape(gerak[1])):
        q[2][:] = np.stack([np.full(n, gerak[0] / 10 * 1024), np.repeat(gerak[1], sisi) * 512], -1)
    return q


def tenang(q):
    q[2] = np.zeros((len(q[0]), 2))
    return q


def yuyu():
    tua, cokelat, tepi, perut = W('#3f2b1d'), W('#7c5233'), W('#ad7c42'), W('#dcc8a2')
    # cangkang: lebar di depan, bergerigi di bahu, beralur di punggung, bawahnya rata
    nk = 20
    a = np.arange(nk) / nk * 2 * np.pi
    sx, sz = np.cos(a), np.sin(a)
    gerigi = 1 + .035 * np.maximum(0, np.cos(a * nk / 2)) * (sz > .1) * (np.abs(sx) > .45)
    baris = [(0, -.052), (.88, -.036), (.985, -.008), (1, .012), (.93, .047), (.76, .074), (.5, .09), (.24, .095), (0, .096)]
    P, C = [], []
    for s, h in baris:
        x = sx * s * (gerigi if .9 < s else 1)
        z = sz * s * (gerigi if .9 < s else 1)
        alur = .0085 * np.exp(-((np.abs(x) - .4) ** 2) * 50) * (1 - np.abs(z)) * (h > .06) + .004 * np.exp(-(z + .25) ** 2 * 40) * (h > .06)
        alis = .016 * np.exp(-((np.abs(x) - .36) ** 2) * 60) * lunak(.55, .95, z) * (h > 0)  # kelopak di atas mata
        P.append(np.stack([x * (1 + .2 * z) * .205, -z * .15, .14 + h - alur + alis], -1))
        t = np.full(nk, s)
        c = campur(np.broadcast_to(tua, (nk, 3)), cokelat, lunak(.05, .75, t)) if h > 0 else np.broadcast_to(perut, (nk, 3)) * 1.0
        if h > 0:
            c = campur(c, tepi, lunak(.8, 1, t) * .6) * (1 + .1 * np.sin(x * 31 + 1) * np.sin(z * 27))[:, None]
            c = c * (1 - 9 * alur)[:, None]
        C.append(c)
    kulit = kisi(np.array(P), V(1, 1, 1), tutup=True)
    kulit[3] = np.clip(np.concatenate(C), 0, 1)
    isi = [tenang(kulit)]
    for s in (-1, 1):
        isi.append(batang([(s * .074, .165, .118), (s * .081, .195, .134), (s * .086, .222, .142)], [.015, .0115, .0125], 6, tepi))
        isi.append(tenang(gumpal(G(s * .087, .234, .144), (.0215, .0215, .0225), W('#17110e'), 2, 6, 8)))
        isi.append(tenang(gumpal(G(s * .083 + .006, .2475, .158), (.006, .004, .0055), W('#fff8ea'), 2, 3, 4)))
        # capit kanan lebih besar, seperti yuyu jantan
        k = 1.25 if s > 0 else .9
        x, z = s * .235, .2
        isi.append(batang([(s * .14, .12, .07), (s * .19, .122, .1), (s * .24, .12, .114), (s * .254, .1205, .15), (x, .122, z - .005)], np.array([.024, .03, .036, .037, .026]) * k, 6, lambda p: campur(np.broadcast_to(cokelat, p.shape), tua, .35 * (np.sin(p[:, 0] * 90) > .6))))

        def warna_capit(p):
            q = lunak(z + .05 * k, z + .13 * k, -p[:, 1])
            return campur(campur(np.broadcast_to(cokelat, p.shape), tepi, .2 + .7 * (p[:, 2] < .115)), W('#f3dcae'), q)
        # telapak capit menyambung ke jari bawah, lalu jari atas yang bergerak
        isi.append(batang([(x, .122, z - .03 * k), (x, .122, z - .012 * k), (x, .1215, z + .02 * k), (x, .119, z + .055 * k), (x - s * .004, .108, z + .09 * k), (x - s * .012, .1, z + .125 * k), (x - s * .024, .106, z + .156 * k), (x - s * .03, .115, z + .176 * k)], np.array([.014, .038, .052, .047, .026, .0175, .0115, .002]) * k, 7, warna_capit))
        isi.append(batang([(x, .138, z + .045 * k), (x - s * .002, .157, z + .075 * k), (x - s * .01, .163, z + .112 * k), (x - s * .022, .15, z + .15 * k), (x - s * .029, .131, z + .174 * k)], np.array([.02, .021, .0165, .0105, .002]) * k, 6, warna_capit))
        # empat kaki beruas; ujungnya yang bergerak paling jauh
        for q in range(4):
            b = (q - 1.3) * .36
            ux, uz, z0, j = np.cos(b) * s, -np.sin(b), .06 - q * .05, .85 if q == 3 else 1
            di = lambda d, y: (s * .15 + ux * d * j, y, z0 + uz * d * j)
            jalur = [(-.02, .12), (.03, .148), (.084, .184), (.1, .182), (.114, .166), (.153, .104), (.172, .058), (.19, .012)]
            isi.append(batang([di(*p) for p in jalur], [.016, .021, .0175, .0165, .0155, .0115, .0085, .002], 5,
                              lambda p: campur(campur(np.broadcast_to(cokelat, p.shape), tua, .5 * np.exp(-((p[:, 2] - .178) / .014) ** 2)), tepi * 1.05, lunak(.1, .05, p[:, 2])),
                              (q * 1.7 + (3.14 if s > 0 else 0), [min(1, max(0, d) * j / .2) for d, _ in jalur])))
    return isi


simpan('yuyu', *yuyu(), jarak=.06)


def sirip(dasar, ujung, warna, tebal=.0032, geser=None, lipat=.5):
    """Selaput tipis dari garis `dasar` ke garis `ujung` (z, y), menipis ke tepinya, dengan jari-jari sirip yang berselang terang dan gelap."""
    d, u = np.array(dasar, float), np.array(ujung, float)
    n = len(d)
    P, C = [], []
    for i in range(n):
        tepi = u[i] + (d[i] - u[i]) * (.07 if i % 2 else 0)  # tepinya bergerigi halus
        m = d[i] + (tepi - d[i]) * lipat
        k = .84 if i % 2 else 1.08
        P.append([G(tebal, d[i][1], d[i][0]), G(tebal * .7, m[1], m[0]), G(.0006, tepi[1], tepi[0]), G(-.0006, tepi[1], tepi[0]), G(-tebal * .7, m[1], m[0]), G(-tebal, d[i][1], d[i][0])])
        C += [warna * k * f for f in (.8, 1, 1.12, 1.12, 1, .8)]
    q = kisi(np.array(P), V(1, 1, 1))
    q[3] = np.clip(np.array(C), 0, 1)
    if (q[4][:, 0] * q[0][:, 0]).sum() < 0:
        q[4] = -q[4]
        q[1] = arahkan(q[0], q[1], q[4])
    if geser is not None:
        R, t = geser
        q[0], q[4] = q[0] @ R.T + t, q[4] @ R.T
    return tenang(q)


def ikan(jenis, sx, sy, sz, atas, bawah, warna_sirip, punggung, perut_):
    """Badan meruncing ke pangkal ekor, tutup insang timbul, bibir, dan sirip yang tumbuh dari badannya."""
    A, B, S = W(atas), W(bawah), W(warna_sirip)
    PK = dict(nila=.27, mas=.3, wader=.3)[jenis]  # tinggi pangkal ekor
    u = np.array([-.93, -.86, -.76, -.64, -.52, -.4, -.28, -.16, -.04, .08, .2, .31, .41, .485, .52, .6, .69, .78, .86, .92, .955, .975, .97])
    ta = np.array(lengkung([(*p, 0) for p in punggung], 8))
    tb = np.array(lengkung([(*p, 0) for p in perut_], 8))
    nk = 16
    a = np.arange(nk) / nk * 2 * np.pi
    P, C = [], []
    for i, v in enumerate(u):
        h1, h0 = np.interp(v, ta[:, 0], ta[:, 1]), np.interp(v, tb[:, 0], tb[:, 1])
        w = np.sqrt(np.clip(1 - np.abs(v) ** 2.3, .03, 1)) * (1 - .42 * lunak(-.1, -.9, v))
        if i >= 19:  # bibir lalu rongga mulut
            f = [0, 1.12, .72, .0][i - 19] if i > 19 else 1
            h1, h0, w = (.03 + .15 * f, .03 - .15 * f, .3 * f) if i > 19 else (h1, h0, w)
        w *= 1 + .07 * lunak(.48, .56, v) * lunak(.95, .6, v)  # tutup insang sedikit timbul
        y = np.sin(a)
        yy = np.where(y > 0, y * abs(h1), y * abs(h0)) if i < 20 else (h1 + h0) / 2 + y * (h1 - h0) / 2
        x = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .88 * w
        lekuk = .075 * (1 - y ** 2) * np.exp(-((v - .5) / .07) ** 2)
        z = v - lekuk
        P.append(np.stack([x * sx, -z * sz, yy * sy], -1))
        t = lunak(-.45, .6, yy)
        c = campur(np.broadcast_to(B, (nk, 3)), A, t)
        sisik = 1 + .05 * (((np.arange(nk) + i) % 2) * 2 - 1) * (v < .48) * (np.abs(y) < .95)
        if jenis == 'nila':
            sisik = sisik * (1 - .24 * lunak(.1, .9, np.cos(v * 19)) * lunak(-.8, .1, yy) * (v < .45))
        if jenis == 'wader':
            c = campur(c, W('#3f4c48'), .55 * np.exp(-((yy - .12) / .16) ** 2) * (v < .5))
        if jenis == 'mas':
            c = campur(c, W('#fbf2e2'), lunak(.35, .8, np.sin(v * 5.2 + 1.2) + .55 * np.sin(np.cos(a) * 2.2 + y * 2.4)) * .95 * (v < .8))
        if 13 == i:
            sisik = sisik * .66  # celah insang
        c = c * sisik[:, None]
        if i == 20:
            c = campur(c, W('#e9b9a0'), .45)
        if i > 20:
            c = np.broadcast_to(W('#5a2c26'), (nk, 3)) * (1 if i == 21 else .6)
        C.append(c)
    badan = kisi(np.array(P), V(1, 1, 1), tutup=True)
    badan[3] = np.clip(np.concatenate(C), 0, 1)
    isi = [tenang(badan)]
    Y = lambda v, ke=1: (np.interp(v, ta[:, 0], ta[:, 1]) if ke > 0 else np.interp(v, tb[:, 0], tb[:, 1])) * sy
    garis_ = lambda q, n: np.array(lengkung([(*p, 0) for p in q], n))[:, :2]
    # ekor bercabang
    n = 11
    t = np.linspace(-1, 1, n)
    isi.append(sirip([(-.88 * sz, q * PK * .8 * sy) for q in t], [(-sz * (1.16 + .2 * abs(q) ** 1.5), q * sy * 1.08) for q in t], S, .0045))
    # punggung: berduri di depan, membulat di belakang
    n = 11
    v = np.linspace(.3, -.62, n)
    naik = np.array(lengkung([(0, .06, 0), (.12, .4, 0), (.35, .46, 0), (.7, .4, 0), (.92, .36, 0), (1, .1, 0)], 5))
    tinggi = np.interp(np.linspace(0, 1, n), naik[:, 0], naik[:, 1]) * dict(nila=1.05, mas=.9, wader=.85)[jenis]
    isi.append(sirip([(q * sz, Y(q) - .06 * sy) for q in v], [((q - .16 * h / .4) * sz, Y(q) + h * sy) for q, h in zip(v, tinggi)], S))
    # dubur
    v = np.linspace(-.3, -.64, 6)
    isi.append(sirip([(q * sz, Y(q, -1) + .06 * sy) for q in v], [((q - .13) * sz, Y(q, -1) - h * sy) for q, h in zip(v, (.12, .36, .36, .3, .24, .08))], S))
    for s in (-1, 1):
        # perut dan dada: sepasang, miring ke luar
        b = s * .5
        R = np.array([[np.cos(b), 0, -np.sin(b)], [0, 1, 0], [np.sin(b), 0, np.cos(b)]])
        isi.append(sirip([(q * sz, .05 * sy) for q in np.linspace(.2, .06, 5)], [((q - .2) * sz, -h * sy) for q, h in zip(np.linspace(.2, .06, 5), (.3, .36, .3, .22, .1))], S, .0028, (R, G(s * sx * .28, Y(.13, -1), 0))))
        b = s * .62
        Rz = np.array([[np.cos(b), np.sin(b), 0], [-np.sin(b), np.cos(b), 0], [0, 0, 1]])
        m = np.linspace(-1, 1, 7)
        isi.append(sirip([(.02 * sz, q * .07 * sy) for q in m], [((-.1 - .26 * np.sqrt(max(0, 1 - q * q * .8))) * sz, (q * .2 - .1) * sy) for q in m], S * 1.05, .003, (Rz, G(s * sx * .86, -.3 * sy, .37 * sz))))
        # mata: putih, hitam, dan kilau kecil
        r = sy * dict(nila=.16, mas=.16, wader=.2)[jenis]
        v0, y0 = .71, .2 * sy
        pr = [(1.16, -.3, A * .55), (1.1, .1, A * .7), (.97, .22, W('#f4ecd4')), (.66, .42, W('#f0dfb4')), (.6, .45, W('#17120f')), (.3, .55, W('#17120f')), (0, .58, W('#17120f'))]
        q = putaran([(p[0] * r, p[1] * r) for p in pr], 12, np.array([p[2] for p in pr]))
        k = np.array([[0, 0, s], [0, 1, 0], [-s, 0, 0]], float)
        lebar_ = sx * np.sqrt(1 - .71 ** 2.3) * 1.05 * .93
        # bidang mata mengikuti pipi yang menyempit ke moncong
        b = s * .42
        kz = np.array([[np.cos(b), np.sin(b), 0], [-np.sin(b), np.cos(b), 0], [0, 0, 1]])
        M = kz @ k
        mata = G(s * lebar_, y0, v0 * sz)
        isi.append(tenang([q[0] @ M.T + mata, q[1], q[2], q[3], q[4] @ M.T]))
        isi.append(tenang(gumpal(mata + M @ V(.2 * r, .0, .56 * r) + V(0, 0, .22 * r), (r * .17, r * .17, r * .17), W('#ffffff'), 1, 3, 5)))
    return isi


simpan('ikan_nila', *ikan('nila', .052, .118, .23, '#4f5f50', '#d3d3bb', '#84766a', [(-1, .27), (-.84, .27), (-.5, .66), (-.1, 1.02), (.25, 1.08), (.55, .86), (.8, .42), (.95, .16)], [(-1, -.25), (-.84, -.26), (-.5, -.62), (-.1, -.92), (.25, -.96), (.55, -.76), (.8, -.42), (.95, -.14)]), jarak=.05)
simpan('ikan_mas', *ikan('mas', .068, .105, .25, '#d9601c', '#fac888', '#ee9440', [(-1, .3), (-.84, .31), (-.5, .7), (-.1, .98), (.25, 1.0), (.55, .8), (.8, .46), (.95, .18)], [(-1, -.28), (-.84, -.3), (-.5, -.66), (-.1, -.94), (.25, -.98), (.55, -.8), (.8, -.46), (.95, -.15)]), jarak=.05)
simpan('ikan_wader', *ikan('wader', .032, .056, .17, '#5d7068', '#eef2ee', '#cdb76c', [(-1, .3), (-.84, .31), (-.5, .62), (-.1, .9), (.25, .96), (.55, .84), (.8, .5), (.95, .2)], [(-1, -.28), (-.84, -.3), (-.5, -.6), (-.1, -.88), (.25, -.94), (.55, -.8), (.8, -.48), (.95, -.17)]), jarak=.03)

# ---------- dagangan warung: alasnya di titik nol ----------
KECAP, MINYAK = W('#3b1d12'), W('#f0b22a')
pb = [(0, .004), (.03, .004), (.036, 0), (.0415, .0022), (.0445, .009), (.0445, .02), (.0438, .024), (.0438, .146), (.0445, .15), (.0445, .166), (.042, .182), (.034, .199), (.0235, .212), (.0185, .223), (.0178, .243), (.0205, .2455), (.0205, .249)]
cb = [KECAP] * 7 + [KECAP * 1.15] * 5 + [KECAP * 1.5] * 2 + [KECAP] * 3
pc = [(.0205, .2495), (.0222, .251), (.0222, .262), (.0222, .2705), (.0205, .2745), (.014, .2752), (0, .2752)]
simpan('botol_kecap', putaran(pb, 14, np.array(cb)), putaran(pc, 14, np.array([W('#b8271f')] * 2 + [W('#dd3a30')] * 5)), jarak=.03)
pm = [(0, .006), (.03, .006), (.04, 0), (.049, .004), (.052, .013), (.052, .04), (.0495, .046), (.0495, .05), (.052, .056), (.052, .078), (.0495, .084), (.0495, .088), (.052, .094), (.052, .158), (.05, .176), (.043, .197), (.031, .215), (.0225, .227), (.02, .236), (.02, .25)]
cm = [MINYAK * .8] * 4 + [MINYAK] * 2 + [MINYAK * .86] * 2 + [MINYAK] * 2 + [MINYAK * .86] * 2 + [MINYAK * 1.04] * 3 + [W('#f6cf62')] * 2 + [W('#f8e4ac')] * 3
pn = [(.0215, .2515), (.0243, .253), (.0243, .2715), (.0225, .2765), (.015, .2772), (0, .2772)]
simpan('botol_minyak', putaran(pm, 14, np.clip(np.array(cm), 0, 1)), putaran(pn, 14, W('#f6f5ee')), jarak=.03)
# kaleng umpan: bibir timbul atas bawah, tutup cekung. Labelnya ditempel di game
SENG_ = W('#cdd4d6')
pk_ = [(0, .003), (.045, .003), (.0475, 0), (.051, .0012), (.051, .0035), (.0492, .0055), (.0492, .0715), (.0512, .0735), (.0518, .078), (.0505, .0815), (.048, .0812), (.0462, .0772), (.0445, .0765), (.03, .077), (0, .0772)]
simpan('kaleng_umpan', putaran(pk_, 18, np.array([SENG_ * .8] * 5 + [W('#3f8f5a')] * 2 + [SENG_] * 8)), jarak=.02)
# tutup stoples, putih supaya bisa diwarnai: tepinya beralur, atasnya cembung
al = np.linspace(0, 2 * np.pi, 37)
ring = lambda R, z, g=0.0: np.stack([R * (1 + g * np.cos(al * 18)) * np.cos(al), R * (1 + g * np.cos(al * 18)) * np.sin(al), np.full(37, z)], -1)
simpan('stoples_tutup', kisi(np.array([ring(.088, 0), ring(.0985, .0008, .004), ring(.1, .003, .008), ring(.1, .0235, .008), ring(.0975, .0278, .002), ring(.089, .03), ring(.083, .0285), ring(.05, .0305), ring(0, .0315)]), V(.97, .97, .97)), jarak=.03)
KUE = W('#c9914c')
simpan('kue', putaran([(0, -.006), (.03, -.006), (.0352, -.004), (.0365, .0005), (.034, .0052), (.026, .0068), (.012, .0074), (0, .0076)], 12, np.array([KUE * .8] * 2 + [KUE * .86] * 2 + [KUE, KUE * 1.08, KUE * 1.1, KUE * 1.1])), *[gumpal((np.cos(i * 2.4) * .0068 * (i + 1) ** .8, np.sin(i * 2.4) * .0068 * (i + 1) ** .8, .0062), (.0036, .0036, .0026), W('#4e2c1a'), i, 3, 4) for i in range(4)], jarak=.01)
simpan('nastar', putaran([(0, -.019), (.013, -.0185), (.0205, -.011), (.0238, .001), (.0205, .013), (.012, .0195), (0, .0215)], 11, np.array([W('#7f4a26')] * 2 + [W('#945a30')] + [W('#a86a3a')] * 2 + [W('#b87a44')] * 2)), gumpal((0, 0, .0215), (.0042, .0042, .0032), W('#3f2416'), 1, 3, 5), jarak=.012)


def radio():
    """Radio kayu Mbah: kisi pengeras suara, jendela gelombang, dua kenop, gagang, dan antena. Lebar .26, tinggi .17, tebal .09."""
    KAYU, KREM_, HITAM_ = W('#6b4329'), W('#ead3a2'), W('#2b211b')
    dm = lambda p: [p[0] @ np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]]).T, p[1], p[2], p[3], p[4] @ np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]]).T]  # (x, tinggi, maju) ke sumbu Blender
    isi = [dm(tegak(sudut_bulat(-.13, .13, .006, .17, (.017, .017, .012, .012)), -.045, .043, KAYU, .005, 0)),
           dm(tegak(sudut_bulat(-.118, .118, .015, .158, (.01,) * 4), .0425, .0465, HITAM_, .0012, 0)),
           dm(tegak(sudut_bulat(-.112, .022, .02, .116, (.006,) * 4), .046, .0485, KREM_, .0008, 0)),
           dm(tegak(sudut_bulat(-.112, .112, .124, .152, (.005,) * 4), .046, .0485, W('#f6e9c8'), .0008, 0)),
           dm(pipa([(.003, .121, .049), (.003, .155, .049)], .002, 4, W('#cf342a')))]
    for i in range(8):
        y = .0285 + i * .0113
        isi.append(dm(pipa([(-.105, y, .0484), (.015, y, .0484)], .0024, 4, W('#8e6a42'))))
    for i in range(9):
        isi.append(dm(pipa([(-.1 + i * .025, .128, .0484), (-.1 + i * .025, .138 if i % 2 else .145, .0484)], .0008, 3, W('#5b4630'))))
    for x, y, r in ((.068, .086, .025), (.068, .038, .0155)):
        isi.append(dm([(q := putaran([(r * 1.14, .046), (r * 1.14, .0495), (r, .0505), (r, .058), (r * .88, .0605), (r * .5, .0598), (0, .0598)], 12, np.array([W('#c9b27a')] * 2 + [HITAM_ * 1.3] * 3 + [W('#c9cfd0')] * 2)))[0] + V(x, y, 0), *q[1:]]))
        isi.append(dm(pipa([(x, y + r * .35, .06), (x, y + r * .85, .06)], .0014, 4, W('#f6efe0'))))
    for s in (-1, 1):
        isi.append(tenang(gumpal(G(s * .09, .17, 0), (.011, .011, .008), W('#c9cfd0'), 1, 5, 8)))
        isi.append(dm(pipa([(s * .09, .006, -.035), (s * .09, .006, .035)], .006, 6, HITAM_)))
    t = np.linspace(0, np.pi, 13)
    isi.append(pipa([G(np.cos(q) * .09, .168 + np.sin(q) ** .8 * .087, 0) for q in t], .0072, 7, HITAM_))
    d = V(np.sin(.5), 0, np.cos(.5))
    for a_, b_, r in ((0, .12, .0042), (.12, .23, .0032), (.23, .335, .0022)):
        isi.append(pipa([G(.11, .16, -.03) + d * a_, G(.11, .16, -.03) + d * b_], r, 6, W('#cfd5d6')))
    isi.append(tenang(gumpal(G(.11, .16, -.03) + d * .337, (.0052, .0052, .0052), W('#e4e8e8'), 1, 5, 7)))
    for q in isi:
        q[2] = np.full((len(q[0]), 2), (1020., 508.))
    return isi


simpan('radio', *radio(), jarak=.03)


def kerupuk():
    """Tiga kerupuk putih bergelombang di dalam plastik yang diikat."""
    isi = []
    for k, (x, y, z) in enumerate(((-.032, .053, 0), (.034, .068, .018), (.001, .122, .006))):
        a, b = np.arange(12) / 11 * 2 * np.pi, np.arange(5) / 5 * 2 * np.pi
        P = np.array([[G(x + np.cos(p) * (.031 + .0175 * np.cos(q) * (1 + .1 * np.sin(p * 7 + k))), y + np.sin(p) * (.031 + .0175 * np.cos(q) * (1 + .1 * np.sin(p * 7 + k))), z + .0115 * np.sin(q) + .004 * np.sin(p * 5 + k)) for q in b] for p in a])
        q = kisi(P, lambda T: W('#f8edd2') * (1 + .05 * derau(T * 230))[:, None], tutup=True)
        isi.append([q[0], q[1], q[2], np.clip(q[3], 0, 1), q[4]])
    a = np.linspace(0, 2 * np.pi, 13)
    lk = lambda r, z, g=0.0: np.stack([r * (1 + g * np.sin(a * 5)) * np.cos(a), r * .8 * (1 + g * np.sin(a * 5)) * np.sin(a), np.full(13, z)], -1)
    isi.append(kisi(np.array([lk(.05, .15, .03), lk(.04, .17, .08), lk(.022, .187, .14), lk(.012, .204, .16), lk(.024, .227, .16), lk(.037, .246, .14)]), W('#eef3f4'), hadap=None))
    isi.append(kisi(np.array([lk(.036, .2458, .14), lk(.022, .226, .16), lk(.008, .21, .16)]), W('#d5dde0')))
    for h in (.202,):
        isi.append(pipa([(.0135 * np.cos(t), .0115 * np.sin(t), h) for t in np.linspace(0, 2 * np.pi, 9)[:-1]], .0021, 3, W('#d8322c'), tutup=True))
    return isi


simpan('kerupuk', *kerupuk(), jarak=.03)

# ---------- simpan ----------
bahan = bpy.data.materials.new('benda')
for o in semua:
    o.data.materials.append(bahan)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format='GLB', export_animations=False, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
from hemat import hemat  # noqa: E402
hemat(sys.argv[-1])
