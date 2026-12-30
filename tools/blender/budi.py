"""Tokoh utama, mengikuti Character Sheet di folder design. Jalankan lewat `npm run models`."""
import os
import sys
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bentuk import *  # noqa: E402,F403

bpy.ops.wm.read_factory_settings(use_empty=True)
X, Y, Z = 0, 1, 2
cermin = lambda p: np.concatenate([np.abs(p[..., :1]), p[..., 1:]], -1)

BAHU, SIKU, TANGAN = (0.125, 0.005, 0.728), (0.212, 0.012, 0.565), (0.25, -0.012, 0.448)
PAHA, LUTUT, KAKI = (0.088, 0, 0.43), (0.104, 0, 0.235), (0.112, 0.012, 0.075)
PUTAR_KAKI = 0.3


# ---------- kepala ----------
def tengkorak(p):
    d = gabung(elips(p, (0, 0.04, 1.07), (0.2, 0.2, 0.208)), elips(p, (0, -0.012, 0.957), (0.208, 0.168, 0.137)), 0.07)
    return d


def kepala(p):
    d = tengkorak(p)
    d = gabung(d, elips(p, (0, -0.186, 0.957), (0.027, 0.02, 0.02)), 0.018)
    q = putar_z(cermin(p), (0.2, 0.05, 0.95), 0.72)
    telinga = elips(q, (0.244, 0.05, 0.953), (0.056, 0.026, 0.066))
    telinga = potong(telinga, elips(q, (0.25, 0.027, 0.958), (0.034, 0.02, 0.043)), 0.012)
    d = gabung(d, telinga, 0.014)
    return gabung(d, kerucut(p, (0, 0.01, 0.745), (0, 0.026, 0.87), 0.041, 0.052), 0.02)


# ---------- rambut ----------
PUSAT, JARI = V(0, 0.058, 1.085), V(0.231, 0.236, 0.222)


def kulit_rambut(az, th, lebih=0.0):
    """Titik di permukaan rambut. az 0 = depan, + = kiri tokoh. th dari ubun-ubun."""
    n = V(np.sin(th) * np.sin(az), -np.sin(th) * np.cos(az), np.cos(th))
    return PUSAT + n * (JARI + lebih), n


def helai(az0, th0, az1, th1, lebar, angkat=0.018, dasar=0.0, tebal=0.42):
    """Satu helai lebar yang menempel di kepala lalu mencuat di ujung."""
    def jalan(t):
        q, m = kulit_rambut(az0 + (az1 - az0) * t, th0 + (th1 - th0) * t, dasar + angkat * t ** 2.4)
        return q, m
    return jalan, lebar, tebal


def jambul(a, b, c, w):
    a, b, c = V(*a), V(*b), V(*c)

    def jalan(t):
        q = (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c
        m = q - PUSAT
        m = m * 0.35 + V(0, -0.1, 0)
        return q, m / np.linalg.norm(m)
    return jalan, w, 0.6


HELAI = []
rad = np.radians
rnd = np.random.default_rng(4)
# lapis bawah belakang dan samping
for i, az in enumerate(range(100, 262, 16)):
    s = az if az <= 180 else az - 360
    tepi = np.interp(abs(s), [100, 118, 140, 180], [101, 117, 146, 150])
    HELAI.append(helai(rad(az), rad(25), rad(az + rnd.uniform(-3, 3)), rad(tepi - 5 * (i % 2)), .062, 0.012, -.004 + .004 * (i % 2)))
for s in (-1, 1):
    for k, (az0, az1, th1, w) in enumerate([(60, 71, 107, .05), (78, 83, 101, .052), (92, 100, 101, .054)]):
        HELAI.append(helai(s * rad(az0), rad(22), s * rad(az1), rad(th1), w, 0.024, .001 + .004 * (k % 2)))
# poni: ujung-ujungnya mengikuti gambar tampak depan
for k, (az0, az1, th1, w) in enumerate([(-46, -60, 97, .052), (-31, -40, 87, .054), (-15, -21, 77, .05), (-3, -3, 88, .056), (13, 16, 78, .048), (27, 33, 84, .054), (43, 53, 95, .052)]):
    HELAI.append(helai(rad(az0), rad(16), rad(az1), rad(th1), w, 0.02, .004 + .006 * (k % 2)))
# lapis tengah dan atas: panjang, mencuat makin ke ujung
for i in range(12):
    az = 15 + i * 30 + rnd.uniform(-5, 5)
    depan = np.cos(rad(az)) > 0.5
    HELAI.append(helai(rad(az - 7), rad(8), rad(az + rnd.uniform(-6, 9)), rad(rnd.uniform(56, 62) if depan else rnd.uniform(84, 102)), .062, 0.012 if depan else 0.03, .012 + .004 * (i % 2)))
for i in range(8):
    az = i * 45 + rnd.uniform(-8, 8)
    depan = np.cos(rad(az)) > 0.5
    HELAI.append(helai(rad(az - 12), rad(-9), rad(az + 8), rad(rnd.uniform(38, 46) if depan else rnd.uniform(54, 68)), .056, 0.016 if depan else 0.042, .019 + .003 * (i % 2)))
HELAI += [
    jambul((.085, .035, 1.27), (.09, .02, 1.375), (-.005, .0, 1.378), .034),
    jambul((.10, .05, 1.27), (.115, .05, 1.34), (.172, .045, 1.342), .024),
    jambul((-.07, .03, 1.28), (-.13, .02, 1.335), (-.205, .01, 1.3), .032),
    jambul((.13, .04, 1.24), (.2, .04, 1.29), (.262, .03, 1.225), .032),
    jambul((.17, .06, 1.16), (.25, .05, 1.21), (.298, .04, 1.12), .032),
    jambul((-.17, .06, 1.18), (-.25, .05, 1.235), (-.298, .04, 1.145), .034),
    jambul((.03, .2, 1.24), (.06, .29, 1.285), (.075, .325, 1.2), .034),
]


def batok(p):
    """Alas rambut di bawah helai, supaya kulit kepala tidak mengintip."""
    d = elips(p, PUSAT, JARI - 0.008)
    d = potong(d, elips(p, (0, -0.215, 0.93), (0.29, 0.232, 0.232)), 0.012)
    return potong(d, elips(cermin(p), (0.24, 0.07, 0.945), (0.09, 0.062, 0.075)), 0.01)


# ---------- kaus ----------
def badan_kaus(p, tambah=0.0):
    z = p[..., Z]
    t = [0.44, 0.47, 0.55, 0.65, 0.72, 0.76, 0.785, 0.81]
    a = np.interp(z, t, [.16, .158, .149, .141, .134, .114, .086, .062]) + tambah
    b = np.interp(z, t, [.117, .116, .113, .108, .1, .092, .08, .062]) + tambah
    q = np.sqrt((p[..., X] / a) ** 2 + (p[..., Y] / b) ** 2)
    return (q - 1) * np.minimum(a, b) * 0.85


ARAH = (V(*SIKU) - V(*BAHU)) / np.linalg.norm(V(*SIKU) - V(*BAHU))


def lengan_kaus(p, r=0.0):
    q = cermin(p)
    ujung = V(*BAHU) + ARAH * 0.125
    d = gabung(kerucut(q, (0.085, 0.004, 0.73), BAHU, 0.052 + r, 0.057 + r), kerucut(q, BAHU, ujung + ARAH * 0.04, 0.057 + r, 0.071 + r), 0.02)
    return iris(d, (q - ujung) @ ARAH, 0.006)


def kaus(p):
    q = cermin(p)
    z = p[..., Z]
    d = badan_kaus(p) - 0.003 * smoothstep(0.484, 0.48, z)
    d = iris(d, 0.462 - z, 0.006)
    d = iris(d, z - 0.8, 0.006)
    s = (q - V(*BAHU)) @ ARAH
    d = gabung(d, lengan_kaus(p) - 0.0025 * smoothstep(0.106, 0.109, s), 0.028)
    d = gabung(d, np.sqrt((np.hypot(p[..., X], (p[..., Y] - 0.01)) - 0.0625) ** 2 + ((z - 0.784 - 0.06 * p[..., Y]) / 1.25) ** 2) - 0.0115, 0.009)
    # berongga di leher, bawah, dan ujung lengan
    d = potong(d, kerucut(p, (0, 0.012, 0.76), (0, 0.012, 0.9), 0.052, 0.053), 0.003)
    d = potong(d, np.maximum(badan_kaus(p, -0.012), z - 0.5), 0.004)
    dalam = np.maximum(kerucut(q, V(*BAHU) + ARAH * 0.05, V(*BAHU) + ARAH * 0.2, 0.05, 0.059), 0.085 - s)
    return potong(d, dalam, 0.004)


# ---------- celana ----------
def celana(p):
    q = cermin(p)
    z = p[..., Z]
    a = np.interp(z, [.34, .4, .47, .52], [.155, .156, .15, .14])
    b = np.interp(z, [.34, .4, .47, .52], [.105, .111, .109, .1])
    pinggul = (np.sqrt((p[..., X] / a) ** 2 + (p[..., Y] / b) ** 2) - 1) * b * 0.85
    pinggul = iris(iris(pinggul, z - 0.5, 0.01), 0.37 - z, 0.03)

    def kaki(r):
        cx = np.interp(z, [.22, .45], [.1, .076])
        w = np.interp(z, [.22, .36, .45], [.087, .083, .076]) + r
        h = np.interp(z, [.22, .36, .45], [.099, .101, .1]) + r
        return (np.sqrt(((q[..., X] - cx) / w) ** 2 + (p[..., Y] / h) ** 2) - 1) * w * 0.85

    k = iris(kaki(0.006 * smoothstep(0.278, 0.274, z)), 0.239 - z, 0.007)
    k = iris(k, z - 0.44, 0.02)
    d = gabung(pinggul, k, 0.016)
    d = potong(d, np.maximum(kaki(-0.012), z - 0.27), 0.004)
    d = potong(d, np.maximum(q[..., X] - 0.003, z - 0.352), 0.006)
    saku = gabung(balok(q, (0.178, 0.005, 0.325), (0.014, 0.042, 0.038), 0.01), balok(q, (0.181, 0.005, 0.36), (0.015, 0.046, 0.014), 0.007), 0.002)
    return gabung(d, saku, 0.003)


# ---------- kulit: tangan dan kaki ----------
def telapak_kaki(f):
    """Kaki kiri yang sudah diluruskan. Ada celah di antara jempol dan telunjuk untuk tali sandal."""
    d = gabung(elips(f, (0.114, -0.034, 0.047), (0.043, 0.056, 0.027)), elips(f, (0.112, 0.022, 0.052), (0.036, 0.036, 0.034)), 0.03)
    for x, y, r in [(-0.027, -0.098, .0158), (0.0045, -0.101, .0122), (0.0225, -0.094, .0112), (0.0375, -0.083, .0102), (0.0485, -0.069, .0092)]:
        d = gabung(d, kerucut(f, (0.114 + x * 0.8, y + 0.036, 0.042), (0.112 + x, y, 0.025 + r * 0.8), r * 0.95, r), 0.0035)
    return iris(d, 0.025 - f[..., Z], 0.003)


def kulit(p):
    q = cermin(p)
    d = gabung(kerucut(q, V(*BAHU) + ARAH * 0.05, SIKU, 0.043, 0.041), kerucut(q, SIKU, TANGAN, 0.041, 0.031), 0.012)
    # telapak menghadap badan, jari sedikit menekuk
    tangan = elips(q, (0.254, -0.018, 0.408), (0.027, 0.039, 0.044))
    for i, (y, pj) in enumerate([(-0.044, .036), (-0.025, .042), (-0.005, .040), (0.013, .031)]):
        a = V(0.257, y, 0.385)
        b = a + V(0.002, -0.003, -pj * 0.6)
        c = b + V(-0.02, -0.002, -pj * 0.42)
        jari = gabung(kerucut(q, a, b, 0.0125, 0.012), kerucut(q, b, c, 0.012, 0.0105), 0.004)
        tangan = gabung(tangan, jari, 0.006)
    jempol = gabung(kerucut(q, (0.244, -0.045, 0.418), (0.228, -0.066, 0.392), 0.015, 0.013), kerucut(q, (0.228, -0.066, 0.392), (0.218, -0.066, 0.374), 0.013, 0.011), 0.006)
    d = gabung(gabung(d, gabung(tangan, jempol, 0.009), 0.014), np.full_like(d, 9), 0)
    # kaki
    betis = gabung(kerucut(q, (0.1, 0, 0.34), (0.104, 0.006, 0.19), 0.055, 0.05), kerucut(q, (0.104, 0.006, 0.19), KAKI, 0.05, 0.039), 0.02)
    telapak = telapak_kaki(putar_z(q, KAKI, PUTAR_KAKI))
    return gabung(d, gabung(betis, telapak, 0.03), 0.0)


# ---------- sandal ----------
def sandal(p):
    f = putar_z(cermin(p), KAKI, PUTAR_KAKI)
    x, y, z = f[..., X] - 0.114, f[..., Y], f[..., Z]
    w = np.interp(y, [-0.13, -0.09, -0.05, 0.0, 0.03, 0.06], [.05, .056, .055, .047, .043, .036])
    tapak = (((np.abs(x) / w) ** 2.6 + (np.abs(y + 0.032) / 0.1) ** 2.6) ** (1 / 2.6) - 1) * w * 0.7
    d = iris(iris(tapak, z - 0.026, 0.006), 0.002 - z, 0.006)
    # tali V: pita yang mengikuti permukaan punggung kaki, turun sampai ke tapak
    jepit = (0.1005, -0.079)
    kulit_kaki = telapak_kaki(f)
    datar = np.stack([f[..., X], f[..., Y], 0 * z], -1)
    for lewat, ujung in [((0.083, -0.052), (0.06, -0.012)), ((0.134, -0.058), (0.168, -0.014))]:
        pts = lengkung([(*jepit, 0), (*lewat, 0), (*ujung, 0)], 8)
        pita = jalur(datar, pts, np.linspace(0.0075, 0.0125, len(pts)))
        d = gabung(d, iris(iris(np.abs(kulit_kaki - 0.0035) - 0.0045, pita, 0.004), 0.02 - z, 0.003), 0.003)
    return gabung(d, kerucut(f, (*jepit, 0.05), (0.1005, -0.083, 0.024), 0.0065, 0.005), 0.005)


# ---------- tas ----------
def tas(p):
    p = p + V(0, 0.016, 0) * smoothstep(0.06, 0.1, p[..., Y])[..., None]
    q = cermin(p)
    y, z = p[..., Y], p[..., Z]
    sudut = np.sqrt(np.maximum(np.abs(p[..., X]) - 0.055, 0) ** 2 + np.maximum(z - 0.68, 0) ** 2)
    d = gabung(balok(p, (0, 0.155, 0.59), (0.13, 0.05, 0.155), 0.035), elips(p, (0, 0.165, 0.6), (0.125, 0.068, 0.16)), 0.03)
    d = iris(d, sudut - 0.085, 0.02)
    # alur ritsleting melengkung
    alur = np.abs(np.where(z > 0.66, np.hypot(p[..., X], z - 0.64) - 0.1, np.abs(p[..., X]) - 0.0995))
    d = potong(d, np.maximum(alur - 0.0025, np.maximum(0.6 - z, np.abs(d) - 0.004)), 0.003)
    kantong = balok(p, (0, 0.212, 0.525), (0.098, 0.03, 0.066), 0.024)
    d = gabung(d, kantong, 0.006)
    d = gabung(d, balok(p, (0, 0.226, 0.572), (0.1, 0.022, 0.017), 0.009), 0.002)
    d = gabung(d, balok(q, (0.134, 0.15, 0.505), (0.02, 0.036, 0.058), 0.014), 0.005)
    pegangan = np.hypot(np.hypot(p[..., X] / 1.25, z - 0.742) - 0.03, y - 0.125) - 0.0075
    d = gabung(d, pegangan, 0.003)
    # tali: pita yang menempel di permukaan kaus
    pita = [(.07, .125, .735), (.083, .07, .775), (.086, 0, .79), (.094, -.07, .755), (.107, -.105, .69), (.128, -.09, .61), (.15, -.03, .545), (.15, .05, .505), (.12, .12, .48)]
    pita = lengkung(pita, 6)
    kain = gabung(badan_kaus(p), lengan_kaus(p) + 0.01, 0.045)
    tali = iris(np.abs(kain - 0.0085) - 0.0065, jalur(q, pita, [.0185] * len(pita)), 0.005)
    return gabung(d, tali, 0.004)


# ---------- jadikan mesh ----------
o = {}
o['kepala'] = mesh('kepala', kepala, (-.32, -.24, .7), (.32, .29, 1.33), .007, 9000)
o['batok'] = mesh('batok', batok, (-.27, -.25, .82), (.27, .33, 1.34), .01, 1600)
o['rambut'], nada_rambut = helaian('rambut', HELAI)
o['kaus'] = mesh('kaus', kaus, (-.3, -.15, .43), (.3, .15, .83), .005, 7500)
o['celana'] = mesh('celana', celana, (-.23, -.14, .21), (.23, .14, .53), .005, 5500)
o['kulit'] = mesh('kulit', kulit, (-.32, -.17, 0.0), (.32, .1, .76), .0036, 12000)
o['sandal'] = mesh('sandal', sandal, (-.24, -.17, -.02), (.24, .11, .11), .003, 6000)
o['tas'] = mesh('tas', tas, (-.2, -.15, .4), (.2, .27, .84), .004, 8000)

uv_datar(o['kepala'], (-.22, .22, .81, 1.25), 'pojok')
uv_datar(o['kaus'], (-.26, .26, .45, .82), 'atlas')


def jahitan(p):
    """Jarak ke sambungan lengan raglan: positif = lengan. Dihitung di 3D supaya ketiak tetap rapi."""
    q = np.abs(p[:, 0])
    z = p[:, 2]
    garis = q - np.interp(z, [.60, .65, .70, .75, .80], [.143, .123, .103, .081, .054])
    lipatan = badan_kaus(p) - lengan_kaus(p) + 0.012  # sedikit di badan, supaya bagian dalam lengan ikut merah
    # di bawah ketiak jahitan mengikuti lipatan, di atasnya garis miring ke leher
    k = smoothstep(.63, .685, z)
    return lipatan * (1 - k) + garis * k


uv_nilai(o['kaus'], jahitan, lambda p: (cermin(p) - V(*BAHU)) @ ARAH)
uv_datar(o['celana'], (-.26, .26, .22, .52), 'atlas')

semua = [v for k, v in o.items() if k != 'tas']
KULIT_GELAP = (0.62, 0.36, 0.28)
teduh(o['kepala'], semua, gelap=KULIT_GELAP, jarak=0.12, rata=14)
teduh(o['kulit'], semua, gelap=KULIT_GELAP, jarak=0.09)
teduh(o['batok'], [o['rambut']], jarak=0.05, gelap=(0.4, 0.36, 0.38), rata=2)
teduh(o['rambut'], [o['rambut'], o['kepala']], jarak=0.05, gelap=(0.42, 0.37, 0.38), warna=lambda p: nada_rambut, rata=5)
teduh(o['kaus'], semua)
teduh(o['celana'], semua)
teduh(o['sandal'], semua, warna=lambda p: np.where(p[:, 2:3] > 0.0285, 1.25, 1.0))
teduh(o['tas'], semua + [o['tas']], jarak=0.1)

# ---------- kerangka ----------
arm = bpy.data.armatures.new('rangka')
rangka = bpy.data.objects.new('rangka', arm)
bpy.context.collection.objects.link(rangka)
bpy.context.view_layer.objects.active = rangka
bpy.ops.object.mode_set(mode='EDIT')


def tulang(nama, pos, induk=None):
    b = arm.edit_bones.new(nama)
    b.head = pos
    b.tail = (pos[0], pos[1], pos[2] + 0.05)
    b.parent = arm.edit_bones[induk] if induk else None


tulang('pinggul', (0, 0, .45))
tulang('dada', (0, 0, .55), 'pinggul')
tulang('leher', (0, .02, .82), 'dada')
for sisi, s in (('L', 1), ('R', -1)):
    m = lambda p: (p[0] * s, p[1], p[2])
    tulang('lengan' + sisi, m(BAHU), 'dada')
    tulang('siku' + sisi, m(SIKU), 'lengan' + sisi)
    tulang('paha' + sisi, m(PAHA), 'pinggul')
    tulang('lutut' + sisi, m(LUTUT), 'paha' + sisi)
    tulang('kaki' + sisi, m(KAKI), 'lutut' + sisi)
bpy.ops.object.mode_set(mode='OBJECT')


def bobot(ob, peta):
    for nama, w in peta.items():
        g = ob.vertex_groups.new(name=nama)
        w = np.broadcast_to(w, len(ob.data.vertices))
        for i in np.nonzero(w > 0.004)[0]:
            g.add([int(i)], float(w[i]), 'REPLACE')
    ob.parent = rangka
    ob.modifiers.new('rangka', 'ARMATURE').object = rangka


def sisi(p, lebar=0.0):
    k = smoothstep(-lebar, lebar, p[:, 0]) if lebar else (p[:, 0] > 0).astype(float)
    return {'L': k, 'R': 1 - k}


p = titik(o['kepala'])
lh = smoothstep(.79, .84, p[:, 2])
bobot(o['kepala'], {'leher': lh, 'dada': 1 - lh})
for k in ('rambut', 'batok'):
    bobot(o[k], {'leher': 1.0})

p = titik(o['kaus'])
lengan = smoothstep(-.02, .04, badan_kaus(p) - lengan_kaus(p))
perut = smoothstep(.62, .5, p[:, 2]) * (1 - lengan)
w = {'dada': (1 - lengan) * (1 - perut), 'pinggul': perut}
for s, k in sisi(p).items():
    w['lengan' + s] = lengan * k
bobot(o['kaus'], w)

p = titik(o['celana'])
turun = smoothstep(.45, .33, p[:, 2])
w = {'pinggul': 1 - turun}
for s, k in sisi(p, .012).items():
    w['paha' + s] = turun * k
bobot(o['celana'], w)

p = titik(o['kulit'])
w = {}
bawah_siku = smoothstep(-.035, .035, (cermin(p) - V(*SIKU)) @ ((V(*TANGAN) - V(*BAHU)) / np.linalg.norm(V(*TANGAN) - V(*BAHU))))
betis = smoothstep(.275, .195, p[:, 2])
tumit = smoothstep(.1, .055, p[:, 2])
# titik tangan paling bawah sejajar paha, jadi dipisah lewat jarak ke betis
tangan = np.abs(p[:, 0]) > np.interp(p[:, 2], [.3, .345], [.185, .17])
tangan = (tangan & (p[:, 2] > .29)) | (p[:, 2] > .41)
for s, k in sisi(p).items():
    w['lengan' + s] = tangan * k * (1 - bawah_siku)
    w['siku' + s] = tangan * k * bawah_siku
    w['paha' + s] = ~tangan * k * (1 - betis)
    w['lutut' + s] = ~tangan * k * betis * (1 - tumit)
    w['kaki' + s] = ~tangan * k * betis * tumit
bobot(o['kulit'], w)

p = titik(o['sandal'])
bobot(o['sandal'], {'kaki' + s: k for s, k in sisi(p).items()})
bobot(o['tas'], {'dada': 1.0})

for k, v in o.items():
    v.data.materials.append(bpy.data.materials.new(k))
bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format='GLB', export_animations=False, export_yup=True,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_skins=True)
