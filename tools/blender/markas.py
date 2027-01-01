"""Tempat main anak-anak: benteng kayu, markas di kebun bambu, dan tungku bata masak-masakan.

Semuanya barang bekas: papan berserat yang ujungnya patah, paku berkarat, seng bergelombang, terpal, kardus, dan ban.
Ukuran, letak dinding, tinggi lantai, dan huruf R mengikuti src/world/tempat.ts, karena misi memakai titik-titik itu."""
from tempat import *  # noqa: F403

Ku = lambda h: warna(h) / warna(RATA['kayu'])
Sm = lambda h: warna(h) / warna(RATA['semen'])
Sg = lambda h: warna(h) / warna(RATA['seng'])
An = lambda h: warna(h) / warna(RATA['anyaman'])
PAPAN = ['#a9805a', '#8f6a47', '#b98f63', '#7d5b3d', '#9a744f', '#94785a', '#86684c']
TIANG, TUA, TALI = '#6f523a', '#5a4433', '#c8b188'
mix = lambda a, b, t: a + (b - a) * t


# ---------- bahan bekas ----------
def papan(r, a, b, lebar, tebal, depan, w, ruas=4, patah=.05, lengkung=.006, tanah=False):
    """Papan dari a ke b, serat memanjang. `depan` = arah mukanya. Ujung b patah tidak rata, tengahnya sedikit melengkung, dan kalau `tanah` kakinya gelap karena lembap."""
    a, b, d = V(*a), V(*b), unit(V(*depan))
    L = np.linalg.norm(b - a)
    x = (b - a) / L
    s = unit(np.cross(x, d))
    d = np.cross(s, x)
    geser, mir, bel, g = acak.uniform(0, 1, 2), acak.uniform(-1, 1) * patah, acak.uniform(-1, 1) * lengkung, acak.uniform(-.08, .08, ruas + 1)
    n, t = (1 if r.jauh else ruas), 0 if r.jauh else min(.006, tebal * .25)
    hl, ht = lebar / 2, tebal / 2
    # penampang delapan titik: tiap sisi punya normalnya sendiri, tumpulnya terisi di antaranya
    pen = [(-hl + t, ht, 0, 1), (hl - t, ht, 0, 1), (hl, ht - t, 1, 0), (hl, -ht + t, 1, 0), (hl - t, -ht, 0, -1), (-hl + t, -ht, 0, -1), (-hl, -ht + t, -1, 0), (-hl, ht - t, -1, 0)]
    P, N, T, C, F = [], [], [], [], []
    w = W(w)
    for i in range(n + 1):
        u = i / n
        for p, q, ns, nd in pen:
            naik = (mir * p / hl - abs(mir) * .5) if i == n else 0
            P.append(a + x * (L * u + naik) + s * p + d * (q + bel * np.sin(u * np.pi)))
            N.append(s * ns + d * nd)
            T.append((L * u / 1.1 + geser[0], (p if nd else q + hl) / .6 + geser[1]))
            y = P[-1][1]
            C.append(w * (1 + g[min(i, ruas)]) * (mix(.55, 1, smoothstep(0, .32, y)) if tanah else 1))
    for i in range(n):
        for k in range(8):
            if r.jauh and k % 2:
                continue
            e = (k + 1) % 8
            F.append((i * 8 + k, i * 8 + e, (i + 1) * 8 + e, (i + 1) * 8 + k))
    F = [f if np.cross(P[f[1]] - P[f[0]], P[f[3]] - P[f[0]]) @ (N[f[0]] + N[f[1]]) > 0 else f[::-1] for f in F]
    r.muka(P, F, N, T, np.array(C), 'kayu')
    for i, ar in ((0, -x), (n, x)):  # ujung potongan: lebih pucat
        q = [P[i * 8 + k] for k in range(8)]
        f = tuple(range(8))
        f = f if np.cross(q[1] - q[0], q[3] - q[0]) @ ar > 0 else f[::-1]
        r.muka(q, [f], [ar] * 8, [((p @ s) / .3 + .2, (p @ d) / .3) for p in q], w * 1.12, 'kayu')


def paku(r, p, arah, R=.0085, w='#6b4a38'):
    """Kepala paku berkarat, timbul sedikit dari papannya."""
    if r.jauh:
        return
    p, n = V(*p), unit(V(*arah))
    y = unit(np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0)))
    z = np.cross(n, y)
    c = [np.cos(k * 1.0472) * y + np.sin(k * 1.0472) * z for k in range(6)]
    P = [p - n * .002 + q * R * 1.15 for q in c] + [p + n * .004 + q * R for q in c]
    F = [(k, (k + 1) % 6, 6 + (k + 1) % 6, 6 + k) for k in range(6)] + [(6, 7, 8, 9, 10, 11)]
    r.muka(P, F, [unit(q + n * .5) for q in c] + [n] * 6, np.zeros((12, 2)), np.array([W(w) * .7] * 6 + [W(w) * 1.25] * 6), 'polos', False)


def tiang_kayu(r, a, b, r0, r1, w=TIANG, n=10, seed=0):
    """Dolken: batang kayu bulat yang tidak benar-benar lurus, dengan mata kayu."""
    a, b = V(*a), V(*b)
    L = np.linalg.norm(b - a)
    k = Ku(w)
    if r.jauh:
        return r.putaran(a, b, [(0, r0, k * .8), (1, r1, k)], 6, 'kayu', uv=1.1, paksa=True)
    t = [0, .12, .3, .5, .7, .88, 1]
    g = np.random.default_rng(seed + 30)
    r.putaran(a, b, [(q, mix(r0, r1, q) * (1 + g.uniform(-.06, .06)), k * (mix(.6, 1, smoothstep(0, .35, q * L)) if a[1] < .05 else 1) * g.uniform(.92, 1.08)) for q in t], n, 'kayu', uv=1.1)


def ikatan(r, c, sumbu, R, lilit=3, tebal=.0075, w=TALI, R2=None, ekor=True):
    """Tali yang melilit sambungan kayu. R2 = jari-jari di arah kedua, kalau yang diikat dua batang berdampingan; arah pertama selalu +x atau +z."""
    if r.jauh:
        return
    c, s = V(*c), unit(V(*sumbu))
    u = unit(V(1, 0, 0) - s * s[0]) if abs(s[0]) < .8 else V(0, 0, 1)
    v = np.cross(s, u)
    R2 = R2 or R
    m = lilit * 9
    q = [c + u * np.cos(i / 9 * 6.2832) * R + v * np.sin(i / 9 * 6.2832) * R2 + s * (i / m - .5) * tebal * 2.1 * lilit for i in range(m + 1)]
    r.pipa(q, tebal, 5, w=W(w))
    if ekor:
        e = q[-1]
        r.pipa([e, e + u * .012 + V(0, -.03, 0), e + u * .008 + V(0, -.08, 0)], tebal * .7, 4, w=W(w) * .9)


def lembar_seng(r, x0, x1, z0, z1, tinggi, warna_, ombak=.088, amp=.013, baris=5, penyok=.0, balik=0.0):
    """Selembar seng bergelombang di atas kemiringan y = tinggi(z). Gelombangnya dihitung dari x dunia, jadi lembar yang bertumpuk pas satu sama lain. balik = ujung depan yang melenting ke atas."""
    n = max(4, round((x1 - x0) / ombak * (2 if r.jauh else 4)))
    x = np.linspace(x0, x1, n + 1)
    if r.jauh:
        baris = 2
    zz = np.linspace(z0, z1, baris)
    G, K = [], []
    for j, z in enumerate(zz):
        t = j / (baris - 1)
        sisi = (x - (x0 + x1) / 2) / ((x1 - x0) / 2)
        y = tinggi(z) + amp * np.sin(x / ombak * 6.2832) + balik * max(0, t - .7) / .3 * np.clip(sisi, 0, 1) ** 2 + penyok * np.sin(t * np.pi) * np.cos(sisi * 1.5)
        G.append(np.stack([x, y, np.full(n + 1, z)], -1))
        karat = .5 + .5 * np.sin(x * 9 + z * 4) * np.sin(z * 5 + x * 3)
        dasar = np.ones((n + 1, 3)) * Sg(warna_)
        K.append(mix(dasar, Sg('#8a4f34'), (karat * (.55 if j in (0, baris - 1) else .25))[:, None]))
    geser = acak.uniform(0, 1, 2)
    lembar(r, G, 'seng', np.array(K), lambda p: (p[0] / 1.6 + geser[0], p[2] / 1.6 + geser[1]))


def batu(r, c, R, w='#8d8a84', seed=0, gepeng=.7, mat='semen'):
    g = np.random.default_rng(seed + 11)
    nu, nv = (3, 6) if r.jauh else (6, 9)
    f = g.uniform(0, 6.28, 6)
    P, N, F, C, T = [], [], [], [], []
    for i in range(nu + 1):
        for k in range(nv):
            a, b = i / nu * np.pi, k / nv * 6.2832
            n = V(np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b))
            q = 1 + .13 * np.sin(n[0] * 3.1 + f[0]) + .11 * np.sin(n[2] * 3.7 + f[1]) + .08 * np.sin(n[1] * 4.3 + n[0] * 2 + f[2])
            P.append(V(*c) + n * q * R * V(1.1, gepeng, .95))
            N.append(unit(n * V(1, 1 / gepeng, 1)))
            C.append(Sm(w) * (1 + .1 * np.sin(n[0] * 5 + f[3])) * mix(.7, 1.05, n[1] * .5 + .5))
            T.append((b / 6.28 * R * 3, a * R))
    for i in range(nu):
        for k in range(nv):
            e = (k + 1) % nv
            F.append((i * nv + k, i * nv + e, (i + 1) * nv + e, (i + 1) * nv + k))
    r.muka(P, F, N, T, np.array(C), mat)


def ban_rebah(r, c, rot=None, s=(.93, .85, .93), w='#3a3b40', putar_=0.0):
    """Ban bekas di `c` = tengah alasnya."""
    if r.jauh:
        R, h = .385 * s[0], .236 * s[1]
        return r.pada(c, lambda: (r.putaran((0, 0, 0), (0, h, 0), [(0, R * .8, W(w) * .6), (.2, R, w), (.8, R, w), (1, R * .8, W(w) * 1.1), (.8, R * .48, W(w) * .4)], 10, ujung=False, paksa=True), r.putaran((0, .04, 0), (0, .05, 0), [(0, R * .5, '#1c1c1f'), (1, .004, '#1c1c1f')], 10, ujung=False, paksa=True)), rot=rot)
    M = (np.eye(3) if rot is None else rot) @ np.diag(s)
    r.pada(c, lambda: ban_bekas(r, .118, putar_, w, 36), rot=M)


def peti(r, w, h, d, bilah=3, tebal=.018, muka='#b98f63', dalam=True):
    """Peti buah: empat tiang sudut, bilah berjarak yang dipaku, dan isi yang gelap. Alasnya di y = 0."""
    c = Ku(muka)
    for sx in (-1, 1):
        for sz in (-1, 1):
            r.kotak((sx * (w / 2 - tebal - .014), h / 2 - .004, sz * (d / 2 - tebal - .014)), (.028, h - .008, .028), 'kayu', c * .7, .003)
    t = h / bilah
    for i in range(bilah):
        y = t * (i + .5)
        for s in (-1, 1):
            papan(r, (-w / 2, y, s * (d / 2 - tebal / 2)), (w / 2, y, s * (d / 2 - tebal / 2)), t * .8, tebal, (0, 0, s), c * acak.uniform(.85, 1.1), 2, .004, .002)
            papan(r, (s * (w / 2 - tebal / 2), y, -d / 2 + tebal), (s * (w / 2 - tebal / 2), y, d / 2 - tebal), t * .8, tebal, (s, 0, 0), c * acak.uniform(.85, 1.1), 2, .0, .002)
            for q in (-1, 1):
                paku(r, (q * (w / 2 - tebal - .014), y, s * d / 2), (0, 0, s), .0055)
    n = max(3, round(d / .1))
    for i in range(n):  # tutup, bilahnya melintang rapat
        z = -d / 2 + (i + .5) * d / n
        papan(r, (-w / 2, h + tebal / 2, z), (w / 2, h + tebal / 2, z), d / n - .007, tebal, (0, 1, 0), c * acak.uniform(.9, 1.15), 2, .004, .002)
        for q in (-1, 1):
            paku(r, (q * (w / 2 - tebal - .014), h + tebal, z), (0, 1, 0), .0055)
    if dalam:
        for s in (-1, 1):  # gelap di sela bilah
            r.lempeng((-s * (w / 2 - .03), .01, s * (d / 2 - .03)), (s * (w / 2 - .03), .01, s * (d / 2 - .03)), (s * (w / 2 - .03), h - .005, s * (d / 2 - .03)), (-s * (w / 2 - .03), h - .005, s * (d / 2 - .03)), 1, 1, 'polos', NOL, '#2b2018', False)
            r.lempeng((s * (w / 2 - .03), .01, s * (d / 2 - .03)), (s * (w / 2 - .03), .01, -s * (d / 2 - .03)), (s * (w / 2 - .03), h - .005, -s * (d / 2 - .03)), (s * (w / 2 - .03), h - .005, s * (d / 2 - .03)), 1, 1, 'polos', NOL, '#2b2018', False)


def kardus(r, w, h, d, buka=(.9, 1.15, .7, 1.3), c='#b98a56', label=None):
    """Kardus bekas yang terbuka: dinding berlapis luar dalam, empat tutup yang terlipat keluar, lakban, dan garis lipatan."""
    c, t = W(c), .004
    sisi = ((0, 0, d / 2, 0, w, d), (0, 0, -d / 2, np.pi, w, d), (w / 2, 0, 0, np.pi / 2, d, w), (-w / 2, 0, 0, -np.pi / 2, d, w))
    r.kotak((0, t, 0), (w - .004, t * 2, d - .004), 'polos', c * .7, 0)
    for (x, y, z, ry, l, _), a in zip(sisi, buka):
        def satu():
            r.lempeng((-l / 2, 0, 0), (l / 2, 0, 0), (l / 2, h, 0), (-l / 2, h, 0), 2, 2, 'polos', NOL, c * acak.uniform(.94, 1.04))
            r.lempeng((l / 2 - t, .008, -t), (-l / 2 + t, .008, -t), (-l / 2 + t, h, -t), (l / 2 - t, h, -t), 2, 2, 'polos', NOL, c * .72)
            p = min(.1, d * .42)  # tutupnya: lipat di bibir, sedikit melengkung, tepinya memperlihatkan gelombang kertas
            k = [V(0, 0), V(np.sin(a) * p * .5, np.cos(a) * p * .5), V(np.sin(a + .14) * p, np.cos(a + .14) * p)]
            G = [[(q, h + y_, z_) for q in np.linspace(-l / 2 + .003, l / 2 - .003, 3)] for z_, y_ in k[::-1]]
            lembar(r, np.array(G)[:, ::-1], 'polos', c * 1.05)
            if not r.jauh:
                e = G[0]
                r.pipa([e[0], e[1], e[2]], .0035, 4, w=c * .6)
                r.pipa([(-l / 2, h, -t / 2), (l / 2, h, -t / 2)], .0032, 4, w=c * .8)
        r.pada((x, y, z), satu, ry)
    if label:
        r.kotak((0, h * .42, d / 2 + .0015), (w * .74, h * .5, .003), 'polos', W(label), 0)
        r.kotak((0, h * .42, d / 2 + .0035), (w * .5, h * .12, .002), 'polos', W('#f4dfae'), 0)
        r.kotak((-w * .28, h * .58, d / 2 + .0035), (w * .07, h * .1, .002), 'polos', W('#f4c95a'), 0)


def kaleng(r, x, y, z, R, h, w, n=16, isi='#3a2c22'):
    w = W(w)
    b = W('#b9bdc0')
    r.putaran((x, y, z), (x, y + h, z), [(0, R * 1.03, b * .8), (.05, R * 1.03, b), (.08, R, w * .85), (.35, R, w), (.36, R, '#f1e3c2'), (.62, R, '#f1e3c2'), (.63, R, w), (.92, R, w), (.95, R * 1.03, b), (1, R * 1.03, b * 1.1)], n, ujung=False, paksa=True)
    r.putaran((x, y + h, z), (x, y + h * .82, z), [(0, R * 1.03, b), (.05, R * .96, b * .8), (1, R * .94, b * .4)], n, ujung=False, dalam=True)
    r.putaran((x, y + h * .82, z), (x, y + h * .84, z), [(0, R * .95, isi), (1, .003, isi)], n, ujung=False)


def komik(r, c, ry, w, tebal=.02):
    """Buku komik: sampul melengkung sedikit di punggung, tepi kertas kelihatan."""
    def satu():
        a, b = .1, .14
        r.kotak((.003, tebal / 2, 0), (a * 2 - .008, tebal - .005, b * 2 - .008), 'polos', W('#eadfc4'), .001)
        for y in (0, tebal - .0025):
            r.kotak((0, y + .00125, 0), (a * 2, .0025, b * 2), 'polos', W(w) * (1 if y else .8), 0)
        r.kotak((-a, tebal / 2, 0), (.004, tebal, b * 2), 'polos', W(w) * .8, .001)
        r.kotak((.01, tebal + .0008, -b * .55), (a * 1.5, .0016, b * .42), 'polos', W('#f7ecd0'), 0)
        r.kotak((.02, tebal + .0008, b * .35), (a * 1.1, .0016, b * .8), 'polos', W(w) * 1.5 + .05, 0)
    r.pada(c, satu, ry)


def goresan(r, titik_, lebar, z, w='#e6c795', gelap='#3b2716'):
    """Goresan pisau di papan yang menghadap +z: alur terang yang tepinya gelap, lebarnya tidak rata, ujungnya lancip."""
    p = np.asarray(titik_, float)
    d = np.gradient(p, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    s = np.stack([-d[:, 1], d[:, 0]], 1)
    n = len(p)
    l = lebar / 2 * (1 + .16 * np.sin(np.arange(n) * 2.3)) * np.where((np.arange(n) == 0) | (np.arange(n) == n - 1), .5, 1)
    for k, dz, geser, c in ((1.38, .0012, (.003, -.004), gelap), (1.0, .0026, (0, 0), w)):
        q = [(*(p[i] + s[i] * t * l[i] * k + V(*geser)), z + dz) for i in range(n) for t in (-1, 1)]
        F = [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(n - 1)]
        F = [f if np.cross(V(*q[f[1]]) - V(*q[f[0]]), V(*q[f[2]]) - V(*q[f[0]]))[2] > 0 else f[::-1] for f in F]
        r.muka(q, F, [(0, 0, 1)] * len(q), np.zeros((len(q), 2)), W(c), 'polos', False)


def tikar(r, x0, x1, z0, z1, y, palet, lajur=.1, kusut=.003):
    """Tikar anyaman bergaris, tepinya dijahit kain."""
    n, m = (round((x1 - x0) / lajur), 2) if r.jauh else (round((x1 - x0) / lajur), 8)
    G, K = [], []
    xs = np.repeat(np.linspace(x0, x1, n + 1), 2)[1:-1]
    for z in np.linspace(z0, z1, m + 1):
        G.append([(x, y + kusut * (np.sin(x * 7 + z * 3) + 1) * (0 if r.jauh else 1), z) for x in xs])
        K.append([An(palet[(i // 2) % len(palet)]) for i in range(len(xs))])
    lembar(r, G, 'anyaman', np.array(K), lambda p: (p[0] / .8, p[2] / .8), dua=False)
    for a, b in (((x0, z0), (x1, z0)), ((x1, z0), (x1, z1)), ((x1, z1), (x0, z1)), ((x0, z1), (x0, z0))):
        r.kotak(((a[0] + b[0]) / 2, y + .003, (a[1] + b[1]) / 2), (abs(a[0] - b[0]) + .03, .009, abs(a[1] - b[1]) + .03), 'polos', W('#a8453a'), .002)


def lantai_kardus(r, x0, x1, z0, z1, seed=0):
    """Kardus bekas dibuka dan dihamparkan di tanah. Tingginya kurang dari 2 cm, jadi kaki tetap menapak."""
    g = np.random.default_rng(seed)
    nx, nz = 3, 2
    for i in range(nx):
        for j in range(nz):
            w, d = (x1 - x0) / nx, (z1 - z0) / nz
            c = W('#a67a4b') * g.uniform(.85, 1.12)
            y, rot = .004 + ((i + j) % 2) * .004, g.uniform(-.03, .03)
            r.kotak((x0 + (i + .5) * w, y + .0015, z0 + (j + .5) * d), (w + .02, .003, d + .02), 'polos', c, 0, putar((0, 1, 0), rot))
            if not r.jauh:
                for q in (-.25, .25):  # bekas lipatan
                    r.kotak((x0 + (i + .5) * w, y + .0038, z0 + (j + .5) * d + q * d), (w - .06, .0014, .007), 'polos', c * .72, 0, putar((0, 1, 0), rot))


def kain(r, p0, lebar, tinggi, arah, w1, w2, w3, seed=0):
    """Sarung kotak-kotak yang diikat di tiang: tepi atasnya melendut dari dua ikatan, bagian ujungnya melambai."""
    n, m = (5, 3) if r.jauh else (22, 14)
    a = unit(V(*arah))
    s = np.cross(a, (0, 1, 0))
    G, K = [], []
    for j in range(m + 1):
        v = j / m
        G.append([V(*p0) + a * lebar * u * (1 - .05 * v) + V(0, -tinggi * v - .11 * u ** 1.6 - .02 * np.sin(u * 6) * v, 0) + s * (.075 * u * np.sin(u * 7.5 + v * 1.4) + .02 * np.sin(v * 5 + u * 3) * u) for u in np.linspace(0, 1, n + 1)])
        K.append([(W(w2) if (i // 2) % 4 == 1 else W(w3) if (i // 2) % 4 == 3 and not r.jauh else W(w1)) * (.72 if (j // 2) % 3 == 1 else 1) for i in range(n + 1)])
    lembar(r, np.array(G), 'polos', np.array(K))


# ---------- benteng ----------
def dinding_papan(r, dari, sampai, z, tinggi, arah, seed, rel=(), bolong=None, y0=0.0):
    """Papan bekas tegak di bidang z, menghadap `arah` (1 = +z). rel = tinggi palang tempat papannya dipaku."""
    g = np.random.default_rng(seed)
    x = dari
    while x < sampai - .05:
        w = min(g.uniform(.17, .29), sampai - x)
        if sampai - x - w < .09:
            w = sampai - x
        m, h, c = x + w / 2, tinggi + g.uniform(-.06, .11), Ku(PAPAN[g.integers(len(PAPAN))]) * g.uniform(.9, 1.1)
        x += w
        if bolong and bolong[0] < m < bolong[1]:
            continue
        q, k = g.uniform(-.004, .004), g.uniform(-.006, .006)
        papan(r, (m - k, y0, z + q), (m + k, y0 + h, z + q), w - g.uniform(.008, .018), .03, (0, 0, arah), c, 4, .035, .004, y0 < .05)
        for y in rel:
            for s in ((-1, 1) if w > .2 else (0,)):
                paku(r, (m + s * w * .26, y + g.uniform(-.012, .012), z + q + arah * .0165), (0, 0, arah))


def benteng(r):
    X, Z = 1.405, 1.055
    U = lambda z: 2.03 + .115 * z  # garis tengah seng: depan lebih tinggi, jadi air jatuh ke belakang
    for sx in (-1, 1):
        for sz in (-1, 1):
            tiang_kayu(r, (sx * X, -.05, sz * Z), (sx * X, U(sz * Z) - .1, sz * Z), .05, .044, seed=sx + 3 * sz)
            ikatan(r, (sx * X, U(sz * Z) - .075, sz * Z), (0, 0, 1), .052, 3, R2=.085)
    # rangka atap: dua balok bulat melintang di atas tiang, tiga usuk di atasnya
    for z in (-Z, Z):
        tiang_kayu(r, (-1.47, U(z) - .066, z), (1.47, U(z) - .066, z), .036, .032, '#7a5c40', 8, 5)
    for x in (-1.2, 0, 1.2):
        papan(r, (x, U(-1.3) - .024, -1.3), (x, U(1.3) - .024, 1.3), .05, .022, (0, 1, 0), Ku(TUA), 2, .004, 0)
    # dinding: belakang, kanan kiri, dan depan dengan pintu. Palangnya di sisi dalam
    rel = (.3, .84)
    dinding_papan(r, -1.45, 1.45, -1.12, 1.33, -1, 77, rel)
    for s in (-1, 1):
        r.pada((s * 1.47, 0, 0), lambda: dinding_papan(r, -1.1, 1.1, 0, 1.1, 1, 78 + s, rel), s * np.pi / 2)
        for y in rel:
            papan(r, (s * 1.431, y, -1.0), (s * 1.431, y, 1.0), .07, .032, (s, 0, 0), Ku(TUA), 2, .004, 0)
    dinding_papan(r, -1.45, -.42, 1.12, 1.05, 1, 91, rel)
    dinding_papan(r, .52, 1.45, 1.12, 1.05, 1, 95, rel)
    for y in rel:
        papan(r, (-1.35, y, -1.083), (1.35, y, -1.083), .07, .032, (0, 0, -1), Ku(TUA), 3, .004, 0)
        for a, b in ((-1.35, -.43), (.53, 1.35)):
            papan(r, (a, y, 1.083), (b, y, 1.083), .07, .032, (0, 0, 1), Ku(TUA), 2, .004, 0)
    # dua tiang pintu sampai ke balok atap
    for x in (-.455, .555):
        tiang_kayu(r, (x, -.05, 1.04), (x, U(1.04) - .1, 1.04), .034, .03, '#7a5c40', 8, 9)
        ikatan(r, (x, U(1.04) - .088, 1.045), (0, 0, 1), .04, 2, .006, R2=.06)
    # seng karatan, ditindih ban dan batu
    W6 = ['#9aa0a0', '#b0765a', '#8d9596', '#b98a66', '#a3a8a6', '#9c6a50']
    for i in range(6):
        x0 = -1.5 + i * .484
        lembar_seng(r, x0, x0 + .58, -1.42 + (i * 37 % 5) * .016, 1.4 - (i * 53 % 7) * .02, lambda z, i=i: U(z) + .004 + (i % 2) * .009, W6[i], balik=.05 if i in (1, 5) else 0)
        for z in (-Z, Z):
            for k in (1, 4):
                xp = (np.floor((x0 + .088 * k) / .088) + .25) * .088
                paku(r, (xp, U(z) + .018 + (i % 2) * .009, z), (0, 1, 0), .012, '#4a4d50')
    mir = putar((1, 0, 0), -np.arctan(.115))
    ban_rebah(r, (-.7, U(-.3) + .027, -.3), mir, (.8, .8, .8))
    batu(r, (.8, U(.2) + .1, .2), .13, seed=1)
    batu(r, (1.12, U(-.95) + .075, -.95), .1, '#7d7a74', 2)
    batu(r, (-1.2, U(.95) + .07, .95), .095, '#98948c', 3)
    # bendera sarung di tiang bambu, diikat ke tiang sudut
    if r.jauh:
        r.putaran((1.565, -.05, 1.1), (1.565, 3.4, 1.1), [(0, .03, '#c3a04c'), (1, .027, '#c3a04c')], 5, paksa=True)
    else:
        r.bambu((1.565, -.05, 1.1), (1.565, 3.4, 1.1), .027, '#c9a84e', 9)
    for y in (.55, 1.55):
        ikatan(r, (1.487, y, 1.085), (0, 1, 0), .125, 3, R2=.062)
    kain(r, (1.565, 3.28, 1.07), .84, .5, (.12, 0, -1), '#b5402f', '#f1e3c2', '#6f2530')
    for y in (3.27, 2.86):
        ikatan(r, (1.565, y, 1.1), (0, 1, 0), .033, 2, .006)
    # batang tua tempat huruf R digores. Sisi kiri kanannya masih berkulit
    zd = 1.215
    for i, (y0, y1) in enumerate(((-.02, 1.36),)):
        n, P, C, N, T, F = 3 if r.jauh else 12, [], [], [], [], []
        for j in range(n + 1):
            y = mix(y0, y1, j / n)
            e = [.23 + .014 * np.sin(y * 7 + s * 2) + .008 * np.sin(y * 19 + s) for s in (-1, 1)]
            atas = [.03 * np.sin(x * 9) for x in (-.23, 0, .23)] if j == n else [0, 0, 0]
            kol = [(-e[0], 1.142, (-1, 0, -.2), .42, 0), (-e[0], 1.19, (-1, 0, .2), .45, 0), (-e[0] + .022, zd, (-.5, 0, 1), .62, 0), (-e[0] + .034, zd, (0, 0, 1), 1, 0), (0, zd, (0, 0, 1), 1.04, 1), (e[1] - .034, zd, (0, 0, 1), 1, 2), (e[1] - .022, zd, (.5, 0, 1), .62, 2), (e[1], 1.19, (1, 0, .2), .45, 2), (e[1], 1.142, (1, 0, -.2), .42, 2)]
            for x, z, nn, q, a in kol:
                P.append((-.98 + x, y + atas[a], z))
                N.append(unit(V(*nn)))
                C.append(Ku('#80593a') * q * mix(.6, 1, smoothstep(0, .3, y)))
                T.append((y / 1.1, x / .6 + .3))
        m = 9
        for j in range(n):
            for k in range(m - 1):
                F.append((j * m + k, j * m + k + 1, (j + 1) * m + k + 1, (j + 1) * m + k))
        r.muka(P, F, N, T, np.array(C), 'kayu')
        q = [P[n * m + k] for k in range(m)]
        r.muka(q, [tuple(range(m))], [(0, 1, 0)] * m, [(p[0] / .3, p[2] / .3) for p in q], Ku('#a9805a'), 'kayu')
    for x in (-1.15, -.81):
        for y in (.3, 1.2):
            paku(r, (x, y, zd), (0, 0, 1), .011)
    h, xr, yr = .34, -.98, .72
    goresan(r, [(xr - .1, yr + .002), (xr - .103, yr + .12), (xr - .098, yr + .24), (xr - .1, yr + .345)], .04, zd)
    goresan(r, [(xr - .098, yr + .325), (xr - .03, yr + .335), (xr + .04, yr + .318), (xr + .082, yr + .262), (xr + .076, yr + .205), (xr + .03, yr + .165), (xr - .03, yr + .155), (xr - .098, yr + .16)], .037, zd)
    goresan(r, [(xr - .02, yr + .155), (xr + .025, yr + .09), (xr + .062, yr + .04), (xr + .1, yr - .004)], .038, zd)
    # papan nama. Tulisannya dicat di game
    papan(r, (.52, 1.118, 1.151), (1.45, 1.13, 1.151), .25, .022, (0, 0, 1), Ku('#b98f63'), 3, .01, .002)
    for x in (.57, 1.4):
        for y in (1.05, 1.19):
            paku(r, (x, y, 1.162), (0, 0, 1))
    # isinya: lantai kardus, tikar, peti dengan kaleng kelereng, komik, dan gasing
    lantai_kardus(r, -1.44, 1.44, -1.09, 1.09, 4)
    tikar(r, -.1, 1.1, -.85, .1, .012, ['#d8b45c', '#d8b45c', '#c05a44', '#d8b45c', '#5b8f6a'], .08, .001)
    r.pada((-.95, .008, -.75), lambda: peti(r, .55, .36, .4))
    kaleng(r, -1.05, .386, -.78, .07, .15, '#c8402f')
    if not r.jauh:
        for a, c in ((0, '#3f8fd9'), (2.1, '#58b368'), (4.2, '#e6b13e'), (5.3, '#d0553f')):
            batu(r, (-1.05 + .035 * np.cos(a), .386 + .135, -.78 + .035 * np.sin(a)), .017, c, 0, 1, 'polos')
            r.C[-1] = np.ones((len(r.P[-1]), 3)) * W(c)
    komik(r, (.4, .018, -.4), .4, '#3a74b8')
    komik(r, (-.78, .386, -.7), -.3, '#f0bd45')
    komik(r, (-.77, .407, -.7), .15, '#4fa362')
    # ketapel digantung di paku dinding belakang
    if not r.jauh:
        paku(r, (.3, 1.06, -1.1035), (0, 0, 1))
        K = lambda *q: [(.3 + x, 1.0 + y, -1.088) for x, y in q]
        r.pipa(K((0, -.12), (0, -.02), (-.035, .025), (-.05, .075)), .0085, 6, w='#8a5f3c')
        r.pipa(K((0, -.03), (.035, .025), (.05, .075)), .008, 6, w='#8a5f3c')
        r.pipa(K((-.05, .066), (-.03, -.04), (0, -.09), (.03, -.04), (.05, .066)), .0035, 4, w='#c0563f')


# ---------- markas ----------
def radio(r):
    """Radio kaset. Alasnya di y = 0, menghadap +z."""
    b = W('#33363c')
    r.kotak((0, .145, 0), (.5, .27, .16), 'polos', b, .018)
    r.kotak((0, .145, .0795), (.47, .24, .006), 'polos', b * 1.5, .002)
    for s in (-1, 1):
        x = s * .155
        r.putaran((x, .115, .08), (x, .115, .094), [(0, .088, '#9aa0a5'), (.7, .088, '#b9bfc4'), (1, .078, '#9aa0a5')], 20)
        r.putaran((x, .115, .0945), (x, .115, .0955), [(0, .074, '#202126'), (1, .05, '#2b2d33')], 20)
        r.putaran((x, .115, .0955), (x, .115, .1005), [(0, .05, '#3b3e45'), (.7, .03, '#4a4d55'), (1, .012, '#5a5d66')], 14)
        r.putaran((x, .25, .07), (x, .25, .094), [(0, .017, '#c3c8cc'), (1, .014, '#dfe3e6')], 10)
        for y in (.03,):
            r.kotak((s * .2, .006, 0), (.05, .012, .12), 'polos', b * .5, .002)
    # kotak kaset, skala gelombang, dan tombol
    r.kotak((0, .1, .084), (.12, .085, .008), 'polos', W('#1f2024'), .003)
    for s in (-1, 1):
        r.putaran((s * .025, .1, .088), (s * .025, .1, .0905), [(0, .012, '#e9e2d2'), (1, .01, '#e9e2d2')], 8)
    r.kotak((0, .215, .084), (.2, .036, .006), 'polos', W('#f4c95a'), .002)
    r.kotak((.03, .215, .0875), (.004, .034, .002), 'polos', W('#c8402f'), 0)
    for i in range(5):
        r.kotak((-.048 + i * .024, .04, .086), (.019, .014, .014), 'polos', W('#c3c8cc' if i else '#c8402f'), .003)
    # gagang dan antena
    r.pipa(mulus([(-.2, .27, 0), (-.2, .32, 0), (-.16, .342, 0), (.16, .342, 0), (.2, .32, 0), (.2, .27, 0)], 3), .011, 7, w='#22242a')
    q = V(.21, .275, -.045)
    a = unit(V(.44, .9, 0))
    for l0, l1, R in ((0, .2, .0052), (.2, .38, .004), (.38, .55, .0028)):
        r.silinder(q + a * l0, q + a * l1, R, n=6, w='#c3c8cc')
    r.putaran(q + a * .545, q + a * .562, [(0, .003, '#dfe3e6'), (.5, .006, '#dfe3e6'), (1, .002, '#dfe3e6')], 6)


def markas(r):
    U = lambda z: 2.3 + .2132 * z  # garis tengah seng
    PX, PZ = 1.55, 1.2
    mr = np.arctan(.2132)
    g = np.random.default_rng(58)
    # umpak batu dan tiang, tidak ada yang benar-benar tegak
    for sx, sz, a in ((-1, 1, .018), (1, 1, -.022), (-1, -1, -.014), (1, -1, .02)):
        x, z = sx * PX, sz * PZ
        h = U(z) - .2
        batu(r, (x, .02, z), .215, '#8b8880', round(5 + sx + 3 * sz), .62)
        r.balok((x - a * .6, .1, z), (x + a * .4, h, z), .125, .125, 'kayu', Ku('#5f4632') * g.uniform(.92, 1.1), (0, 0, 1), .012)
        ikatan(r, (x + a * .3, h - .05, z), (0, 1, 0), .098, 3, .008, ekor=sz > 0)
        for y in (.41, .53):
            paku(r, (x - sx * .02, y, z + sz * .0625), (0, 0, sz), .011)
    # gelagar dipaku di sisi dalam tiang, balok melintang di atasnya, lalu papan lantai
    for z in (-1.085, 1.085):
        papan(r, (-1.66, .405, z), (1.66, .405, z), .1, .095, (0, 1, 0), Ku('#4d3a2b'), 3, .004, .004)
    for x in (-1.38, -.46, .46, 1.38):
        papan(r, (x, .503, -1.16), (x, .503, 1.16), .08, .1, (0, 1, 0), Ku('#553f2f'), 2, .004, 0)
    for i in range(11):
        z, pinggir = -1.12 + i * .224, i in (0, 10)
        c = Ku('#c39a6c') if i == 4 else Ku(PAPAN[g.integers(len(PAPAN))]) * g.uniform(.9, 1.08)
        a, b = (-1.475, 1.475) if pinggir else (-1.6 + g.uniform(0, .03), 1.6 - g.uniform(0, .03))
        if i == 8:
            b -= .22  # papan ini dipotong pendek
        y = .58 + (i % 3) * .003
        papan(r, (a, y, z), (b, y, z), .212, .05, (0, 1, 0), c, 5, .02, .003)
        for x in (-1.38, -.46, .46, 1.38):
            for s in (-1, 1):
                paku(r, (x + g.uniform(-.008, .008), y + .0255, z + s * .06), (0, 1, 0))
    # dinding belakang dan kiri di sisi luar tiang, palangnya di dalam
    dinding_papan(r, -1.62, .55, -1.283, 1.33, -1, 41, (.84, 1.56), y0=.47)
    dinding_papan(r, .8, 1.62, -1.283, 1.31, -1, 43, (.84, 1.56), y0=.47)
    for y in (.84, 1.56):
        papan(r, (-1.48, y, -1.248), (1.48, y, -1.248), .07, .036, (0, 0, -1), Ku(TUA), 3, .004, 0)
    r.pada((-1.633, 0, 0), lambda: dinding_papan(r, -.4, 1.27, 0, 1.12, -1, 47, (.84, 1.4), y0=.47), np.pi / 2)
    for y in (.84, 1.4):
        papan(r, (-1.598, y, -1.13), (-1.598, y, 1.13), .07, .036, (-1, 0, 0), Ku(TUA), 3, .004, 0)
    # tambalan: seng di dalam, tripleks menutup celah dari luar
    def tambal():
        lembar_seng(r, -.4, .4, -.31, .31, lambda z: 0, '#b0765a', baris=3)
        for x in (-.33, .33):
            for z in (-.25, .25):
                paku(r, (x, .013, z), (0, 1, 0), .011)
    r.pada((-.7, 1.27, -1.212), tambal, rot=putar((0, 0, 1), .07) @ putar((1, 0, 0), np.pi / 2))
    papan(r, (.34, 1.0, -1.306), (1.02, 1.04, -1.306), .5, .012, (0, 0, 1), Ku('#c2a273'), 2, .01, .002)
    # gambar bola dari koran ditempel di dinding
    r.pada((1.12, 1.24, -1.263), lambda: poster_bola(r), rot=putar((0, 0, 1), -.06))
    # palang kanan patah: tinggal separuh, satu lagi menggantung di pakunya
    papan(r, (1.55, 1.15, -1.14), (1.55, 1.17, .18), .07, .05, (1, 0, 0), Ku('#5f4632'), 3, .06, .003)
    papan(r, (1.637, 1.22, 1.22), (1.637, .76, .52), .07, .04, (1, 0, 0), Ku('#66503a'), 3, .06, .003)
    paku(r, (1.657, 1.185, 1.17), (1, 0, 0), .012)
    for p, d, n in (((1.55, 1.17, .17), (0, .05, 1), 4), ((1.637, .765, .525), (0, -.66, -1), 4)):  # serpihan di patahannya
        for i in range(0 if r.jauh else n):
            q = V(*p) + V(g.uniform(-.012, .012), (i - 1.5) * .016, 0)
            r.putaran(q, q + unit(V(*d)) * g.uniform(.05, .11), [(0, .008, Ku('#c39a6c')), (1, .001, Ku('#d9b384'))], 4, 'kayu', ujung=False)
    # rangka atap: balok di atas tiang, usuk, reng
    for z in (-PZ, PZ):
        papan(r, (-1.75, U(z) - .165, z), (1.75, U(z) - .165, z), .08, .075, (0, 1, 0), Ku('#4d3a2b'), 3, .004, .004)
    for x in (-1.6, -.55, .55, 1.6):
        papan(r, (x, U(-1.66) - .087, -1.66), (x, U(1.62) - .087, 1.62), .065, .078, (0, 1, -.2132), Ku('#5a4433') * g.uniform(.9, 1.1), 2, .004, 0)
    for z in (-1.5, -.75, 0, .75, 1.5):
        papan(r, (-1.9, U(z) - .032, z), (1.9, U(z) - .032, z), .05, .026, (0, 1, -.2132), Ku('#6b5340') * g.uniform(.9, 1.1), 3, .004, .002)
    # seng tambal sulam: satu lembar hilang, dua terlalu pendek
    SENG = ['#a5694c', '#b0765a', '#8d9492', '#a8664a', '#9a9f9b', '#8c5b46', '#a5694c']
    for i in range(7):
        if i == 4:
            continue
        pendek, x0 = i in (2, 5), -1.99 + i * .56
        z0 = -.8 if pendek else -1.74 + (i * 31 % 5) * .012
        z1 = 1.74 - (i * 47 % 7) * .016
        lembar_seng(r, x0, x0 + .635, z0, z1, lambda z, i=i: U(z) + .004 + (i % 2) * .009, SENG[i], balik=.06 if i in (0, 6) else 0)
        for z in (-1.5, -.75, .75, 1.5):
            if z > z0:
                for k in (1, 5):
                    xp = (np.floor((x0 + .088 * k) / .088) + .25) * .088
                    paku(r, (xp, U(z) + .018 + (i % 2) * .009, z), (0, 1, .2), .012, '#4a4d50')
    # terpal biru menutup lubangnya, melendut di antara reng, ujung belakangnya menjuntai
    n, m = (4, 5) if r.jauh else (16, 20)
    G, K, c = [], [], W('#2f6fb0')
    for j in range(m + 1):
        s = j / m * 2.62
        zt = .36 - min(s, 2.14)
        turun = max(0, s - 2.14)
        baris, wr = [], []
        for i in range(n + 1):
            u = i / n
            x = -.06 + 1.42 * u + .012 * np.sin(s * 5)
            # di atas lembar tetangganya ia bertumpu, di lubangnya turun mengikuti reng
            lubang = smoothstep(.27, .36, x) * (1 - smoothstep(.76, .85, x))
            y = U(zt) + .034 - .036 * lubang + .006 * np.sin(x * 21 + s * 3) + .004 * np.sin(s * 9 + x * 5)
            z = zt - .012 * min(1, turun * 9) - .02 * np.sin(x * 9 + turun * 6) * turun * 2
            y -= turun * (1 - .05 * np.sin(x * 6)) + .004 * min(1, turun * 20)
            baris.append((x, y, z))
            wr.append(c * (1 + .1 * np.sin(x * 21 + s * 3)) * (.8 if j in (0, m) or i in (0, n) else 1) * (1.12 if (i // 2 + j // 2) % 5 == 0 else 1))
        G.append(baris)
        K.append(wr)
    lembar(r, np.array(G)[::-1], 'polos', np.array(K)[::-1])
    if not r.jauh:  # mata ayam dan tali ke dinding belakang
        for x, q in ((.0, -.12), (1.3, 1.44)):
            p = V(x, U(-1.78) - .42, -1.8)
            r.putaran(p + V(0, 0, -.012), p + V(0, 0, .012), [(0, .017, '#c3c8cc'), (1, .017, '#c3c8cc')], 10)
            r.pipa([p, (mix(x, q, .5), 1.36, -1.56), (q, 1.3, -1.303)], .005, 5, w=TALI)
            paku(r, (q, 1.3, -1.3), (0, 0, -1), .011)
    batu(r, (.06, U(-.35) + .105, -.35), .11, seed=7)
    batu(r, (1.22, U(-1.05) + .1, -1.05), .1, '#7d7a74', 8)
    batu(r, (1.2, U(.2) + .1, .2), .095, '#98948c', 9)
    ban_rebah(r, (-.95, U(.35) + .03, .35), putar((1, 0, 0), -mr), (.8, .8, .8))
    # papan nama lama dipaku di ujung usuk
    papan(r, (-.88, 2.46, 1.652), (.88, 2.38, 1.652), .4, .03, (0, 0, 1), Ku('#7d5b3d'), 4, .03, .004)
    for x in (-.55, .55):
        for s in (-1, 1):
            paku(r, (x, 2.42 - x * .0455 + s * .09 + (.0 if s > 0 else -.02), 1.6675), (0, 0, 1), .012)
    # peti merapat ke lantai, dipakai sebagai pijakan
    r.pada((.1, 0, 1.44), lambda: peti(r, .7, .28, .34, 3, .02, '#a67c55'), .03)
    # ---------- barang di lantainya ----------
    L = .609
    r.pada((-1.05, L, .45), lambda: r.kotak((0, .15, 0), (.5, .3, .16), 'polos', W('#33363c')) if r.jauh else radio(r), .35)
    for i in range(9):
        k = i > 5
        komik(r, (.1 + (i % 3) * .018 - (.36 if k else 0), L + .002 + (i - 6 if k else i) * .0205, .6 + (.12 if k else 0)), (g.random() - .5) * .7, ['#c8402f', '#3a74b8', '#f0bd45', '#4fa362', '#e98a3c', '#7a4fa3', '#3a74b8', '#c8402f', '#f0bd45'][i]) if not r.jauh or i in (5, 8) else None
    def petasan():
        kardus(r, .46, .24, .34, (1.2, .95, 1.5, 1.85), '#b08452', '#c8402f')
        r.kotak((0, .1, 0), (.43, .19, .31), 'polos', W('#6d5236'), 0)
        for i in range(0 if r.jauh else 14):
            x, z = -.17 + (i % 7) * .056, (-.06 if i < 7 else .06) + g.uniform(-.02, .02)
            a = unit(V(g.uniform(-.3, .3), 1, g.uniform(-.25, .25)))
            p = V(x, .17, z)
            e = p + a * g.uniform(.14, .18)
            r.putaran(p, e, [(0, .018, '#c03426'), (.7, .018, '#d83a2c'), (.72, .0185, '#f0bd45'), (.82, .0185, '#f0bd45'), (.84, .018, '#d83a2c'), (.97, .018, '#d83a2c'), (1, .012, '#8a2a1c')], 9)
            r.pipa([e, e + a * .02 + V(.006, 0, .004), e + a * .035 + V(.018, .002, -.004)], .0022, 4, w='#e9e2d2')
    r.pada((1.02, L, .4), petasan, -.3)
    tikar(r, -1.0, .7, -1.0, -.2, L + .003, ['#cf9f4a', '#cf9f4a', '#7f4a86', '#cf9f4a', '#3f7f6a'], .085, .0015)
    kaleng(r, .95, L, -.85, .055, .13, '#3a74b8')
    kaleng(r, 1.1, L, -.72, .05, .11, '#d9a23a')
    # kartu gambar berserakan di tikar
    for i in range(0 if r.jauh else 9):
        r.kotak((-.2 + g.uniform(-.3, .3), L + .012 + i * .0009, -.55 + g.uniform(-.2, .2)), (.05, .0016, .07), 'polos', W(['#3f8fd9', '#d8463c', '#e6b13e', '#58b368'][i % 4]), 0, putar((0, 1, 0), g.uniform(0, 3)))
    # ---------- di sekitarnya ----------
    def papan_larangan():
        if r.jauh:
            r.putaran((0, -.05, 0), (.012, 1.24, 0), [(0, .042, Ku(TIANG)), (1, .042, Ku(TIANG))], 4, 'kayu', paksa=True)
        else:
            r.balok((0, -.05, 0), (.012, 1.24, 0), .07, .07, 'kayu', Ku(TIANG), (0, 0, 1), .01)
        for y, a in ((1.19, .03), (.95, -.025)):
            papan(r, (-.49, y - a * .49, .049), (.49, y + a * .49, .049), .215, .024, (0, 0, 1), Ku('#b98f63') * g.uniform(.92, 1.06), 3, .03, .003)
            for s in (-1, 1):
                paku(r, (.01, y + s * .06, .061), (0, 0, 1), .01)
        for a in range(4):
            batu(r, (np.cos(a * 1.6 + .5) * .1, .02, np.sin(a * 1.6 + .5) * .1), .055, '#8d8a84', a + 20)
    r.pada((2.25, 0, 1.7), papan_larangan, -.25)
    for i, (x, z) in enumerate(((-2.5, 1.9), (-1.9, 2.5))):
        ban_rebah(r, (x, 0, z), None, (.93, .85, .93), '#34353a', i)
        ban_rebah(r, (x + .012, .2006, z - .01), putar((0, 1, 0), .7), (.93, .85, .93), '#3d3e44', i)
    # selembar seng sandar di dinding kiri
    def sandar():
        lembar_seng(r, -.65, .65, -.76, .76, lambda z: 0, '#b0765a', baris=4, balik=.04)
    a = np.arctan2(.34, 1.48)
    r.pada((-1.838, .745, -.62), sandar, rot=putar((0, 0, 1), -a) @ putar((0, 0, 1), np.pi / 2) @ putar((0, 1, 0), np.pi / 2))
    ember(r, 2.4, -.6)


def poster_bola(r):
    k = '#e9dcc0'
    r.lempeng((-.17, -.23, 0), (.17, -.23, 0), (.17, .23, 0), (-.17, .23, 0), 1, 1, 'polos', NOL, k, False)
    r.lempeng((-.145, -.13, .0015), (.145, -.13, .0015), (.145, .13, .0015), (-.145, .13, .0015), 1, 1, 'polos', NOL, '#4f8f5a', False)
    r.lempeng((-.145, .15, .0015), (.145, .15, .0015), (.145, .205, .0015), (-.145, .205, .0015), 1, 1, 'polos', NOL, '#b5402f', False)
    if r.jauh:
        return
    r.putaran((0, 0, .002), (0, 0, .0035), [(0, .075, '#f4ecd8'), (1, .074, '#f4ecd8')], 18)
    for a in range(6):
        p = V(0, 0, .0036) if a == 5 else V(np.sin(a * 1.2566) * .052, np.cos(a * 1.2566) * .052, .0036)
        r.putaran(p, p + V(0, 0, .001), [(0, .02 if a == 5 else .014, '#2b2b2f'), (1, .02 if a == 5 else .014, '#2b2b2f')], 5)
    for i in range(3):
        r.lempeng((-.14, -.165 - i * .02, .0015), (.05 + i * .03, -.165 - i * .02, .0015), (.05 + i * .03, -.157 - i * .02, .0015), (-.14, -.157 - i * .02, .0015), 1, 1, 'polos', NOL, '#6b6258', False)
    for s in (-1, 1):
        for q in (-1, 1):
            paku(r, (s * .155, q * .215, .001), (0, 0, 1), .005)


def ember(r, x, z):
    """Ember seng berkarat dengan gagang rebah, berisi air hujan."""
    c, k = W('#9a8f86'), W('#8a5237')
    n = 10 if r.jauh else 22
    r.putaran((x, 0, z), (x, .34, z), [(0, .142, k), (.04, .148, k * .8), (.06, .143, k), (.3, .153, mix(k, c, .4)), (.33, .158, c), (.36, .154, c), (.7, .172, mix(k, c, .7)), (.73, .177, c), (.76, .174, c), (.96, .187, k), (.97, .195, c * 1.1), (1, .195, c * 1.1)], n, paksa=True, ujung=False)
    r.putaran((x, .34, z), (x, .2, z), [(0, .195, c), (.06, .184, k), (1, .166, k * .6)], n, paksa=True, ujung=False, dalam=True)
    r.putaran((x, .255, z), (x, .256, z), [(0, .178, '#59727a'), (1, .004, '#8fb0b6')], n, paksa=True, ujung=False)
    for s in (-1, 1):
        r.kotak((x + s * .193, .3, z), (.012, .05, .035), 'polos', k, .003)
    r.pipa([(x + np.cos(a) * .206, .305 - .105 * np.sin(a), z + np.sin(a) * .215) for a in np.linspace(0, np.pi, 13)], .005, 5, w=c * .8)


# ---------- tungku masak-masakan ----------
BATA = ['#b8553a', '#a84c34', '#c2654a', '#9c4a36', '#b35f48']


def tungku(r):
    """Tungku bata tiga sisi. Mulutnya menghadap +z; lidah apinya dibuat di game."""
    g = np.random.default_rng(3)

    def satu_bata(x, y, z, ry, p=.2):
        h = .062 + g.uniform(-.002, .002)
        c = Sm(BATA[g.integers(5)]) * g.uniform(.88, 1.1)
        dalam = 1 - smoothstep(.1, .3, abs(z + .02) + abs(x)) * .35
        r.kotak((x, y + .0325, z), (p, h, .1), 'semen', c * mix(1, .72, 1 - dalam), .007, putar((0, 1, 0), ry + g.uniform(-.035, .035)), .5)
    if r.jauh:
        for x, z, w, d in ((-.225, .02, .1, .5), (.225, .02, .1, .5), (0, -.235, .36, .1)):
            r.kotak((x, .131, z), (w, .262, d), 'semen', Sm('#a95039'))
    for lap in range(0 if r.jauh else 4):
        y, sel = lap * .0655, lap % 2
        for s in (-1, 1):  # dua dinding samping
            for z in ((-.05, .155) if sel else (-.155, .05)):
                satu_bata(s * .225, y, z + .03, np.pi / 2)
            satu_bata(s * .225, y, -.2 if sel else .21, np.pi / 2, .098)
        for x in (-.06, .145) if sel else (-.145, .06):
            satu_bata(x * .88, y, -.235, 0, .18)
    # lumpur penambal sela di sisi belakang
    for x, y in ((-.05, .066), (.1, .131), (-.12, .197)):
        batu(r, (x, y, -.287), .022, '#8a6a4f', int(x * 100) + 40, .6)
    top = .262
    # tanah hangus, abu, dan arang di dalamnya
    r.putaran((0, .002, .02), (0, .03, .02), [(0, .17, '#3a322c'), (.4, .13, '#6b645c'), (1, .03, '#8d867c')], 14, ujung=False, paksa=True)
    for i in range(0 if r.jauh else 9):
        a = i * 2.4
        batu(r, (np.cos(a) * .07 * (i % 3 + .4) / 1.6, .03, .01 + np.sin(a) * .05 * (i % 3 + .4)), .02, '#26221f', i + 60, .7, 'polos')
        r.C[-1] = np.ones((len(r.P[-1]), 3)) * W('#2a2522' if i % 3 else '#7a2f1a')
    # kayu bakar masuk dari mulut tungku, ujung dalamnya gosong
    for x, y, a, R, p in ((-.09, .03, .22, .02, .46), (-.01, .035, -.05, .024, .52), (.08, .028, -.26, .018, .44), (.02, .072, .12, .019, .42)):
        d = unit(V(a, .0, 1))
        q = V(x, y, -.06)
        c = Ku('#8f6a47')
        r.putaran(q, q + d * p, [(0, R * .7, V(.03, .03, .03)), (.12, R * .9, V(.05, .045, .04)), (.34, R, V(.12, .1, .09)), (.5, R, c * .8), (1, R * .95, c)], 8, 'kayu', uv=1.1, paksa=True)
        r.putaran(q + d * p, q + d * (p + .0015), [(0, R * .94, Ku('#d0aa7c')), (1, R * .5, Ku('#b98f63'))], 8, 'kayu')
    # dua besi beton memegang panci
    for z in (-.1, .1):
        r.silinder((-.31, top + .008, z), (.31, top + .008, z), .008, n=7, w='#4a3a34')
    y = top + .016
    hit, al = W('#26272b'), W('#8f959a')
    nn = 12 if r.jauh else 28
    r.putaran((0, y, 0), (0, y + .2, 0), [(0, .15, hit * .8), (.03, .175, hit), (.1, .188, hit), (.45, .195, mix(hit, al, .25)), (.75, .197, mix(hit, al, .6)), (.94, .198, al), (.96, .212, al * 1.1), (1, .212, al * 1.15)], nn, paksa=True, ujung=False)
    r.putaran((0, y + .2, 0), (0, y + .06, 0), [(0, .212, al * 1.15), (.05, .192, al), (1, .188, al * .5)], nn, paksa=True, ujung=False, dalam=True)
    r.putaran((0, y + .145, 0), (0, y + .147, 0), [(0, .192, '#7c8f4a'), (.5, .1, '#93a658'), (1, .004, '#a3b566')], nn, paksa=True, ujung=False)
    for s in (-1, 1):  # kuping panci dengan dua keling
        r.pipa(mulus([(s * .196, y + .15, -.045), (s * .235, y + .155, -.04), (s * .25, y + .157, 0), (s * .235, y + .155, .04), (s * .196, y + .15, .045)], 3), .0075, 7, w=al * .9)
    if r.jauh:
        return
    # sayur-sayuran: daun dan bunga yang mengapung, lalu sendok kayu bersandar
    for i in range(9):
        a = i * 2.2
        q = V(np.cos(a) * .05 * (1 + i % 3), y + .151, np.sin(a) * .05 * (1 + i % 3))
        r.helai(q, (np.cos(a * 1.7), .06, np.sin(a * 1.7)), .07, .018, ['#4f8a3c', '#6aa24a', '#3f7434'][i % 3])
    for a in (1.1, 3.9):
        for k in range(5):
            q = V(np.cos(a) * .1, y + .154, np.sin(a) * .1)
            r.helai(q, (np.cos(k * 1.2566), .25, np.sin(k * 1.2566)), .03, .011, '#e0688f' if a < 2 else '#f4c542')
    a, b = V(-.05, y + .1, .03), V(.2, y + .3, -.12)
    r.silinder(a, b, .008, .0065, 7, 'kayu', Ku('#c39a6c'))
    # batok kelapa untuk mangkuk, dan bata alas memotong daun
    for x, z, isi in ((.42, .3, '#7c8f4a'), (.5, .12, '#6b4a2c')):
        r.putaran((x, .0, z), (x, .055, z), [(0, .02, '#5a3d28'), (.15, .036, '#5a3d28'), (.55, .056, '#6b4a32'), (1, .063, '#7a5638')], 14, ujung=False)
        r.putaran((x, .056, z), (x, .03, z), [(0, .063, '#d9c4a0'), (.1, .057, '#c9ae86'), (1, .046, '#a98a63')], 14, ujung=False, dalam=True)
        r.putaran((x, .034, z), (x, .035, z), [(0, .05, isi), (1, .003, isi)], 14, ujung=False)
    # kayu bakar cadangan di samping
    for i, (x, yy, R) in enumerate(((-.42, .022, .022), (-.47, .02, .02), (-.445, .056, .019))):
        r.silinder((x, yy, -.2 + i * .02), (x + .02, yy, .2 - i * .03), R, R * .9, 8, 'kayu', Ku(PAPAN[i + 1]), 1.1)


def alas_main(r):
    """Terpal biru dan tikar kuning di samping tungku, sama ukurannya dengan yang lama: 3 x 2,2 m, tengahnya di (0, 0)."""
    n, m = (4, 3) if r.jauh else (22, 16)
    f = lambda x, z: 0 if r.jauh else .005 * np.sin(x * 4 + z * 2.3) + .004 * np.sin(z * 7 - x * 3) + .012 * (smoothstep(1.3, 1.5, abs(x)) * (np.sin(z * 6 + x) * .5 + .5) + smoothstep(.95, 1.1, abs(z)) * (np.sin(x * 5) * .5 + .5))
    G = [[(x, .012 + f(x, z), z) for x in np.linspace(-1.5, 1.5, n + 1)] for z in np.linspace(-1.1, 1.1, m + 1)]
    K = [[W('#4f7fc0') * (1 + .07 * np.sin(x * 9 + z * 5)) * (.82 if k in (0, n) or j in (0, m) else 1) for k, x in enumerate(np.linspace(-1.5, 1.5, n + 1))] for j, z in enumerate(np.linspace(-1.1, 1.1, m + 1))]
    lembar(r, G, 'polos', np.array(K), dua=False)
    if not r.jauh:
        for x in (-1.42, 0, 1.42):
            for z in (-1.03, 1.03):
                y = .0135 + f(x, z)
                r.putaran((x, y, z), (x, y + .003, z), [(0, .018, '#c3c8cc'), (1, .016, '#dfe3e6')], 10)
    tikar(r, -1.3, 1.3, -.9, .9, .024, ['#f4c542', '#f4c542', '#f4c542', '#d8553f', '#f4c542', '#4f9a5c'], .1, .0012)
