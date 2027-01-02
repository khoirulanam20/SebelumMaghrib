"""Tempat dan perabot di sepanjang gang: rumah Tipe C, warung, rental PS, pos ronda, musala, gerobak, dan lainnya."""
from bangunan import *  # noqa: F403
from bangunan import KUSEN

NOL = lambda p: (0, 0)
UVK = lambda p: (p[0] / 1.1, p[2] / .6)


# ---------- bagian bersama ----------
def lembar(r, G, mat='polos', w=1.0, uv=None, dua=True):
    """Kisi titik (baris, kolom, 3) jadi permukaan mulus. Baris dari belakang ke depan, kolom ke kanan = menghadap atas."""
    G = np.asarray(G, float)
    nv, nu = G.shape[:2]
    du, dv = np.gradient(G, axis=1), np.gradient(G, axis=0)
    N = np.cross(dv, du)
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
    F = [(j * nu + i, (j + 1) * nu + i, (j + 1) * nu + i + 1, j * nu + i + 1) for j in range(nv - 1) for i in range(nu - 1)]
    P = G.reshape(-1, 3)
    T = np.zeros((len(P), 2)) if uv is None else [uv(p) for p in P]
    C = np.asarray(w, float).reshape(-1, 3) if isinstance(w, np.ndarray) and w.ndim == 3 else W(w)
    r.muka(P, F, N.reshape(-1, 3), T, C, mat)
    if dua:
        r.muka(P - N.reshape(-1, 3) * .006, [f[::-1] for f in F], -N.reshape(-1, 3), T, C * .7, mat)


def seng(r, z0, y0, z1, y1, x0, x1, ombak=.17):
    """Atap seng dari sisi atas (z0, y0) ke tepi bawah (z1, y1)."""
    n = round((x1 - x0) / ombak) * 4
    x = np.linspace(x0, x1, n + 1)
    maju = unit(V(0, y1 - y0, z1 - z0))
    s = np.sign(z1 - z0)
    nor = unit(np.cross(maju, (1, 0, 0)) * s)
    L = np.hypot(z1 - z0, y1 - y0)
    G, N, T = [], [], []
    for j in range(2):  # memanjang lurus, jadi cukup satu ruas
        for i in range(n + 1):
            a = i / 4 * 2 * np.pi
            G.append(V(x[i], y0, z0) + maju * L * j + nor * .022 * np.sin(a))
            N.append(unit(nor - V(.75 * np.cos(a), 0, 0)))
            T.append((x[i] / 4 + .13 * s, L * j / 4))
    F = [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(1) for i in range(n)]
    r.muka(G, F if s > 0 else [f[::-1] for f in F], N, T, V(1, 1, 1), 'seng', False)
    a, b, c, d = V(x0, y0 - .03, z0), V(x1, y0 - .03, z0), V(x1, y1 - .03, z1), V(x0, y1 - .03, z1)
    r.lempeng(*((a, b, c, d) if s > 0 else (b, a, d, c)), 6, 2, 'kayu', UVK, .6)


def terpal(r, z0, y0, z1, y1, x0, x1, w, w2=None, gelombang=.24):
    """Tenda terpal yang sedikit melendut, tepi depannya bergelombang."""
    n = 23
    x, t = np.repeat(np.linspace(x0, x1, 13), 2)[1:-1] + np.tile([.002, -.002], 12), np.linspace(0, 1, 5)
    warna_x = np.array([W(w2) if w2 and (i // 2) % 2 else W(w) for i in range(n + 1)])
    G = np.array([[(q, y0 + (y1 - y0) * k - .07 * np.sin(k * np.pi) * (1 + .3 * np.sin(q * 5)), z0 + (z1 - z0) * k) for q in x] for k in t])
    lembar(r, G, w=np.broadcast_to(warna_x, (5, n + 1, 3)).copy())
    turun = .13 + .06 * np.abs(np.sin((x - x0) / gelombang * np.pi / 2))
    E = np.array([[(q, y1 - d * k, z1 + .012 * k) for q, d in zip(x, turun)] for k in (0, 1)])
    lembar(r, E, w=np.broadcast_to(warna_x * .88, (2, n + 1, 3)).copy())


def papan_dinding(r, a, b, y0, y1, tinggi=.27, w=.92):
    """Papan mendatar bertumpuk di antara dua titik (x, z), luar mengikuti aturan `dinding`."""
    a, b = V(a[0], 0, a[1]), V(b[0], 0, b[1])
    n = max(1, round((y1 - y0) / tinggi))
    for i in range(n):
        y = y0 + (i + .5) * (y1 - y0) / n
        r.balok(a + V(0, y, 0), b + V(0, y, 0), (y1 - y0) / n - .012, .05, 'kayu', w * acak.uniform(.9, 1.08))


def pagar_teras(r, a, b, h=.8, jarak=.17, w=.9):
    a, b = np.asarray(a, float), np.asarray(b, float)
    n = max(2, round(np.linalg.norm(b - a) / jarak))
    r.balok(a + V(0, h, 0), b + V(0, h, 0), .07, .1, 'kayu', w)
    r.balok(a + V(0, .1, 0), b + V(0, .1, 0), .06, .06, 'kayu', w * .9)
    for i in range(1, n):
        p = a + (b - a) * i / n
        c = w * acak.uniform(.9, 1.05)
        if r.jauh:
            r.tipis(p + V(0, h / 2 + .04, 0), (.045, h - .1, .045), c, muka=3)
        else:
            r.kotak(p + V(0, h / 2 + .04, 0), (.045, h - .1, .045), 'kayu', c)


def ruang(r, x0, x1, y0, y1, z0, z1, mat='kayu', w=.6, uv=None):
    """Dinding bagian dalam: belakang, kiri, kanan, langit-langit."""
    uv = uv or (lambda p: ((p[0] + p[2]) / 1.1, p[1] / 1.1))
    r.lempeng((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), 6, 3, mat, uv, w)
    r.lempeng((x0, y0, z1), (x0, y0, z0), (x0, y1, z0), (x0, y1, z1), 4, 3, mat, uv, w)
    r.lempeng((x1, y0, z0), (x1, y0, z1), (x1, y1, z1), (x1, y1, z0), 4, 3, mat, uv, w)
    r.lempeng((x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1), 2, 2, 'kayu', UVK, .5)


def bangku_kecil(r, w=1.3, bambu=False):
    if bambu:
        for i in range(6):
            r.silinder((-w / 2, .46, -.17 + i * .068), (w / 2, .46, -.17 + i * .068), .034, n=7, w=W('#d7b066') * acak.uniform(.88, 1.08))
        for s in (-1, 1):
            for z in (-.15, .15):
                r.silinder((s * (w / 2 - .13), 0, z), (s * (w / 2 - .13), .44, z), .03, n=7, w='#c4974e')
            r.silinder((s * (w / 2 - .13), .2, -.15), (s * (w / 2 - .13), .2, .15), .02, n=6, w='#b98a42')
        return
    r.kotak((0, .44, 0), (w, .05, .34), 'kayu', 1.0)
    for s in (-1, 1):
        for z in (-.12, .12):
            r.tipis((s * (w / 2 - .1), .21, z), (.06, .42, .06), .8, muka=3) if r.jauh else r.kotak((s * (w / 2 - .1), .21, z), (.06, .42, .06), 'kayu', .8)
        r.kotak((s * (w / 2 - .1), .16, 0), (.04, .05, .2), 'kayu', .75)
    r.kotak((0, .37, .13), (w - .2, .07, .03), 'kayu', .8)


JAJAN = ['#d8463c', '#f0b93a', '#3f86c9', '#5fae4d', '#ee8436', '#8a4f9e', '#e0688f', '#7a4a30']


def renceng(r, x, y, z, n, c):
    """Untaian jajanan sachet."""
    for i in range(n):
        q = y - i * .165
        k = z + acak.uniform(0, .02)
        r.lempeng((x - .065, q - .155, k), (x + .065, q - .155, k), (x + .065, q, k), (x - .065, q, k), 1, 1, 'polos', NOL, W(c) * acak.uniform(.9, 1.1), False)
        r.lempeng((x - .045, q - .11, k + .004), (x + .045, q - .11, k + .004), (x + .045, q - .05, k + .004), (x - .045, q - .05, k + .004), 1, 1, 'polos', NOL, '#f7ecd0', False)


def toples(r, x, y, z, isi, tutup='#d8463c', s=1.0):
    r.putaran((x, y, z), (x, y + .3 * s, z), [(0, .09 * s, W(isi) * .8), (.06, .105 * s, isi), (.68, .105 * s, isi), (.7, .105 * s, '#dfe9e6'), (.86, .1 * s, '#dfe9e6'), (1, .075 * s, '#dfe9e6')], 10, ujung=False)
    r.putaran((x, y + .29 * s, z), (x, y + .36 * s, z), [(0, .088 * s), (.8, .088 * s), (1, .075 * s)], 10, w=tutup)


def galon(r, x, z, y=0):
    b = '#6fa8d6'
    if r.jauh:
        return r.putaran((x, y, z), (x, y + .52, z), [(0, .14, b), (.72, .145, b), (.88, .05, b), (1, .045, '#3f6f9e')], 8, paksa=True)
    lekuk, terang = '#5790c2', '#8bbde4'
    gelang = [q for t in (.2, .34, .48, .62) for q in ((t - .032, .145, b), (t - .013, .1405, b), (t, .1365, lekuk), (t + .013, .1405, b), (t + .032, .145, b))]
    r.putaran((x, y, z), (x, y + .52, z), [(0, .118, '#4f86b8'), (.012, .132, '#4f86b8'), (.035, .142, b), (.06, .145, b)] + gelang + [(.7, .1445, b), (.745, .138, terang), (.79, .12, terang), (.83, .092, terang), (.862, .066, b), (.88, .054, b), (.9, .049, b), (.93, .0485, b)], 20)
    # tutup bersegel
    r.putaran((x, y + .476, z), (x, y + .524, z), [(0, .051, '#35618e'), (.1, .0545, '#3f6f9e'), (.62, .0545, '#4a7dae'), (.86, .051, '#4a7dae'), (1, .042, '#4a7dae')], 18)


def drum(r, x, z, w='#4e7a8f'):
    if r.jauh:
        return r.putaran((x, 0, z), (x, .82, z), [(0, .262, w), (1, .262, w)], 10, paksa=True)
    gelap, karat = W(w) * .78, W('#8a6a50')
    sabuk = lambda t: [(t - .022, .26, w), (t - .011, .266, w), (t, .2725, W(w) * 1.08), (t + .011, .266, w), (t + .022, .26, w)]
    r.putaran((x, 0, z), (x, .82, z), [(0, .262, karat), (.008, .268, karat), (.018, .268, gelap), (.027, .261, gelap), (.06, .26, w), *sabuk(.34), *sabuk(.66), (.96, .26, w), (.974, .261, gelap), (.982, .268, gelap), (.993, .268, w), (1, .263, w)], 32, ujung=False)
    # tutup cekung dengan dua sumbat
    r.putaran((x, .82, z), (x, .8, z), [(0, .263, w), (.3, .256, w), (1, .25, gelap)], 32, ujung=False, dalam=True)
    r.putaran((x, .795, z), (x, .8015, z), [(0, .252, gelap), (.5, .2, w), (1, .004, w)], 32, ujung=False)
    for a, q in ((.15, .03), (-.14, .02)):
        r.putaran((x + a, .796, z + .06), (x + a, .814, z + .06), [(0, q, '#3b4a52'), (.75, q, '#5b6a72'), (1, q * .8, '#5b6a72')], 12)


def krat_botol(r, x, y, z, w):
    w = W(w)
    tajam = r.ringan
    r.ringan = r.jauh  # dari dekat rusuknya tumpul
    for a, b in (((0, .04, 0), (.42, .06, .32)), ((0, .27, .15), (.42, .1, .02)), ((0, .27, -.15), (.42, .1, .02)), ((.2, .27, 0), (.02, .1, .32)), ((-.2, .27, 0), (.02, .1, .32)), ((0, .12, .15), (.42, .06, .02)), ((.2, .12, 0), (.02, .06, .32))):
        r.kotak(V(x, y, z) + V(*a), b, 'polos', w)
    for sx in (-1, 1):
        for sz in (-1, 1):
            r.kotak((x + sx * .2, y + .16, z + sz * .15), (.032, .302, .032), 'polos', w * .85)
    r.ringan = tajam
    for i in range(4):
        for j in range(3):
            c = (x - .14 + i * .094, z - .09 + j * .09)
            r.putaran((c[0], y + .06, c[1]), (c[0], y + .315, c[1]), [(0, .033, '#33582f'), (.55, .033, '#3f6b3a'), (.68, .03, '#47753f'), (.8, .019, '#5a8b50'), (.88, .0145, '#5a8b50'), (1, .0135, '#47753f')], 8, ujung=False)
            r.putaran((c[0], y + .306, c[1]), (c[0], y + .331, c[1]), [(0, .0175, '#a8842f'), (.45, .0172, '#d9b45c'), (.85, .015, '#e6c66e'), (1, .009, '#e6c66e')], 8)


def sandal(r, x, y, z, c, ry=0.0):
    """Sepasang sandal jepit: tapak lonjong berujung bulat dan tali berbentuk V."""
    def isi():
        if r.jauh:
            return [r.muka([(s * .06 - .039, .022, s * .02 + .11), (s * .06 + .039, .022, s * .02 + .11), (s * .06 + .039, .022, s * .02 - .11), (s * .06 - .039, .022, s * .02 - .11)], [(0, 1, 2, 3)], [(0, 1, 0)] * 4, np.zeros((4, 2)), W(c), 'polos', False) for s in (-1, 1)]
        tali = W(c) * .5
        for s in (-1, 1):
            cx, cz = s * .06, s * .02
            r.kotak((cx, .012, cz), (.078, .022, .15), 'polos', c, .004)
            r.silinder((cx, .001, cz + .075), (cx, .023, cz + .075), .046, n=10, w=c)
            r.silinder((cx, .001, cz - .075), (cx, .023, cz - .075), .039, n=10, w=c)
            for q in (-1, 1):
                r.pipa([(cx, .022, cz + .07), (cx + q * .012, .05, cz + .035), (cx + q * .036, .04, cz - .02), (cx + q * .038, .022, cz - .045)], .006, 5, w=tali)
    r.pada((x, y, z), isi, ry)


def televisi(r, w=.52, layar='#58a9c9'):
    r.kotak((0, .22, 0), (w, .42, .4), 'polos', '#3b3e43', .03)
    r.kotak((0, .23, -.25), (w * .7, .3, .14), 'polos', '#2d2f33', .03)
    r.lempeng((-w * .38, .1, .203), (w * .38, .1, .203), (w * .38, .39, .203), (-w * .38, .39, .203), 1, 1, 'polos', NOL, layar, False)
    r.lempeng((-w * .38, .1, .206), (w * .2, .1, .206), (-w * .1, .25, .206), (-w * .38, .25, .206), 1, 1, 'polos', NOL, W(layar) * 1.5, False)
    cahaya(r, (0, .245, .204), w * .76, .29, layar)


def poster(r, x, y, z, w, h, c1, c2):
    r.lempeng((x - w / 2, y - h / 2, z), (x + w / 2, y - h / 2, z), (x + w / 2, y + h / 2, z), (x - w / 2, y + h / 2, z), 1, 1, 'polos', NOL, c1, False)
    r.putaran((x, y - h * .1, z), (x, y - h * .1, z + .006), [(0, w * .32), (1, w * .32)], 10, w=c2)
    r.lempeng((x - w * .4, y + h * .28, z + .004), (x + w * .4, y + h * .28, z + .004), (x + w * .4, y + h * .42, z + .004), (x - w * .4, y + h * .42, z + .004), 1, 1, 'polos', NOL, '#f5e8c8', False)


# ---------- rumah warga Tipe C ----------
def rumah_c(r):
    y0, X, BLK, DPN, T = .3, 3.1, -3.05, 1.2, 3.2
    LT = 2.78
    BUB = (-.92, 6.75)
    depan = mulus([BUB, (.3, 5.86), (1.35, 5.26), (2.45, 4.96), (3.65, 4.72)], 3)
    belakang = mulus([BUB, (-1.9, 6.02), (-2.9, 5.26), (-3.75, 4.62)], 3)
    atap = lambda z: np.interp(z, depan[:, 0], depan[:, 1]) if z > BUB[0] else np.interp(-z, -belakang[:, 0], belakang[:, 1])
    r.kotak((0, y0 / 2 - .04, .025), (7.24, y0 + .06, 6.47), 'semen', .92)
    r.lempeng((-3.5, y0, T - .05), (3.5, y0, T - .05), (3.5, y0, DPN), (-3.5, y0, DPN), 12, 4, 'ubin', lambda p: (p[0] / 1.2, p[2] / 1.2))
    r.kotak((0, .07, T + .3), (1.7, .15, .52), 'semen', 1.0)
    # bawah: tembok, atas: papan
    sisi = [((-X, DPN), (X, DPN)), ((X, DPN), (X, BLK)), ((X, BLK), (-X, BLK)), ((-X, BLK), (-X, DPN))]
    for i, (a, b) in enumerate(sisi):
        dinding(r, a, b, lambda q: LT, y0, 'tembok_bata', geser=i * 1.7, lapis=6)
        dinding(r, a, b, lambda q: atap(q[1]) - .07, LT, 'kayu', lapis=6, w=.7, skala=1.1)
        papan_dinding(r, a, b, LT + .1, min(atap(a[1]), atap(b[1])) - .12)
    for x in (-X, X):
        for z in (DPN, BLK):
            r.kotak((x, (LT + atap(z)) / 2, z), (.15, atap(z) - LT - .1, .15), 'kayu', .78)
        r.kotak((x * 1.012, (LT + atap(-.9)) / 2, -.92), (.1, atap(-.9) - LT - .2, .12), 'kayu', .78)
    # atap
    L = 3.75
    for pr, s in ((depan, 1), (belakang, -1)):
        r.genteng(pr, -L, L, melebar=.12 if s > 0 else .04, seed=12 + s)
        ruas = np.concatenate([pr[:-1:2], pr[-1:]]) if r.jauh else pr
        for i in range(len(ruas) - 1):
            (z0, h0), (z1, h1) = ruas[i], ruas[i + 1]
            a, b, c, e = (-L, h0 - .035, z0), (L, h0 - .035, z0), (L, h1 - .035, z1), (-L, h1 - .035, z1)
            r.lempeng(*((a, b, c, e) if s > 0 else (b, a, e, c)), 2 if r.jauh else 4, 1, 'kayu', UVK, .6)
            for x in (-L + .02, L - .02):
                r.balok((x, h0 - .07, z0), (x, h1 - .07, z1), .2, .07, 'kayu', .8)
        acak.uniform(0, 1, (len(pr) - len(ruas)) * 4)  # jatah acak papan yang dilewati, supaya bangunan sesudahnya sama
        r.kotak((0, pr[-1][1] - .1, pr[-1][0]), (2 * L + .2, .19, .07), 'kayu', .86)
    r.bubungan((-L - .05, BUB[1] + .03, BUB[0]), (L + .05, BUB[1] + .03, BUB[0]))
    r.kotak((0, BUB[1] + .17, BUB[0]), (.3, .2, .3), 'genteng', '#c55c36')
    for s in (-1, 1):
        for z in (-2.95, -1.0, 1.1):
            r.kotak((s * (X + .3), atap(z) - .18, z), (.66, .13, .13), 'kayu', .78)
    # balkon
    r.kotak((0, LT - .05, (DPN + T) / 2), (6.9, .08, T - DPN), 'kayu', .9)
    r.kotak((0, LT - .16, T - .12), (7.0, .17, .13), 'kayu', .85)
    for x in np.linspace(-3.2, 3.2, 8):
        r.kotak((x, LT - .14, (DPN + T) / 2 + .05), (.08, .1, T - DPN + .1), 'kayu', .75)
    for s in (-1, 1):
        tiang(r, s * 3.28, T - .2, y0, LT - .2)
        r.kotak((s * 3.28, (LT + atap(T - .2)) / 2, T - .2), (.14, atap(T - .2) - LT - .1, .14), 'kayu', .92)
        r.balok((s * 3.28, LT - .75, T - .2), (s * 2.7, LT - .2, T - .2), .08, .08, 'kayu', .84)
        r.balok((s * 3.28, atap(3) - .75, T - .2), (s * 2.7, atap(3) - .15, T - .2), .08, .08, 'kayu', .84)
        pagar_teras(r, (s * 3.28, LT, DPN + .06), (s * 3.28, LT, T - .26))
    r.kotak((0, atap(T - .2) - .14, T - .2), (6.9, .15, .12), 'kayu', .88)
    pagar_teras(r, (-3.2, LT, T - .2), (3.2, LT, T - .2))
    # bukaan
    r.pada((.75, y0, DPN), lambda: pintu(r, angin=True, h=1.95))
    r.pada((-1.4, y0 + 1.35, DPN), lambda: jendela(r, .95, 1.0))
    r.pada((.75, LT, DPN + .03), lambda: pintu(r, .86, 1.85, False))
    r.pada((-1.3, LT + 1.25, DPN + .03), lambda: jendela(r, .9, .95, tertutup=True))
    r.pada((-1.7, LT + 1.3, BLK - .03), lambda: jendela(r, .8, .95), np.pi)
    r.pada((1.3, y0 + 1.35, BLK), lambda: jendela(r, .85, .95, tertutup=True), np.pi)
    r.pada((X + .03, LT + 1.25, .35), lambda: jendela(r, .85, 1.0, .1), np.pi / 2)
    r.pada((X + .03, LT, -1.55), lambda: pintu(r, .84, 1.85, False, False), np.pi / 2)
    r.pada((-X - .03, LT + 1.25, -.9), lambda: jendela(r, .85, 1.0, .1), -np.pi / 2)
    # tangga samping
    # alas semen di bawah tangga, sedikit lebih rendah dari lantai supaya permukaannya tidak bertumpuk
    r.kotak((X + .825, y0 / 2 - .045, .3), (.65, y0 + .05, 5.3), 'semen', .9)
    a, b = V(0, y0 - .02, 2.45), V(0, LT - .04, -.75)
    for x in (X + .14, X + .98):
        r.balok(a + V(x, 0, 0), b + V(x, 0, 0), .2, .06, 'kayu', .82)
        r.balok(a + V(x, .85, 0), b + V(x, .85, 0), .06, .07, 'kayu', .9)
        for t in np.linspace(0, 1, 9):
            r.kotak(a + (b - a) * t + V(x, .45, 0), (.045, .82, .045), 'kayu', .84)
    for i in range(12):
        r.kotak(a + (b - a) * (i + .5) / 12 + V(X + .56, .06, 0), (.8, .04, .26), 'kayu', acak.uniform(.92, 1.06))
    r.kotak((X + .56, LT - .05, -1.45), (.98, .08, 1.45), 'kayu', .9)
    for x, z in ((X + 1.0, -.76), (X + 1.0, -2.14)):
        r.kotak((x, LT / 2 + .43, z), (.11, LT + .86, .11), 'kayu', .85)
    pagar_teras(r, (X + 1.0, LT, -2.1), (X + 1.0, LT, -.8))
    pagar_teras(r, (X + .1, LT, -2.14), (X + .95, LT, -2.14))
    # isi
    r.pada((-1.6, y0, DPN + .45), lambda: bangku_kecil(r))
    r.pada((-2.3, LT - .22, T - .55), lambda: sangkar(r))
    r.pada((2.1, y0 + 1.5, DPN), lambda: meteran(r))
    for x, j, c in ((-3.3, 0, '#8fb9a5'), (-2.9, 1, '#d4574a'), (-2.5, 1, '#e3b13e')):
        r.pada((x, 0, T + .28), lambda: pot(r, j, c, 1.05))
    r.pipa([(-X + .15, LT, BLK - .06), (-X + .15, .1, BLK - .06)], .05, 7, w='#8f9699')


# ---------- warung ----------
def warung(r):
    y0, X, B, D = .18, 2.7, -2.3, 1.1
    atap = lambda z: 3.75 + (z - 2.1) * .2
    r.tetap = {'seng', 'anyaman'}
    r.kotak((0, y0 / 2 - .03, .15), (6.4, y0 + .06, 5.5), 'semen', .97)
    seng(r, 2.1, atap(2.1) + .06, -2.95, atap(-2.95) + .06, -3.2, 3.2)
    for x in np.linspace(-2.95, 2.95, 6):
        r.balok((x, atap(2.05) - .04, 2.05), (x, atap(-2.9) - .04, -2.9), .12, .08, 'kayu', .78)
    # rangka
    for x in (-X, 0, X):
        for z in (B, D):
            if x or z == B:
                r.kotak((x, (y0 + atap(z)) / 2 - .05, z), (.15, atap(z) - y0 - .1, .15), 'kayu', .82)
    for z in (B, D):
        r.kotak((0, atap(z) - .16, z), (2 * X + .3, .14, .14), 'kayu', .82)
    # samping dan belakang: papan di bawah, gedek di atas
    for a, b in (((X, D), (X, B)), ((X, B), (-X, B)), ((-X, B), (-X, D))):
        papan_dinding(r, a, b, y0, 1.05, .22, 1.15)
        dinding(r, a, b, lambda q: atap(q[1]) - .1, 1.05, 'anyaman', lapis=2, skala=1.0)
        r.balok((a[0], 1.08, a[1]), (b[0], 1.08, b[1]), .1, .14, 'kayu', .8)  # lebih tebal dari dinding dalamnya, supaya permukaannya tidak berebut tampil
    for s in (-1, 1):
        r.kotak((s * X, 1.9, -.6), (.1, 1.6, .1), 'kayu', .8)
    ruang(r, -X + .04, X - .04, y0, 2.75, B + .06, D, w=1.0)
    r.lempeng((-X, y0 + .005, D), (X, y0 + .005, D), (X, y0 + .005, B), (-X, y0 + .005, B), 4, 3, 'semen', lambda p: (p[0] / 2, p[2] / 2), .75)
    # muka atas dan papan nama (tulisannya dipasang di game)
    papan_dinding(r, (-X, D), (X, D), 2.62, atap(D) - .1, .2, 1.3)
    r.kotak((0, 3.08, D + .06), (2.9, .62, .05), 'kayu', 1.25)
    for s in (-1, 1):
        r.kotak((0, 3.08 + s * .32, D + .08), (3.0, .05, .07), 'kayu', .75)
    terpal(r, D + .02, 2.8, 2.5, 2.5, -2.95, 2.95, '#3f78b8')
    for x in (-2.7, 2.7):
        r.balok((x, 2.1, D), (x, 2.46, 2.42), .06, .06, 'kayu', .85)
    # meja depan
    r.kotak((-.75, .62, D - .02), (3.7, .86, .1), 'kayu', .85)
    for i in range(12):
        r.kotak((-2.45 + i * .309, .62, D + .04), (.295, .84, .03), 'kayu', acak.uniform(1.1, 1.3))
    r.kotak((-.75, 1.08, D - .05), (3.8, .07, .55), 'kayu', 1.05)
    # dari dekat, dagangannya dirakit di game (src/world/isiWarung.ts) supaya bisa berkurang. Yang di sini hanya untuk jarak jauh
    for i, (c, t) in enumerate((('#d9a45c', '#d8463c'), ('#e9c46a', '#d8463c'), ('#c98548', '#d8463c'), ('#e8d3a0', '#3f86c9'), ('#d58f6a', '#3f86c9'), ('#8a5a35', '#e3b13e')) if r.jauh else ()):
        toples(r, -2.35 + i * .29, 1.115, D + .04, c, t)
    # kaleng kerupuk biru
    # berdiri di atas dua ganjal kayu: buku utang Mbah diselipkan di celahnya
    for x in (-.545, -.255):
        r.kotak((x, 1.135, D), (.035, .045, .3), 'kayu', .7)
    r.kotak((-.4, 1.375, D), (.34, .44, .32), 'polos', '#3f78b8')
    r.lempeng((-.52, 1.245, D + .165), (-.28, 1.245, D + .165), (-.28, 1.465, D + .165), (-.52, 1.465, D + .165), 1, 1, 'polos', NOL, '#f0d9a4', False)
    if r.jauh:
        r.kotak((.3, 1.2, D), (.5, .16, .34), 'kayu', 1.1)
    for i in range(6 if r.jauh else 0):
        r.kotak((.12 + i * .075, 1.3, D + .02), (.06, .06, .28), 'polos', JAJAN[(i * 3) % 8])
    # renceng
    r.balok((-2.6, 2.52, D - .02), (2.6, 2.52, D - .02), .04, .04, 'kayu', .8)
    for i in range(15):
        if 5 < i < 8:
            continue
        if r.jauh:
            renceng(r, -2.5 + i * .165 + (1.35 if i > 7 else 0), 2.5, D + .02, 4 + (i * 7) % 3, JAJAN[(i * 5) % 8])
        else:
            acak.uniform(size=2 * (4 + (i * 7) % 3))  # urutan angka acaknya tetap, jadi bangunan lain tidak ikut berubah
    # rak dalam
    for y in (.75, 1.25, 1.75, 2.25):
        r.kotak((0, y, B + .3), (5.1, .05, .42), 'kayu', .85)
        for i in range(21 if r.jauh else 0):
            h = .16 + (i * 7 % 4) * .06
            r.kotak((-2.4 + i * .24, y + .03 + h / 2, B + .33), (.19, h, .24), 'polos', W(JAJAN[(i * 3 + int(y * 4)) % 8]) * .85)
    cahaya(r, (0, 1.6, B + .56), 5.2, 2.2, '#8a5c26')
    r.putaran((.6, 2.5, .2), (.6, 2.36, .2), [(0, .02, '#fff3cf'), (.5, .055, '#fff3cf'), (1, .02, '#fff3cf')], 8)
    # timbangan gantung
    r.pipa([(2.82, 2.36, 1.9), (2.82, 2.05, 1.9)], .01, 4, w='#777f83')
    r.putaran((2.82, 1.88, 1.85), (2.82, 1.88, 1.96), [(0, .17, '#9aa3a6'), (.85, .17, '#c9cfd0'), (.9, .15, '#f2efe4'), (1, .15, '#f2efe4')], 16)
    r.kotak((2.82, 1.92, 1.965), (.012, .12, .006), 'polos', '#c0392b')
    r.pipa([(2.82, 1.7, 1.9), (2.82, 1.5, 1.9), (2.86, 1.42, 1.9), (2.8, 1.38, 1.9)], .012, 4, w='#777f83')
    # luar
    r.pada((-1.4, y0, 2.2), lambda: bangku_kecil(r, 1.8, True))
    # galon berjajar di samping, bukan di jalan masuknya
    for z in (-.4, -.75, -1.1):
        galon(r, X + .3, z, y0)
    r.pada((0, y0, 0), lambda: drum(r, 2.56, 2.43))
    for i, c in enumerate(('#c23b33', '#2f6fb0')):
        krat_botol(r, X + .34, y0 + i * .34, .55, c)
    galon(r, X + .3, -.05, y0)
    r.pada((0, 2.05, B - .02), lambda: kisi(r, (-1.3, 0, .04), .8, .42, 5), np.pi)
    if r.jauh:  # termos es dan karung jagung di depan meja, di tempat yang sama dengan isiWarung.ts
        r.kotak((-.16, y0 + .335, 1.52), (.4, .04, .3), 'kayu', .9)
        for x in (-.16, .16):
            r.tipis((-.16 + x, y0 + .16, 1.52), (.045, .32, .2), .7, muka=3)
        r.kotak((-.16, y0 + .5, 1.52), (.36, .29, .26), 'polos', '#f4f6f6')
        r.kotak((-.16, y0 + .665, 1.52), (.375, .055, .275), 'polos', '#2f7fc0')
        r.kotak((.085, y0 + .15, 1.54), (.04, .3, .27), 'polos', '#2f7fc0')
        r.putaran((-2.4, y0, 1.56), (-2.4, y0 + .46, 1.56), [(0, .19, '#d9c49a'), (.2, .222, '#d9c49a'), (.93, .19, '#d9c49a'), (1, .21, '#d9c49a'), (1.001, .002, '#d9a52a')], 7, paksa=True)


# ---------- rental PS ----------
def rental(r):
    y0, X, B, D = .2, 3.2, -2.9, 1.5
    BUB, DP, BL = (-.7, 4.75), (2.35, 3.05), (-3.45, 2.95)
    atap = lambda z: np.interp(z, [BL[0], BUB[0], DP[0]], [BL[1], BUB[1], DP[1]])
    r.kotak((0, y0 / 2 - .03, 0), (7.0, y0 + .06, 6.4), 'semen', .95)
    r.kotak((0, .05, 3.42), (1.6, .11, .5), 'semen', 1.02)
    for a, b, g in (((X, D), (X, B), 0), ((X, B), (-X, B), 2.2), ((-X, B), (-X, D), 1.1)):
        dinding(r, a, b, lambda q: atap(q[1]) - .06, y0, 'tembok', geser=g, lapis=8)
    # muka: dua pilar pendek dan balok atas, tengahnya terbuka
    for a, b in (((-X, D), (-2.5, D)), ((2.5, D), (X, D))):
        dinding(r, a, b, lambda q: 3.4, y0, 'tembok', lapis=6)
    dinding(r, (-2.5, D), (2.5, D), lambda q: 3.42, 2.5, 'tembok', geser=.4, lapis=2)
    ruang(r, -X + .06, X - .06, y0, 2.9, B + .08, D, 'plester', .82, lambda p: ((p[0] + p[2]) / 5, p[1] / 5))
    r.lempeng((-X, y0 + .005, D), (X, y0 + .005, D), (X, y0 + .005, B), (-X, y0 + .005, B), 5, 4, 'ubin', lambda p: (p[0] / 1.2, p[2] / 1.2), .85)
    # atap: seng, dengan genteng di kedua tepi
    L = 3.55
    seng(r, *BUB, *DP, -L + .55, L - .55)
    seng(r, *BUB, *BL, -L, L)
    for s in (-1, 1):
        x = sorted((s * L, s * (L - .6)))
        r.genteng([BUB, DP], *x, seed=30 + s)
        for a, b in ((BUB, DP), (BUB, BL)):
            r.balok((s * (L - .03), a[1] - .1, a[0]), (s * (L - .03), b[1] - .1, b[0]), .2, .07, 'kayu', .8)
        for z in (-2.7, BUB[0], 1.2):
            r.kotak((s * (X + .2), atap(z) - .17, z), (.5, .13, .13), 'kayu', .78)
        r.lempeng(*[(x[0], BUB[1] - .03, BUB[0]), (x[1], BUB[1] - .03, BUB[0]), (x[1], DP[1] - .03, DP[0]), (x[0], DP[1] - .03, DP[0])], 1, 2, 'kayu', UVK, .6)
    r.bubungan((-L - .05, BUB[1] + .06, BUB[0]), (L + .05, BUB[1] + .06, BUB[0]), .13)
    r.kotak((0, DP[1] - .08, DP[0]), (2 * L, .15, .06), 'kayu', .85)
    # papan nama berbingkai di atas atap
    r.kotak((0, 3.95, 2.02), (4.5, .95, .08), 'polos', '#35648f')
    for x in (-1.8, 1.8):
        r.balok((x, 4.0, 1.98), (x, 4.0, .75), .06, .06, 'kayu', .8)
        r.balok((x, 3.45, 1.98), (x, 3.15, 2.1), .06, .06, 'kayu', .8)
    terpal(r, D + .03, 2.72, 2.85, 2.38, -3.1, 3.1, '#3f78b8', '#e8e1cf')
    for x in (-2.95, 2.95):
        r.balok((x, 2.05, D), (x, 2.36, 2.76), .06, .06, 'kayu', .85)
    # pintu lipat besi yang terbuka
    for s in (-1, 1):
        for i in range(7):
            r.kotak((s * (2.46 - i * .075), 1.35, D + .03 + (i % 2) * .05), (.05, 2.28, .03), 'polos', W('#4f86a0') * (.85 + .25 * (i % 2)))
    r.kotak((0, 2.5, D + .03), (5.0, .1, .12), 'polos', '#3d6b82')
    # isi: meja rendah, TV, konsol, karpet
    for i, (x, z, a) in enumerate(((-1.75, B + .5, 0), (-.55, B + .5, 0), (.65, B + .5, 0), (1.85, B + .5, 0), (-X + .55, -.6, np.pi / 2), (X - .55, -.6, -np.pi / 2))):
        def meja():
            r.kotak((0, .4, 0), (.95, .05, .55), 'kayu', .95)
            for sx in (-1, 1):
                r.kotak((sx * .42, .2, 0), (.05, .4, .5), 'kayu', .8)
            r.kotak((0, .17, .02), (.85, .04, .5), 'kayu', .85)
            r.pada((0, .42, 0), lambda: televisi(r, layar=['#58a9c9', '#e0813f', '#62b35c', '#c95f86', '#e3c04a', '#6f7fd0'][i]))
            r.kotak((-.12, .22, .08), (.32, .07, .24), 'polos', '#a9adb2')
            r.pada((.2, .19, .15), lambda: r.kotak((0, .02, 0), (.16, .035, .09), 'polos', '#4a4d52'))
        r.pada((x, y0, z), meja, a)
    for x, c in ((-1.2, '#d9bb5a'), (1.3, '#c9875a')):
        r.kotak((x, y0 + .015, -.6), (2.0, .02, 1.3), 'polos', c)
        r.kotak((x, y0 + .018, -.6), (1.7, .02, 1.0), 'polos', W(c) * 1.2)
    for x, w, h, a, b in ((-2.3, .5, .7, '#d8463c', '#f0b93a'), (-1.1, .6, .75, '#3f5fa8', '#e98a4a'), (.1, .5, .65, '#e3b13e', '#4f8f5a'), (1.2, .55, .7, '#7a4a8a', '#e9a5b5'), (2.3, .5, .7, '#3f86a8', '#f0e0b0')):
        poster(r, x, 2.05, B + .1, w, h, a, b)
    for i in range(7):
        renceng(r, 1.35 + i * .16, 2.42, D - .12, 3 + i % 3, JAJAN[(i * 3) % 8])
    cahaya(r, (0, 1.55, B + .11), 2 * X - .2, 2.6, '#4a5566')
    for s in (-1, 1):
        r.pada((s * (X - .08), 1.55, (B + D) / 2), lambda: cahaya(r, (0, 0, 0), D - B - .1, 2.6, '#4a5566'), -s * np.pi / 2)
    # teras
    r.pada((-2.0, y0, 2.5), lambda: bangku_kecil(r, 1.7))
    r.pada((X + .35, 0, .3), lambda: bangku_kecil(r, 1.7), np.pi / 2)
    r.pada((2.85, 1.6, D), lambda: meteran(r))
    def papan_tulis():
        R = putar((1, 0, 0), -.2)
        r.kotak((0, .5, 0), (.62, 1.0, .04), 'kayu', .8, rot=R)
        r.kotak((0, .52, .022), (.52, .86, .03), 'polos', '#33413a', rot=R)
        r.kotak((0, .48, -.24), (.5, .96, .03), 'kayu', .7, rot=putar((1, 0, 0), .24))
    r.pada((2.45, y0, 2.45), papan_tulis, -.25)
    for i, c in enumerate(('#d0508a', '#3f86c9', '#c8504a', '#5fae4d', '#e3b13e', '#4a5fb0')):
        sandal(r, -1.3 + i * .3 + (.75 if i > 2 else 0), 0, 3.38 + .08 * (i % 2), c, acak.uniform(-.5, .5))
    r.pipa([(X - .1, 2.9, B - .06), (X - .1, .1, B - .06)], .05, 7, w='#8f9699')
    for s, a in ((1, np.pi / 2), (-1, -np.pi / 2)):
        r.pada((s * X, 2.0, -.6), lambda: kisi(r, (0, 0, .03), .85, .4, 6), a)


# ---------- pos ronda ----------
def pos_ronda(r):
    X, Z, L = 1.5, 1.15, .62
    b = '#cfa55c'
    puncak, tepi = 3.35, 2.5
    for x in (-X, X):
        for z in (-Z, Z):
            r.kotak((x, .1, z), (.34, .22, .34), 'semen', 1.0)
            r.bambu((x, .15, z), (x, tepi + .12, z), .06, b, 9)
        r.bambu((x, tepi + .1, -Z - .45), (x, tepi + .1, Z + .45), .045, b)
        for s in (-1, 1):
            r.bambu((x, tepi + .02, s * 1.6), (x, puncak - .02, 0), .04, b)
        r.bambu((x, tepi + .1, 0), (x, puncak, 0), .04, b)
    r.bambu((-X - .4, puncak - .04, 0), (X + .4, puncak - .04, 0), .045, b)
    for z in (-Z, Z):
        r.bambu((-X - .3, tepi + .02, z), (X + .3, tepi + .02, z), .045, b)
        r.bambu((-X - .15, L - .08, z), (X + .15, L - .08, z), .05, b)
    for i in range(20):
        z = -Z + .02 + i * (2 * Z - .04) / 19
        r.silinder((-X - .1, L, z), (X + .1, L, z), .058, n=6, w=W('#d9b56c') * acak.uniform(.86, 1.08))
    # pagar tiga sisi
    for a, c in (((-X, -Z), (X, -Z)), ((-X, -Z), (-X, Z)), ((X, -Z), (X, Z))):
        a, c = V(a[0], L, a[1]), V(c[0], L, c[1])
        r.bambu(a + V(0, .6, 0), c + V(0, .6, 0), .035, b)
        r.bambu(a + V(0, .16, 0), c + V(0, .16, 0), .028, b)
        n = round(np.linalg.norm(c - a) / .2)
        for i in range(1, n):
            p = a + (c - a) * i / n
            r.silinder(p + V(0, .16, 0), p + V(0, .6, 0), .02, n=5, w=W(b) * acak.uniform(.88, 1.08))
    for s in (-1, 1):
        seng(r, 0, puncak + .06, s * 1.75, tepi + .1, -X - .5, X + .5)
    r.pipa([(-X - .52, puncak + .07, 0), (X + .52, puncak + .07, 0)], .06, 8, w='#8d9699')
    # tangga
    for x in (-.28, .28):
        r.bambu((x, 0, Z + .55), (x, L, Z + .05), .035, b)
    for i in range(3):
        t = (i + .6) / 3.4
        r.silinder((-.36, L * t, Z + .55 - .5 * t), (.36, L * t, Z + .55 - .5 * t), .03, n=6, w='#c4974e')
    # kentongan
    r.pipa([(X + .1, tepi, Z + .3), (X + .1, 2.2, Z + .3)], .01, 4, w='#5a4632')
    r.putaran((X + .1, 2.22, Z + .3), (X + .1, 1.45, Z + .3), [(0, .05, '#8a5a35'), (.04, .085, '#9a663c'), (.96, .085, '#9a663c'), (1, .06, '#7a4d2c')], 12)
    r.kotak((X + .1, 1.82, Z + .382), (.035, .46, .02), 'polos', '#33241a')
    # tikar, termos, dan gelas kopi
    r.kotak((.2, L + .07, -.1), (1.9, .015, 1.3), 'anyaman', V(1.05, .8, .75))
    r.putaran((-1.1, L + .06, -.7), (-1.1, L + .42, -.7), [(0, .075, '#b8453c'), (.7, .075, '#b8453c'), (.75, .06, '#d9d4c2'), (1, .045, '#d9d4c2')], 10)
    for x in (-.85, -.68):
        r.putaran((x, L + .06, -.62), (x, L + .16, -.62), [(0, .03, '#4a3222'), (.7, .036, '#4a3222'), (1, .038, '#dfe9e6')], 8)
    r.putaran((0, puncak - .3, 0), (0, puncak - .46, 0), [(0, .02, '#fff3cf'), (.5, .055, '#fff3cf'), (1, .02, '#fff3cf')], 8)


# ---------- musala ----------
HIJAU_ATAP = ('#4f9a5c', '#458d53', '#5aa768', '#3f844c', '#52a05f')


def limas(r, y0, y1, w0, w1, seed):
    """Atap limas persegi: dari setengah lebar w0 di atas (y0) ke w1 di tepi bawah (y1)."""
    prof = np.array([(w0, y0), ((w0 + w1) / 2, (y0 + y1) / 2 - .06), (w1, y1)])
    for k in range(4):
        def sisi():
            r.genteng(prof, -w1, w1, .27, .33, seed=seed + k, palet=HIJAU_ATAP, batas=lambda t: w0 + (w1 - w0) * t)
            r.lempeng((-w0, y0 - .06, w0), (w0, y0 - .06, w0), (w1, y1 - .04, w1), (-w1, y1 - .04, w1), 4, 3, 'kayu', UVK, .7)
            r.lempeng((-w1, y1 - .06, w1 - .02), (w1, y1 - .06, w1 - .02), (w0, y0 - .1, w0), (-w0, y0 - .1, w0), 4, 3, 'kayu', UVK, .7)
            r.kotak((0, y1 - .08, w1), (2 * w1 + .06, .16, .06), 'kayu', .95)
            p = [V(-a, b + .05, a) for a, b in prof]
            r.bubungan(p[0], p[1], .09, w='#458d53')
            r.bubungan(p[1], p[2] + V(-.05, -.02, .05), .09, w='#458d53')
        r.pada((0, 0, 0), sisi, k * np.pi / 2)


def titik_lengkung(w, h, n=6):
    """Garis lengkung runcing dari kiri bawah ke kanan bawah, bagian tegaknya sampai 55% tinggi."""
    k = [(-w / 2, 0), (-w / 2, h * .55)]
    for i in range(1, n + 1):
        t = i / n
        k.append((-w / 2 * np.cos(t * np.pi / 2) ** .8 if i < n else 0, h * (.55 + .45 * np.sin(t * np.pi / 2) ** 1.25)))
    return k + [(-x, y) for x, y in k[-2::-1]]


def bingkai_jauh(r, k, tengah, t, z, w):
    """Bingkai lengkung untuk versi jauh: pita pipih selebar 2t di muka +z."""
    k = np.asarray(k, float)
    n = np.array([unit(q) for q in k - V(*tengah)])
    P = [(x, y, z) for q in zip(k - n * t, k + n * t) for x, y in q]
    F = [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(k) - 1)]
    a, b, c = (np.asarray(P[i]) for i in F[0][:3])
    if np.cross(b - a, c - a)[2] < 0:
        F = [f[::-1] for f in F]
    r.muka(P, F, [(0, 0, 1)] * len(P), np.zeros((len(P), 2)), W(w), 'kayu')


def bukaan_lengkung(r, w, h, isi='#3b2f28', kisi_kisi=False):
    k = titik_lengkung(w, h)
    P = [(x, y, .012) for x, y in k][::-1]
    r.muka(P, [tuple(range(len(P)))], [(0, 0, 1)] * len(P), np.zeros((len(P), 2)), W(isi), 'polos', False)
    r.muka([(x, y, .02) for x, y, _ in P], [tuple(range(len(P)))], [(0, 0, 1)] * len(P), np.zeros((len(P), 2)), W('#ffc772'), 'cahaya', False)
    if r.jauh:
        bingkai_jauh(r, k, (0, h * .5), .05, .095, .95)
    for a, b in zip(k[:-1], k[1:]) if not r.jauh else ():
        r.balok((*a, .04), (*b, .04), .09, .11, 'kayu', .95, (0, 0, 1))
    if kisi_kisi:
        r.kotak((0, -.03, .06), (w + .22, .08, .16), 'kayu', .9)
        for x in (-w / 4, 0, w / 4):
            if r.jauh:
                r.tipis((x, h * .45, .03), (.034, h * .88, .03), .85, muka=1)
            else:
                r.kotak((x, h * .45, .03), (.03, h * .88, .03), 'kayu', .85)


def serambi_lengkung(r, w, y0, y1, h):
    """Panel di antara dua tiang dengan lubang lengkung."""
    k = titik_lengkung(w, h, 7)[1:-1]
    for z, s in ((.06, 1), (-.06, -1)):
        P, F = [], []
        for x, y in k:
            P += [(x, y0 + y, z), (x, y1, z)]
        for i in range(len(k) - 1):
            q = i * 2
            F.append((q, q + 2, q + 3, q + 1) if s > 0 else (q, q + 1, q + 3, q + 2))
        r.muka(P, F, [(0, 0, s)] * len(P), [(p[0] / 5, p[1] / 5) for p in P], V(1.02, 1, .95), 'plester')
    if r.jauh:
        bingkai_jauh(r, [(x, y0 + y) for x, y in k], (0, y0 + h * .5), .03, .082, .95)
    for a, b in zip(k[:-1], k[1:]) if not r.jauh else ():
        r.balok((a[0], y0 + a[1], 0), (b[0], y0 + b[1], 0), .05, .16, 'kayu', .95)


def musala(r):
    y0, X, B, D, T = .4, 3.7, -3.9, 1.9, 4.1
    r.tetap = {'seng', 'plester', 'ubin'}
    r.kotak((0, y0 / 2 - .03, 0), (8.9, y0 + .06, 8.9), 'semen', .97)
    for i in range(2):
        r.kotak((0, .13 - i * .065, 4.62 + i * .34), (3.0, .26 - i * .13, .36), 'semen', 1.02)
    r.lempeng((-4.3, y0, 4.3), (4.3, y0, 4.3), (4.3, y0, D), (-4.3, y0, D), 12, 4, 'ubin', lambda p: (p[0] / 1.2, p[2] / 1.2), V(.85, 1.02, 1.0))
    Y = 3.35
    for i, (a, b) in enumerate((((-X, D), (X, D)), ((X, D), (X, B)), ((X, B), (-X, B)), ((-X, B), (-X, D)))):
        dinding(r, a, b, lambda q: Y + .5, y0, 'plester', geser=i * 1.3, lapis=6, w=(1.02, 1.0, .95))
    for x in (-X, X):
        for z in (B, D):
            r.kotak((x, (y0 + Y) / 2, z), (.2, Y - y0, .2), 'plester', 1.0, skala=5)
    # atap bertingkat
    limas(r, 5.0, 3.3, 1.75, 5.05, 40)
    for k in range(4):
        def leher():
            r.lempeng((-1.7, 4.8, 1.7), (1.7, 4.8, 1.7), (1.7, 5.65, 1.7), (-1.7, 5.65, 1.7), 4, 2, 'plester', lambda p: (p[0] / 5, p[1] / 5))
            r.kotak((0, 5.02, 1.72), (3.5, .1, .08), 'kayu', .9)
            for x in (-1.05, -.35, .35, 1.05):
                kisi(r, (x, 5.32, 1.705), .42, .26, 3)
                cahaya(r, (x, 5.32, 1.73), .42, .26)
        r.pada((0, 0, 0), leher, k * np.pi / 2)
    limas(r, 7.05, 5.6, .32, 2.35, 50)
    perak = '#c3cbd0'
    r.putaran((0, 6.95, 0), (0, 7.2, 0), [(0, .5, '#8f999e'), (.5, .5, perak), (1, .42, '#8f999e')], 16)
    r.putaran((0, 7.15, 0), (0, 8.75, 0), [(0, .4, '#98a2a7'), (.08, .55, perak), (.22, .64, perak), (.36, .6, perak), (.5, .42, '#d5dbde'), (.62, .2, perak), (.72, .08, perak), (.76, .1, perak), (.8, .05, perak), (1, .025, perak)], 16)
    if r.jauh:  # bulan sabit: pita pipih
        k = [(np.cos(a), np.sin(a)) for a in np.linspace(-1.0 + np.pi / 2, 1.0 + np.pi * 1.5, 9) + .9]
        for m in (1, -1):
            r.muka([(x * q, 8.9 + y * q, m * .02) for x, y in k for q in (.138, .202)], [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)[::m] for i in range(8)], [(0, 0, m)] * 18, np.zeros((18, 2)), W(perak), 'polos', False)
    r.pipa([(np.cos(a) * .17, 8.9 + np.sin(a) * .17, 0) for a in np.linspace(-1.0 + np.pi / 2 + .0, 1.0 + np.pi * 1.5, 13) + .9], .032, 6, w=perak)
    # serambi depan
    for x in (-4.1, -1.45, 1.45, 4.1):
        r.kotak((x, y0 + .15, T), (.34, .3, .34), 'semen', 1.0)
        r.kotak((x, (y0 + Y) / 2 + .1, T), (.2, Y - y0 - .2, .2), 'kayu', 1.02)
    for x, w in ((-2.775, 2.45), (0, 2.7), (2.775, 2.45)):
        r.pada((x, 0, T), lambda: serambi_lengkung(r, w, y0, Y - .05, 2.55))
        if x:
            pagar_teras(r, (x - w / 2, y0, T), (x + w / 2, y0, T), .7, .19, 1.1)
    for s in (-1, 1):
        r.pada((s * 4.1, 0, (T + D) / 2 - .1), lambda: serambi_lengkung(r, T - D - .1, y0, Y - .05, 2.5), np.pi / 2)
        r.kotak((s * 4.1, (y0 + Y) / 2, D - .1), (.2, Y - y0, .2), 'kayu', 1.0)
        pagar_teras(r, (s * 4.1, y0, D), (s * 4.1, y0, T - .1), .7, .19, 1.1)
    # pintu dan jendela
    r.pada((0, y0, D), lambda: bukaan_lengkung(r, 1.6, 2.5))
    for x in (-2.5, 2.5):
        r.pada((x, y0 + .85, D), lambda: bukaan_lengkung(r, .85, 1.5, '#3d4a4e', True))
    for s, n in ((1, (-2.7, -1.0, .7)), (-1, (-2.7, -1.0, .7))):
        for z in n:
            r.pada((s * X, y0 + .85, z), lambda: bukaan_lengkung(r, .85, 1.5, '#3d4a4e', True), s * np.pi / 2)
    for x in (-2.2, 2.2):
        r.pada((x, y0 + .85, B), lambda: bukaan_lengkung(r, .85, 1.5, '#3d4a4e', True), np.pi)
    # menara
    mx, mz, m = 5.35, -3.3, .72
    r.kotak((mx, .15, mz), (1.8, .4, 1.8), 'semen', .97)
    for k in range(4):
        def sisi():
            r.lempeng((-m, .3, m), (m, .3, m), (m, 7.4, m), (-m, 7.4, m), 2, 12, 'plester', lambda p: (p[0] / 5 + k * .3, p[1] / 5), V(1.02, 1.0, .95))
            r.pada((0, 4.2, m), lambda: bukaan_lengkung(r, .42, .85, '#3d4a4e'))
        r.pada((mx, 0, mz), sisi, k * np.pi / 2)
    for y, w in ((5.55, 1.75), (7.4, 1.8)):
        r.kotak((mx, y, mz), (w, .2, w), 'polos', '#4f9a5c')
    for k in range(4):
        def toa():
            r.silinder((0, 0, .7), (0, 0, .86), .04, n=6, w='#7f888c')
            r.putaran((0, 0, .8), (0, 0, 1.25), [(0, .09, '#8d979b'), (.3, .1, '#a9b2b5'), (.75, .2, '#b9c1c4'), (1, .33, '#cfd5d7')], 14, ujung=False)
            r.putaran((0, 0, 1.24), (0, 0, .9), [(0, .325, '#8b9498'), (1, .06, '#4d5559')], 14, ujung=False, dalam=True)
        r.pada((mx, 6.55, mz), toa, k * np.pi / 2)
    r.putaran((mx, 7.45, mz), (mx, 9.4, mz), [(0, .5, '#458d53'), (.06, .62, '#4f9a5c'), (.2, .7, '#57a565'), (.36, .6, '#57a565'), (.5, .34, '#4f9a5c'), (.6, .1, '#4f9a5c'), (.68, .07, perak), (1, .015, perak)], 14)
    # tempat wudu
    for z in range(1):
        c = V(.72, 1.02, 1.05)
        r.kotak((-5.35, .75, -.9), (.16, 1.5, 3.4), 'ubin', c)
        r.kotak((-5.0, .09, -.9), (.9, .18, 3.4), 'ubin', c)
        r.kotak((-4.6, .2, -.9), (.12, .3, 3.4), 'ubin', c)
        for s in (-1, 1):
            r.kotak((-5.0, .55, -.9 + s * 1.7), (.9, 1.1, .12), 'ubin', c)
        for i in range(4):
            q = V(-5.27, .95, -2.1 + i * .8)
            r.pipa([q, q + V(.16, 0, 0), q + V(.2, -.08, 0)], .022, 6, w='#b9c1c4')
            r.kotak(q + V(.08, .05, 0), (.02, .05, .09), 'polos', '#9aa3a6')
    # rak dan sandal
    def rak():
        for y in (.05, .3, .55):
            r.kotak((0, y, 0), (1.1, .04, .32), 'kayu', .95)
            for i in range(4):
                sandal(r, -.4 + i * .27, y + .02, 0, ['#3f5f8a', '#c8504a', '#4a4d52', '#5fae4d'][(i + int(y * 9)) % 4])
        for x in (-.55, .55):
            r.kotak((x, .3, 0), (.04, .62, .32), 'kayu', .85)
    r.pada((-2.7, 0, 4.75), rak)
    for i in range(4):
        sandal(r, -1.9 + (i % 2) * .35, 0, 5.1 + (i // 2) * .3, ['#3f5f8a', '#c8504a', '#4a4d52', '#5fae4d'][i], acak.uniform(-.6, .6))
    r.pada((3.1, 0, 5.15), lambda: bedug(r))


def bedug(r):
    k, y = '#a5663a', 1.35
    r.putaran((0, y, -.7), (0, y, .7), [(0, .5, '#7a4a2a'), (.05, .52, k), (.25, .59, k), (.5, .62, '#b3713f'), (.75, .59, k), (.95, .52, k), (1, .5, '#7a4a2a')], 18, ujung=False)
    for s in (-1, 1):
        r.putaran((0, y, s * .68), (0, y, s * .74), [(0, .5, '#e8d5a8'), (.5, .49, '#efe0b8'), (1, .4, '#f3e7c6'), (1.001, .002, '#f3e7c6')], 18)
        for i in range(12):
            a = i / 12 * 6.2832
            r.silinder((np.cos(a) * .53, y + np.sin(a) * .53, s * .6), (np.cos(a) * .56, y + np.sin(a) * .56, s * .6), .025, n=5, w='#d9b45c')
        for q in (-1, 1):
            r.balok((q * .62, 0, s * .42), (-q * .42, 1.12, s * .42), .1, .08, 'kayu', .85)
        r.balok((-.4, .4, s * .42), (.4, .4, s * .42), .07, .06, 'kayu', .8)
    for x in (-.5, .5):
        r.balok((x, .22, -.42), (x, .22, .42), .07, .06, 'kayu', .8)
    # gelang rotan pengikat kulit dan pasak di antaranya
    for z in (-.3, .3):
        r.putaran((0, y, z - .03), (0, y, z + .03), [(0, .605, '#5f3a22'), (.5, .625, '#6f4528'), (1, .605, '#5f3a22')], 18, ujung=False)
    # pemukul: ujung gagangnya di tanah, kepalanya yang berbalut kain bersandar di kulit bedug
    r.silinder((.6, .01, 1.06), (.27, .92, .845), .024, .02, 8, w='#8a5a35')
    r.putaran((.285, .88, .855), (.225, 1.045, .82), [(0, .035, '#d9c7a0'), (.2, .075, '#e6d6b0'), (.6, .085, '#efe0b8'), (.9, .06, '#e6d6b0'), (1, .02, '#d9c7a0')], 10)
    r.putaran((.288, .87, .857), (.277, .9, .85), [(0, .04), (1, .04)], 8, w='#b0473c')


# ---------- perabot gang ----------
def roda(r, p, R, jari=8, w='#2f3033', velg='#b9c1c4', tebal=.03):
    p = np.asarray(p, float)
    t = np.linspace(0, 6.28318, 19)
    r.pipa([p + V(0, np.sin(a) * R, np.cos(a) * R) for a in t], tebal, 6, w=w)
    r.pipa([p + V(0, np.sin(a) * (R - tebal * 1.3), np.cos(a) * (R - tebal * 1.3)) for a in t], tebal * .5, 4, w=velg)
    for i in range(jari):
        a = i / jari * 6.28318
        r.pipa([p, p + V(0, np.sin(a) * (R - tebal), np.cos(a) * (R - tebal))], .006, 3, w=velg)
    r.silinder(p - V(.05, 0, 0), p + V(.05, 0, 0), .035, n=8, w=velg)


def gerobak(r):
    """Gerobak cilok, panjangnya searah z, sisi jualan di +x."""
    for x in (-.4, .4):
        for z in (-.75, .75):
            r.kotak((x, 1.15, z), (.06, 1.5, .06), 'kayu', .9)
    for y, h in ((.62, .44),):
        for x in (-.4, .4):
            for i in range(3):
                r.kotak((x, .48 + i * .15, 0), (.035, .14, 1.5), 'kayu', acak.uniform(.92, 1.08))
        for z in (-.75, .75):
            for i in range(3):
                r.kotak((0, .48 + i * .15, z), (.8, .14, .035), 'kayu', acak.uniform(.92, 1.08))
    r.kotak((0, .88, 0), (.95, .05, 1.65), 'kayu', 1.1)
    r.kotak((0, .42, 0), (.8, .04, 1.5), 'kayu', .7)
    # atap kecil
    for s in (-1, 1):
        r.kotak((s * .27, 1.99, 0), (.62, .045, 1.95), 'kayu', 1.0, rot=putar((0, 0, 1), -s * .3))
    r.kotak((0, 2.09, 0), (.1, .06, 1.97), 'kayu', .85)
    for z in (-.75, .75):
        r.kotak((0, 1.86, z), (.8, .08, .05), 'kayu', .85)
    # etalase dan panci
    r.kotak((0, 1.05, .4), (.6, .3, .55), 'polos', '#cfe3e4')
    for x in (-.31, .31):
        for z in (.12, .68):
            r.kotak((x, 1.06, z), (.03, .34, .03), 'polos', '#8f9ba0')
    for i in range(12):
        r.putaran((.305, .96 + (i // 6) * .12, .18 + (i % 6) * .09), (.33, .96 + (i // 6) * .12, .18 + (i % 6) * .09), [(0, .03), (1, .01)], 6, w='#d9a066')
    r.putaran((0, .9, -.35), (0, 1.14, -.35), [(0, .2, '#9aa3a6'), (.1, .23, '#b9c1c4'), (.9, .23, '#c9cfd2'), (1, .245, '#dfe4e5')], 14)
    r.putaran((0, 1.13, -.35), (0, 1.22, -.35), [(0, .24, '#c9cfd2'), (.6, .15, '#d5dadc'), (1, .02, '#d5dadc')], 14)
    r.silinder((0, 1.2, -.35), (0, 1.26, -.35), .025, n=6, w='#33373a')
    for i, c in enumerate(('#c23b33', '#5a3524', '#e3a93a')):
        r.putaran((-.3, .9, -.05 + i * .0 - .62 + i * .13), (-.3, 1.12, -.62 + i * .13), [(0, .035, c), (.7, .035, c), (.85, .015, c), (1, .012, '#f0ece0')], 7)
    for s in (-1, 1):
        roda(r, (s * .5, .34, .35), .34)
        r.balok((s * .36, .72, .7), (s * .36, .8, 1.25), .05, .05, 'kayu', .85)
        r.kotak((s * .34, .2, -.62), (.06, .42, .06), 'kayu', .85)
    r.silinder((-.4, .8, 1.24), (.4, .8, 1.24), .025, n=7, w='#6f4a2e')


def telepon_umum(r):
    b, g = '#2f74b8', '#7d868a'
    r.kotak((0, .04, 0), (.45, .08, .45), 'semen', .95, .02)
    r.kotak((0, .55, -.08), (.14, 1.0, .12), 'polos', g, .02)
    r.kotak((0, 1.42, -.16), (.66, .95, .05), 'polos', b, .02)
    for s in (-1, 1):
        r.kotak((s * .315, 1.42, .06), (.04, .95, .42), 'polos', b, .015)
    r.kotak((0, 1.9, .05), (.72, .07, .5), 'polos', W(b) * 1.1, .03)
    r.kotak((0, .97, .03), (.64, .04, .38), 'polos', W(b) * .8, .01)
    r.kotak((.05, 1.4, -.05), (.38, .58, .18), 'polos', '#59666d', .03)
    r.kotak((.1, 1.57, .045), (.2, .1, .01), 'polos', '#b9d3b0', .003)
    for i in range(12):
        r.kotak((.05 + (i % 3) * .05, 1.45 - (i // 3) * .05, .047), (.035, .035, .015), 'polos', '#d5dadc', .004)
    r.kotak((.1, 1.2, .045), (.12, .06, .012), 'polos', '#33373a', .003)
    r.pipa(mulus([(-.08, 1.58, .08), (-.08, 1.5, .13), (-.08, 1.36, .13), (-.08, 1.28, .08)], 4), .026, 7, w='#2b2d30')
    for y in (1.59, 1.27):
        r.putaran((-.08, y, .04), (-.08, y, .1), [(0, .042), (1, .042)], 9, w='#2b2d30')
    r.pipa(mulus([(-.08, 1.24, .08), (-.1, 1.08, .12), (0, 1.05, .1), (.05, 1.15, .04)], 4), .01, 4, w='#7d868a')


def pompa(r):
    h = '#3d7f55'
    r.kotak((0, .06, 0), (1.3, .12, 1.3), 'semen', 1.0, .03)
    for s in (-1, 1):
        r.kotak((s * .62, .15, 0), (.1, .12, 1.3), 'semen', 1.05, .02)
        r.kotak((0, .15, s * .62), (1.3, .12, .1), 'semen', 1.05, .02)
    r.putaran((0, .1, -.15), (0, 1.1, -.15), [(0, .15, h), (.05, .15, h), (.07, .065, h), (.5, .065, h), (.52, .11, h), (.9, .11, h), (.93, .13, h), (.97, .13, h), (1, .06, h)], 12)
    r.pipa(mulus([(0, .82, -.05), (0, .84, .12), (0, .8, .24), (0, .68, .27)], 4), .045, 8, w=h)
    r.silinder((0, 1.08, -.15), (0, 1.36, -.15), .02, n=6, w='#9aa3a6')
    r.pipa(mulus([(0, 1.34, -.12), (0, 1.4, -.22), (0, 1.36, -.45), (0, 1.05, -.62), (0, .82, -.66)], 5), .026, 7, w=h)
    r.putaran((.35, .12, .3), (.35, .42, .3), [(0, .13, '#c8504a'), (1, .18, '#d65f55')], 12, ujung=False)
    r.putaran((.35, .36, .3), (.35, .37, .3), [(0, .165, '#8fc3cc'), (1, .165, '#8fc3cc')], 12)


def pompa_jauh(r):
    h = '#3d7f55'
    r.kotak((0, .06, 0), (1.3, .12, 1.3), 'semen', 1.0)
    for s in (-1, 1):
        r.kotak((s * .62, .15, 0), (.1, .12, 1.3), 'semen', 1.05)
        r.kotak((0, .15, s * .62), (1.3, .12, .1), 'semen', 1.05)
    r.putaran((0, .1, -.15), (0, 1.1, -.15), [(0, .07), (.5, .07), (.55, .12), (.95, .12), (1, .05)], 6, w=h, paksa=True, ujung=False)
    for m in (1, -1):  # cerat dan tuas, dilihat dari samping
        for k in (((0, .78, -.05), (0, .7, .25), (0, .79, .29), (0, .88, -.05)), ((0, 1.4, -.25), (0, .8, -.63), (0, .8, -.69), (0, 1.33, -.13))):
            r.muka([(x + m * .03, y, z) for x, y, z in k], [(0, 1, 2, 3)[::-m]], [(m, 0, 0)] * 4, np.zeros((4, 2)), W(h), 'polos', False)
    r.putaran((.35, .12, .3), (.35, .42, .3), [(0, .13), (1, .18)], 7, w='#cf554a', paksa=True, ujung=False)
    r.putaran((.35, .36, .3), (.35, .37, .3), [(0, .165), (1, .002)], 7, w='#8fc3cc', paksa=True, ujung=False)


def ban_bekas(r, y, putaran, w, nk=56):
    """Satu ban rebah, satu permukaan utuh: kembangnya bagian dari karetnya, jadi tidak ada yang menembus atau bercelah."""
    # penampang dari bibir dalam, lewat dinding atas, telapak, dinding bawah, kembali ke bibir: (jari-jari, tinggi, telapak?)
    pr = [(.168, .05, 0), (.19, .09, 0), (.25, .118, 0), (.32, .115, 0), (.368, .095, 0), (.386, .078, 1), (.388, 0, 1), (.386, -.078, 1), (.368, -.095, 0), (.32, -.115, 0), (.25, -.118, 0), (.19, -.09, 0), (.168, -.05, 0), (.176, 0, 0)]
    m, P, N, C, F = len(pr), [], [], [], []
    w = W(w)
    for k in range(nk):
        a = k / nk * 6.283185 + putaran
        tonjol = (k // 2) % 2
        for j, (q, t, tl) in enumerate(pr):
            (q0, t0, _), (q1, t1, _) = pr[j - 1], pr[(j + 1) % m]
            n = unit(V((t0 - t1) * np.cos(a), q1 - q0, (t0 - t1) * np.sin(a)))
            q = q + (.015 * tonjol if tl else 0)
            P.append((np.cos(a) * q, y + t, np.sin(a) * q))
            N.append(n)
            C.append(w * ((1.12 if tonjol else .5) if tl else .62 if j in (0, 12, 13) else 1.0))
    for k in range(nk):
        for j in range(m):
            f = (k * m + j, k * m + (j + 1) % m, ((k + 1) % nk) * m + (j + 1) % m, ((k + 1) % nk) * m + j)
            p = [np.array(P[i]) for i in f]
            F.append(f if np.cross(p[1] - p[0], p[3] - p[0]) @ sum(np.array(N[i]) for i in f) > 0 else f[::-1])
    r.muka(P, F, N, np.zeros((len(P), 2)), np.array(C), 'polos')


def tong_ban(r, kasar=False):
    if kasar:
        for i in range(2):
            y, c = .121 + i * .242, ['#38393c', '#434447'][i]
            r.putaran((0, y - .118, 0), (0, y + .118, 0), [(0, .25, c), (.12, .36, c), (.3, .395, W(c) * .8), (.7, .395, W(c) * .8), (.88, .36, c), (1, .25, c)], 16, ujung=False)
        return r.putaran((0, .3, 0), (0, .482, 0), [(0, .004, '#2b2622'), (.05, .18, '#2b2622'), (1, .262, '#38393c')], 16, ujung=False, dalam=True)
    for i in range(2):
        ban_bekas(r, .121 + i * .242, i * .13, ['#38393c', '#434447'][i])
    r.putaran((0, .3, 0), (0, .34, 0), [(0, .2, '#2b2622'), (1, .2, '#2b2622')], 12)
    for i, c in enumerate(('#d8463c', '#e8e4d8', '#f0b93a', '#6fa8d6')):
        r.kotak((np.cos(i * 1.7) * .062, .37, np.sin(i * 1.7) * .062), (.1, .06, .075), 'polos', c, .01, putar((.3, 1, .2), i * 1.3))


def toren(r, kasar=False):
    """Tangki air oranye di menara besi."""
    o, terang, gelap = '#e08238', '#eb9148', '#c96f2c'
    for x in (-.55, .55):
        for z in (-.55, .55):
            r.kotak((x, 1.6, z), (.08, 3.2, .08), 'polos', '#6f7a80')
    for y in (1.0, 2.2):
        for s in (-1, 1):
            r.kotak((0, y, s * .55), (1.1, .05, .05), 'polos', '#6f7a80')
            r.kotak((s * .55, y, 0), (.05, .05, 1.1), 'polos', '#6f7a80')
    r.kotak((0, 3.2, 0), (1.4, .1, 1.4), 'kayu', .8)
    if kasar:
        r.putaran((0, 3.25, 0), (0, 4.65, 0), [(0, .61, o), (.1, .65, o), (.76, .65, terang), (.86, .59, terang), (.935, .27, terang), (1, .21, gelap)], 14)
        return r.silinder((.62, 0, .62), (.62, 3.4, .62), .03, n=4, w='#8f9699')
    # gelangnya bundar, bahunya melengkung, tutupnya ulir
    gelang = [q for i in range(5) for q in ((.08 + i * .15, .642, W(o) * .93), (.105 + i * .15, .651, o), (.13 + i * .15, .661, terang), (.155 + i * .15, .651, o))]
    r.putaran((0, 3.25, 0), (0, 4.65, 0), [(0, .585, gelap), (.012, .615, o), (.035, .637, o)] + gelang + [(.78, .642, o), (.815, .63, o), (.845, .6, terang), (.872, .545, terang), (.897, .46, terang), (.917, .36, terang), (.93, .27, terang), (.936, .236, o)], 32, ujung=False)
    r.putaran((0, 4.545, 0), (0, 4.655, 0), [(0, .24, gelap), (.06, .252, gelap), (.5, .252, '#d67a33'), (.62, .247, gelap), (.75, .236, '#d67a33'), (.93, .222, '#d67a33'), (1, .19, '#d67a33')], 26)
    r.pipa([(.42, 3.4, .42), (.54, 3.4, .54), (.575, 3.388, .575), (.605, 3.355, .605), (.62, 3.3, .62), (.62, 3.2, .62), (.62, 0, .62)], .03, 10, w='#8f9699')
    for y in (.9, 2.1):
        r.putaran((.62, y, .62), (.62, y + .07, .62), [(0, .034), (.1, .041), (.9, .041), (1, .034)], 10, w='#737b7f')


def antena(r):
    r.bambu((0, 0, 0), (0, 6.6, 0), .035)
    r.silinder((0, 6.3, 0), (0, 7.1, 0), .018, n=6, w='#9aa3a6')
    r.silinder((-.95, 6.95, 0), (.75, 6.95, 0), .014, n=5, w='#c3cbd0')
    for i in range(8):
        l = .52 - i * .035
        r.silinder((-.9 + i * .22, 6.95, -l), (-.9 + i * .22, 6.95, l), .009, n=4, w='#c3cbd0')
    r.pipa(mulus([(0, 6.9, 0), (.05, 6.2, .04), (.03, 3, .05), (.04, .5, .05)], 4), .009, 4, w='#33373a', ao=False)


def sepeda(r):
    """Sepeda mini yang diparkir, menghadap +z, berdiri di standar."""
    o = '#d9703a'
    for z in (-.42, .42):
        roda(r, (0, .27, z), .27, 10, tebal=.022)
    b, s, k = V(0, .3, -.02), V(0, .62, -.17), V(0, .66, .3)
    for p, q, t in ((b, s, .02), (b, k + V(0, -.12, 0), .02), (s + V(0, -.08, 0), k + V(0, -.05, 0), .018), (V(0, .27, -.42), b, .013), (V(0, .27, -.42), s, .013), (V(0, .27, .42), k + V(0, .12, -.05), .018)):
        r.silinder(p, q, t, n=7, w=o)
    r.pipa(mulus([(-.25, .84, .14), (-.17, .87, .24), (0, .8, .26), (.17, .87, .24), (.25, .84, .14)], 4), .014, 6, w='#c3cbd0')
    for q in (-1, 1):
        r.silinder((q * .25, .84, .14), (q * .25, .835, .04), .02, n=7, w='#6b3f2a')
        r.silinder((q * .05, .3 - q * .12, -.02), (q * .15, .3 - q * .12, -.02), .018, n=6, w='#33373a')
    r.kotak((0, .69, -.2), (.15, .055, .25), 'polos', '#7a4a30', .025)
    for y in (.6, .7, .8):
        r.pipa([(-.13, y, .38), (.13, y, .38), (.13, y, .58), (-.13, y, .58), (-.13, y, .38)], .007, 4, w='#dfe4e5')
    for x, z in ((-.13, .38), (.13, .38), (-.13, .58), (.13, .58), (0, .58), (0, .38)):
        r.silinder((x, .6, z), (x, .8, z), .006, n=4, w='#dfe4e5')
    r.silinder((.02, .28, -.35), (.16, 0, -.3), .012, n=5, w='#9aa3a6')


def pagar_kayu(r, L=2.4):
    for y in (.3, .72):
        r.kotak((0, y, -.03), (L, .07, .035), 'kayu', .85)
    n = 13
    for i in range(n):
        x, h = -L / 2 + (i + .5) * L / n, .92 + acak.uniform(-.03, .03)
        w = acak.uniform(.92, 1.15)
        r.kotak((x, h / 2, 0), (.1, h, .025), 'kayu', w)
        r.kotak((x, h, 0), (.07, .07, .024), 'kayu', w, rot=putar((0, 0, 1), np.pi / 4))
    r.kotak((-L / 2, .52, -.05), (.09, 1.08, .09), 'kayu', .8)
