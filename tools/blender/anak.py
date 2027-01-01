"""Bentuk tokoh anak: dipakai Budi (budi.py) dan warga (warga.py)."""
from bentuk import *  # noqa: F401,F403
from bentuk import _gradien  # noqa: F401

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
    d = gabung(d, kerucut(p, (0, 0.01, 0.745), (0, 0.026, 0.87), 0.041, 0.052), 0.02)
    # pangkal leher melebar sampai masuk ke kerah kaus, supaya tidak ada celah di sekelilingnya
    z = p[..., Z]
    pangkal = np.hypot(p[..., X], p[..., Y] - 0.011) - np.interp(z, [0.745, 0.782, 0.792, 0.804, 0.82], [0.058, 0.0565, 0.053, 0.047, 0.04])
    return gabung(d, iris(pangkal, np.abs(z - 0.782) - 0.035, 0.004), 0.008)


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


# Rambut Farel: semua helai keluar dari satu pusaran di ubun-ubun lalu menyapu sampai ke tepi, seperti di Character Sheet.
PUSARAN = V(.2, .12, 1) / np.linalg.norm(V(.2, .12, 1))
rad = np.radians


def sapu(az, th, lebar, dasar=0.0, angkat=0.01, bengkok=0.0, mulai=0.0, tebal=.3, geser=0.0):
    """Helai dari pusaran ke tepi kepala (az, th). `bengkok` = menyapu melengkung ke samping, `geser` = pangkalnya bergeser dari pusaran."""
    akhir = V(np.sin(rad(th)) * np.sin(rad(az)), -np.sin(rad(th)) * np.cos(rad(az)), np.cos(rad(th)))
    sudut = np.arccos(np.clip(PUSARAN @ akhir, -1, 1))
    samping = np.cross(PUSARAN, akhir)
    samping /= np.linalg.norm(samping)

    def jalan(t):
        u = mulai + (1 - mulai) * t
        n = (np.sin((1 - u) * sudut) * PUSARAN + np.sin(u * sudut) * akhir) / np.sin(sudut) + samping * (bengkok * np.sin(np.pi * u) + geser * (1 - u))
        n /= np.linalg.norm(n)
        # pangkalnya masuk ke bawah helai lain, ujungnya sedikit terangkat
        return n, dasar * smoothstep(0, .3, t) + angkat * t ** 3 - .006 * (1 - smoothstep(0, .2, t))
    return jalan, lebar, tebal


def jambul(a, b, c, w):
    a, b, c = V(*a), V(*b), V(*c)
    return (lambda t: (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c), w, .62


rnd = np.random.default_rng(7)
HELAI = []
# lapis luar: hanya di samping dan belakang, ujungnya mencuat keluar dari siluet
for az, th, k in [(-72, 80, .034), (-97, 88, .04), (-124, 96, .034), (-154, 104, .022), (176, 99, .018), (146, 104, .022), (118, 95, .034), (93, 88, .04), (70, 79, .034)]:
    HELAI.append(sapu(az, th, .058, .016, k, .05 if az > 0 else -.05))
for az, th, k in [(-82, 54, .03), (-128, 62, .026), (178, 62, .02), (126, 60, .026), (76, 52, .03)]:
    HELAI.append(sapu(az, th, .05, .026, k, .05 if az > 0 else -.06))
# jambul di pusaran: satu besar melengkung, satu kecil di sebelahnya, satu rebah ke samping
HELAI += [jambul((.05, .03, 1.285), (.045, .03, 1.375), (-.03, .015, 1.392), .032), jambul((.062, .045, 1.28), (.085, .045, 1.342), (.15, .04, 1.342), .024),
          jambul((.02, .05, 1.285), (-.03, .05, 1.345), (-.115, .03, 1.335), .03)]


def rapat(g, t, sisa=.28):
    """Ujung helai turun sampai menempel ke kulit kepala. `t` 0 = pangkal, 1 = ujung; `sisa` = bagian jaraknya yang tertinggal di ujung."""
    w = smoothstep(.35, .95, t) * (1 - sisa)
    arah = g - V(0, .03, 1.03)
    arah = arah / np.linalg.norm(arah, axis=-1, keepdims=True)
    awal = tengkorak(g)
    mau = np.where(awal > 0, awal * (1 - w) + .0075 * w, awal)
    for _ in range(4):
        g = g - arah * (tengkorak(g) - mau)[..., None]
    return g


# Rambut pahat: satu massa yang tumbuh dari kulit kepala. Di garis rambut tebalnya nol dan warnanya memudar ke warna kulit (lukisGaris di wardrobe.ts), jadi tidak ada tepi yang menempel.
_A = np.cross(PUSARAN, V(0, 1, 0))
_A /= np.linalg.norm(_A)
_B = np.cross(PUSARAN, _A)


def _kulit(p):
    """Titik di kulit kepala tepat di bawah p."""
    for _ in range(2):
        k = p - V(0, .03, 1.03)
        p = p - k / np.maximum(np.linalg.norm(k, axis=-1, keepdims=True), 1e-6) * tengkorak(p)[..., None]
    return p


def _gumpal(s, n, benih):
    """Gumpalan ke-k di sekeliling pusaran: punggung bulat, alur sempit, dan acak tetap tiap gumpal."""
    k = np.floor(s * n).astype(int) % n
    f = s * n - np.floor(s * n)
    return 1 - np.abs(2 * f - 1) ** 2.2, np.random.default_rng(benih).uniform(-1, 1, n)[k]


def pahat(lubang, n=17, depan=.02, samping=.008, tebal=.034, lapis=((.07, .06, .012), (.15, .07, .011)), alur=.01, putar=.35):
    """`lubang(q)` = jarak dari garis rambut, positif di dalam rambut. Hasil: bentuk dan jarak ke garis rambut yang sudah berujung helai.
    `depan`, `samping` = panjang ujung helai; `lapis` = (mulai, panjang ujung, tinggi) tiap undakan di atasnya."""
    def ukur(p):
        q = _kulit(p)
        m = (q - PUSAT) / JARI
        m /= np.maximum(np.linalg.norm(m, axis=-1, keepdims=True), 1e-6)
        jauh = np.arccos(np.clip(m @ PUSARAN, -1, 1))
        s = (np.arctan2(m @ _B, m @ _A) + putar * jauh) / (2 * np.pi)
        muka = smoothstep(.1, -.1, q[..., Y])
        g, a = _gumpal(s, n, 3)
        j = lubang(q) + (samping + (depan - samping) * muka) * (g - .6 + .35 * a)
        return q, s, jauh, j, g

    def bentuk(p):
        q, s, jauh, j, g = ukur(p)
        t = .0035 * smoothstep(0, .016, j) + (tebal - .0035) * (.55 * smoothstep(.006, .05, j) + .45 * smoothstep(.04, .2, j)) + np.minimum(j, 0) * .35
        h, _ = _gumpal(s + .5 / n, n, 5)
        pusat = smoothstep(.12, .5, jauh)
        t = t + alur * (g - .7) * smoothstep(.008, .05, j) * pusat
        for i, (mulai, ujung, tinggi) in enumerate(lapis):
            c, a = (h, _gumpal(s + .5 / n, n, 11)[1]) if i % 2 == 0 else (g, _gumpal(s, n, 13)[1])
            t = t + tinggi * (smoothstep(0, .014, j - mulai + ujung * (c - .6 + .4 * a)) * pusat + 1 - pusat)
        return (tengkorak(p) - t) * .75
    return bentuk, lambda p: ukur(p)[3]


def mesh_rambut(nama, bentuk, garis, segitiga, lo=(-.28, -.27, .8), hi=(.28, .35, 1.36), res=.0055, simpan=None):
    """Mesh rambut tanpa bagian yang terkubur di kepala. UV: u = keliling (0 depan, 1 belakang), v = jarak dari garis rambut (0,6 = 5 cm). Alfa warnanya dipasang lewat pudar()."""
    ob = mesh(nama, bentuk, lo, hi, res, 10 ** 9)
    b = bmesh.new()
    b.from_mesh(ob.data)
    c = np.array([f.calc_center_median() for f in b.faces], np.float32)
    buang = (garis(c) < -.008) & (tengkorak(c) < .004)
    b.faces.ensure_lookup_table()
    bmesh.ops.delete(b, geom=[b.faces[i] for i in np.nonzero(buang)[0]], context='FACES')
    b.to_mesh(ob.data)
    b.free()
    tri = sum(len(f.vertices) - 2 for f in ob.data.polygons)
    if tri > segitiga:
        m = ob.modifiers.new('hemat', 'DECIMATE')
        m.ratio = segitiga / tri
        ob.data = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        ob.modifiers.clear()
    p = titik(ob)
    n = _gradien(bentuk, p, res * .6)
    ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons))
    ob.data.normals_split_custom_set_from_vertices(n.tolist())
    j = garis(p)
    u, w = np.abs(np.arctan2(p[:, 0], -(p[:, 1] - .04))) / np.pi, np.where(j < .05, j / .05 * .6, .6 + (j - .05) / .25 * .4)
    vi = np.empty(len(ob.data.loops), np.int32)
    ob.data.loops.foreach_get('vertex_index', vi)
    ob.data.uv_layers.new(name='UVMap').data.foreach_set('uv', np.clip(np.stack([u, w], -1), 0, 1).astype(np.float32)[vi].ravel())
    print(f'BENTUK {nama}: {sum(len(f.vertices) - 2 for f in ob.data.polygons)} segitiga tampak')
    return ob


def pudar(ob, garis):
    """Alfa warna titik: 0 = kulit, 1 = rambut. Dipakai untuk rona hangat kulitnya."""
    a = ob.data.color_attributes['Color']
    c = np.empty(len(a.data) * 4, np.float32)
    a.data.foreach_get('color', c)
    c[3::4] = smoothstep(0, .02, garis(titik(ob)))
    a.data.foreach_set('color', c)


garis_muka = lambda q: elips(q, (0, -0.215, 0.93), (0.29, 0.232, 0.232))
garis_kuping = lambda q: elips(cermin(q), (0.24, 0.07, 0.945), (0.09, 0.062, 0.075))
# tengkuk: naik di belakang telinga; cambang berhenti di tengah telinga
garis_tengkuk = lambda q: np.minimum(q[..., Z] - .9 - .075 * smoothstep(.1, .185, np.abs(q[..., X])), q[..., Z] - .985 + .2 * smoothstep(.03, .07, q[..., Y]))
batok, garis_batok = pahat(lambda q: np.minimum.reduce([garis_muka(q) + .012, garis_kuping(q), garis_tengkuk(q)]), n=19, depan=.05, samping=.016)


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


def kaus(p, rongga_lengan=True):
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
    if not rongga_lengan:
        return d
    dalam = np.maximum(kerucut(q, V(*BAHU) + ARAH * 0.05, V(*BAHU) + ARAH * 0.2, 0.05, 0.059), 0.085 - s)
    return potong(d, dalam, 0.004)


def bagi(utuh, utuh_badan, badan, lengan, ketiak):
    """`utuh_badan` = baju tanpa rongga lengan. Belah baju di lipatan ketiak jadi kain badan dan lengan. Saat berdiri permukaan luarnya tetap `utuh`; bagian yang tersembunyi
    diteruskan ke dalam sebagai badan yang tertutup dan pangkal lengan yang bulat di sendinya, jadi tidak ada lubang ke arah mana pun lengannya diputar."""
    def sisi_kain(k):
        def f(p):
            a, b = badan(p), lengan(p)
            a, b = (a, b) if k > 0 else (b, a)
            m = a - b  # negatif = sisi yang terlihat
            tepi = 0.0015 + 0.006 * smoothstep(*ketiak, p[..., Z]) if k > 0 else 0.0075  # sisi badan di bawah ketiak tidak ikut menggembung ke arah lengan
            return np.maximum((utuh_badan if k > 0 else utuh)(p), a - np.where(m < 0, tepi + 0.03 * smoothstep(0.012, 0.045, -m), tepi - (tepi + 0.002) * smoothstep(0, 0.016, m)))
        return f
    return sisi_kain(1), sisi_kain(-1)


def tersembunyi(p, bagian, badan, lengan):
    """Terang paling rendah untuk kain di balik lipatan ketiak, yang baru terlihat saat tangan diangkat."""
    m = np.where(bagian == 1, lengan(p) - badan(p), badan(p) - lengan(p))
    return 0.8 * smoothstep(0.004, 0.016, m)


badan_bahu = lambda p: gabung(badan_kaus(p), kerucut(cermin(p), (0.085, 0.004, 0.73), BAHU, 0.052, 0.049), 0.028)
lengan_bulat = lambda p: iris(kerucut(cermin(p), BAHU, V(*BAHU) + ARAH * 0.165, 0.057, 0.071), (cermin(p) - V(*BAHU)) @ ARAH - 0.128, 0.006)
kaus_badan, kaus_lengan = bagi(kaus, lambda p: kaus(p, False), badan_bahu, lengan_bulat, (.62, .69))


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
    d = potong(d, np.maximum(kaki(-0.012), z - 0.297), 0.004)  # cukup dalam supaya kulit paha tidak terlihat beradu dengan kain waktu jongkok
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


def telapak_dasar(q):
    """Telapak kiri tanpa jari. Menghadap badan; tepi bawahnya agak persegi supaya keempat jari berpangkal di sana."""
    d = gabung(elips(q, (0.254, -0.018, 0.408), (0.027, 0.039, 0.044)), balok(q, (0.256, -0.016, 0.39), (0.02, 0.037, 0.02), 0.0165), 0.012)
    d = gabung(d, kerucut(q, (0.246, -0.04, 0.428), (0.24, -0.05, 0.416), 0.015, 0.0135), 0.01)
    for _, pts, r, _ in JARI2[1:]:  # buku jari: bagian dari telapak, supaya jari keluar dari kulit yang mulus
        d = gabung(d, kerucut(q, pts[0], V(*pts[0]) + V(-0.003, 0, 0.02), r + 0.0014, r + 0.003), 0.007)
    return d


# Tiga tulang per tangan. Pangkal tiap jari bulat dan berpusat di porosnya, jadi tidak ada celah saat menekuk.
POROS_JARI = dict(jempol=(0.241, -0.046, 0.428), telunjuk=(0.26, -0.0445, 0.369), jari=(0.26, -0.004, 0.369))
JARI2 = [  # tulang, titik garis tengah, jari-jari pangkal dan ujung
    ('jempol', [(0.241, -0.046, 0.428), (0.227, -0.064, 0.405), (0.217, -0.067, 0.381)], 0.0142, 0.0118),
    ('telunjuk', [(0.26, -0.0445, 0.369), (0.2605, -0.0475, 0.342), (0.245, -0.049, 0.325)], 0.0116, 0.0102),
    ('jari', [(0.26, -0.0235, 0.369), (0.2615, -0.0245, 0.339), (0.2445, -0.0255, 0.321)], 0.0118, 0.0104),
    ('jari', [(0.26, -0.0035, 0.369), (0.2605, -0.0025, 0.3405), (0.2445, -0.002, 0.3235)], 0.0116, 0.0101),
    ('jari', [(0.259, 0.0145, 0.3695), (0.2585, 0.0175, 0.344), (0.2435, 0.0195, 0.329)], 0.0106, 0.0092),
]


LEMAS = 0.6  # empat jari sedikit menekuk saat santai (radian); sudut di src/actors/tangan.ts dihitung dari sini


def lemaskan(tulang, pts):
    if tulang == 'jempol':
        return pts
    p, o = np.array(pts, np.float32), V(*POROS_JARI[tulang])
    q, s, c = p - o, np.sin(LEMAS), np.cos(LEMAS)
    return (np.stack([q[:, 0] * c + q[:, 2] * s, q[:, 1], q[:, 2] * c - q[:, 0] * s], -1) + o).tolist()


def jari_tangan(keliling, ruas, ke=lambda p: p, besar=1.0):
    """Kesepuluh jari sebagai kapsul terpisah: titik, muka, normal, dan nama tulangnya. `ke` memindahkan titik ke tangan dewasa."""
    P, N, F, B = [], [], [], []
    for tulang, pts, r0, r1 in JARI2:
        c = np.array(lengkung(lemaskan(tulang, pts), 24))
        jarak = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
        s = jarak / jarak[-1]
        di = lambda t: np.array([np.interp(t, s, c[:, i]) for i in range(3)])
        cincin = [(0, -0.92, 0.39), (0, -0.45, 0.89)] + [(t, 0, 1) for t in np.linspace(0, 1, ruas)] + [(1, 0.5, 0.87), (1, 0.88, 0.48)]
        titik_, normal_ = [], []
        for t, maju, lebar in cincin:
            arah = di(min(t + 0.04, 1)) - di(max(t - 0.04, 0))
            arah /= np.linalg.norm(arah)
            u = np.cross(arah, (0, 1, 0))
            u /= np.linalg.norm(u)
            v, r = np.cross(arah, u), r0 + (r1 - r0) * t
            for a in np.arange(keliling) / keliling * 2 * np.pi:
                n = (u * np.cos(a) + v * np.sin(a)) * lebar + arah * maju
                titik_.append(di(t) + n * r)
                normal_.append(n)
        for t, m in ((0, -1), (1, 1)):
            arah = di(min(t + 0.04, 1)) - di(max(t - 0.04, 0))
            arah = arah / np.linalg.norm(arah) * m
            titik_.append(di(t) + arah * (r0, r1)[t])
            normal_.append(arah)
        p, n = np.array(titik_, np.float32), np.array(normal_, np.float32)
        # di dekat telapak, permukaan dan arah cahayanya dibaurkan supaya sambungannya halus
        batang = lambda q: np.min([kerucut(q, c[i], c[i + 6], r0 + (r1 - r0) * s[i], r0 + (r1 - r0) * s[i + 6]) for i in range(0, len(c) - 6, 6)], 0)
        baur = lambda q: gabung(telapak_dasar(q), batang(q), 0.012)
        luar = telapak_dasar(p) > 0.001
        g = np.stack([baur(p + V(*(1e-3 * (i == k) for k in range(3)))) - baur(p - V(*(1e-3 * (i == k) for k in range(3)))) for i in range(3)], -1)
        g /= np.linalg.norm(g, axis=1, keepdims=True)
        p = p - (g * baur(p)[:, None]) * luar[:, None]
        n = np.where(luar[:, None], g, n)
        f = [[i * keliling + k, i * keliling + (k + 1) % keliling, (i + 1) * keliling + (k + 1) % keliling, (i + 1) * keliling + k] for i in range(len(cincin) - 1) for k in range(keliling)]
        a, b = len(p) - 2, len(p) - 1
        f += [[a, (k + 1) % keliling, k] for k in range(keliling)] + [[b, (len(cincin) - 1) * keliling + k, (len(cincin) - 1) * keliling + (k + 1) % keliling] for k in range(keliling)]
        q = f[keliling * 3]
        if np.cross(p[q[1]] - p[q[0]], p[q[2]] - p[q[0]]) @ n[q[0]] < 0:
            f = [t[::-1] for t in f]
        p = ke(p)
        for sisi_, k in (('L', 1), ('R', -1)):
            mulai = sum(map(len, P))
            P.append(p * V(k, 1, 1))
            N.append(n * V(k, 1, 1))
            F += [[mulai + i for i in (t if k > 0 else t[::-1])] for t in f]
            B += [tulang + sisi_] * len(p)
    return np.concatenate(P), F, np.concatenate(N), np.array(B)


def kulit(p):
    q = cermin(p)
    d = gabung(kerucut(q, V(*BAHU) + ARAH * 0.05, SIKU, 0.043, 0.041), kerucut(q, SIKU, TANGAN, 0.041, 0.031), 0.012)
    d = gabung(gabung(d, telapak_dasar(q), 0.014), np.full_like(d, 9), 0)
    # kaki
    betis = gabung(kerucut(q, (0.1, 0, 0.34), (0.104, 0.006, 0.19), 0.055, 0.05), kerucut(q, (0.104, 0.006, 0.19), KAKI, 0.05, 0.039), 0.02)
    telapak = telapak_kaki(putar_z(q, KAKI, PUTAR_KAKI))
    return gabung(d, gabung(betis, telapak, 0.03), 0.0)


# ---------- sandal ----------
def sandal(p):
    """Bentuk sederhana, dipakai warga. Milik Farel dirakit di sandal_rinci()."""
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


def sandal_rinci():
    """Sepasang sandal jepit: lapisan bawah, alas krem, tali V, dan jepitannya. Hasil: bagian-bagian dari rinci.py, hijau pada warnanya = krem."""
    from bentuk import _gradien
    from rinci import kisi, pipa, pita, satuan, sinar
    jepit = (0.1005, -0.079)
    a = np.linspace(0, 2 * np.pi, 41)[:-1]
    e = lambda t: np.sign(t) * np.abs(t) ** .8
    y = -.032 + .1 * e(np.sin(a))
    w = np.interp(y, [-.132, -.11, -.09, -.07, -.05, -.025, 0, .03, .068], [.049, .0535, .0565, .057, .055, .0505, .0475, .0445, .039])
    x = .114 + np.interp(y, [-.13, -.06, 0, .06], [.001, .006, .002, -.001]) + w * e(np.cos(a))
    tepi = np.stack([x, y], -1)
    for _ in range(2):  # sudut pangkatnya diratakan
        tepi = (np.roll(tepi, 1, 0) + 2 * tepi + np.roll(tepi, -1, 0)) / 4
    pusat = V(.114, -.034)
    lapis = lambda rings: np.array([[(*(pusat + (q - pusat) * (1 - m / np.linalg.norm(q - pusat))), z) for q in tepi] for z, m in rings])
    bawah = kisi(lapis([(.002, .004), (.0026, .0014), (.0045, .0002), (.0095, 0), (.0112, .0006), (.0118, .002)]), V(1, 0, 0), tutup=True, ujung=True)
    atas = kisi(lapis([(.0114, .0022), (.0122, .0014), (.0138, .001), (.021, .001), (.0242, .0017), (.0258, .0036), (.0262, .0062), (.0262, .014), (.0262, .024), (.0262, .034)]), V(1, 1, 0), tutup=True, ujung=True)
    out = [bawah, atas]
    kaki = lambda p: gabung(telapak_kaki(p), elips(p, (0.106, -0.07, 0.04), (0.03, 0.03, 0.012)), 0.012)
    for lewat, samping, ujung in [((0.084, -0.056), (0.0685, -0.03), (0.0705, -0.008, 0.0155)), ((0.133, -0.062), (0.1535, -0.034), (0.1565, -0.008, 0.0155))]:
        q = np.array(lengkung([(*jepit, .1), (*lewat, .1), (*samping, .1)], 6), np.float32)
        p = sinar(kaki, q, [(0, 0, -1)] * len(q))
        n = satuan(_gradien(kaki, p, .004) + V(0, 0, .35))
        p = p + n * .0036
        # dari punggung kaki turun lurus ke tepi alas, lalu seluruh talinya diratakan
        m = len(p) - 5
        t = np.linspace(0, 1, 6)[1:, None]
        pts = np.concatenate([p[:m], p[m - 1] * (1 - t) + V(*ujung) * t])
        for _ in range(6):
            pts[1:-1] = (pts[:-2] + 2 * pts[1:-1] + pts[2:]) / 4
            luar = np.maximum(.0026 - kaki(pts), 0)[:, None] * satuan(_gradien(kaki, pts, .004))
            pts[1:-1] += luar[1:-1]
        d = satuan(np.gradient(pts, axis=0))
        acu = satuan(pts - V(.114, -.03, .02))
        out.append(pita(pts, acu - (acu * d).sum(-1, keepdims=True) * d, np.linspace(.0062, .0108, len(pts)), np.linspace(.0034, .0027, len(pts)), V(1, 0, 0)))
        puncak = pts[0]
    out.append(pipa([puncak + V(0, 0, .0022), puncak, (puncak + V(.1005, -.081, .024)) / 2, V(.1005, -.081, .023)], np.array([.0035, .0062, .0048, .0042]), 10, V(1, 0, 0)))
    # kembali ke letak kakinya, lalu dicerminkan untuk kaki kanan
    hasil = []
    for T, F, U, C, N in out:
        P, M = putar_z(np.float32(T), KAKI, -PUTAR_KAKI), putar_z(np.float32(N), (0, 0, 0), -PUTAR_KAKI)
        hasil += [(P, F, U, C, M), (P * V(-1, 1, 1), [q[::-1] for q in F], U, C, M * V(-1, 1, 1))]
    return hasil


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
    return d


def tali_tas():
    """Dua tali empuk yang mengikuti permukaan kaus, tepinya halus. Hasil: bagian-bagian dari rinci.py."""
    from rinci import pita as pita_empuk
    jalan = lengkung([(.07, .125, .735), (.083, .07, .775), (.086, 0, .79), (.094, -.07, .755), (.107, -.105, .69), (.128, -.09, .61), (.15, -.03, .545), (.15, .05, .505), (.12, .12, .48)], 6)
    kain = lambda p: gabung(badan_kaus(p), lengan_kaus(p) + 0.01, 0.045)

    def lereng(p, h=.004):
        g = np.stack([kain(p + V(*(h * np.eye(3)[i]))) - kain(p - V(*(h * np.eye(3)[i]))) for i in range(3)], -1)
        return g / np.linalg.norm(g, axis=-1, keepdims=True)

    q = np.array(jalan, np.float32)
    for _ in range(40):  # tempelkan ke kain, lalu ratakan jalannya
        q = q - lereng(q) * (kain(q) - .0105)[:, None] * .6
        q[1:-1] = q[1:-1] * .6 + (q[:-2] + q[2:]) * .2
    q = q - lereng(q) * (kain(q) - .0105)[:, None]
    n = lereng(q)
    for _ in range(6):
        n[1:-1] = n[1:-1] * .5 + (n[:-2] + n[2:]) * .25
    biru, out = V(1, 0, 0), []
    for s in (1, -1):
        out.append(pita_empuk(q * V(s, 1, 1), n * V(s, 1, 1), .0185, .0062, biru, 12))
    return out


def hiasan_tas():
    """Ritsleting, gagangnya, dan label kulit di kantong. Hasil: bagian-bagian dari rinci.py."""
    from rinci import pipa, pita, sinar
    ke = lambda q, naik: sinar(tas, [(x, .32, z) for x, z in q], [(0, -1, 0)] * len(q)) + V(0, naik, 0)
    a = np.linspace(-.5 * np.pi - .2, .5 * np.pi + .2, 40)
    lengkungan = [(-.0995, .612), (-.0995, .63)] + [(.1 * np.sin(t), .64 + .1 * np.cos(t)) for t in a if .1 * np.cos(t) > -.004] + [(.0995, .63), (.0995, .612)]
    krem, abu = V(.9, .92, 0), V(.85, .95, 0)
    z1 = ke(lengkungan, .0018)
    saku = ke([(x, .5535) for x in np.linspace(-.084, .084, 15)], .0016)
    label = ke([(x, .512) for x in np.linspace(-.021, .021, 7)], .0008)
    g1, g2 = z1[6], saku[12]
    return [pipa(z1, .0021, 6, krem), pipa(saku, .0019, 6, krem), pita(label, [(0, 1, 0)] * 7, .0135, .0018, V(1.0, .97, 0)),
            pita([g1 + V(0, .003, 0), g1 + V(0, .0055, -.008), g1 + V(0, .0055, -.019)], [(0, 1, 0)] * 3, .0042, .0017, abu), pita([g2 + V(0, .003, 0), g2 + V(0, .0055, -.008), g2 + V(0, .0055, -.018)], [(0, 1, 0)] * 3, .004, .0016, abu)]


# ---------- kerangka ----------
SENDI = dict(bahu=(.035, .01, .735), **POROS_JARI, pinggul=(0, 0, .45), dada=(0, 0, .55), leher=(0, .02, .82), lengan=BAHU, siku=SIKU, paha=PAHA, lutut=LUTUT, kaki=KAKI)
INDUK = dict(dada='pinggul', leher='dada', lengan='dada', siku='lengan', paha='pinggul', lutut='paha', kaki='lutut')


def kerangka(nama, sendi, akhiran=''):
    arm = bpy.data.armatures.new(nama)
    ob = bpy.data.objects.new(nama, arm)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')

    def tulang(n, pos, induk):
        b = arm.edit_bones.new(n + akhiran)
        b.head = pos
        b.tail = (pos[0], pos[1], pos[2] + 0.05)
        b.parent = arm.edit_bones[induk + akhiran] if induk else None

    for n in ('pinggul', 'dada', 'leher'):
        tulang(n, sendi[n], INDUK.get(n))
    for s, k in (('L', 1), ('R', -1)):
        for n in ('lengan', 'siku', 'paha', 'lutut', 'kaki'):
            x, y, z = sendi[n]
            tulang(n + s, (x * k, y, z), INDUK[n] + (s if n in ('siku', 'lutut', 'kaki') else ''))
    for s, k in (('L', 1), ('R', -1)):  # yang baru selalu di belakang
        for n, induk in (('bahu', 'dada'), ('jempol', 'siku' + s), ('telunjuk', 'siku' + s), ('jari', 'siku' + s)):
            x, y, z = sendi[n]
            tulang(n + s, (x * k, y, z), induk)
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob


def bobot(ob, rangka, peta, akhiran=''):
    for nama, w in peta.items():
        g = ob.vertex_groups.new(name=nama + akhiran)
        w = np.broadcast_to(w, len(ob.data.vertices))
        for i in np.nonzero(w > 0.004)[0]:
            g.add([int(i)], float(w[i]), 'REPLACE')
    ob.parent = rangka
    ob.modifiers.new('rangka', 'ARMATURE').object = rangka


def sisi(p, lebar=0.0):
    k = smoothstep(-lebar, lebar, p[:, 0]) if lebar else (p[:, 0] > 0).astype(float)
    return {'L': k, 'R': 1 - k}


def bobot_kepala(p):
    lh = smoothstep(.79, .84, p[:, 2])
    return {'leher': lh, 'dada': 1 - lh}


def ikut_bahu(p, x, z):
    """Seberapa ikut kain di atas bahu saat bahunya naik."""
    return smoothstep(*x, np.abs(p[:, 0])) * smoothstep(*z, p[:, 2])


def bobot_kain(p, bagian, x=(.07, .12), z=(.6, .7), perut=(.62, .5)):
    """Lengan baju kaku mengikuti lengan; kain badan mengikuti dada, bahu, dan pinggul."""
    lengan, bahu, bawah = bagian == 1, ikut_bahu(p, x, z), smoothstep(*perut, p[:, 2])
    w = {'dada': ~lengan * (1 - bahu) * (1 - bawah), 'pinggul': ~lengan * (1 - bahu) * bawah}
    for s, k in sisi(p).items():
        w['bahu' + s] = ~lengan * bahu * k
        w['lengan' + s] = lengan * k
    return w


def bobot_tas(p):
    """Talinya mengikuti kaus di bawahnya; tasnya sendiri diam di punggung."""
    tali = smoothstep(.115, .06, p[:, 1])
    w = {n: v * tali for n, v in bobot_kain(p, np.zeros(len(p))).items()}
    w['dada'] = w['dada'] + 1 - tali
    return w


def bobot_jari(w, bagian, tulang):
    """Titik jari (bagian 1) kaku di tulangnya masing-masing."""
    w = {n: np.broadcast_to(v, len(bagian)) * (bagian == 0) for n, v in w.items()}
    for n in np.unique(tulang):
        v = np.zeros(len(bagian))
        v[bagian == 1] = tulang == n
        w[n] = v
    return w


def bobot_celana(p):
    turun = smoothstep(.45, .33, p[:, 2])
    w = {'pinggul': 1 - turun}
    for s, k in sisi(p, .012).items():
        w['paha' + s] = turun * k
    return w


def bobot_kulit(p):
    w = {}
    poros = (V(*TANGAN) - V(*BAHU)) / np.linalg.norm(V(*TANGAN) - V(*BAHU))
    bawah_siku = smoothstep(-.035, .035, (cermin(p) - V(*SIKU)) @ poros)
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
    return w
