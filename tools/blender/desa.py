"""Pusat desa dan makam: bak beringin, lonceng dan pot SD, nisan, serta tembok makam dengan gapuranya.

Letak tembok makam dibaca dari src/world/desa.json, sama dengan pagar tabraknya di src/world/pusat.ts."""
import json
import os

from markas import *  # noqa: F403

LUMUT, TANAH = '#7d8f5c', '#7a5b40'


def putar_profil(r, prof, n, mat, w, uv=2.0, dari=0.0, warna_=None):
    """Permukaan putar dari profil (jari-jari, tinggi). Profil naik di luar, mendatar ke dalam, lalu turun di dalam."""
    prof = np.asarray(prof, float)
    d = np.gradient(prof, axis=0)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))])
    P, N, T, C, F = [], [], [], [], []
    for i, (R, y) in enumerate(prof):
        for k in range(n + 1):
            a = dari + k / n * 6.28318
            c, q = np.cos(a), np.sin(a)
            P.append((c * R, y, q * R))
            N.append(unit(V(c * d[i][1], -d[i][0], q * d[i][1])))
            T.append((k / n * round(6.28 * prof[:, 0].max() / uv), s[i] / uv))
            C.append(W(w) if warna_ is None else warna_(a, R, y))
    for i in range(len(prof) - 1):
        for k in range(n):
            q = i * (n + 1) + k
            F.append((q, q + n + 1, q + n + 2, q + 1))
    r.muka(P, F, N, T, np.array(C), mat)


def gundukan(r, a, b, y0, tinggi, rumput_=.5, seed=0):
    """Tanah membukit di dalam bingkai a x b, sebagian sudah ditumbuhi rumput."""
    n, m = (3, 4) if r.jauh else (9, 15)
    G, K = [], []
    for j, v in enumerate(np.linspace(-1, 1, m)):
        brs, wr = [], []
        for u in np.linspace(-1, 1, n):
            e = (1 - abs(u) ** 2.6) * (1 - abs(v) ** 5)
            y = y0 + tinggi * e ** .6 + (0 if r.jauh else .008 * np.sin(u * 7 + seed) * np.sin(v * 15 + seed * 2)) * e
            h = np.clip(rumput_ + .5 * np.sin(u * 4.3 + seed * 3) * np.sin(v * 6.1 + seed) + .25 * (1 - e), 0, 1)
            brs.append((u * a / 2, y, v * b / 2))
            wr.append(mix(W(TANAH) * (1 + .1 * np.sin(u * 11 + v * 17)), W('#6f9440') * (.95 + .12 * np.sin(u * 9 - v * 13)), smoothstep(.45, .75, h)))
        G.append(brs)
        K.append(wr)
    lembar(r, G, 'polos', np.array(K), dua=False)


def batu_nisan(r, z, w, h, t, c, gaya=0, miring=0.0, depan=1):
    """Papan nisan: bahu melengkung, ujung lancip (0), bulat (1), atau kubah kecil (2). Mukanya berbingkai cekung."""
    def garis(k=1.0, n=7):
        q = []
        for i in range(n + 1):
            a = i / n * np.pi / 2
            if gaya == 0:
                x, y = np.cos(a) ** .8, .66 + .34 * np.sin(a) ** 1.25
            elif gaya == 1:
                x, y = np.cos(a), .76 + .24 * np.sin(a)
            else:
                x, y = (1 - .32 * smoothstep(0, .25, a), .66 + .05 * smoothstep(0, .25, a)) if i < 2 else (.66 * np.cos((i - 2) / (n - 2) * np.pi / 2), .72 + .28 * np.sin((i - 2) / (n - 2) * np.pi / 2))
            q.append((x * w / 2, y * h))
        p = [(w / 2, -.06), *q, *[(-x, y) for x, y in q[-2::-1]], (-w / 2, -.06)]
        m = V(0, h * .5)
        return [m + (V(*e) - m) * V(k, 1 - (1 - k) * w / h) for e in p]

    def isi():
        A, B = garis(), garis(.9)
        n = len(A)
        for s in (1, -1):
            f = [(x, y, s * t / 2) for x, y in B]
            urut = tuple(range(n))
            r.muka(f, [urut if s > 0 else urut[::-1]], [(0, 0, s)] * n, [(p[0] / 1.2, p[1] / 1.2) for p in f], Sm(c), 'semen')
            pinggir = [(x, y, s * (t / 2 - .012)) for x, y in A]
            N = [unit(V(x, y - h * .5, s * .12)) for x, y in A]
            F = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n - 1)]
            r.muka(pinggir + f, F if s > 0 else [q[::-1] for q in F], N + N, [(p[0], p[1]) for p in pinggir + f], Sm(c) * .97, 'semen')
        sisi = [(x, y, s * (t / 2 - .012)) for s in (1, -1) for x, y in A]
        N = [unit(V(x, max(0, y - h * .6), 0) + V(1e-4, 0, 0)) for s in (1, -1) for x, y in A]
        r.muka(sisi, [(i, n + i, n + i + 1, i + 1) for i in range(n - 1)], N, [(p[1], p[2]) for p in sisi], Sm(c) * .92, 'semen')
        if not r.jauh and gaya != 1:
            # bidang nama yang sedikit cekung dan tiga baris tulisan samar
            zz = depan * (t / 2 + .001)
            for x0, x1, y0, y1, k in [(-.33, .33, .2, .62, .9), *[(-l, l, y, y + .018, .62) for l, y in ((.2, .52), (.26, .43), (.17, .34))]]:
                zz += depan * .0012
                f = [(x0 * w, y0 * h, zz), (x1 * w, y0 * h, zz), (x1 * w, y1 * h, zz), (x0 * w, y1 * h, zz)]
                r.muka(f, [(0, 1, 2, 3) if depan > 0 else (3, 2, 1, 0)], [(0, 0, depan)] * 4, [(0, 0)] * 4, Sm(c) * k, 'semen')
    r.pada((0, .0, z), isi, rot=putar((1, 0, 0), miring))


def kelopak(r, a, b, y, warna2, n=26, seed=0):
    """Bunga tabur di atas makam."""
    if r.jauh:
        return
    g = np.random.default_rng(seed + 5)
    for i in range(n):
        x, z = g.normal(0, a * .17), g.normal(0, b * .19)
        if abs(x) > a * .4 or abs(z) > b * .42:
            continue
        yy, t, s = y(x, z) + .004 + g.uniform(0, .004), g.uniform(0, 6.28), g.uniform(.016, .028)
        q = [(x + np.cos(t + k) * s * m, yy + (.006 if k in (0, 3.1416) else 0), z + np.sin(t + k) * s * m) for k, m in ((0, 1), (1.05, .62), (2.09, .62), (3.1416, 1), (4.19, .62), (5.24, .62))]
        r.muka(q, [(5, 4, 3, 2, 1, 0)], [(0, 1, 0)] * 6, [(0, 0)] * 6, W(warna2[i % len(warna2)]), 'polos', False)


def nisan_a(r):
    """Makam terawat: bingkai semen dua tingkat, tanah membukit, dan bunga tabur."""
    c = '#d9d6cb'
    r.kotak((0, .035, 0), (.96, .15, 1.98), 'semen', Sm('#bdb9ac'), .02)
    for s in (-1, 1):
        r.kotak((s * .375, .16, 0), (.11, .14, 1.78), 'semen', Sm(c), .018)
        r.kotak((0, .16, s * .835), (.64, .14, .11), 'semen', Sm(c), .018)
    gundukan(r, .66, 1.6, .15, .12, .25, 1)
    kelopak(r, .66, 1.6, lambda x, z: .15 + .12 * ((1 - abs(x / .33) ** 2.6) * (1 - abs(z / .8) ** 5)) ** .6, ['#e86f8f', '#f6f2e8', '#f2a3bb', '#e9c24a'], 34)
    r.pada((0, .1, 0), lambda: (batu_nisan(r, -.84, .36, .66, .085, '#e3e0d6', 0), batu_nisan(r, .84, .32, .5, .08, '#e3e0d6', 0, depan=-1)))


def nisan_b(r):
    """Makam tua: dipagari batu kali, tanahnya berumput, nisannya miring dan berlumut."""
    gundukan(r, .8, 1.85, .0, .2, .78, 2)
    t = []
    for i in range(7):
        t += [(-.43, -.9 + i * .3), (.43, -.9 + i * .3)]
    t += [(x, s * .99) for s in (-1, 1) for x in (-.24, .02, .27)]
    for i, (x, z) in enumerate(t):
        if not r.jauh or i % 2 == 0:
            batu(r, (x, .05, z), .12 + .025 * np.sin(i * 2.3), ['#8b887d', '#9a968a', '#7c7b6c'][i % 3], i, .75)
    batu_nisan(r, -.76, .29, .62, .1, '#9c9a8a', 1, -.1)
    batu_nisan(r, .78, .26, .46, .1, '#8f9078', 1, .07)


def nisan_c(r):
    """Makam berubin: dua tingkat, ditutup rapat, nisannya berkubah."""
    r.kotak((0, .04, 0), (1.0, .18, 2.0), 'ubin', 1.02, .016, skala=1.2)
    r.kotak((0, .2, 0), (.76, .16, 1.76), 'ubin', (.93, .97, .95), .016, skala=1.2)
    r.kotak((0, .3, 0), (.54, .07, 1.5), 'semen', Sm('#e6e3da'), .02)
    kelopak(r, .5, 1.3, lambda x, z: .336, ['#f6f2e8', '#e86f8f', '#f6f2e8'], 18, 3)
    r.pada((0, .26, 0), lambda: (batu_nisan(r, -.78, .34, .68, .09, '#ecebe4', 2), batu_nisan(r, .78, .3, .52, .085, '#ecebe4', 2, depan=-1)))


def makam_tembok(r):
    """Tembok keliling, pilar di tiap sudut, dan gapura kecil di ujung jalan setapak. (0, 0) = tengah makam."""
    M = np.array(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/world/desa.json'), encoding='utf8'))['makam'], float)
    M = M - M.mean(0)
    h, GERBANG = .74, 2.45

    def pilar(x, z, rot, tinggi=.98, t=.34):
        def isi():
            r.kotak((0, .04, 0), (t + .1, .3, t + .1), 'semen', Sm('#a9a598'), .02)
            r.kotak((0, tinggi / 2, 0), (t, tinggi, t), 'bata', 1.0, .015, skala=4)
            r.kotak((0, tinggi + .03, 0), (t + .12, .08, t + .12), 'semen', Sm('#c9c4b6'), .02)
            r.kotak((0, tinggi + .1, 0), (t - .04, .07, t - .04), 'semen', Sm('#bcb7a9'), .025)
        r.pada((x, 0, z), isi, rot)

    for i, p in enumerate(M):
        q = M[(i + 1) % len(M)]
        d = q - p
        L = np.linalg.norm(d)
        rot = np.arctan2(-d[1], d[0])  # sumbu x setempat = sepanjang tembok
        mulai = GERBANG if i == 0 else 0.0

        def isi():
            n = max(1, round((L - mulai) / 2.2))
            for k in range(n):
                a, b = mulai + (L - mulai) * k / n, mulai + (L - mulai) * (k + 1) / n
                g = i * 3.1 + k * 1.7
                uv = lambda e: ((e[0] + g) / 4, max(0, e[1]) / 1.2)
                for s in (1, -1):
                    A, B = ((a, b) if s > 0 else (b, a))
                    r.lempeng((A, -.12, s * .1), (B, -.12, s * .1), (B, h, s * .1), (A, h, s * .1), 1 if r.jauh else 7, 1 if r.jauh else 4, 'bata', uv)
                r.kotak(((a + b) / 2, h + .035, 0), (b - a + .002, .085, .3), 'semen', Sm('#c4bfb1') * (1 + .05 * np.sin(g * 5)), .022)
                r.kotak(((a + b) / 2, .02, 0), (b - a + .002, .2, .27), 'semen', Sm('#98968a'), .02)
        r.pada((p[0], 0, p[1]), isi, rot)
        if i:
            pilar(p[0], p[1], rot)
        else:
            u = d / L
            for s in (0, GERBANG):
                pilar(p[0] + u[0] * s, p[1] + u[1] * s, rot, 2.05, .38)

            def gapura_():
                m = GERBANG / 2
                r.kotak((m, 2.16, 0), (GERBANG + .7, .13, .17), 'kayu', Ku('#7b5638'), .012)
                for x in (.0, m, GERBANG):
                    r.kotak((x, 2.27, 0), (.1, .1, .78), 'kayu', Ku('#6b4a30'), .01)
                # atap kecil dari papan sirap
                for s in (-1, 1):
                    for k in range(3):
                        z0, z1, y0, y1 = s * (.05 + k * .15), s * (.25 + k * .15), 2.57 - k * .1, 2.41 - k * .1
                        r.balok((-.42, (y0 + y1) / 2 + .012 * (2 - k), (z0 + z1) / 2), (GERBANG + .42, (y0 + y1) / 2 + .012 * (2 - k), (z0 + z1) / 2), .022, .25, 'kayu', Ku(['#8a5d43', '#7b5039', '#94674b'][k]), atas=(0, 1, s * .8))
                r.kotak((m, 2.6, 0), (GERBANG + .9, .07, .11), 'kayu', Ku('#6b4a30'), .015)
                # dua daun pintu bilah kayu yang terbuka ke dalam
                for x, s in ((.24, 1), (GERBANG - .24, -1)):
                    def daun():
                        for k in range(7):
                            r.kotak((.07 + k * .135, .58 + .05 * np.sin(k / 6 * np.pi), 0), (.07, .92 + .1 * np.sin(k / 6 * np.pi), .025), 'kayu', Ku(PAPAN[k % 7]), .006)
                        for y in (.3, .86):
                            r.kotak((.47, y, -.025), (.95, .075, .028), 'kayu', Ku('#6f4d33'), .006)
                    r.pada((x, 0, DALAM * .2), daun, rot=putar((0, 1, 0), (-DALAM * 1.38) if s > 0 else (np.pi + DALAM * 1.38)))
            # sisi dalam makam di sumbu z setempat
            DALAM = 1 if (np.array([np.sin(rot), np.cos(rot)]) @ -(p + q) / 2) > 0 else -1
            r.pada((p[0], 0, p[1]), gapura_, rot)


def bak_beringin(r):
    """Bak semen melingkar yang bibirnya bisa diduduki, berisi tanah yang membukit ke batang."""
    n = 16 if r.jauh else 60
    def w(a, R, y):
        k = a / 6.28318 * 12
        siar = np.exp(-((k - round(k)) / .035) ** 2)
        lumut = smoothstep(.16, .0, y) * (.45 + .35 * np.sin(a * 7)) + .18 * max(0, np.sin(a * 3 + 1)) * smoothstep(.3, .44, y)
        return mix(Sm('#c6c1b3') * (1 + .05 * np.sin(round(k - .5) * 2.7)), Sm(LUMUT), np.clip(lumut, 0, .7)) * (1 - .38 * siar)
    putar_profil(r, [(2.52, -.1), (2.52, .1), (2.49, .13), (2.44, .15), (2.44, .33), (2.47, .35), (2.56, .36), (2.58, .385), (2.58, .425), (2.55, .45), (2.1, .45), (2.07, .43), (2.07, .28)], n, 'semen', 1, 1.6, warna_=w)
    def t(a, R, y):
        return mix(W(TANAH), W('#6b8a3e'), np.clip(.35 + .5 * np.sin(a * 3 + R * 2) * np.sin(a * 5 - R * 4), 0, 1)) * (1 + .08 * np.sin(a * 23 + R * 31)) * mix(.72, 1, smoothstep(2.1, 1.85, R))
    putar_profil(r, [(2.1, .33), (1.9, .345), (1.6, .36), (1.2, .39), (.8, .44), (.3, .5)], n, 'polos', 1, warna_=t)
    if not r.jauh:
        g = np.random.default_rng(4)
        for i in range(70):  # daun kering di tanahnya
            a, R = g.uniform(0, 6.28), g.uniform(1.1, 2.0)
            x, z, y, b, s = np.cos(a) * R, np.sin(a) * R, .352 + .055 * (1.9 - R) * (R < 1.9), g.uniform(0, 6.28), g.uniform(.04, .065)
            u, v = V(np.cos(b), 0, np.sin(b)) * s, V(-np.sin(b), 0, np.cos(b)) * s * .42
            o = V(x, y + .008, z)
            r.muka([o - u, o + v + V(0, .008, 0), o + u, o - v + V(0, .008, 0)], [(0, 1, 2, 3)], [(0, 1, 0)] * 4, [(0, 0)] * 4, W(['#a8743a', '#8a5a30', '#b98d45', '#7d7a3c'][i % 4]), 'polos', False)


def lonceng_sd(r):
    """Pelek bekas digantung rantai di balok teras, dengan besi pemukul. (0, 0, 0) = sisi bawah balok."""
    besi, karat = '#4b4f54', '#7d5a45'
    for s in (-1, 1):  # klem yang memeluk balok
        r.kotak((0, .1, s * .132), (.05, .26, .012), 'polos', W(besi), .003)
    r.kotak((0, -.008, 0), (.05, .014, .276), 'polos', W(besi), .003)
    R, y0 = .2, -.78
    if r.jauh:
        r.kotak((0, -.3, 0), (.04, .56, .04), 'polos', W(besi))
    for k in range(13):  # mata rantai selang-seling
        y = -.035 - k * .042
        q = [(np.sin(a) * .013, y + np.cos(a) * .028, 0) if k % 2 else (0, y + np.cos(a) * .028, np.sin(a) * .013) for a in np.linspace(0, 6.2832, 11)]
        r.pipa(q, .0042, 5, w=W('#8d9296'))
    def pelek():
        pr = [(0, R * .9), (.05, R), (.12, R * .985), (.2, R * .9), (.5, R * .86), (.8, R * .9), (.88, R * .985), (.95, R), (1, R * .9)]
        cat = [mix(W('#8d9299'), W(karat), .55 * abs(np.sin(i * 1.9))) for i in range(9)]
        r.putaran((0, 0, -.06), (0, 0, .06), [(a, b, c) for (a, b), c in zip(pr, cat)], 28, ujung=False, paksa=True)
        r.putaran((0, 0, -.06), (0, 0, .06), [(a, b - .008, c * .7) for (a, b), c in zip(pr, cat)], 28, ujung=False, dalam=True)
        r.putaran((0, 0, -.008), (0, 0, .03), [(0, R * .87, W('#7c8187')), (.1, R * .87, W('#8d9299')), (.55, R * .5, W('#9ba0a6')), (1, R * .34, W('#a4a9ae'))], 28, paksa=True)
        if not r.jauh:
            for i in range(8):  # lubang angin dan baut roda
                a = i / 8 * 6.2832
                c, q = np.cos(a), np.sin(a)
                r.putaran((c * R * .66, q * R * .66, .012), (c * R * .66, q * R * .66, .024), [(0, .02, '#1f2124'), (1, .018, '#1f2124')], 10)
                if i % 2:
                    r.putaran((c * R * .2, q * R * .2, .028), (c * R * .2, q * R * .2, .042), [(0, .011, '#5a5e63'), (1, .009, '#787d82')], 6)
            r.putaran((0, 0, .029), (0, 0, .034), [(0, .024, '#1f2124'), (1, .022, '#1f2124')], 14)
    r.pada((0, y0, 0), pelek)
    r.pipa([(0, -.56, .0), (0, -.585, .035), (0, -.605, .0), (0, -.585, -.035), (0, -.56, 0)], .006, 5, w=W(besi))
    # pemukul dari besi beton, tergantung tali di sampingnya
    r.pipa(mulus([(.05, -.01, .12), (.17, -.2, .11), (.27, -.5, .09), (.28, -.62, .09)], 5), .004, 5, w=W(TALI))
    r.putaran((.28, -.6, .09), (.285, -.92, .09), [(0, .011, karat), (.5, .0115, '#6a5148'), (1, .011, karat)], 9)
    ikatan(r, (.28, -.625, .09), (0, 1, 0), .0135, 3, .004)


def pot_sd(r):
    """Pot tanah liat besar berisi perdu yang rimbun sampai ke tepi."""
    k, g = W('#b5613f'), W('#8f4a30')
    r.putaran((0, 0, 0), (0, .5, 0), [(0, .24, g), (.03, .255, g), (.1, .27, k * .9), (.45, .335, k), (.72, .375, k * 1.03), (.78, .375, g), (.8, .42, k * .95), (.84, .435, k * 1.08), (.95, .435, k * 1.05), (.99, .42, k), (1, .395, k * .9)], 14 if r.jauh else 36, ujung=False, paksa=True)
    r.putaran((0, .5, 0), (0, .4, 0), [(0, .397, k * .8), (1, .37, g * .7)], 36, ujung=False, dalam=True)
    r.putaran((0, .43, 0), (0, .47, 0), [(0, .385, W('#4a3322')), (.6, .25, W('#5f4430')), (1, .004, W('#684b35'))], 14 if r.jauh else 28, ujung=False, paksa=True)
    HJ = ['#5c9a3e', '#73b04a', '#4c8536', '#86bf58', '#67a544']
    # inti gelap supaya perdunya tidak tembus pandang
    r.putaran((0, .5, 0), (0, 1.02, 0), [(0, .16, '#2f5a2b'), (.25, .34, '#36652f'), (.55, .36, '#3c6f33'), (.85, .22, '#447b38'), (1, .02, '#4c853c')], 9 if r.jauh else 18, ujung=False, paksa=True)
    if r.jauh:
        return
    for i in range(190):
        t, v = i * 2.39996, (i + .5) / 190
        e = np.pi * (.06 + .62 * v)
        n = V(np.sin(e) * np.cos(t), np.cos(e), np.sin(e) * np.sin(t))
        p = V(0, .76, 0) + n * V(.37, .3, .37) * acak.uniform(.88, 1.06)
        r.daun(p, unit(n + V(acak.uniform(-.5, .5), .35, acak.uniform(-.5, .5))), acak.uniform(.1, .16), acak.uniform(.03, .042), .5, HJ[i % 5], 3)
    for i in range(16):  # bunga kecil
        t = i * 2.39996 + .7
        n = unit(V(np.cos(t), acak.uniform(.1, 1.3), np.sin(t)))
        p = V(0, .76, 0) + n * V(.43, .36, .43)
        for j in range(5):
            a = j * 1.2566
            s, q = unit(np.cross(n, (0, 1, .1))), None
            q = np.cross(n, s)
            r.daun(p, unit(s * np.cos(a) + q * np.sin(a) + n * .45), .038, .017, .1, '#f08fa8' if i % 3 else '#fbe7ee', 2)


SEMUA = (('bak_beringin', bak_beringin, .2), ('lonceng_sd', lonceng_sd, .08), ('pot_sd', pot_sd, .2), ('nisan_a', nisan_a, .2), ('nisan_b', nisan_b, .2), ('nisan_c', nisan_c, .2), ('makam_tembok', makam_tembok, .25))
