"""Bagian tubuh, rambut, dan pakaian warga. Dirakit jadi satu mesh per orang di src/actors/villager.ts.

Kepala, rambut, dan tutup kepala dibuat di ruang tokoh anak lalu dikecilkan untuk orang dewasa.
Alfa warna titik = warna kedua (sol sepatu, lidah topi): 1 = warna utama, 0 = warna kedua.
"""
import os
import sys
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from anak import *  # noqa: E402,F403
from dewasa import *  # noqa: E402,F403

bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------- rambut ----------
def cepak(p):
    """Rambut pendek rapat dengan garis rambut di dahi dan cambang."""
    d = elips(p, PUSAT, JARI - 0.006)
    d = potong(d, elips(p, (0, -0.215, 0.965), (0.215, 0.23, 0.185)), 0.012)
    d = potong(d, elips(p, (0, -0.2, 0.9), (0.4, 0.17, 0.14)), 0.012)
    d = potong(d, elips(cermin(p), (0.24, 0.05, 0.94), (0.09, 0.056, 0.078)), 0.01)
    return iris(d, 0.905 - p[..., Z] + 0.0 * p[..., Y], 0.02)


def turun(az, z1, lebar, keluar=0.0, dasar=0.004):
    """Helai yang jatuh lurus: mengikuti kepala sampai samping, lalu turun ke tinggi z1."""
    def jalan(t):
        q, n = kulit_rambut(az, min(t / 0.5, 1) * rad(92) + rad(6), dasar)
        if t > 0.5:
            k = (t - 0.5) / 0.5
            q = q + V(n[0] * keluar * k * k, n[1] * keluar * k * k, (z1 - q[2]) * k)
        return q, n
    return jalan, lebar, 0.4


BOB = [turun(rad(a), .748 + .01 * (i % 3), .074, -.05 + .02 * (i % 2), .001 + .006 * (i % 2)) for i, a in enumerate(range(102, 259, 12))]
BOB += [helai(rad(a0), rad(14), rad(a1), rad(t1), w, .014, .006 + .005 * (k % 2)) for k, (a0, a1, t1, w) in enumerate(
    [(-58, -66, 100, .05), (-38, -52, 90, .056), (-18, -36, 80, .058), (2, -14, 74, .058), (24, 14, 72, .056), (40, 40, 78, .056), (58, 62, 96, .052)])]
BOB += [helai(rad(a - 4), rad(-6), rad(a), rad(64), .07, .002, -.006 + .003 * (i % 2)) for i, a in enumerate(range(60, 301, 30))]
PENDEK = [helai(rad(a0), rad(12), rad(a1), rad(t1), w, .02, .006 + .005 * (k % 2)) for k, (a0, a1, t1, w) in enumerate(
    [(-62, -68, 88, .056), (-42, -50, 72, .06), (-20, -34, 63, .062), (6, -14, 58, .064), (28, 12, 58, .062), (48, 40, 66, .06), (66, 66, 86, .056)])]
PENDEK += [helai(rad(a), rad(16), rad(a + 4), rad(t), .066, .014, .003 + .005 * (i % 2)) for i, (a, t) in enumerate([(88, 96), (112, 108), (136, 122), (160, 132), (184, 134), (208, 132), (232, 122), (256, 108), (280, 96)])]
PENDEK += [helai(rad(a - 14), rad(-8), rad(a + 6), rad(56), .066, .022, .013 + .004 * (i % 2)) for i, a in enumerate(range(0, 360, 45))]


def kuncir(p):
    """Rambut disisir ke belakang dan digelung."""
    d = elips(p, PUSAT, JARI + 0.002)
    d = potong(d, elips(p, (0, -0.215, 0.94), (0.255, 0.225, 0.215)), 0.012)
    d = potong(d, elips(cermin(p), (0.245, 0.05, 0.935), (0.09, 0.06, 0.085)), 0.01)
    # alur sisiran menuju gelung
    g = V(0, 0.3, 1.09)
    q = p - g
    putar = np.arctan2(q[..., X], q[..., Z])
    d = d + 0.0022 * np.cos(26 * putar) * smoothstep(0.05, 0.14, np.hypot(q[..., X], q[..., Z]))
    ulir = np.arctan2(q[..., X], q[..., Z]) * 2 + np.linalg.norm(q, axis=-1) * 70
    return gabung(d, elips(p, g + V(0, 0.03, 0), (0.092, 0.075, 0.088)) - 0.003 * np.sin(ulir), 0.008)


# ---------- tutup kepala ----------
def kerudung(p):
    z = p[..., Z]
    # kain dada: melebar di bahu, ujungnya membulat di depan dan belakang
    kap = np.interp(z, [.56, .66, .74, .8, .86, .92], [.29, .283, .246, .178, .186, .21])
    dlm = np.interp(z, [.56, .66, .74, .8, .86, .92], [.192, .176, .156, .148, .166, .19])
    y = p[..., Y] - np.interp(z, [.6, .86], [.004, .03])
    m = np.interp(z, [.74, .84], [2.7, 2.0])  # agak persegi di bahu
    kain = ((np.abs(p[..., X] / kap) ** m + np.abs(y / dlm) ** m) ** (1 / m) - 1) * dlm * 0.85
    kain = kain + 0.004 * np.cos(9 * np.arctan2(p[..., X], -y)) * smoothstep(.8, .66, z)
    kain = iris(iris(kain, z - 0.95, 0.02), 0.555 + 0.62 * np.abs(p[..., X]) ** 1.5 - z, 0.008)
    d = gabung(elips(p, (0, 0.05, 1.07), (0.243, 0.248, 0.24)), kain, 0.05)
    # bukaan wajah
    muka = np.maximum(np.sqrt((p[..., X] / 0.182) ** 2 + ((z - 0.985) / np.where(z > 0.985, 0.158, 0.145)) ** 2) - 1, 0) * 0.15
    muka = np.where(muka > 0, muka, (np.sqrt((p[..., X] / 0.182) ** 2 + ((z - 0.985) / np.where(z > 0.985, 0.158, 0.145)) ** 2) - 1) * 0.15)
    d = potong(d, np.maximum(muka, p[..., Y] - 0.03), 0.01)
    return potong(d, np.maximum(kain + 0.014, z - 0.7), 0.004)


def _topi(p, balik):
    s = -1 if balik else 1  # arah lidah: 1 = depan, -1 = belakang
    z, y = p[..., Z], p[..., Y]
    lereng = 1.118 + (0.02 if balik else -0.12) * 0 - 0.24 * (y - 0.04)
    d = elips(p, PUSAT, JARI + 0.014)
    phi = np.arctan2(p[..., X], -(y - 0.058))
    d = d + 0.0016 * (1 - smoothstep(0, 0.03, np.abs(np.sin(phi * 3)))) * smoothstep(1.31, 1.29, z)
    d = iris(d, lereng - z, 0.006)
    d = gabung(d, elips(p, (0, 0.058, 1.322), (0.016, 0.016, 0.01)), 0.003)
    d = gabung(d, iris(elips(p, PUSAT, JARI + 0.0175), np.abs(z - lereng - 0.017) - 0.015, 0.004), 0.002)
    if balik:  # lubang pengatur di dahi
        d = potong(d, np.maximum(np.hypot(p[..., X] / 1.05, z - 1.19) - 0.052, np.maximum(y, 1.19 - z)), 0.006)
    # lidah melengkung
    x = p[..., X]
    if balik:
        c, turun_ = V(0, 0.315, 1.035), 0.95
    else:
        c, turun_ = V(0, -0.225, 1.165), 0.12
    t = (y - c[1]) * (-s)
    lembar = z - (c[2] - turun_ * t - 1.5 * x * x)
    bentuk = np.sqrt((x / 0.168) ** 2 + (t / 0.135) ** 2) - 1
    lidah = iris(np.abs(lembar) / np.sqrt(1 + turun_ ** 2) - 0.0075, bentuk * 0.12, 0.006)
    return gabung(d, lidah, 0.008)


topi = lambda p: _topi(p, False)
topi_balik = lambda p: _topi(p, True)


def peci(p):
    z = p[..., Z] + 0.1 * (p[..., Y] - 0.05)
    k = np.interp(z, [1.15, 1.32], [1.0, 0.9])
    q = np.sqrt((p[..., X] / (0.216 * k)) ** 2 + ((p[..., Y] - 0.055) / (0.226 * k)) ** 2)
    d = iris((q - 1) * 0.19, z - 1.318 + 0.25 * np.abs(p[..., X]) ** 1.5, 0.012)
    return iris(d, 1.165 - z, 0.005)


def bando(p):
    y = p[..., Y] - 0.055 + 0.12 * (p[..., Z] - 1.0)
    d = iris(np.abs(elips(p, PUSAT, JARI + 0.0265)) - 0.0065, np.abs(y) - 0.0185, 0.005)
    return iris(d, 0.985 - p[..., Z], 0.006)


# ---------- alas kaki ----------
def sepatu(p):
    """Sepatu kets dengan kaus kaki pendek."""
    f = putar_z(cermin(p), KAKI, PUTAR_KAKI)
    x, y, z = f[..., X] - 0.114, f[..., Y], f[..., Z]
    w = np.interp(y, [-0.13, -0.09, -0.05, 0.0, 0.03, 0.06], [.052, .058, .057, .05, .046, .038])
    alas = lambda r: (((np.abs(x) / (w + r)) ** 2.6 + (np.abs(y + 0.034) / (0.102 + r)) ** 2.6) ** (1 / 2.6) - 1) * w * 0.7
    sol = iris(iris(alas(0.004), z - 0.03, 0.005), 0.002 - z, 0.005)
    badan = gabung(elips(f, (0.114, -0.062, 0.04), (0.055, 0.07, 0.042)), elips(f, (0.113, 0.016, 0.055), (0.048, 0.05, 0.048)), 0.035)
    badan = potong(iris(badan, 0.02 - z, 0.004), kerucut(f, (0.112, 0.012, 0.088), (0.112, 0.012, 0.2), 0.036, 0.05), 0.006)
    d = gabung(sol, badan, 0.003)
    return gabung(d, iris(kerucut(cermin(p), KAKI, (0.108, 0.008, 0.16), 0.05, 0.057), z - 0.13, 0.006), 0.004)


def warna_sepatu(p):
    return np.clip(np.maximum(smoothstep(0.027, 0.032, p[:, 2]) * smoothstep(0.098, 0.09, p[:, 2]), 0), 0, 1)


# ---------- jadikan mesh ----------
o, alfa = {}, {}
bagian = lambda n, *a: o.__setitem__(n, mesh(n, *a))
bagian('kepala', kepala, (-.32, -.24, .7), (.32, .29, 1.33), .008, 3200)
bagian('wajah', lambda p: gabung(tengkorak(p), elips(p, (0, -0.186, 0.957), (0.027, 0.02, 0.02)), 0.018), (-.25, -.24, .8), (.25, .29, 1.3), .008, 1800)
bagian('cepak', cepak, (-.27, -.25, .8), (.27, .33, 1.34), .01, 1100)
bagian('alas_rambut', batok, (-.27, -.25, .82), (.27, .33, 1.34), .012, 700)
bagian('kuncir', kuncir, (-.27, -.25, .8), (.27, .42, 1.34), .008, 2600)
bagian('kerudung', kerudung, (-.34, -.27, .49), (.34, .33, 1.34), .008, 2800)
bagian('topi', topi, (-.27, -.42, .85), (.27, .33, 1.36), .0055, 1700)
bagian('topi_balik', topi_balik, (-.27, -.25, .8), (.27, .47, 1.36), .0055, 1800)
bagian('peci', peci, (-.25, -.2, 1.12), (.25, .32, 1.35), .008, 600)
bagian('bando', bando, (-.28, -.05, .95), (.28, .16, 1.36), .005, 700)
nada = {}
for n, daftar in (('bob', BOB), ('pendek', PENDEK)):
    o[n], nada[n] = helaian(n, daftar, baris=9, keliling=8)
# badan anak
nomor, tulang_jari, gelap_kain = {}, {}, {}


def berjari(n, f, lo, hi, res, segitiga, *jari):
    *j, tulang_jari[n] = jari_tangan(7, 4, *jari)
    o[n], nomor[n] = satukan(n, mesh(n, f, lo, hi, res, segitiga), tuple(j))


def berlengan(n, belah, lo, hi, res, badan, lengan):
    o[n], nomor[n] = satukan(n, mesh(n, belah[0], lo, hi, res, badan), mesh(n + '_lengan', belah[1], lo, hi, res, lengan))
    gelap_kain[n] = tersembunyi(titik(o[n]), nomor[n], *belah[2:])


berjari('anak_kulit', kulit, (-.32, -.17, 0.0), (.32, .1, .76), .004, 3260)
berlengan('anak_kaus', (kaus_badan, kaus_lengan, badan_bahu, lengan_bulat), (-.3, -.15, .43), (.3, .15, .83), .006, 1240, 720)
bagian('anak_celana', celana, (-.23, -.14, .21), (.23, .14, .53), .006, 1500)
ROK1, ROK2 = rok(.5, .262, (.146, .225), (.106, .185), .035, .1), rok(.82, .15, (.15, .232), (.112, .205), .03, .12)
bagian('anak_rok', ROK1, (-.27, -.23, .23), (.27, .23, .53), .006, 1500)
bagian('anak_sandal', sandal, (-.24, -.17, -.02), (.24, .11, .11), .0035, 1500)
bagian('anak_sepatu', sepatu, (-.24, -.2, -.02), (.24, .11, .17), .004, 1700)
# badan dewasa
berjari('dewasa_lengan', lengan_kulit, (-.34, -.13, .6), (.34, .1, 1.38), .0045, 1660, ke_tangan2)
bagian('dewasa_kaki', kaki_kulit, (-.24, -.19, 0.0), (.24, .12, .46), .0045, 1500)
berlengan('kemeja', atasan_belah('pria', .68, .17, True), (-.34, -.17, .64), (.34, .17, 1.3), .007, 1660, 780)
berlengan('blus', atasan_belah('wanita', .7, .15, False), (-.34, -.17, .66), (.34, .17, 1.3), .007, 1240, 720)
bagian('lengan_panjang', lengan_panjang, (-.34, -.1, .7), (.34, .12, 1.2), .006, 900)
bagian('celana_panjang', celana_panjang, (-.23, -.16, .05), (.23, .16, .86), .007, 1200, (.36, .395, .43, .47, .65))
bagian('rok_panjang', ROK2, (-.27, -.25, .11), (.27, .25, .86), .008, 850, (.36, .41, .46, .54, .65))
bagian('dewasa_sandal', sandal2, (-.27, -.21, -.02), (.27, .13, .14), .0042, 1500)

# ---------- UV (0 sampai 1 di dalam kotak masing-masing; villager.ts menaruhnya di atlas) ----------
for n in ('kepala', 'wajah'):
    uv_datar(o[n], (-.22, .22, .81, 1.25), 'pojok')
uv_datar(o['anak_kaus'], (-.26, .26, .45, .82), 'atlas')
uv_datar(o['anak_celana'], (-.26, .26, .22, .52), 'atlas')
for n in ('kemeja', 'blus'):
    uv_datar(o[n], (-.35, .35, .66, 1.26), 'atlas')
uv_datar(o['celana_panjang'], (-.26, .26, .06, .84), 'atlas')


def uv_keliling(ob, z0, z1):
    """u = sudut keliling (0,5 = depan), v = tinggi."""
    q = titik(ob)
    uv = ob.data.uv_layers.new(name='UVMap')
    for f in ob.data.polygons:
        u = [np.arctan2(q[ob.data.loops[i].vertex_index][0], -q[ob.data.loops[i].vertex_index][1]) / (2 * np.pi) + 0.5 for i in f.loop_indices]
        lompat = max(u) - min(u) > 0.5
        for i, a in zip(f.loop_indices, u):
            uv.data[i].uv = (a + 1 if lompat and a < 0.5 else a, (q[ob.data.loops[i].vertex_index][2] - z0) / (z1 - z0))


uv_keliling(o['anak_rok'], .25, .51)
uv_keliling(o['rok_panjang'], .14, .83)

# ---------- bayangan lekuk ----------
KULIT_GELAP = (0.62, 0.36, 0.28)
RAMBUT_GELAP = (0.42, 0.37, 0.38)
KAIN_GELAP = (0.5, 0.46, 0.54)
kepala2 = o['kepala'].copy()
kepala2.data = o['kepala'].data.copy()
bpy.context.collection.objects.link(kepala2)
SK = lambda q: (q - V(0, .02, .82)) * SKALA_KEPALA + V(*SENDI2['leher'])
kepala2.data.vertices.foreach_set('co', SK(titik(kepala2)).astype(np.float32).ravel())
K = [o[n] for n in ('kepala', 'anak_kulit', 'anak_kaus', 'anak_celana')]
D = [kepala2, o['dewasa_lengan'], o['kemeja'], o['celana_panjang']]
W = [kepala2, o['dewasa_lengan'], o['blus'], o['rok_panjang']]
opsi = dict(sinar=48)
teduh(o['kepala'], [o['kepala'], o['cepak'], o['anak_kaus']], gelap=KULIT_GELAP, jarak=.12, rata=6, **opsi)
teduh(o['wajah'], [o['wajah'], o['kerudung']], gelap=KULIT_GELAP, jarak=.06, rata=6, **opsi)
teduh(o['anak_kulit'], K, gelap=KULIT_GELAP, jarak=.09, rata=4, **opsi)
for n in ('cepak', 'alas_rambut', 'kuncir'):
    teduh(o[n], [o[n]], gelap=RAMBUT_GELAP, jarak=.05, rata=2, **opsi)
for n in ('bob', 'pendek'):
    teduh(o[n], [o[n], o['kepala']], gelap=RAMBUT_GELAP, jarak=.05, rata=3, warna=lambda p, n=n: nada[n], **opsi)
for n in ('kerudung', 'topi', 'topi_balik', 'peci', 'bando'):
    teduh(o[n], [o[n], o['kepala']], gelap=KAIN_GELAP, jarak=.09, rata=2, **opsi)
teduh(o['anak_kaus'], K, gelap=KAIN_GELAP, rata=3, lantai=gelap_kain['anak_kaus'], **opsi)
teduh(o['anak_celana'], K, gelap=KAIN_GELAP, rata=3, **opsi)
teduh(o['anak_rok'], [o['anak_rok'], o['anak_kaus']], gelap=KAIN_GELAP, rata=2, **opsi)
teduh(o['anak_sandal'], [o['anak_sandal'], o['anak_kulit']], rata=2, warna=lambda p: np.where(p[:, 2:3] > .0285, 1.25, 1.0), **opsi)
teduh(o['anak_sepatu'], [o['anak_sepatu']], gelap=KAIN_GELAP, jarak=.05, rata=2, **opsi)
teduh(o['dewasa_lengan'], D, gelap=KULIT_GELAP, jarak=.09, rata=3, **opsi)
teduh(o['dewasa_kaki'], [o['dewasa_kaki'], o['celana_panjang']], gelap=KULIT_GELAP, jarak=.07, rata=3, **opsi)
teduh(o['kemeja'], D, gelap=KAIN_GELAP, rata=2, lantai=gelap_kain['kemeja'], **opsi)
teduh(o['blus'], W, gelap=KAIN_GELAP, rata=2, lantai=gelap_kain['blus'], **opsi)
teduh(o['lengan_panjang'], [o['lengan_panjang'], o['blus']], gelap=KAIN_GELAP, rata=2, **opsi)
teduh(o['celana_panjang'], D, gelap=KAIN_GELAP, rata=2, **opsi)
teduh(o['rok_panjang'], [o['rok_panjang'], o['blus']], gelap=KAIN_GELAP, rata=2, **opsi)
teduh(o['dewasa_sandal'], [o['dewasa_sandal'], o['dewasa_kaki']], rata=2, warna=lambda p: np.where(p[:, 2:3] > .034, 1.25, 1.0), **opsi)
bpy.data.objects.remove(kepala2)


def warna_kedua(n, f):
    """f = 1 untuk warna utama, 0 untuk warna kedua."""
    a = o[n].data.color_attributes['Color']
    c = np.empty(len(a.data) * 4, np.float32)
    a.data.foreach_get('color', c)
    c = c.reshape(-1, 4)
    c[:, 3] = f(titik(o[n]))
    a.data.foreach_set('color', c.ravel())


warna_kedua('anak_sepatu', warna_sepatu)
warna_kedua('topi', lambda p: 1 - smoothstep(-.185, -.2, p[:, 1]) * smoothstep(1.2, 1.18, p[:, 2]))
warna_kedua('topi_balik', lambda p: 1 - smoothstep(.29, .3, p[:, 1]))

# ---------- kerangka ----------
anak, dewasa = kerangka('rangka_anak', SENDI), kerangka('rangka_dewasa', SENDI2, '2')
ikut_kepala = lambda p: {'leher': 1.0}


def ikut_kerudung(p):
    naik = smoothstep(.72, .86, p[:, 2])
    bahu = smoothstep(.06, .16, np.abs(p[:, 0])) * smoothstep(.82, .74, p[:, 2])  # terangkat saat bahunya naik
    return {'leher': naik * (1 - bahu), 'dada': (1 - naik) * (1 - bahu), **{'bahu' + s: bahu * k for s, k in sisi(p).items()}}


def kaki_saja(p):
    return {'kaki' + s: k for s, k in sisi(p).items()}


def bobot_sepatu(p):
    tumit = smoothstep(.12, .07, p[:, 2])
    return {**{'kaki' + s: k * tumit for s, k in sisi(p).items()}, **{'lutut' + s: k * (1 - tumit) for s, k in sisi(p).items()}}


ANAK = dict(kepala=bobot_kepala, kerudung=ikut_kerudung, anak_kulit=lambda p: bobot_jari(bobot_kulit(p), nomor['anak_kulit'], tulang_jari['anak_kulit']), anak_kaus=lambda p: bobot_kain(p, nomor['anak_kaus']), anak_celana=bobot_celana,
            anak_rok=bobot_rok(.47, .3, (.9, .75), .13), anak_sandal=kaki_saja, anak_sepatu=bobot_sepatu)
DEWASA = dict(dewasa_lengan=lambda p: bobot_jari(bobot_lengan(p), nomor['dewasa_lengan'], tulang_jari['dewasa_lengan']), dewasa_kaki=bobot_kaki, kemeja=lambda p: bobot_atasan(p, nomor['kemeja']), blus=lambda p: bobot_atasan(p, nomor['blus']),
              lengan_panjang=bobot_lengan, celana_panjang=bobot_celana_panjang, rok_panjang=bobot_rok(.8, .48, (1, 1), .13, LUTUT2[2]), dewasa_sandal=kaki_saja)
for n, v in o.items():
    if n in DEWASA:
        bobot(v, dewasa, DEWASA[n](titik(v)), '2')
    else:
        bobot(v, anak, ANAK.get(n, ikut_kepala)(titik(v)))

polos = bpy.data.materials.new('warga')
for v in o.values():
    v.data.materials.append(polos)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format='GLB', export_animations=False, export_yup=True,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_skins=True)
from hemat import hemat, urut_tulang  # noqa: E402
urut_tulang(sys.argv[-1])
hemat(sys.argv[-1])
