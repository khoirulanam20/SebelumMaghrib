"""Komponen bangunan dan perabot kampung yang bisa dipakai ulang.

Koordinat mengikuti game: +x kanan, +y atas, +z depan. Diubah ke sumbu Blender saat jadi mesh.
"""
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

V = lambda *a: np.array(a, dtype=float)
unit = lambda v: v / max(np.linalg.norm(v), 1e-9)
acak = np.random.default_rng(5)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def warna(h):
    """'#rrggbb' ke linear, karena warna titik di GLB disimpan linear."""
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


W = lambda c: warna(c) if isinstance(c, str) else np.asarray(c, float) * np.ones(3)


# ---------- tekstur ----------
srgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255


def derau(n, m, skala, seed, pipih=1.0):
    """Derau mulus yang bisa diulang tanpa sambungan, rentang kira-kira -1..1. skala = jumlah gumpalan."""
    r = np.random.default_rng(seed)
    fy, fx = np.fft.fftfreq(n) * n, np.fft.fftfreq(m) * m
    f = np.sqrt((fy[:, None] * pipih) ** 2 + fx[None] ** 2)
    k = np.exp(-((f / skala) ** 2)) * (f > 0)
    a = np.fft.ifft2(np.fft.fft2(r.normal(size=(n, m))) * k).real
    return a / (a.std() * 2 + 1e-9)


def berlapis(n, m, skala, seed, lapis=4):
    return sum(derau(n, m, skala * 2 ** i, seed + i) * .55 ** i for i in range(lapis))


def campur(a, b, t):
    return a + (b - a) * np.asarray(t)[..., None]


def tekstur_kayu(n=512):
    v, u = np.mgrid[0:n, 0:n] / n
    lenggok = derau(n, n, 3, 1) * .02
    serat = sum(np.sin((v + lenggok * k) * 6.2832 * f + s) for f, s, k in [(9, 0, 1), (23, 1.3, 1.4), (47, 4.1, .8)]) / 3
    halus = derau(n, n, 90, 4, .06)
    halus = np.fft.ifft2(np.fft.fft2(np.random.default_rng(9).normal(size=(n, n))) * np.exp(-(np.fft.fftfreq(n) * n / 70)[:, None] ** 2 - (np.fft.fftfreq(n) * n / 4)[None] ** 2)).real
    halus /= halus.std() * 2
    c = np.ones((n, n, 1)) * srgb('#a56d41')
    return c * (1 + serat * .06 + halus * .07 + derau(n, n, 3, 6) * .05)[..., None]


def tekstur_tembok(n=1024, cat_bawah='#94b48a', rusak=0.0):
    """5 x 5 meter. Baris bawah = lantai rumah. cat_bawah None = plester polos. rusak = seberapa luas plester lepas sampai bata."""
    y = (np.arange(n) / n * 5)[:, None] * np.ones((1, n))
    c = np.ones((n, n, 1)) * srgb('#ecdfbf')
    besar, sedang = berlapis(n, n, 4, 20), berlapis(n, n, 14, 30)
    c = campur(c, srgb('#d9c394'), smoothstep(.15, 1.1, besar) * .6)
    c = campur(c, srgb('#f5ecd4'), smoothstep(.2, 1.2, -besar) * .6)
    c = campur(c, srgb('#c9ae7c'), smoothstep(.75, 1.0, sedang) * .3)
    alir = np.fft.ifft2(np.fft.fft2(np.random.default_rng(3).normal(size=(n, n))) * np.exp(-(np.fft.fftfreq(n) * n / 3)[:, None] ** 2 - (np.fft.fftfreq(n) * n / 60)[None] ** 2)).real
    c = campur(c, srgb('#c7b086'), smoothstep(.6, 1.8, alir / alir.std()) * .12)
    tepi = .95 + derau(n, n, 22, 40) * .02 + derau(n, n, 5, 41) * .02
    hijau = smoothstep(.008, -.008, y - tepi)
    if not cat_bawah:
        hijau = hijau * 0
    cat = np.ones((n, n, 1)) * srgb(cat_bawah or '#ffffff') * (1 + besar * .05 + sedang * .04)[..., None]
    c = campur(c, cat, hijau * .96)
    # cat terkelupas dekat lantai dan di beberapa tempat pada batas cat
    kelupas = berlapis(n, n, 7, 51) - smoothstep(0, .55, y) * 1.1 - .28
    k2 = berlapis(n, n, 9, 61) - np.abs(y - .9) * 6 - .55
    k = np.maximum(kelupas, k2)
    c = campur(c, srgb(cat_bawah or '#ffffff') * .8, smoothstep(-.09, 0, k) * hijau * .7)
    c = campur(c, srgb('#c9ab7d') * (1 + sedang[..., None] * .06), smoothstep(-.01, .02, k))
    if rusak:
        nada, dv, du = bata(n, n, 58, 21, 4)
        t = np.ones((n, n, 1)) * srgb('#bb6442') * (nada + derau(n, n, 60, 3) * .06)[..., None]
        t = campur(t, srgb('#c2b194'), smoothstep(.0032, .0016, np.minimum(dv, du)))
        b = berlapis(n, n, 3.2, 77, 3) - 1.0 + rusak
        c = campur(c, srgb('#a08a64'), smoothstep(-.1, -.01, b) * .6)
        c = campur(c, t, smoothstep(-.005, .02, b))
    c *= (1 - .22 * smoothstep(.22, 0, y) + derau(n, n, 200, 70) * .014)[..., None]
    return c


def bata(n, m, baris, kolom, seed):
    v, u = np.mgrid[0:n, 0:m]
    v, u = v / n * baris, u / m * kolom
    b = np.floor(v).astype(int)
    u = u + .5 * (b % 2)
    k = np.floor(u).astype(int) % kolom
    nada = np.random.default_rng(seed).uniform(.82, 1.12, (baris, kolom))[b % baris, k]
    dv, du = np.minimum(v % 1, 1 - v % 1) / baris, np.minimum(u % 1, 1 - u % 1) / kolom
    return nada, dv, du


def tekstur_bata(n=512, m=1024):
    """Tembok rendah 4 x 1,2 meter: plester kusam yang terkelupas sampai batanya terlihat."""
    y = (np.arange(n) / n * 1.2)[:, None] * np.ones((1, m))
    nada, dv, du = bata(n, m, 14, 17, 2)
    t = np.ones((n, m, 1)) * srgb('#b9603f') * (nada + derau(n, m, 60, 3) * .06)[..., None]
    siar = smoothstep(.009, .004, np.minimum(dv * 1.2, du * 4))
    t = campur(t, srgb('#bfae91'), siar)
    c = np.ones((n, m, 1)) * srgb('#e6d8b8')
    noda = berlapis(n, m, 8, 12)
    c = campur(c, srgb('#cbb68c'), smoothstep(0, 1.1, noda) * .7)
    c = campur(c, srgb('#93996a'), smoothstep(.35, 0, y + noda * .08) * .45)
    k = berlapis(n, m, 3.2, 25, 3) - .95 + .3 * smoothstep(.8, 1.15, y) + .2 * smoothstep(.3, 0, y)
    c = campur(c, srgb('#9a8660'), smoothstep(-.12, -.01, k) * .6)
    return campur(c, t, smoothstep(-.005, .02, k))


def tekstur_semen(n=512):
    a, b = berlapis(n, n, 5, 7), berlapis(n, n, 24, 17)
    c = np.ones((n, n, 1)) * srgb('#b3ab9b')
    c = campur(c, srgb('#8d8878'), smoothstep(.1, 1.2, a) * .6)
    c = campur(c, srgb('#c9c2b1'), smoothstep(.2, 1.2, -a) * .6)
    c = campur(c, srgb('#8a9169'), smoothstep(.8, 1.3, b) * .3)
    return c * (1 + derau(n, n, 170, 8) * .045)[..., None]


def tekstur_paving(n=1024):
    """Paving saling mengunci, 2,4 x 2,4 meter."""
    y, x = np.mgrid[0:n, 0:n] / n
    gigi = lambda t: np.clip((np.abs((t % 1) * 2 - 1) * 2 - 1) * 1.8, -1, 1)
    v = y * 20 + gigi(x * 20) * .16
    b = np.floor(v).astype(int)
    u = x * 10 + .5 * (b % 2)
    k = np.floor(u).astype(int) % 10
    r = np.random.default_rng(6)
    nada, hangat = r.uniform(.88, 1.07, (20, 10))[b % 20, k], r.uniform(0, 1, (20, 10))[b % 20, k]
    d = np.minimum(np.minimum(v % 1, 1 - v % 1) * .12, np.minimum(u % 1, 1 - u % 1) * .24)
    c = campur(np.ones((n, n, 1)) * srgb('#a9a59b'), srgb('#b3a692'), hangat * .7)
    c = c * (nada + derau(n, n, 130, 9) * .05 + berlapis(n, n, 6, 19) * .05)[..., None]
    c *= (1 + .09 * smoothstep(.013, .007, d))[..., None]
    lumut = smoothstep(.1, .9, berlapis(n, n, 5, 29))
    siar = campur(np.ones((n, n, 1)) * srgb('#77705f'), srgb('#75804f'), lumut)
    c = campur(c, siar, smoothstep(.0072, .0035, d))
    return campur(c, srgb('#c8ab7a'), smoothstep(.5, 1.3, berlapis(n, n, 3, 39)) * .14)


def tekstur_ubin(n=512):
    """Ubin teras 1,2 x 1,2 meter dengan motif belah ketupat pudar."""
    y, x = np.mgrid[0:n, 0:n] / n * 4
    nada = np.random.default_rng(3).uniform(.95, 1.04, (4, 4))[np.floor(y).astype(int), np.floor(x).astype(int)]
    c = np.ones((n, n, 1)) * srgb('#ddcfae') * nada[..., None]
    a, b = np.abs(x - np.round(x)), np.abs(y - np.round(y))
    genap = (np.round(x) + np.round(y)) % 2
    c = campur(c, campur(np.ones((n, n, 1)) * srgb('#8fb0b4'), srgb('#d9b566'), genap), smoothstep(.2, .18, a + b) * .62)
    c = campur(c, srgb('#948567'), smoothstep(.022, .012, np.minimum(a, b)) * .8)
    return c * (1 + berlapis(n, n, 5, 8) * .06)[..., None]


def tekstur_genteng(n=256):
    return np.ones((n, n, 3)) * (.93 + berlapis(n, n, 9, 5) * .06 + derau(n, n, 60, 2) * .035)[..., None]


def tekstur_seng(n=512):
    """4 x 4 meter: lembaran seng .8 meter, sebagian berkarat."""
    y, x = np.mgrid[0:n, 0:n] / n
    k, b = np.floor(x * 5).astype(int), np.floor(y * 2).astype(int)
    r = np.random.default_rng(12)
    nada, karat = r.uniform(.9, 1.08, (2, 5))[b, k], r.choice([0, 0, .25, .9], (2, 5))[b, k]
    c = np.ones((n, n, 1)) * srgb('#a3adb0') * (nada + berlapis(n, n, 6, 13) * .06)[..., None]
    a = berlapis(n, n, 5, 23) + karat * 1.5
    c = campur(c, srgb('#c08a5e'), smoothstep(.35, 1.0, a) * .8)
    c = campur(c, srgb('#a95f38'), smoothstep(.9, 1.7, a) * .8)
    tepi = np.minimum(np.minimum(x * 5 % 1, 1 - x * 5 % 1) * .8, np.minimum(y * 2 % 1, 1 - y * 2 % 1) * 2)
    return c * (1 - .3 * smoothstep(.025, .008, tepi))[..., None]


def tekstur_anyaman(n=512):
    """Gedek bambu, 1 x 1 meter."""
    y, x = np.mgrid[0:n, 0:n] / n * 24
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    datar = ((i + j) % 4) < 2
    u = np.where(datar, y % 1, x % 1)
    nada = np.random.default_rng(8).uniform(.9, 1.08, (24, 24))[j % 24, i % 24]
    c = np.where(datar[..., None], srgb('#dcb87a'), srgb('#c79f62')) * nada[..., None]
    return c * (1 - .28 * smoothstep(.2, .04, np.minimum(u, 1 - u)))[..., None] * (1 + berlapis(n, n, 4, 3) * .05)[..., None]


TEKSTUR = {'tembok_biru': lambda: tekstur_tembok(768, '#8fb0c2'), 'tembok_merah': lambda: tekstur_tembok(768, '#b9705a'), 'tembok_bata': lambda: tekstur_tembok(768, None, .42), 'plester': lambda: tekstur_tembok(768, None), 'seng': tekstur_seng, 'anyaman': tekstur_anyaman, 'kayu': tekstur_kayu, 'tembok': tekstur_tembok, 'bata': tekstur_bata, 'semen': tekstur_semen, 'paving': tekstur_paving, 'ubin': tekstur_ubin, 'genteng': tekstur_genteng}
_bahan = {}
PAKAI_TEKSTUR = [True]  # file selain kampung.glb hanya menyebut nama bahannya; teksturnya diambil game dari kampung.glb


def bahan(nama):
    if nama in _bahan:
        return _bahan[nama]
    m = _bahan[nama] = bpy.data.materials.new(nama)
    m.use_backface_culling = nama != 'daun'
    if nama in TEKSTUR and PAKAI_TEKSTUR[0]:
        a = np.clip(TEKSTUR[nama](), 0, 1)
        h, w = a.shape[:2]
        img = bpy.data.images.new(nama, w, h)
        img.pixels.foreach_set(np.concatenate([a, np.ones((h, w, 1))], -1).astype(np.float32).ravel())
        img.pack()
        m.use_nodes = True
        t = m.node_tree.nodes.new('ShaderNodeTexImage')
        t.image = img
        m.node_tree.links.new(t.outputs[0], next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    return m


# ---------- perakit ----------
def putar(sumbu, sudut):
    a = unit(np.asarray(sumbu, float))
    k = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(sudut) * k + (1 - np.cos(sudut)) * k @ k


# warna rata-rata tekstur, untuk versi jauh
RATA = {'kayu': '#a66d42', 'genteng': '#ededed', 'semen': '#b1aa9a', 'ubin': '#d7c9a9', 'seng': '#a5a09c', 'anyaman': '#c3a068', 'plester': '#e8dab9'}


class Rakit:
    """Mengumpulkan bentuk jadi satu objek. `pada` menggeser dan memutar semua yang ditambahkan di dalamnya."""

    def __init__(self, ringan=False, jauh=False):
        """ringan = balok tanpa rusuk tumpul. jauh = versi untuk dilihat dari jauh: bagian kecil dilewati, hampir semua bahan jadi warna polos."""
        self.ringan, self.jauh = ringan or jauh, jauh
        self.P, self.N, self.T, self.C, self.F, self.B, self.A = [], [], [], [], [], [], []
        self.n, self.R, self.O = 0, np.eye(3), np.zeros(3)
        self.tetap = {'seng'}  # bahan yang dari jauh pun tetap bertekstur: tanpa itu karat dan nodanya lenyap saat modelnya berganti
        self.bisu = False  # acaknya tetap jalan, bentuknya tidak dicatat

    def pada(self, pos, fn, ry=0.0, rot=None):
        R, O = self.R, self.O
        self.O = O + R @ np.asarray(pos, float)
        self.R = R @ (putar((0, 1, 0), ry) if rot is None else rot)
        fn()
        self.R, self.O = R, O

    def ganti_jauh(self, lengkap, ringkas):
        """Versi jauh memakai bentuk `ringkas`. Yang lengkap tetap dijalankan tanpa dicatat, supaya angka acak untuk bentuk sesudahnya tidak bergeser."""
        self.bisu = True
        lengkap()
        self.bisu, simpan = False, acak.bit_generator.state
        ringkas()
        acak.bit_generator.state = simpan

    def muka(self, P, F, N, T, C, mat, ao=True):
        if self.bisu:
            return
        if self.jauh:
            if mat == 'daun':
                return
            if mat in RATA and mat not in self.tetap:
                C, mat = np.asarray(C, float) * warna(RATA[mat]), 'polos'
        P, N = np.asarray(P, float), np.asarray(N, float)
        self.P.append(P @ self.R.T + self.O)
        self.N.append(N @ self.R.T)
        self.T.append(np.asarray(T, float))
        self.C.append(np.broadcast_to(C, (len(P), 3)))
        self.A.append(np.full(len(P), ao))
        self.F += [tuple(i + self.n for i in f) for f in F]
        self.B += [mat] * len(F)
        self.n += len(P)

    # balok dengan rusuk tumpul: normal tiap titik mengikuti sisi utamanya, jadi rusuknya terlihat halus
    def kotak(self, c, s, mat='kayu', w=1.0, tumpul=.012, rot=None, skala=None):
        c, h = np.asarray(c, float), np.asarray(s, float) / 2
        if self.jauh and (np.sort(h)[1] < .036 or h.max() < .16):
            return
        tumpul = 0 if self.ringan else tumpul
        t = min(tumpul, h.min() * .6)
        P, N, T, F, idx = [], [], [], [], {}
        ulang = skala or {'kayu': 1.1, 'semen': 2.0, 'bata': 4.0}.get(mat, 1.0)
        geser = acak.uniform(0, 1, 2)
        pjg = int(np.argmax(h))
        for a in range(3):
            b, d = (a + 1) % 3, (a + 2) % 3
            if (d == pjg and b != pjg) or (a == pjg and d == 1):
                pass
            for sg in (-1, 1):
                q = []
                for sb, sd in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    p = np.zeros(3)
                    p[a], p[b], p[d] = sg * h[a], sb * (h[b] - t), sd * (h[d] - t)
                    n = np.zeros(3)
                    n[a] = sg
                    idx[a, tuple(int(x) for x in np.sign([p[0], p[1], p[2]]))] = len(P)
                    q.append(len(P))
                    P.append(p)
                    N.append(n)
                    u, v = (p[b], p[d]) if b == pjg or (a == pjg) else (p[d], p[b])
                    T.append((u / ulang + geser[0], v / (ulang * (.55 if mat == 'kayu' else 1)) + geser[1]))
                F.append(q if sg > 0 else q[::-1])
        tanda = [(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)] if t else []
        for a in range(3 if t else 0):
            b, d = (a + 1) % 3, (a + 2) % 3
            for sb in (-1, 1):
                for sd in (-1, 1):
                    k0, k1 = [0] * 3, [0] * 3
                    k0[a], k1[a] = -1, 1
                    k0[b] = k1[b] = sb
                    k0[d] = k1[d] = sd
                    k0, k1 = tuple(k0), tuple(k1)
                    q = [idx[b, k0], idx[b, k1], idx[d, k1], idx[d, k0]]
                    F.append(q)
        for k in tanda:
            F.append([idx[0, k], idx[1, k], idx[2, k]])
        P, N = np.array(P), np.array(N)
        for i, f in enumerate(F):
            m = np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]])
            if m @ P[list(f)].mean(0) < 0:
                F[i] = f[::-1]
        if rot is not None:
            P, N = P @ rot.T, N @ rot.T
        self.muka(P + c, F, N, T, W(w), mat)

    def tipis(self, c, s, w=1.0, mat='kayu', muka=2):
        """Bilah untuk versi jauh. muka 1 = hanya sisi depannya (+z), 2 = depan dan belakang, 3 = prisma segitiga tegak, untuk jeruji yang dilihat dari semua sisi."""
        (x, y, z), (a, b, d) = c, (q / 2 for q in s)
        if muka == 3:
            k = [(x + a * 1.25 * np.sin(t), z + d * 1.25 * np.cos(t)) for t in (0, 2.0944, 4.1888)]
            for i in range(3):
                (x0, z0), (x1, z1) = k[i], k[(i + 1) % 3]
                n = unit(V((x0 + x1) / 2 - x, 0, (z0 + z1) / 2 - z))
                self.muka([(x0, y - b, z0), (x1, y - b, z1), (x1, y + b, z1), (x0, y + b, z0)], [(0, 1, 2, 3)], [n] * 4, np.zeros((4, 2)), W(w), mat)
            return
        for t in ((1, -1) if muka == 2 else (1,)):
            self.muka([(x - t * a, y - b, z + t * d), (x + t * a, y - b, z + t * d), (x + t * a, y + b, z + t * d), (x - t * a, y + b, z + t * d)], [(0, 1, 2, 3)], [(0, 0, t)] * 4, np.zeros((4, 2)), W(w), mat)

    def helai(self, p, arah, panjang, lebar, w):
        """Satu daun untuk versi jauh: layang-layang dua sisi."""
        p, arah = np.asarray(p, float), unit(np.asarray(arah, float))
        sisi = unit(np.cross((0, 1, 0), arah + V(1e-4, 0, 0)))
        q = [p, p + arah * panjang * .45 + sisi * lebar, p + arah * panjang, p + arah * panjang * .45 - sisi * lebar]
        n = unit(np.cross(arah, sisi))
        n = unit((n if n[1] >= 0 else -n) + V(0, .4, 0))
        hadap = np.cross(q[1] - q[0], q[2] - q[0]) @ n > 0
        for t in (1, -1):
            self.muka(q, [(0, 1, 2, 3) if hadap == (t > 0) else (3, 2, 1, 0)], [n * t] * 4, np.zeros((4, 2)), W(w), 'polos', False)

    def balok(self, a, b, tebal, lebar, mat='kayu', w=1.0, atas=(0, 1, 0), tumpul=.012):
        """Balok dari titik a ke b. tebal searah `atas`, lebar tegak lurusnya."""
        a, b = np.asarray(a, float), np.asarray(b, float)
        x = unit(b - a)
        z = unit(np.cross(x, atas))
        self.kotak((a + b) / 2, (np.linalg.norm(b - a), tebal, lebar), mat, w, tumpul, np.stack([x, np.cross(z, x), z], 1))

    def putaran(self, a, b, profil, n=10, mat='polos', w=1.0, ujung=True, uv=1.0, dalam=False, paksa=False):
        """Benda putar sepanjang a ke b. profil: (jarak 0..1, jari-jari[, warna]). dalam = yang terlihat sisi dalamnya. paksa = tetap dibuat walau kecil dan dari jauh."""
        if self.jauh and not paksa:
            if max(p[1] for p in profil) < .3:
                return
            n, ujung = 8, False
        a, b = np.asarray(a, float), np.asarray(b, float)
        L = np.linalg.norm(b - a)
        x = unit(b - a)
        y = unit(np.cross(x, (0, 0, 1) if abs(x[2]) < .9 else (1, 0, 0)))
        z = np.cross(x, y)
        t = np.arange(n + 1) / n * 2 * np.pi
        cs = np.cos(t)[:, None] * y + np.sin(t)[:, None] * z
        P, N, T, C, F = [], [], [], [], []
        s, r = np.array([p[0] for p in profil]) * L, np.array([p[1] for p in profil])
        for i in range(len(profil)):
            lo, hi = max(i - 1, 0), min(i + 1, len(profil) - 1)
            ds, dr = s[hi] - s[lo], r[hi] - r[lo]
            for k in range(n + 1):
                P.append(a + x * s[i] + cs[k] * r[i])
                N.append(unit(cs[k] * max(ds, 1e-6) - x * dr))
                T.append((s[i] / uv, k / n * max(1, round(r.max() * 6.28 / uv * 2)) / 2))
                C.append(W(profil[i][2]) if len(profil[i]) > 2 else W(w))
        for i in range(len(profil) - 1):
            for k in range(n):
                q = i * (n + 1) + k
                F.append((q, q + 1, q + n + 2, q + n + 1)[::1])
        if dalam:
            F, N = [f[::-1] for f in F], [-q for q in N]
        self.muka(P, F, N, T, np.array(C), mat)
        if ujung:
            for i, arah in ((0, -1), (len(profil) - 1, 1)):
                if r[i] < .004:
                    continue
                q = [a + x * s[i] + cs[k] * r[i] for k in range(n)]
                T = [(cs[k] @ y * r[i], cs[k] @ z * r[i]) for k in range(n)]
                f = tuple(range(n))
                self.muka(q, [f if arah > 0 else f[::-1]], [x * arah] * n, T, W(profil[i][2]) if len(profil[i]) > 2 else W(w), mat)

    def silinder(self, a, b, r0, r1=None, n=10, mat='polos', w=1.0, uv=1.0):
        self.putaran(a, b, [(0, r0), (1, r0 if r1 is None else r1)], n, mat, w, True, uv)

    def pipa(self, titik, r, n=6, mat='polos', w=1.0, ao=True):
        if self.jauh:
            return
        p = np.asarray(titik, float)
        d = np.gradient(p, axis=0)
        P, N, F = [], [], []
        y = unit(np.cross(unit(d[0]), (0, 1, 0) if abs(unit(d[0])[1]) < .9 else (1, 0, 0)))
        for i in range(len(p)):
            x = unit(d[i])
            y = unit(y - x * (x @ y))
            z = np.cross(x, y)
            for k in range(n):
                c = np.cos(k / n * 6.28318) * y + np.sin(k / n * 6.28318) * z
                P.append(p[i] + c * r)
                N.append(c)
        for i in range(len(p) - 1):
            for k in range(n):
                k2 = (k + 1) % n
                F.append((i * n + k, i * n + k2, (i + 1) * n + k2, (i + 1) * n + k))
        self.muka(P, F, N, np.zeros((len(P), 2)), W(w), mat, ao)

    def bambu(self, a, b, r, w='#cfa55c', n=7, jarak=.34):
        L = np.linalg.norm(np.asarray(b, float) - np.asarray(a, float))
        ruas = max(1, round(L / jarak))
        dasar = W(w) * acak.uniform(.88, 1.1)
        pr = [(0, r, dasar)]
        for i in range(1, ruas):
            t = i / ruas + acak.uniform(-.1, .1) / ruas
            pr += [(t - .025 / L, r, dasar * 1.05), (t, r * 1.16, dasar * .68)]
        self.putaran(a, b, pr + [(1, r * .94, dasar)], n)

    def lempeng(self, a, b, c, d, nu, nv, mat, uv, w=1.0, ao=True):
        """Segi empat a-b-c-d berlawanan jarum jam dilihat dari depan, dibagi nu x nv. uv: fungsi titik -> (u, v)."""
        a, b, c, d = (np.asarray(q, float) for q in (a, b, c, d))
        P, F = [], []
        for j in range(nv + 1):
            for i in range(nu + 1):
                s, t = i / nu, j / nv
                P.append((a * (1 - s) + b * s) * (1 - t) + (d * (1 - s) + c * s) * t)
        for j in range(nv):
            for i in range(nu):
                q = j * (nu + 1) + i
                F.append((q, q + 1, q + nu + 2, q + nu + 1))
        n = unit(np.cross(b - a, d - a) + np.cross(c - b, d - a))
        self.muka(P, F, [n] * len(P), [uv(p) for p in P], W(w), mat, ao)

    def daun(self, p, arah, panjang, lebar, turun, w, n=4, naik=1.0):
        """Satu daun: pita melengkung yang terlipat di tulang tengah."""
        p, arah = np.asarray(p, float), np.asarray(arah, float)
        sisi = unit(np.cross((0, 1, 0), unit(arah + V(1e-4, 0, 0))))
        P, N, C, F, g = [], [], [], [], W(w)
        for i in range(n + 1):
            t = i / n
            q = p + arah * panjang * t + V(0, -turun * t * t * panjang, 0)
            l = lebar * np.sin(np.pi * min(.985, .1 + t * .9)) ** .8 * (1 if i < n else 0)
            maju = unit(arah * panjang + V(0, -2 * turun * t * panjang, 0))
            atas = unit(np.cross(maju, sisi))
            atas = atas if atas[1] >= 0 else -atas
            for s in (-1, 0, 1):
                P.append(q + sisi * s * l + atas * abs(s) * l * .35)
                N.append(unit(atas - sisi * s * .45 + V(0, naik * .4, 0)))
                C.append(g * (.62 + .45 * t) * (1.12 if s == 0 else 1))
        for i in range(n):
            for k in (0, 1):
                a = i * 3 + k
                F.append((a, a + 1, a + 4, a + 3))
        self.muka(P, F, N, np.zeros((len(P), 2)), np.array(C), 'daun', False)

    # ---------- atap genteng ----------
    def genteng(self, profil, x0, x1, lebar=.25, baris=.31, melebar=0.0, seed=1, palet=None, batas=None):
        """Genteng mengikuti profil (z, y) dari bubungan ke tepi bawah. melebar = tambahan lebar di tepi bawah. batas = setengah lebar menurut jarak 0..1, untuk atap limas."""
        if self.ringan:
            lebar, baris = (lebar * 1.6, baris * 1.5) if self.jauh else (lebar * 1.2, baris * 1.15)
        r = np.random.default_rng(seed)
        g = np.asarray(profil, float)
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(g, axis=0), axis=1))])
        nb, nk = max(2, round(s[-1] / baris)), round((x1 - x0) / lebar)
        hadap = np.sign(g[-1, 0] - g[0, 0])
        di = lambda t: V(np.interp(t, s, g[:, 0]), np.interp(t, s, g[:, 1]))
        pilih = [warna(c) for c in palet or ('#d97a4c', '#cf6c40', '#e08a5a', '#c8623a', '#d67445')]
        us = np.array([0, .22, .5, .78, 1])
        tinggi, miring = np.array([0, .040, .055, .040, 0]), np.array([1.0, .42, 0, -.42, -1.0])
        terang = [.8, 1, 1.08, 1, .8]
        if self.ringan:
            us, tinggi, miring, terang = us[::2], tinggi[::2], miring[::2] * .8, terang[::2]
        if self.jauh:
            us, tinggi, miring, terang = us[::2], tinggi[::2], miring[::2] * 0, [1, 1]
        m = len(us)
        tengah = (x0 + x1) / 2
        P, N, T, C, F = [], [], [], [], []
        for b in range(nb):
            ta, tb = s[-1] * b / nb, min(s[-1] * (b + 1) / nb + .045, s[-1] + .05)
            pa, pb = di(ta), di(tb)
            maju = unit(pb - pa)
            nor = V(-maju[1], maju[0]) * hadap
            nor = nor if nor[1] > 0 else -nor
            for k in range(nk):
                if batas:
                    e = batas(tb / s[-1])
                    if x0 + (k + 1) / nk * (x1 - x0) < tengah - e or x0 + k / nk * (x1 - x0) > tengah + e:
                        continue
                w = pilih[r.integers(5)] * r.uniform(.94, 1.06)
                angkat = r.uniform(0, .008)
                for ujung in (0, 1, 2):
                    q, t = (pa, ta) if ujung == 0 else (pb, tb)
                    lift = .004 if ujung == 0 else .04 + angkat
                    for i in range(m):
                        x = x0 + (k + us[i]) / nk * (x1 - x0)
                        x = tengah + (x - tengah) * (1 + melebar * (t / s[-1]) ** 2 / (x1 - tengah))
                        if batas:
                            e = batas(min(1, t / s[-1]))
                            x = tengah + np.clip(x - tengah, -e, e)
                        o = nor * (lift + tinggi[i] - (.032 if ujung == 2 else 0))
                        P.append((x, q[1] + o[1], q[0] + o[0]))
                        n = V(-miring[i], nor[1], nor[0]) if ujung < 2 else V(0, maju[1] - .3, maju[0])
                        N.append(unit(n))
                        T.append((x / 1.5, t / 1.5))
                        C.append(w * ([.6, 1.06, .5][ujung]) * terang[i])
                # sisi depan genteng perlu titik sendiri supaya rusuknya tegas
                o = len(P) - 3 * m
                P += P[o + m:o + 2 * m]
                N += [unit(V(0, maju[1] - .3, maju[0]))] * m
                T += T[o + m:o + 2 * m]
                C += [c * .72 for c in C[o + m:o + 2 * m]]
                for i in range(m - 1):
                    f1 = (o + i, o + i + 1, o + m + 1 + i, o + m + i)
                    f2 = (o + 3 * m + i, o + 3 * m + 1 + i, o + 2 * m + 1 + i, o + 2 * m + i)
                    f = [f1] if self.jauh else [f1, f2]
                    F += [q[::-1] for q in f] if hadap > 0 else f
        self.muka(P, F, N, T, np.array(C), 'genteng', False)

    def bubungan(self, a, b, r=.12, mat='genteng', w='#c55c36'):
        a, b = np.asarray(a, float), np.asarray(b, float)
        if self.jauh:
            return self.balok(a, b, r * 1.8, r * 1.8, mat, w, (0, 1, 0))
        n = max(1, round(np.linalg.norm(b - a) / .42))
        for i in range(n):
            p, q = a + (b - a) * i / n, a + (b - a) * (i + 1.12) / n
            c = W(w) * acak.uniform(.9, 1.12)
            self.putaran(p, q, [(0, r * .9, c * .8), (.8, r, c), (.93, r * 1.1, c * 1.05), (1, r * 1.08, c * .8)], 10, mat)

    # ---------- jadi objek ----------
    def jadi(self, nama, ao=.45, sinar=20, gelap=(.45, .4, .42)):
        P, N, T, C, A = (np.concatenate(q) for q in (self.P, self.N, self.T, self.C, self.A))
        if ao:
            bvh = BVHTree.FromPolygons(P.tolist(), self.F)
            i = np.arange(sinar) + .5
            phi, z = i * 2.399963, np.sqrt(1 - i / sinar)
            rr = np.sqrt(1 - z * z)
            arah = np.stack([rr * np.cos(phi), rr * np.sin(phi), z], -1)
            simpan, k = {}, np.ones(len(P))
            for j in np.nonzero(A)[0]:
                kunci = tuple(np.round(P[j], 3)) + tuple(np.round(N[j], 1))
                if kunci not in simpan:
                    n = N[j]
                    t = unit(np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0)))
                    o, kena = Vector((P[j] + n * .006).tolist()), 0.0
                    for m in (arah @ np.stack([t, np.cross(n, t), n])).tolist():
                        h = bvh.ray_cast(o, Vector(m), ao)
                        if h[0] is not None:
                            kena += 1 - h[3] / ao * .7
                    simpan[kunci] = 1 - kena / sinar
                k[j] = simpan[kunci]
            k = np.clip(k * 1.1, 0, 1)[:, None]
            C = C * (np.asarray(gelap) * (1 - k) + k)
        ke = lambda q: np.stack([q[:, 0], -q[:, 2], q[:, 1]], -1)
        me = bpy.data.meshes.new(nama)
        me.from_pydata(ke(P).tolist(), [], self.F)
        # arah muka disamakan dengan normal titiknya
        nama_mat = sorted(set(self.B))
        for m in nama_mat:
            me.materials.append(bahan(m))
        me.polygons.foreach_set('material_index', [nama_mat.index(m) for m in self.B])
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        vi = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get('vertex_index', vi)
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', T[vi].astype(np.float32).ravel())
        a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], -1).astype(np.float32).ravel())
        me.color_attributes.active_color = a
        me.normals_split_custom_set_from_vertices(ke(N).tolist())
        o = bpy.data.objects.new(nama, me)
        bpy.context.collection.objects.link(o)
        salah = sum(1 for f in me.polygons if len(f.vertices) > 2 and f.normal.dot(Vector(ke(N[list(f.vertices)]).mean(0).tolist())) < -.05 and self.B[f.index] != 'daun')
        print(f'BENTUK {nama}: {sum(len(f) - 2 for f in self.F)} segitiga, {salah} muka terbalik', {self.B[f.index] for f in me.polygons if f.normal.dot(Vector(ke(N[list(f.vertices)]).mean(0).tolist())) < -.05 and self.B[f.index] != 'daun'} or '')
        return o


def mulus(titik, n=6):
    """Catmull-Rom lewat semua titik."""
    p = np.array(titik, float)
    p = np.concatenate([2 * p[:1] - p[1:2], p, 2 * p[-1:] - p[-2:-1]])
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for t in np.arange(n) / n:
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [p[-2]])


# ---------- komponen bangunan ----------
KACA, KUSEN, PAPAN = '#3d4a4e', .82, 1.0


def cahaya(r, c, w, h, w1='#ffc772'):
    """Bidang yang hanya terlihat malam hari: lampu di balik jendela."""
    x, y, z = c
    z += .006
    r.lempeng((x - w / 2, y - h / 2, z), (x + w / 2, y - h / 2, z), (x + w / 2, y + h / 2, z), (x - w / 2, y + h / 2, z), 1, 1, 'cahaya', lambda p: (0, 0), w1, False)


def kaca(r, c, w, h):
    """Kaca gelap dengan pantulan miring."""
    x, y, z = c
    r.lempeng((x - w / 2, y - h / 2, z), (x + w / 2, y - h / 2, z), (x + w / 2, y + h / 2, z), (x - w / 2, y + h / 2, z), 1, 1, 'polos', lambda p: (0, 0), KACA, False)
    r.lempeng((x - w * .3, y - h / 2, z + .003), (x, y - h / 2, z + .003), (x + w * .42, y + h / 2, z + .003), (x + w * .12, y + h / 2, z + .003), 1, 1, 'polos', lambda p: (0, 0), '#62757a', False)
    cahaya(r, c, w, h)


def kisi(r, c, w, h, n):
    """Lubang angin berbilah."""
    x, y, z = c
    r.lempeng((x - w / 2, y - h / 2, z), (x + w / 2, y - h / 2, z), (x + w / 2, y + h / 2, z), (x - w / 2, y + h / 2, z), 1, 1, 'polos', lambda p: (0, 0), '#2e2622', False)
    for i in range(n):
        r.kotak((x, y - h / 2 + (i + .5) * h / n, z + .02), (w, h / n * .5, .03), 'kayu', .62, .004, putar((1, 0, 0), .5))


def daun_jendela(r, w, h):
    """Daun jendela berbilah, engsel di x = 0, membuka ke +x."""
    if r.jauh:
        return r.kotak((w / 2, 0, 0), (w, h, .08), 'kayu', .7)
    for x in (.03, w - .03):
        r.kotak((x, 0, 0), (.06, h, .035), 'kayu', KUSEN)
    for y in (-h / 2 + .035, -.08, h / 2 - .035):
        r.kotak((w / 2, y, 0), (w - .1, .065, .032), 'kayu', KUSEN)
    r.kotak((w / 2, -h / 4 - .03, 0), (w - .11, h / 2 - .14, .014), 'kayu', .74)
    n = 6
    for i in range(n):
        r.kotak((w / 2, -.02 + (i + .5) * (h / 2 - .07) / n, 0), (w - .11, .045, .012), 'kayu', .78, .003, putar((1, 0, 0), .55))


def jendela(r, w=.95, h=1.1, buka=.32, tertutup=False, kosong=False):
    """Jendela dua daun dengan lubang angin. Titik nol di tengah kaca, menempel dinding (+z keluar)."""
    atas = .3
    for x in (-w / 2, w / 2):
        r.kotak((x, atas / 2, .035), (.08, h + atas + .1, .1), 'kayu', KUSEN)
    r.kotak((0, h / 2 + atas + .04, .04), (w + .16, .08, .12), 'kayu', KUSEN)
    r.kotak((0, h / 2 + .01, .035), (w, .07, .1), 'kayu', KUSEN)
    r.kotak((0, -h / 2 - .03, .06), (w + .24, .08, .17), 'kayu', KUSEN)
    kisi(r, (0, h / 2 + atas / 2 + .02, .012), w - .08, atas - .07, 4)
    if kosong:
        r.lempeng((-w / 2, -h / 2, .012), (w / 2, -h / 2, .012), (w / 2, h / 2, .012), (-w / 2, h / 2, .012), 1, 1, 'polos', lambda p: (0, 0), '#3b2f28', False)
    else:
        for s in (-1, 1):
            kaca(r, (s * w / 4, 0, .012), w / 2 - .07, h - .06)
            for x in (s * .03, s * (w / 2 - .065)):
                r.kotak((x, 0, .03), (.05, h - .06, .045), 'kayu', .95)
            for y in (-h / 2 + .03, h / 2 - .05):
                r.kotak((s * w / 4, y, .03), (w / 2 - .06, .055, .045), 'kayu', .95)
    if tertutup:
        r.pada((-w / 2 + .02, 0, .08), lambda: daun_jendela(r, w / 2 - .025, h - .03))
        r.pada((w / 2 - .02, 0, .08), lambda: daun_jendela(r, w / 2 - .025, h - .03), np.pi)
    else:
        r.pada((w / 2 + .05, 0, .07), lambda: daun_jendela(r, w / 2 - .02, h), -buka)
        r.pada((-w / 2 - .05, 0, .07), lambda: daun_jendela(r, w / 2 - .02, h), np.pi + buka)


def pintu(r, w=.92, h=2.05, angin=True, panel=True):
    """Pintu kayu. Titik nol di ambang bawah tengah."""
    atas = .32 if angin else 0
    for x in (-w / 2 - .04, w / 2 + .04):
        r.kotak((x, (h + atas) / 2, .04), (.09, h + atas, .12), 'kayu', KUSEN)
    r.kotak((0, h + atas + .04, .045), (w + .18, .09, .14), 'kayu', KUSEN)
    if angin:
        r.kotak((0, h + .03, .04), (w, .07, .11), 'kayu', KUSEN)
        kisi(r, (0, h + .19, .012), w, .24, 4)
    r.kotak((0, .03, .05), (w + .08, .06, .16), 'semen', 1)
    if panel:
        r.kotak((0, h / 2 + .02, .03), (w, h - .04, .04), 'kayu', .98)
        for y0, y1 in ((.16, .74), (.86, 1.5), (1.6, h - .1)):
            for s in (-1, 1):
                c = (s * w * .235, (y0 + y1) / 2, .05)
                r.kotak(c, (w * .38, y1 - y0, .012), 'kayu', .72, .004)
                r.kotak((c[0], c[1], .056), (w * .38 - .07, y1 - y0 - .07, .022), 'kayu', 1.06, .01)
    else:
        for i in range(5):
            r.kotak((-w / 2 + (i + .5) * w / 5, h / 2 + .02, .03), (w / 5 - .008, h - .04, .04), 'kayu', acak.uniform(.88, 1.04))
        for y in (.35, h - .35):
            r.kotak((0, y, .055), (w - .04, .09, .025), 'kayu', .85)
    r.kotak((-w / 2 + .1, 1.0, .06), (.05, .17, .02), 'polos', '#8f9396')
    r.silinder((-w / 2 + .1, 1.03, .06), (-w / 2 + .1, 1.03, .115), .013, n=6, w='#b9bdbf')
    r.silinder((-w / 2 + .09, 1.03, .11), (-w / 2 + .22, 1.03, .11), .013, n=6, w='#c9cdcf')


def tiang(r, x, z, y0, y1, t=.17):
    """Tiang teras dengan umpak semen."""
    r.kotak((x, y0 + .13, z), (t + .16, .26, t + .16), 'semen', 1.0, .05)
    r.kotak((x, (y0 + .24 + y1) / 2, z), (t, y1 - y0 - .24, t), 'kayu', .95, .02)


def dinding(r, a, b, atas, y0, mat='tembok', geser=0.0, lapis=9, w=1.0, skala=5.0):
    """Dinding dari a ke b (x, z), luar di sebelah kanan arah a->b dilihat dari atas. atas: fungsi titik -> tinggi."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    L = np.linalg.norm(b - a)
    nu = max(2, int(L / .32))
    d = (b - a) / L
    n = V(-d[1], 0, d[0])
    P, T, F = [], [], []
    for i in range(nu + 1):
        q = a + d * L * i / nu
        y1 = atas(q)
        for j in range(lapis + 1):
            y = y0 + (y1 - y0) * j / lapis
            P.append((q[0], y, q[1]))
            T.append(((L * i / nu + geser) / skala, (y - y0) / skala))
    for i in range(nu):
        for j in range(lapis):
            q = i * (lapis + 1) + j
            F.append((q, q + lapis + 1, q + lapis + 2, q + 1))
    r.muka(P, F, [n] * len(P), T, W(w), mat)


# ---------- perabot ----------
HIJAU = ['#4f9a45', '#63ad4b', '#3e8740', '#7bbb55']


def pot(r, jenis=0, cat='#d4574a', s=1.0, kasar=False):
    """Kaleng bekas berisi tanaman. jenis 0 = lidah mertua, 1 = rimbun, 2 = daun lebar. kasar = untuk jarak jauh: daunnya dua ruas dan tidak semuanya."""
    if r.jauh and not r.bisu:
        return r.ganti_jauh(lambda: pot(r, jenis, cat, s), lambda: pot_jauh(r, jenis, cat, s))
    R, H = .125 * s, .27 * s
    c, logam = W(cat), W('#c9c6b8')
    krem = W('#f0e6cc')
    if kasar:
        r.putaran((0, 0, 0), (0, H, 0), [(0, R, c * .8), (.32, R * .98, c), (.33, R * .98, krem), (.72, R * .98, krem), (.73, R * .98, c), (.93, R * .98, c), (.96, R * 1.05, logam), (1, R * 1.03, logam)], 10, ujung=False)
        r.putaran((0, H * .9, 0), (0, H * .95, 0), [(0, R, W('#4a3322')), (1, .004, W('#5a402c'))], 10, ujung=False)
    else:
        # bibir bawah dan atas digulung, catnya dua warna, tanahnya membukit
        r.putaran((0, 0, 0), (0, H, 0), [(0, R * .96, logam * .55), (.012, R * 1.0, logam * .7), (.035, R * 1.015, logam * .85), (.058, R * 1.0, logam * .75), (.072, R * .97, c * .75), (.12, R * .97, c), (.325, R * .97, c), (.33, R * .976, krem), (.72, R * .976, krem), (.725, R * .97, c), (.9, R * .97, c * .92), (.925, R * .985, logam * .75), (.94, R * 1.03, logam * .9), (.962, R * 1.052, logam), (.985, R * 1.045, logam), (1, R * 1.015, logam)], 26, ujung=False)
        r.putaran((0, H, 0), (0, H * .8, 0), [(0, R * 1.015, logam), (.07, R * .965, logam * .85), (.2, R * .945, logam * .65), (1, R * .93, logam * .45)], 26, ujung=False, dalam=True)
        r.putaran((0, H * .85, 0), (0, H * .95, 0), [(0, R * .935, W('#3f2b1c')), (.35, R * .8, W('#553b28')), (.75, R * .45, W('#644732')), (1, .004, W('#6a4c34'))], 22, ujung=False)
    a, ruas = acak, lambda n: 2 if kasar else n
    if jenis == 0:
        for i in range(13):
            t = i * 2.4
            k = .25 + .5 * (i % 3) / 2
            r.daun((np.cos(t) * R * .4, H * .9, np.sin(t) * R * .4), (np.cos(t) * k * .5, 1, np.sin(t) * k * .5), a.uniform(.3, .46) * s, .026 * s, .06, HIJAU[i % 3], ruas(6))
    elif jenis == 1:
        for i in range(34):
            t, k = i * 2.4, a.uniform(.2, 1)
            q = (np.cos(t) * R * .7 * k, H * .95 + (1 - k) * .22 * s + a.uniform(0, .08), np.sin(t) * R * .7 * k)
            l = a.uniform(.12, .2) * s
            if not kasar or i % 2 == 0:
                r.daun(q, (np.cos(t) * .8, .75, np.sin(t) * .8), l, (.05 if kasar else .036) * s, .5, HIJAU[i % 4], ruas(5))
        r.silinder((0, H * .8, 0), (0, H + .2 * s, 0), .012, .008, 3 if kasar else 8, w='#6b7a3a')
    else:
        for i in range(13):
            t = i * 2.4
            tinggi = H + (.1 + .3 * i / 13) * s
            if kasar:
                r.silinder((0, H * .9, 0), (np.cos(t) * .08 * s, tinggi, np.sin(t) * .08 * s), .01, n=3, w='#6f9a45')
            else:
                r.pipa(mulus([(0, H * .85, 0), (np.cos(t) * .04, tinggi - .04, np.sin(t) * .04), (np.cos(t) * .08 * s, tinggi, np.sin(t) * .08 * s)], 2), .008, 6, w='#6f9a45', ao=False)
            r.daun((np.cos(t) * .07 * s, tinggi - .01, np.sin(t) * .07 * s), (np.cos(t) * .85, .75 - .4 * (1 - i / 13), np.sin(t) * .85), a.uniform(.26, .38) * s, .055 * s, .5, HIJAU[i % 4], ruas(8))


def pot_jauh(r, jenis, cat, s):
    """Pot di teras rumah yang jauh: kaleng empat sisi dan beberapa helai daun, di tempat yang sama dengan yang lengkap."""
    R, H, n = .125 * s, .27 * s, 4
    for y0, y1, w in ((0, .33, cat), (.33, .72, '#f0e6cc'), (.72, 1, cat)):
        for i in range(n):
            k = [(np.sin(t) * R * 1.12, np.cos(t) * R * 1.12) for t in (i / n * 6.2832, (i + 1) / n * 6.2832)]
            tengah = V(k[0][0] + k[1][0], 0, k[0][1] + k[1][1])
            r.muka([(k[0][0], y0 * H, k[0][1]), (k[1][0], y0 * H, k[1][1]), (k[1][0], y1 * H, k[1][1]), (k[0][0], y1 * H, k[0][1])], [(0, 1, 2, 3)], [unit(tengah)] * 4, np.zeros((4, 2)), W(w) * .97, 'polos', False)
    for i in range(6):
        t, h = i * 2.4, W(HIJAU[i % 3]) * .86
        if jenis == 0:
            r.helai((np.cos(t) * R * .4, H * .9, np.sin(t) * R * .4), (np.cos(t) * (.12 + .12 * (i % 3)), 1, np.sin(t) * (.12 + .12 * (i % 3))), (.36 + .04 * (i % 2)) * s, .04 * s, h)
        elif jenis == 1:
            r.helai((np.cos(t) * R * .3, H * .98 + .03 * (i % 3) * s, np.sin(t) * R * .3), (np.cos(t) * .8, .8, np.sin(t) * .8), .26 * s, .085 * s, h)
        else:
            r.helai((np.cos(t) * .05 * s, H + (.08 + .045 * i) * s, np.sin(t) * .05 * s), (np.cos(t) * .85, .5, np.sin(t) * .85), .31 * s, .085 * s, h)


def bangku(r, w=1.35):
    if r.jauh and not r.bisu:
        return r.ganti_jauh(lambda: bangku(r, w), lambda: bangku_jauh(r, w))
    for s in (-1, 1):
        x = s * (w / 2 - .04)
        r.kotak((x, .21, .2), (.07, .42, .07), 'kayu', .8)
        r.kotak((x, .43, -.2), (.07, .86, .06), 'kayu', .8)
        r.kotak((x, .63, .01), (.075, .045, .5), 'kayu', .9)
        r.kotak((x, .52, .2), (.055, .2, .055), 'kayu', .8)
        r.kotak((x, .16, 0), (.045, .05, .38), 'kayu', .75)
    for i in range(4):
        r.kotak((0, .435, -.16 + i * .115), (w, .035, .1), 'kayu', acak.uniform(.92, 1.08))
    for y in (.52, .85):
        r.kotak((0, y, -.205), (w - .06, .07, .045), 'kayu', .92)
    for i in range(9):
        r.kotak((-w / 2 + .16 + i * (w - .32) / 8, .68, -.205), (.055, .3, .025), 'kayu', .86, .006)


def bangku_jauh(r, w):
    r.kotak((0, .435, .01), (w, .035, .44), 'kayu', .98)
    for s in (-1, 1):
        x = s * (w / 2 - .04)
        r.tipis((x, .31, .2), (.07, .62, .07), .8, muka=3)
        r.tipis((x, .43, -.2), (.07, .86, .06), .8, muka=3)
        r.kotak((x, .63, .01), (.08, .075, .5), 'kayu', .88)
    for y in (.52, .85):
        r.tipis((0, y, -.205), (w - .06, .07, .045), .92, muka=1)
    for i in range(9):
        r.tipis((-w / 2 + .16 + i * (w - .32) / 8, .68, -.205), (.055, .3, .025), .86, muka=1)


def sangkar_jauh(r):
    b, R = '#c98f3e', .16
    for i in range(6):
        t = i * 1.0472
        for m in (1, -1):
            a, c, n = V(np.cos(t) * R, -.58, np.sin(t) * R), V(-np.sin(t), 0, np.cos(t)) * .009, V(np.cos(t), 0, np.sin(t)) * m
            atas = V(np.cos(t) * .03, -.11, np.sin(t) * .03)
            bahu = a * V(1, 0, 1) + V(0, -.27, 0)
            f = [(0, 3, 2, 1), (3, 4, 2)]
            r.muka([a - c, a + c, bahu + c, bahu - c, atas], f if m > 0 else [q[::-1] for q in f], [n] * 5, np.zeros((5, 2)), W(b), 'polos', False)
    r.putaran((0, -.63, 0), (0, -.55, 0), [(0, R * 1.1), (1, R * 1.1)], 6, w='#b0752f', paksa=True)
    r.putaran((-.07, -.4, 0), (.1, -.35, 0), [(0, .01), (.55, .05), (1, .012)], 4, w='#96836f', ujung=False, paksa=True)


def sangkar(r):
    """Sangkar burung, titik nol di kait atas."""
    if r.jauh:
        return r.ganti_jauh(lambda: None, lambda: sangkar_jauh(r))
    b = '#c98f3e'
    r.pipa([(0, 0, 0), (0, -.1, 0)], .006, 5, w='#6d5a44')
    R, H = .16, .36
    for i in range(14):
        a = i / 14 * 6.2832
        r.pipa([(np.cos(a) * R * k, y, np.sin(a) * R * k) for k, y in ((.05, -.1), (.55, -.14), (.92, -.22), (1, -.32), (1, -.22 - H))], .0045, 3, w=b, ao=False)
    for y, k in ((-.22, .93), (-.38, 1), (-.22 - H, 1.02)):
        r.pipa([(np.cos(a) * R * k, y, np.sin(a) * R * k) for a in np.linspace(0, 6.2832, 19)], .008, 4, w=b, ao=False)
    r.putaran((0, -.22 - H - .05, 0), (0, -.2 - H, 0), [(0, R * .9), (.2, R * 1.12), (.8, R * 1.12), (1, R)], 14, w='#b0752f')
    r.pipa([(-R, -.44, 0), (R, -.44, 0)], .008, 5, w='#8a5a35')
    # perkutut
    r.putaran((-.055, -.42, 0), (.07, -.36, 0), [(0, .004, '#7c6a5a'), (.25, .03, '#8d7a68'), (.6, .036, '#a08d7a'), (.85, .025, '#b9a796'), (1, .012, '#9fb0b8')], 8)
    r.putaran((.05, -.375, 0), (.115, -.345, 0), [(0, .012, '#a3b0b6'), (.35, .024, '#a3b0b6'), (.75, .016, '#9aa6ac'), (1, .003, '#3a3a3a')], 7)


def meteran(r):
    r.kotak((0, 0, .06), (.2, .32, .12), 'polos', '#5d676b', .025)
    if r.jauh:
        return r.ganti_jauh(lambda: None, lambda: r.tipis((0, .05, .065), (.12, .12, .13), '#b3beb9', 'polos', 1))
    r.putaran((0, .05, .11), (0, .05, .145), [(0, .07, '#8a9599'), (.8, .07, '#8a9599'), (1, .06, '#dfe6e4')], 14)
    r.kotak((0, .05, .147), (.06, .018, .004), 'polos', '#c0392b', .001)
    r.kotak((0, -.1, .125), (.1, .05, .012), 'polos', '#d9d4c2', .004)


KAIN = ['#e7bf55', '#d98a94', '#7fa9c9', '#f0ece0', '#7fb08c']


def kaus_jemur(r, x, y, c, s=1.0, f=0.0):
    """Kaus di tali: bergelombang, tebal dua sisi, dengan kerah, garis, dan jahitan bawah."""
    # (turun, setengah lebar, ikut lengan)
    baris = [(0, .12), (-.03, .18), (-.07, .26), (-.1, .3), (-.15, .285), (-.2, .265), (-.204, .172), (-.27, .17), (-.271, .17), (-.37, .172), (-.371, .172), (-.46, .176), (-.535, .18), (-.55, .18)]
    n = 21
    c = W(c)
    P, N, C, F = [], [], [], []
    for d, l in baris:
        kuat = .3 + .7 * min(1, -d / .4)
        for k in range(n):
            a = (k / (n - 1) * 2 - 1) * l
            q = a * 33 + f + d * 3
            leher = (.05 + d * .8) * max(0, 1 - (a / .075) ** 2) if d > -.06 else 0
            P.append((x + a * s, y + (d - leher + .006 * np.sin(q) * kuat) * s, .026 * np.sin(q) * kuat))
            N.append(unit(V(-.85 * np.cos(q) * kuat, .1, 1)))
            t = c * (.84 + .2 * np.sin(q + .8))
            if d > -.035 and abs(a) < .1 or d < -.53:
                t = t * .72
            if -.3705 < d < -.2705:
                t = t * .55 + .42
            C.append(np.clip(t, 0, 1))
    for j in range(len(baris) - 1):
        for k in range(n - 1):
            F.append((j * n + k, (j + 1) * n + k, (j + 1) * n + k + 1, j * n + k + 1))
    P, N, C = np.array(P), np.array(N), np.array(C)
    if r.jauh:  # badan dan kedua lengannya: enam titik di tiap sisi
        q = [(x + a * s, y + b * s, 0) for a, b in ((-.11, 0), (.11, 0), (.3, -.1), (.265, -.2), (.175, -.17), (.18, -.55), (-.18, -.55), (-.175, -.17), (-.265, -.2), (-.3, -.1))]
        f = [(0, 7, 6, 5, 4, 1), (1, 4, 3, 2), (0, 9, 8, 7)]
        for t, k in ((1, .86), (-1, .67)):
            r.muka([(a, b, t * .012) for a, b, _ in q], f if t > 0 else [m[::-1] for m in f], [(0, .1, t)] * len(q), np.zeros((len(q), 2)), c * k, 'polos', False)
            r.muka([(x + a * .175 * s, y + b * s, t * .014) for a, b in ((-t, -.37), (t, -.37), (t, -.27), (-t, -.27))], [(0, 1, 2, 3)], [(0, .1, t)] * 4, np.zeros((4, 2)), np.clip((c * .84 * .55 + .42) * (1 if t > 0 else .78), 0, 1), 'polos', False)
        return
    r.muka(P + N * .004, F, N, np.zeros((len(P), 2)), C, 'polos', False)
    r.muka(P - N * .004, [q[::-1] for q in F], -N, np.zeros((len(P), 2)), C * .78, 'polos', False)
    for a in (-.1, .1):
        r.kotak((x + a * s, y + .005, 0), (.018, .06, .03), 'polos', '#d9b45c', .003)


def jemuran_jauh(r, L=2.6):
    b = W('#c9a45c')
    for s in (-1, 1):
        r.tipis((s * (L / 2 + .02), .925, 0), (.06, 1.85, .06), b, 'polos', 3)
        for m in (1, -1):  # palang atas, searah z
            x = s * L / 2 + m * .018
            r.muka([(x, 1.7, -m * -.32), (x, 1.7, -m * .32), (x, 1.74, -m * .32), (x, 1.74, -m * -.32)], [(0, 1, 2, 3)], [(m, 0, 0)] * 4, np.zeros((4, 2)), b, 'polos', False)
    for z in (0, .26):
        for i in range(4):
            u, v = (-1 + i * .5), (-.5 + i * .5)
            p, q = (u * L / 2, 1.74 - .08 * (1 - u * u)), (v * L / 2, 1.74 - .08 * (1 - v * v))
            for m in (1, -1):
                k = [(p[0], p[1] - .008, z), (q[0], q[1] - .008, z), (q[0], q[1] + .008, z), (p[0], p[1] + .008, z)]
                r.muka(k, [(0, 1, 2, 3)[::m]], [(0, 0, m)] * 4, np.zeros((4, 2)), W('#5a6f8f'), 'polos', False)
    for i, x in enumerate((-.85, -.2, .42, .95)):
        kaus_jemur(r, x, 1.74 - .08 * (1 - (x / (L / 2)) ** 2), KAIN[i], .95 if i % 2 else 1.1, i * 1.9)


def jemuran(r, L=2.6):
    for s in (-1, 1):
        r.bambu((s * L / 2, 0, 0), (s * L / 2 + s * .04, 1.85, 0), .032)
        r.bambu((s * L / 2, 1.72, -.32), (s * L / 2, 1.72, .32), .02)
    t = np.linspace(-1, 1, 11)
    for z in (0, .26):
        r.pipa([(q * L / 2, 1.74 - .08 * (1 - q * q), z) for q in t], .007, 4, w='#5a6f8f', ao=False)
    for i, x in enumerate((-.85, -.2, .42, .95)):
        kaus_jemur(r, x, 1.74 - .08 * (1 - (x / (L / 2)) ** 2), KAIN[i], .95 if i % 2 else 1.1, i * 1.9)


def pagar_bambu(r, L=2.4, seed=0):
    a = np.random.default_rng(seed)
    n = int(L / .17)
    for y in (.32, .78):
        r.bambu((-L / 2, y, -.035), (L / 2, y + a.uniform(-.015, .015), -.035), .024)
    for i in range(n):
        x = -L / 2 + (i + .5) * L / n
        h = 1.0 + a.uniform(-.06, .07)
        r.bambu((x, -.03, .012), (x + a.uniform(-.012, .012), h, .012), .021, '#d2a95e', 4, .5)
    r.bambu((-L / 2, -.03, -.09), (-L / 2, 1.16, -.09), .036, '#c4974e')
    for y in (.32, .78):
        r.putaran((-L / 2 - .05, y, -.06), (-L / 2 + .05, y, -.06), [(0, .048), (1, .048)], 8, w='#6f5332')


def tembok_rendah(r, L=3.0, h=1.0, seed=0):
    """Tembok plester terkelupas dengan topi semen."""
    g = seed * 1.37
    uv = lambda p: ((p[0] + g) / 4, p[1] / 1.2)
    nu, z = int(L / .3), .09
    r.lempeng((-L / 2, 0, z), (L / 2, 0, z), (L / 2, h, z), (-L / 2, h, z), nu, 5, 'bata', uv)
    r.lempeng((L / 2, 0, -z), (-L / 2, 0, -z), (-L / 2, h, -z), (L / 2, h, -z), nu, 5, 'bata', uv)
    # satu pilar saja, di ujung kiri: pilar kanan milik tembok sebelahnya. Dua pilar yang bertumpuk membuat permukaannya berkedip
    pilar_tembok(r, -L / 2, h)
    r.kotak((0, h + .03, 0), (L - .2, .08, .26), 'semen', 1.02, .025)


def pilar_tembok(r, x=0.0, h=1.0):
    """Pilar tembok rendah. Dipasang sendiri di ujung kanan deretan tembok."""
    r.kotak((x, h / 2 + .02, 0), (.24, h + .1, .25), 'bata', 1.0, .02, skala=4)
    r.kotak((x, h + .11, 0), (.32, .09, .33), 'semen', 1.05, .025)


def tiang_listrik(r, lampu=True):
    r.putaran((0, 0, 0), (0, 7, 0), [(0, .15), (1, .1)], 12, 'semen', 1.0)
    for y in (2.2, 4.4, 5.6):
        r.putaran((0, y, 0), (0, y + .07, 0), [(0, .142 - y * .006), (1, .142 - y * .006)], 12, w='#7b8286')
    r.kotak((0, 6.55, 0), (.09, .1, 1.5), 'polos', '#70777b')
    for z in (-.65, -.3, .3, .65):
        r.putaran((0, 6.6, z), (0, 6.78, z), [(0, .02, '#5d6468'), (.3, .02, '#5d6468'), (.35, .045, '#e8e4d8'), (.6, .03, '#d6d0c0'), (.7, .045, '#e8e4d8'), (1, .02, '#d6d0c0')], 9)
    r.kotak((0, 3.5, .2), (.26, .42, .18), 'polos', '#8b9498', .025)
    r.pipa(mulus([(0, 3.7, .2), (0, 4.4, .17), (.02, 5.4, .13), (0, 6.5, .3)], 4), .014, 5, w='#33373a')
    if lampu:
        r.pipa(mulus([(0, 5.0, 0), (0, 5.45, -.35), (0, 5.5, -.8), (0, 5.42, -1.05)], 5), .024, 6, w='#7f878b')
        r.putaran((0, 5.5, -1.1), (0, 5.3, -1.12), [(0, .03, '#7f878b'), (.35, .09, '#8d979b'), (.8, .17, '#8d979b'), (1, .175, '#5f686c')], 12, ujung=False)
        r.putaran((0, 5.37, -1.12), (0, 5.27, -1.12), [(0, .12, '#fff3cf'), (.6, .1, '#fff3cf'), (1, .03, '#fff3cf')], 10)


def pohon(r, H=4.4, seed=3, rapat=1.0):
    """Pohon rindang: gumpalan daun bertulang, normalnya mengikuti bentuk tajuk supaya cahayanya lembut."""
    a = np.random.default_rng(seed)
    kulit = W('#7c5a3e')
    besar = rapat ** -.5
    batang = mulus([(0, -.05, 0), (.06, .7, .02), (-.05, 1.5, .05), (.04, 2.3, 0)], 5)
    for i in range(len(batang) - 1):
        t = i / (len(batang) - 1)
        rr = lambda q: .24 * (1 - q) + .13 * q + .16 * np.exp(-q * 9)
        r.putaran(batang[i], batang[i + 1], [(0, rr(t), kulit * (.94 + .06 * (i % 2))), (1, rr(t + 1 / 15), kulit)], 10, 'kayu' if False else 'polos', ujung=False)
    pusat = [V(0, H * .8, 0), V(1.0, H * .68, .3), V(-.95, H * .7, -.35), V(.2, H * .66, -1.0), V(-.3, H * .66, 1.0), V(.55, H * .93, -.2), V(-.5, H * .92, .3)]
    jari = [1.15, .85, .9, .85, .88, .75, .72]
    for c in pusat[1:5]:
        p = mulus([(.03, 2.1, 0), (c * .45 + V(0, 1.55, 0)), c], 4)
        for i in range(len(p) - 1):
            r.putaran(p[i], p[i + 1], [(0, .085 - .006 * i), (1, .079 - .006 * i)], 7, w=kulit * .9, ujung=False)
    # inti gelap supaya langit tidak tembus
    for c, j in zip(pusat, jari):
        r.putaran(c - V(0, j * .8, 0), c + V(0, j * .74, 0), [(q, j * .8 * np.sqrt(max(0, 1 - (2 * q - 1) ** 2)) + .001, W('#2f6b33') * (.6 + .45 * q)) for q in np.linspace(0, 1, 6)], 9, ujung=False)
    hijau = [W(c) for c in ('#4b9440', '#5ba648', '#6db552', '#418a3d')]
    tengah = V(0, H * .72, 0)
    P, N, C, F = [], [], [], []
    for c, j in zip(pusat, jari):
        for i in range(int(95 * j * rapat)):
            y = 1 - 2 * (i + .5) / int(95 * j * rapat)
            t = i * 2.4
            n = V(np.sqrt(1 - y * y) * np.cos(t), y, np.sqrt(1 - y * y) * np.sin(t))
            q = c + n * j * V(1, .86, 1) * a.uniform(.86, 1.04)
            if any(np.linalg.norm(q - c2) < j2 * .72 for c2, j2 in zip(pusat, jari)):
                continue
            nn = unit(n * .6 + unit(q - tengah) * .7 + V(0, .15, 0))
            t1 = unit(np.cross(n, a.normal(size=3)))
            t2 = np.cross(n, t1)
            w = hijau[a.integers(4)] * (.66 + .5 * smoothstep(H * .45, H * 1.08, q[1]))
            for k in range(5):
                s = k / 5 * 6.2832 + a.uniform(-.2, .2)
                d = np.cos(s) * t1 + np.sin(s) * t2
                e = np.cross(n, d)
                L = a.uniform(.24, .34) * besar
                o = len(P)
                P += [q + n * .03, q + d * L * .5 + e * L * .2 + n * .05, q + d * L - n * .1, q + d * L * .5 - e * L * .2 + n * .05]
                N += [nn, unit(nn + e * .35), unit(nn + d * .3), unit(nn - e * .35)]
                C += [w * .86, w, w * 1.12, w]
                F.append((o, o + 1, o + 2, o + 3))
    r.muka(P, F, N, np.zeros((len(P), 2)), np.array(C), 'daun', False)


def semak(r, seed=0, bunga=None):
    a = np.random.default_rng(seed)
    for i in range(46):
        t, k = i * 2.4, np.sqrt((i + .5) / 46)
        p = V(np.cos(t) * k * .3, .02 + (1 - k * k) * .3, np.sin(t) * k * .3)
        r.daun(p, (np.cos(t) * k * .8, 1.0 - k * .4, np.sin(t) * k * .8), a.uniform(.22, .34), .055, .45, HIJAU[a.integers(4)], 3)
    if bunga:
        for i in range(9):
            t, k = a.uniform(0, 6.28), a.uniform(.1, .38)
            p = V(np.cos(t) * k, .5 - k * .45, np.sin(t) * k)
            r.putaran(p, p + V(0, .05, 0), [(0, .012, '#e9b63c'), (.4, .045, bunga), (1, .012, '#f2cf55')], 7, ujung=False)


def rumput(r, seed=0):
    a = np.random.default_rng(seed)
    for i in range(16):
        t, k = i * 2.4, a.uniform(0, .13)
        r.daun((np.cos(t) * k, 0, np.sin(t) * k), (np.cos(t) * .5, 1, np.sin(t) * .5), a.uniform(.14, .32), .013, .35, ['#7fae48', '#93bd55', '#6d9f42'][i % 3], 3)
