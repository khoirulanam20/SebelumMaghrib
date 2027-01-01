"""Bagian dalam rumah Budi dan musala. Koordinatnya sama dengan model luarnya (kampung.py dan tempat.py).

Tiap sisi jadi objek sendiri supaya game bisa menyembunyikan sisi yang menghalangi kamera (src/world/ruang.ts).
Akhiran _isi = perabot di sisi itu; hanya _inti dan _isi yang membuat bayangan."""
from bangunan import *  # noqa: F403
from bangunan import KUSEN
from tempat import *  # noqa: F403
from tempat import NOL

PUTIH, KREM = '#f1ece0', '#efe2c4'


def objek(nama, y0, fn, ao=.35):
    r = Rakit()
    r.pada((0, y0, 0), lambda: fn(r))
    r.jadi(nama, ao=ao, sinar=12)


def bidang(r, x0, x1, y0, y1, z, mat='polos', w=1.0, uv=NOL, nu=1, nv=1, ao=False):
    """Segi empat tegak menghadap +z."""
    r.lempeng((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), nu, nv, mat, uv, w, ao)


def alas(r, x0, x1, z0, z1, y, mat='polos', w=1.0, uv=NOL, nu=1, nv=1, ao=False):
    """Segi empat mendatar menghadap atas."""
    r.lempeng((x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0), nu, nv, mat, uv, w, ao)


def sisi(X, BLK, DPN):
    """Kerangka tiap dinding: +z masuk ke ruang. Mendatar di dinding = x (utara), -x (selatan), -z (barat), z (timur)."""
    return {'utara': ((0, 0, BLK), 0), 'selatan': ((0, 0, DPN), np.pi), 'barat': ((-X, 0, 0), np.pi / 2), 'timur': ((X, 0, 0), -np.pi / 2)}


def jendela_dalam(r, w=.95, h=1.1):
    """Titik nol di tengah kaca. Kacanya diwarnai game mengikuti langit."""
    for x in (-w / 2, w / 2):
        r.kotak((x, .15, .03), (.08, h + .4, .09), 'kayu', KUSEN)
    for y, t in ((h / 2 + .34, .08), (h / 2 + .01, .07)):
        r.kotak((0, y, .035), (w + .1, t, .1), 'kayu', KUSEN)
    r.kotak((0, -h / 2 - .03, .06), (w + .2, .07, .17), 'kayu', KUSEN)
    kisi(r, (0, h / 2 + .17, .012), w - .08, .23, 4)
    bidang(r, -w / 2, w / 2, -h / 2, h / 2, .012, 'kaca_ruang')
    for x in (0, -w / 4, w / 4):
        r.kotak((x, 0, .03), (.06 if x == 0 else .025, h, .04), 'kayu', .95)
    r.kotak((0, .05, .03), (w, .03, .035), 'kayu', .95)


def gorden(r, w, h, c, jepit=.25):
    """Kain bergelombang yang disibak ke satu sisi, tergantung dari y = 0."""
    x = np.linspace(-w / 2, w / 2, 19)
    G = np.array([[(q * (1 - jepit * np.sin(k * np.pi)), -h * k, .035 * np.sin(i * 1.55) * (.5 + .5 * k)) for i, q in enumerate(x)] for k in np.linspace(0, 1, 7)])
    lembar(r, G, w=c)


def jam(r, x, y, R=.15, c='#8a5a35'):
    r.putaran((x, y, 0), (x, y, .04), [(0, R * 1.12, c), (.8, R * 1.12, c), (1, R, c)], 20)
    r.putaran((x, y, .038), (x, y, .043), [(0, R * .93, PUTIH), (1, R * .93, PUTIH)], 20)
    for i in range(12):
        a = i / 12 * 2 * np.pi
        r.kotak((x + np.sin(a) * R * .78, y + np.cos(a) * R * .78, .045), (.012, .012, .004), 'polos', '#33373a', 0)
    for a, l, t in ((-.9, .5, .016), (1.0, .75, .01)):
        r.balok((x, y, .05), (x + np.sin(a) * R * l, y + np.cos(a) * R * l, .05), .004, t, 'polos', '#22262a', (0, 0, 1), 0)


def bingkai(r, x, y, w, h, isi, c='#7a4d2c'):
    r.kotak((x, y, .015), (w, h, .03), 'polos', c)
    bidang(r, x - w / 2 + .03, x + w / 2 - .03, y - h / 2 + .03, y + h / 2 - .03, .032, w=PUTIH)
    isi(x, y)


def meja(r, w, d, h, c=.95):
    r.kotak((0, h - .025, 0), (w, .05, d), 'kayu', c)
    r.kotak((0, h - .1, 0), (w - .12, .1, d - .12), 'kayu', c * .85)
    for sx in (-1, 1):
        for sz in (-1, 1):
            r.kotak((sx * (w / 2 - .06), (h - .05) / 2, sz * (d / 2 - .06)), (.055, h - .05, .055), 'kayu', c * .85)


def kipas(r):
    """Kipas angin berdiri, menghadap +z."""
    b = '#5f93b3'
    r.putaran((0, 0, 0), (0, .06, 0), [(0, .2, b), (.6, .2, b), (1, .12, b)], 18)
    r.silinder((0, .05, 0), (0, .98, 0), .018, n=8, w='#c9cdcf')
    r.silinder((0, 1.05, -.13), (0, 1.05, .02), .07, .06, 12, w=b)
    r.kotak((0, .9, 0), (.09, .16, .08), 'polos', b)
    for k in range(3):
        R = putar((0, 0, 1), k * 2.0944) @ putar((0, 1, 0), .35)
        r.kotak(V(0, 1.05, .07) + putar((0, 0, 1), k * 2.0944) @ V(0, .11, 0), (.12, .17, .008), 'polos', '#a8d2e6', .003, R)
    for z, R in ((.0, .2), (.05, .23), (.1, .2)):
        r.pipa([(np.cos(a) * R, 1.05 + np.sin(a) * R, z) for a in np.linspace(0, 2 * np.pi, 21)], .005, 4, w='#dfe3e4', ao=False)
    for k in range(14):
        a = k / 14 * 2 * np.pi
        r.pipa([(np.cos(a) * q, 1.05 + np.sin(a) * q, z) for q, z in ((.05, .115), (.2, .1), (.23, .05), (.2, 0))], .003, 3, w='#dfe3e4', ao=False)
    r.silinder((0, 1.05, .1), (0, 1.05, .125), .05, n=12, w=b)


def sapu(r):
    r.silinder((0, .3, 0), (0, 1.35, -.0), .013, n=6, w='#c79f62')
    r.putaran((0, .36, 0), (0, 0, 0), [(0, .03, '#7a4d2c'), (.15, .05, '#5b3b26'), (1, .14, '#6b4a30')], 10)


def bola(r, p, R, c, c2=None):
    p = V(*p)
    pr = [((1 - np.cos(t)) / 2, max(.001, np.sin(t) * R), c2 if c2 and k % 3 == 1 else c) for k, t in enumerate(np.linspace(0, np.pi, 10))]
    r.putaran(p - V(0, R, 0), p + V(0, R, 0), pr, 16, ujung=False)


def lampu(r, x, z, y, H):
    """Bohlam gantung dengan kap seng."""
    r.silinder((x, H, z), (x, y + .1, z), .006, n=5, w='#33373a')
    r.putaran((x, y + .16, z), (x, y + .02, z), [(0, .03, '#4f7f6a'), (.3, .06, '#4f7f6a'), (1, .2, '#5f9a80')], 18, ujung=False)
    r.putaran((x, y + .021, z), (x, y + .155, z), [(0, .197, PUTIH), (.7, .06, PUTIH), (1, .03, PUTIH)], 18, ujung=False, dalam=True)
    r.putaran((x, y - .06, z), (x, y + .08, z), [(0, .008), (.25, .045), (.6, .05), (1, .02)], 12, 'lampu_ruang', '#ffe6ae')


# ---------- rumah Budi ----------
def dalam_rumah():
    y0, X, BLK, DPN, H, S = .3, 3.45, -3.05, 1.2, 2.8, -1.15
    K = sisi(X, BLK, DPN)

    def di(r, s, fn):
        r.pada(K[s][0], fn, K[s][1])

    def tembok(r, a, b, geser):
        bidang(r, a, b, 0, H, 0, 'tembok', uv=lambda p: ((p[0] + geser) / 5, p[1] / 5), nu=16, nv=9, ao=True)
        r.kotak(((a + b) / 2, .05, .01), (b - a, .1, .03), 'kayu', .7)

    def utara(r):
        def isi():
            tembok(r, -X, X, 1.7)
            r.pada((-1.95, 0, 0), lambda: pintu(r, .8, 1.95, False, False))
            r.pada((1.7, 1.45, 0), lambda: jendela_dalam(r))
            jam(r, .1, 2.35)
            # kalender dinding
            r.kotak((.78, 1.75, .008), (.36, .52, .012), 'polos', PUTIH, .002)
            bidang(r, .62, .94, 1.78, 1.99, .016, w='#5b9a68')
            bidang(r, .66, .9, 1.78, 1.86, .018, w='#3f7ba5')
            for i in range(5):
                for j in range(7):
                    q = .63 + j * .044
                    bidang(r, q, q + .026, 1.7 - i * .042, 1.722 - i * .042, .016, w='#c8504a' if j == 0 else '#4a4d52')

            def keluarga(x, y):
                bidang(r, x - .19, x + .19, y - .12, y + .12, .034, w='#9fc4d6')
                for q, t, c in ((-.1, .1, '#3f6b8f'), (.02, .08, '#c86a7a'), (.12, .02, '#d8b04a')):
                    bidang(r, x + q - .045, x + q + .045, y - .12, y + t - .05, .036, w=c)
                    r.putaran((x + q, y + t - .015, .034), (x + q, y + t - .015, .04), [(0, .035), (1, .035)], 10, w='#c98f64')
            bingkai(r, -.62, 1.85, .46, .33, keluarga)

            # layangan merah-putih di atas kasur, ekornya menjuntai
            def layangan():
                a, k, b, c = V(0, .34, .02), V(-.27, .06, .02), V(0, -.36, .02), V(.27, .06, .02)
                n = [(0, 0, 1)] * 3
                r.muka([k, c, a], [(0, 1, 2)], n, np.zeros((3, 2)), W('#d8433a'), 'polos', False)
                r.muka([k, b, c], [(0, 1, 2)], n, np.zeros((3, 2)), W(PUTIH), 'polos', False)
                r.balok(a + V(0, 0, .006), b + V(0, 0, .006), .008, .012, 'polos', '#cfa55c', (0, 0, 1), 0)
                r.balok(k + V(0, 0, .006), c + V(0, 0, .006), .008, .012, 'polos', '#cfa55c', (0, 0, 1), 0)
                r.pipa(mulus([b, b + V(.05, -.14, 0), b + V(-.05, -.26, 0), b + V(.03, -.4, 0)], 4), .008, 4, w='#d8433a')
            r.pada((-2.92, 1.95, 0), layangan, rot=putar((0, 0, 1), .25))
        di(r, 'utara', isi)

    def utara_isi(r):
        # TV tabung di meja rendah, seperti di rental
        def tv():
            meja(r, 1.05, .5, .42)
            r.kotak((0, .15, 0), (.93, .03, .42), 'kayu', .8)
            r.pada((-.12, .42, 0), lambda: televisi(r, .6))
            for a in (-.35, .4):
                r.pipa([(-.12, .84, -.05), (-.12 + a, 1.28, -.1)], .005, 4, w='#c9cdcf')
            r.kotak((.02, .2, .04), (.34, .07, .26), 'polos', '#a9adb2')
            for x in (-.3, -.36):
                r.kotak((x, .235, .03), (.03, .14, .2), 'polos', '#8a4f9e' if x > -.33 else '#3f86c9', .003)
            toples(r, .38, .42, 0, '#e3b13e', s=.7)
        r.pada((.1, 0, BLK + .33), tv)
        r.pada((-.82, 0, BLK + .32), lambda: kipas(r), .35)

        # meja makan di bawah jendela
        def makan():
            meja(r, 1.1, .68, .72)
            alas(r, -.52, .52, -.31, .31, .724, w='#d86f5c')
            for i in range(5):
                alas(r, -.52 + i * .22, -.42 + i * .22, -.31, .31, .726, w='#f0dfc0')
            # tudung saji
            r.putaran((-.2, .73, 0), (-.2, .95, 0), [(0, .27, '#4f8fb8'), (.12, .27, '#4f8fb8'), (.5, .22, '#7fb4d2'), (.85, .1, '#4f8fb8'), (1, .02, '#4f8fb8')], 18)
            r.putaran((-.2, .94, 0), (-.2, .99, 0), [(0, .02), (.6, .028), (1, .01)], 8, w='#d8463c')
            # kaleng kerupuk biru
            r.kotak((.36, .87, -.12), (.25, .28, .25), 'polos', '#3f7fc0', .02)
            bidang(r, .27, .45, .78, .95, .007, w='#f3e7c6')
            r.silinder((.36, 1.0, -.12), (.36, 1.045, -.12), .105, n=16, w='#d8463c')
            # gelas teh, di samping piring (makan.ts) dan tidak di tempat buku utang (malamHari7.ts)
            for x, z in ((.14, .09), (-.47, .23)):
                r.putaran((x, .727, z), (x, .836, z), [(0, .0285), (.02, .031), (.06, .0325), (.5, .036), (.965, .0408), (.99, .0412), (1, .0402)], 20, w='#a8d2c0', ujung=False)
                r.putaran((x, .8, z), (x, .836, z), [(0, .0368), (1, .0402)], 20, w='#93c0ad', ujung=False, dalam=True)
                r.putaran((x, .799, z), (x, .8005, z), [(0, .0365), (1, .0368)], 20, w='#a9602c')
        r.pada((1.9, 0, BLK + .4), makan)

    def selatan(r):
        def isi():
            tembok(r, -X, X, 0)
            pintu(r)
            for x in (-1.75, 1.75):
                r.pada((x, 1.5, 0), lambda: jendela_dalam(r))
            # sakelar dan paku topi
            r.kotak((-.72, 1.3, .012), (.09, .12, .02), 'polos', PUTIH)
            r.kotak((.78, 1.75, .02), (.3, .05, .03), 'kayu', .8)
            r.putaran((.72, 1.62, .03), (.72, 1.74, .14), [(0, .14, '#c8504a'), (.3, .13, '#c8504a'), (.35, .1, '#c8504a'), (1, .05, '#c8504a')], 14)
        di(r, 'selatan', isi)

    def selatan_isi(r):
        # meja belajar Budi
        def belajar():
            meja(r, .72, .42, .68)
            for i, (c, t) in enumerate((('#3f86c9', .035), ('#c8504a', .03), ('#e3b13e', .04))):
                r.kotak((-.17, .69 + .035 * i + .01, .02), (.25, t, .18), 'polos', c, .004, putar((0, 1, 0), .12 * (i - 1)))
            r.lempeng((.03, .687, .14), (.3, .687, .14), (.3, .687, -.06), (.03, .687, -.06), 1, 1, 'polos', NOL, PUTIH, False)
            r.silinder((.1, .695, .1), (.24, .695, -.02), .006, n=6, w='#e3b13e')
            r.putaran((.27, .68, -.13), (.27, .79, -.13), [(0, .035), (1, .04)], 10, w='#5fae4d')
            for a in (-.02, .02, .0):
                r.silinder((.27 + a, .72, -.13), (.27 + a * 2, .86, -.13 + a), .005, n=5, w='#d8463c' if a > 0 else '#3f86c9')
        r.pada((-2.52, 0, DPN - .24), belajar, np.pi)
        r.pada((.82, 0, DPN - .12), lambda: sapu(r))
        sandal(r, .62, .005, DPN - .45, '#3f86c9', np.pi)

    def barat(r):
        def isi():
            tembok(r, -DPN, -BLK, .6)
            r.pada((1.0, 1.45, 0), lambda: jendela_dalam(r, .95, 1.15))
            # poster bola
            x, y = 2.15, 1.75
            bidang(r, x - .3, x + .3, y - .42, y + .42, .008, w='#2f6f9f')
            bidang(r, x - .3, x + .3, y - .42, y - .12, .01, w='#4f9a45')
            r.putaran((x, y - .02, .01), (x, y - .02, .016), [(0, .15), (1, .15)], 20, w=PUTIH)
            for i in range(6):
                a = i * 1.2566
                q = (0, 0) if i == 5 else (np.cos(a) * .1, np.sin(a) * .1)
                r.putaran((x + q[0], y - .02 + q[1], .016), (x + q[0], y - .02 + q[1], .019), [(0, .034), (1, .034)], 5, w='#22262a')
            bidang(r, x - .24, x + .24, y + .24, y + .35, .011, w='#f0c63a')
            for a in (-.27, .27):
                r.kotak((x + a, y + .4, .012), (.05, .03, .004), 'polos', '#e8dcb0', 0)
        di(r, 'barat', isi)

    def barat_isi(r):
        def lemari():
            r.kotak((0, .93, 0), (.8, 1.74, .46), 'kayu', .88, .015)
            r.kotak((0, 1.82, .01), (.88, .06, .52), 'kayu', .75)
            r.kotak((0, .05, .0), (.84, .1, .48), 'kayu', .7)
            for s in (-1, 1):
                r.kotak((s * .195, .96, .235), (.37, 1.6, .02), 'kayu', 1.02)
                for y, h in ((.55, .6), (1.35, .7)):
                    r.kotak((s * .195, y, .25), (.27, h, .012), 'kayu', .8, .004)
                r.silinder((s * .04, 1.0, .24), (s * .04, 1.0, .275), .014, n=8, w='#d9b45c')
            r.kotak((-.12, 1.94, 0), (.42, .18, .3), 'polos', '#b98a5a')
            r.kotak((-.12, 1.94, 0), (.06, .184, .304), 'polos', '#d9c7a0', 0)
            bola(r, (.27, 1.97, .05), .11, PUTIH, '#33373a')
        r.pada((-X + .27, 0, .72), lemari, np.pi / 2)

    def timur(r):
        def isi():
            tembok(r, BLK, DPN, 3.1)
            r.pada((-1.0, 1.45, 0), lambda: jendela_dalam(r, .95, 1.15))
            # wajan dan sutil tergantung di atas kompor
            r.kotak((-2.45, 1.8, .02), (.8, .06, .03), 'kayu', .75)
            r.putaran((-2.62, 1.55, .02), (-2.62, 1.55, .09), [(0, .06, '#3a3d40'), (.4, .15, '#3a3d40'), (1, .18, '#4a4d52')], 16)
            r.silinder((-2.25, 1.78, .04), (-2.25, 1.4, .04), .009, n=6, w='#b9bdbf')
            r.kotak((-2.25, 1.38, .04), (.09, .11, .01), 'polos', '#b9bdbf', .003)
        di(r, 'timur', isi)

    def timur_isi(r):
        def dapur():
            meja(r, .95, .5, .62, .85)
            # kompor minyak dan panci
            def kompor():
                r.putaran((0, 0, 0), (0, .2, 0), [(0, .15, '#3f7a55'), (.4, .16, '#4f8f66'), (.45, .12, '#33373a'), (.95, .12, '#33373a'), (1, .14, '#4a4d52')], 16)
                for i in range(4):
                    a = i * np.pi / 2 + .5
                    r.kotak((np.cos(a) * .12, .22, np.sin(a) * .12), (.02, .04, .02), 'polos', '#33373a')
                r.putaran((0, .23, 0), (0, .4, 0), [(0, .13, '#a9b0b3'), (.05, .145, '#c3cbd0'), (.9, .145, '#c3cbd0'), (.94, .155, '#dfe3e4'), (1, .15, '#c3cbd0')], 18)
                r.putaran((0, .4, 0), (0, .44, 0), [(0, .15, '#c3cbd0'), (1, .04, '#dfe3e4')], 18)
                bola(r, (0, .455, 0), .02, '#33373a')
            r.pada((-.22, .62, 0), kompor)
            r.putaran((.24, .62, .03), (.24, .7, .03), [(0, .1, '#d8463c'), (1, .16, '#e0605a')], 16, ujung=False)
            r.putaran((.24, .7, .03), (.24, .63, .03), [(0, .155, '#e98a80'), (1, .09, '#e98a80')], 16, dalam=True)
            for i, c in enumerate(('#c8504a', '#e8d9b0', '#c8504a')):
                bola(r, (.18 + i * .06, .68, .02 + .04 * (i % 2)), .035, c)
        r.pada((X - .28, 0, -2.45), dapur, -np.pi / 2)

        def jeriken():
            r.kotak((0, .19, 0), (.26, .38, .18), 'polos', '#3f7fc0', .03)
            r.silinder((-.07, .37, 0), (-.07, .43, 0), .03, n=10, w='#d8463c')
            r.pipa([(-.02, .37, 0), (0, .43, 0), (.09, .43, 0), (.11, .37, 0)], .014, 6, w='#356fa8')
        r.pada((X - .2, 0, -1.72), jeriken, -np.pi / 2 + .15)
        r.kotak((X - .24, .15, -.12), (.36, .3, .36), 'kayu', .8)
        galon(r, X - .24, -.12, .3)

        # rak piring
        def rak():
            for x in (-.4, .4):
                for z in (-.13, .13):
                    r.kotak((x, .72, z), (.035, 1.44, .035), 'kayu', .8)
            for y in (.2, .62, 1.04, 1.4):
                r.kotak((0, y, 0), (.84, .025, .3), 'kayu', .92)
            for i in range(8):
                r.putaran((-.32 + i * .06, .77, 0), (-.305 + i * .06, .77, 0), [(0, .06, '#e6ece9'), (1, .125, PUTIH if i % 3 else '#a8c9dd')], 16)
            for i in range(4):
                r.putaran((.2 + (i % 2) * .11, .635, -.05 + (i // 2) * .11), (.2 + (i % 2) * .11, .73, -.05 + (i // 2) * .11), [(0, .03), (1, .042)], 10, w=('#5fae4d', '#e3b13e')[i % 2])
            for i, c in enumerate(('#e3b13e', '#c8784a', '#efe2c4', '#7a4a30')):
                toples(r, -.29 + i * .19, 1.052, 0, c, ('#d8463c', '#3f86c9')[i % 2], .72)
            r.putaran((-.2, .21, 0), (-.2, .4, 0), [(0, .12), (.8, .15), (1, .15)], 16, w='#c3cbd0')
            r.kotak((.2, .32, 0), (.3, .2, .22), 'polos', '#d9c7a0', .04)
            r.putaran((.0, 1.415, 0), (.0, 1.6, 0), [(0, .11, '#b9bdbf'), (.5, .13, '#c9cdcf'), (.85, .06, '#c9cdcf'), (1, .05, '#b9bdbf')], 16)
        r.pada((X - .19, 0, .68), rak, -np.pi / 2)

    def sekat(r):
        # triplek berangka, bertirai di sisi selatan
        z0, z1, h = BLK, .2, 2.0
        for z in (z0 + .03, (z0 + z1) / 2, z1):
            r.kotak((S, h / 2, z), (.07, h, .06), 'kayu', .78)
        for y in (.05, h):
            r.kotak((S, y, (z0 + z1) / 2), (.075, .06, z1 - z0), 'kayu', .78)
        for s in (-1, 1):
            r.pada((S, 0, (z0 + z1) / 2), lambda: bidang(r, -(z1 - z0) / 2, (z1 - z0) / 2, .05, h, .02, 'kayu', V(1.4, 1.36, 1.22), lambda p: (p[1] / 2.2, p[0] / 1.6), 6, 4, True), s * np.pi / 2)
        r.silinder((S, h - .02, z1), (S, h - .02, DPN), .012, n=8, w='#c9a24a')
        r.kotak((S, h, DPN - .03), (.07, .1, .06), 'kayu', .78)
        r.pada((S, h - .02, z1 + .16), lambda: gorden(r, .26, 1.78, '#d99a4a'), np.pi / 2)

        # seragam SD dan tas biru di sisi kamar
        def gantungan():
            r.kotak((0, 1.72, .02), (1.0, .07, .03), 'kayu', .7)
            for x in (-.4, -.05, .32):
                r.silinder((x, 1.72, .03), (x, 1.735, .09), .01, n=6, w='#b9bdbf')
            r.pipa([(-.16, 1.6, .07), (-.05, 1.67, .07), (.06, 1.6, .07)], .007, 5, w='#8f9396')
            r.kotak((-.05, 1.4, .07), (.3, .4, .05), 'polos', PUTIH, .02)
            for s in (-1, 1):
                r.kotak((-.05 + s * .19, 1.5, .07), (.13, .17, .045), 'polos', PUTIH, .015, putar((0, 0, 1), s * .45))
                r.kotak((-.05 + s * .035, 1.6, .097), (.07, .03, .012), 'polos', '#dcd8cc', .003, putar((0, 0, 1), s * -.5))
            r.kotak((-.05, 1.49, .1), (.04, .2, .01), 'polos', '#c8302c', .003)
            r.kotak((-.05, 1.09, .065), (.28, .26, .045), 'polos', '#b8332e', .015)
            r.pipa([(.24, 1.42, .07), (.32, 1.72, .075), (.4, 1.42, .07)], .014, 6, w='#2f5f95')
            r.kotak((.32, 1.24, .1), (.34, .4, .15), 'polos', '#3f7fc0', .04)
            r.kotak((.32, 1.16, .185), (.25, .2, .04), 'polos', '#2f6fae', .02)
            r.kotak((.32, 1.33, .18), (.26, .015, .012), 'polos', '#e3b13e', .003)
        r.pada((S - .035, 0, -1.1), gantungan, -np.pi / 2)

        def foto(x, y):
            bidang(r, x - .12, x + .12, y - .08, y + .08, .034, w='#8fc0a0')
            r.putaran((x, y, .034), (x, y, .038), [(0, .05), (1, .05)], 12, w='#d9a05a')
        r.pada((S + .035, 0, -1.5), lambda: bingkai(r, 0, 1.55, .32, .24, foto), np.pi / 2)

    def langit(r):
        r.lempeng((-X, H, BLK), (X, H, BLK), (X, H, DPN), (-X, H, DPN), 12, 8, 'kayu', lambda p: (p[0] / 2.2, p[2] / 1.2), V(1.3, 1.27, 1.18))
        for z in (BLK + .04, -.92, DPN - .04):
            r.kotak((0, H - .04, z), (2 * X, .08, .08), 'kayu', .75)
        for x in (-2.3, 0, 2.3):
            r.kotak((x, H - .025, (BLK + DPN) / 2), (.05, .05, DPN - BLK), 'kayu', .8)
        for x, z in ((.1, -1.0), (-2.2, -.9), (2.3, -1.3)):
            lampu(r, x, z, 2.3, H)

    def inti(r):
        alas(r, -X, X, BLK, DPN, 0, 'ubin', 1.0, lambda p: (p[0] / 1.2, p[2] / 1.2), 14, 9, True)

        # tikar kuning berpinggir
        def tikar():
            alas(r, -1.0, 1.0, -.72, .72, .012, w='#b5533f')
            alas(r, -.93, .93, -.65, .65, .014, 'anyaman', V(1.12, 1.08, .92), lambda p: (p[0] / 1.2, p[2] / 1.2))
            for s in (-1, 1):
                r.kotak((0, .006, s * .72), (2.0, .012, .012), 'polos', '#8f4030', 0)
        r.pada((.1, 0, -1.3), tikar)
        for x, z, c, a in ((-.5, -1.15, '#c8604a', .3), (.72, -1.5, '#4f8f8a', -.4)):
            r.kotak((x, .07, z), (.42, .11, .42), 'polos', c, .05, putar((0, 1, 0), a))
        # kasur kapuk di dipan
        def kasur():
            r.kotak((0, .13, 0), (.98, .22, 1.92), 'kayu', .82)
            r.kotak((0, .32, .0), (.92, .18, 1.86), 'polos', '#e9dcc0', .05)
            for i in range(9):
                r.kotak((-.4 + i * .1, .322, .0), (.03, .184, 1.862), 'polos', '#6f93b8', 0)
            r.kotak((0, .47, -.7), (.62, .13, .36), 'polos', PUTIH, .055)
            r.kotak((0, .455, -.27), (.24, .13, .5), 'polos', '#d98a6a', .06, putar((0, 1, 0), .5))
            # sarung terlipat dan dinding dipan
            r.kotak((.1, .45, .55), (.6, .07, .4), 'polos', '#4f7a5a', .02, putar((0, 1, 0), -.15))
            r.kotak((.1, .452, .55), (.602, .074, .03), 'polos', '#d9b45c', 0, putar((0, 1, 0), -.15))
            r.kotak((0, .4, -.95), (1.0, .7, .05), 'kayu', .78)
        r.pada((-2.93, 0, -2.04), kasur)

        # mainan di lantai kamar
        def tamiya():
            r.kotak((0, .045, 0), (.09, .025, .2), 'polos', '#d8302c', .008)
            r.kotak((0, .07, -.01), (.055, .035, .08), 'polos', '#33404a', .012)
            r.kotak((0, .085, -.095), (.12, .008, .03), 'polos', '#f0c63a', .002)
            for sx in (-1, 1):
                for z in (-.065, .065):
                    r.silinder((sx * .045, .028, z), (sx * .072, .028, z), .028, n=12, w='#22262a')
                    r.silinder((sx * .072, .028, z), (sx * .074, .028, z), .014, n=8, w='#f0c63a')
        r.pada((-1.62, 0, -1.0), tamiya, .7)

        def truk():
            r.kotak((0, .07, 0), (.14, .03, .36), 'polos', '#33373a')
            r.kotak((0, .14, .12), (.15, .12, .11), 'polos', '#e8a02c', .015)
            bidang(r, -.055, .055, .14, .185, .177, w='#9fc4d6')
            for x in (-.07, .07):
                r.kotak((x, .13, -.06), (.012, .09, .22), 'polos', '#3f86c9', .003)
            for z in (.045, -.165):
                r.kotak((0, .13, z), (.15, .09, .012), 'polos', '#3f86c9', .003)
            for sx in (-1, 1):
                for z in (-.12, .12):
                    r.silinder((sx * .06, .04, z), (sx * .09, .04, z), .04, n=12, w='#22262a')
        r.pada((-1.45, 0, -2.25), truk, -.5)
        r.putaran((-1.75, 0, -1.45), (-1.72, .1, -1.45), [(0, .003, '#b9bdbf'), (.25, .012, '#8a5a35'), (.6, .05, '#d8463c'), (.8, .045, '#e3b13e'), (.85, .012, '#8a5a35'), (1, .01, '#8a5a35')], 14)
        for i in range(7):
            a = i * 2.4
            bola(r, (-1.5 + np.cos(a) * .035 * i ** .6 * 1.6, .012, -1.72 + np.sin(a) * .035 * i ** .6 * 1.6), .012, ('#3f86c9', '#5fae4d', '#d8463c', '#e3b13e')[i % 4])
        # ketapel
        def ketapel():
            r.silinder((0, .012, .0), (0, .012, .11), .011, n=7, w='#8a5a35')
            for s in (-1, 1):
                r.pipa([(0, .012, 0), (s * .035, .012, -.035), (s * .042, .012, -.085)], .009, 6, w='#8a5a35')
                r.pipa([(s * .042, .014, -.08), (s * .03, .008, .0), (0, .008, .05)], .004, 4, w='#33373a')
        r.pada((-1.9, 0, -.55), ketapel, 1.1)
        bola(r, (-1.42, .11, -2.72), .11, '#e8743a', '#f3e7c6')
        # bangku makan
        for x in (1.65, 2.2):
            r.pada((x, 0, -1.98), lambda: (r.kotak((0, .42, 0), (.3, .04, .28), 'kayu', .95), [r.kotak((a * .11, .2, b * .1), (.04, .4, .04), 'kayu', .8) for a in (-1, 1) for b in (-1, 1)]))
        # keset
        r.kotak((0, .01, DPN - .34), (.7, .018, .36), 'polos', '#8f6a42', .004)
        for i in range(3):
            r.kotak((0, .011, DPN - .44 + i * .1), (.6, .019, .025), 'polos', '#c8504a', 0)

    for nama, fn in (('inti', inti), ('utara', utara), ('utara_isi', utara_isi), ('selatan', selatan), ('selatan_isi', selatan_isi), ('barat', barat), ('barat_isi', barat_isi), ('timur', timur), ('timur_isi', timur_isi), ('sekat', sekat), ('langit', langit)):
        objek(f'dalam_rumah_{nama}', y0, fn)


# ---------- musala ----------
UBIN_HIJAU = V(.5, .92, .84)


def jendela_lengkung(r, w=.85, h=1.5):
    """Titik nol di ambang bawah tengah."""
    k = titik_lengkung(w, h)
    P = [(x, y, .014) for x, y in k][::-1]
    r.muka(P, [tuple(range(len(P)))], [(0, 0, 1)] * len(P), np.zeros((len(P), 2)), V(1, 1, 1), 'kaca_ruang', False)
    for a, b in zip(k[:-1], k[1:]):
        r.balok((*a, .04), (*b, .04), .09, .1, 'kayu', .95, (0, 0, 1))
    if w < 1.2:
        r.kotak((0, -.03, .06), (w + .22, .08, .16), 'kayu', .9)
        for x in (-w / 4, 0, w / 4):
            r.kotak((x, h * .45, .03), (.03, h * .88, .03), 'kayu', .85)


def dalam_musala():
    y0, X, B, D, H = .4, 3.7, -3.9, 1.9, 2.95
    K = sisi(X, B, D)
    UVP = lambda g: lambda p: ((p[0] + g) / 5, p[1] / 5)

    def di(r, s, fn):
        r.pada(K[s][0], fn, K[s][1])

    def tembok(r, a, b, g):
        """Plester dengan ubin hijau setinggi pinggang."""
        n = max(2, round((b - a) / .5))
        bidang(r, a, b, 0, H, 0, 'plester', V(1.05, 1.03, .98), UVP(g), n, 7, True)
        bidang(r, a, b, 0, .78, .012, 'ubin', UBIN_HIJAU, lambda p: ((p[0] + g) / .8, p[1] / .8), n, 2, True)
        r.kotak(((a + b) / 2, .8, .012), (b - a, .05, .035), 'polos', '#d9b45c', .006)

    def utara(r):
        def isi():
            m, h, dlm = 1.3, 2.25, .7
            tembok(r, -X, -m / 2 - .12, 0)
            tembok(r, m / 2 + .12, X, 0)
            for s in (-1, 1):
                bidang(r, *sorted((s * m / 2, s * (m / 2 + .12))), 0, H, .001, 'plester', V(1.05, 1.03, .98), UVP(0), 1, 4)
            k = titik_lengkung(m, h, 9)
            # bidang di atas lengkung
            P, F = [], []
            for x, y in k[1:-1]:
                P += [(x, y, .001), (x, H, .001)]
            for i in range(len(k) - 3):
                q = i * 2
                F.append((q, q + 2, q + 3, q + 1))
            r.muka(P, F, [(0, 0, 1)] * len(P), [(p[0] / 5, p[1] / 5) for p in P], V(1.05, 1.03, .98), 'plester')
            # ceruk mihrab: sisi dalam, lalu dinding belakangnya
            for (ax, ay), (bx, by) in zip(k[:-1], k[1:]):
                n = unit(V(by - ay, -(bx - ax), 0))
                bawah = ay < h * .5 or by < h * .5
                r.muka([(ax, ay, 0), (ax, ay, -dlm), (bx, by, -dlm), (bx, by, 0)], [(0, 1, 2, 3)], [n] * 4, [(0, ay), (dlm, ay), (dlm, by), (0, by)], UBIN_HIJAU * (1.0 if bawah else .92), 'ubin')
            Q = [(x, y, -dlm) for x, y in k][::-1]
            r.muka(Q, [tuple(range(len(Q)))], [(0, 0, 1)] * len(Q), [(p[0] / .8, p[1] / .8) for p in Q], UBIN_HIJAU * 1.12, 'ubin')
            # bintang delapan dari dua persegi, hiasan tanpa tulisan
            for a in (0, np.pi / 4):
                r.kotak((0, 1.45, -dlm + .012), (.3, .3, .016), 'polos', '#d9b45c', 0, putar((0, 0, 1), a))
                r.kotak((0, 1.45, -dlm + .02), (.23, .23, .016), 'polos', '#f1ece0', 0, putar((0, 0, 1), a))
            for a, b in zip(k[:-1], k[1:]):
                r.balok((*a, .03), (*b, .03), .1, .14, 'kayu', 1.0, (0, 0, 1))
                u = 1.13
                r.balok((a[0] * u, a[1] * 1.05, .015), (b[0] * u, b[1] * 1.05, .015), .035, .035, 'polos', '#d9b45c', (0, 0, 1), 0)
            for x in (-2.3, 2.3):
                r.pada((x, .85, 0), lambda: jendela_lengkung(r))
            jam(r, 1.3, 2.3, .17, '#3f844c')
            # papan jadwal salat: enam jam digital
            r.kotak((-1.3, 1.95, .02), (.72, .82, .04), 'polos', '#2f6b45')
            bidang(r, -1.62, -.98, 1.58, 2.18, .042, w='#1f2a26')
            for i in range(5):
                q = 2.1 - i * .115
                bidang(r, -1.57, -1.33, q - .025, q + .025, .044, w='#e9e2c8')
                for j in range(4):
                    x = -1.25 + j * .055 + (.02 if j > 1 else 0)
                    bidang(r, x, x + .035, q - .032, q + .032, .044, w='#e0503c')
        di(r, 'utara', isi)

    def utara_isi(r):
        # mimbar kecil di kanan mihrab
        def mimbar():
            r.kotak((0, .09, 0), (.95, .18, .8), 'kayu', .8)
            r.kotak((0, .62, .22), (.72, .9, .3), 'kayu', .95, .02)
            r.kotak((0, .62, .375), (.52, .62, .015), 'kayu', .75, .004)
            for a in (0, np.pi / 4):
                r.kotak((0, .66, .386), (.17, .17, .012), 'polos', '#d9b45c', 0, putar((0, 0, 1), a))
            r.kotak((0, 1.1, .2), (.82, .04, .44), 'kayu', 1.05, .01, putar((1, 0, 0), -.18))
            for s in (-1, 1):
                r.kotak((s * .4, .55, -.1), (.05, .75, .5), 'kayu', .85)
        r.pada((1.35, 0, B + .55), mimbar)
        # mikrofon di depan mihrab
        m = V(-.42, 0, B + .35)
        r.putaran(m, m + V(0, .035, 0), [(0, .14), (.6, .14), (1, .04)], 16, w='#33373a')
        r.silinder(m, m + V(0, 1.2, 0), .011, n=7, w='#8f9396')
        r.silinder(m + V(0, 1.18, 0), m + V(.12, 1.26, .06), .008, n=6, w='#8f9396')
        r.putaran(m + V(.1, 1.24, .05), m + V(.22, 1.32, .11), [(0, .014, '#22262a'), (.6, .02, '#22262a'), (.65, .03, '#7f878b'), (1, .024, '#9aa2a6')], 10)

    def selatan(r):
        def isi():
            tembok(r, -X, -.86, 1.3)
            tembok(r, .86, X, 1.3)
            bidang(r, -.86, .86, 0, H, 0, 'plester', V(1.05, 1.03, .98), UVP(1.3), 3, 6, True)
            jendela_lengkung(r, 1.6, 2.5)
            for x in (-2.5, 2.5):
                r.pada((x, .85, 0), lambda: jendela_lengkung(r))
            r.kotak((-1.3, 1.35, .012), (.1, .13, .02), 'polos', PUTIH)
        di(r, 'selatan', isi)

    def selatan_isi(r):
        # kotak amal
        def amal():
            for a in (-1, 1):
                for b in (-1, 1):
                    r.kotak((a * .17, .28, b * .13), (.04, .56, .04), 'kayu', .8)
            r.kotak((0, .7, 0), (.42, .34, .34), 'kayu', 1.0, .015)
            r.kotak((0, .88, 0), (.46, .03, .38), 'kayu', .8)
            r.kotak((0, .897, 0), (.16, .006, .02), 'polos', '#22262a', 0)
            r.kotak((.12, .62, .175), (.05, .06, .02), 'polos', '#d9b45c', .004)
        r.pada((1.3, 0, D - .3), amal, np.pi)
        r.pada((-3.4, 0, D - .18), lambda: sapu(r))

    def samping(s, g):
        def f(r):
            def isi():
                a, b = (-D, -B) if s == 'barat' else (B, D)
                tembok(r, a, b, g)
                for z in (-2.7, -1.0, .7):
                    r.pada((-z if s == 'barat' else z, .85, 0), lambda: jendela_lengkung(r))
            di(r, s, isi)
        return f

    def barat_isi(r):
        # rak Al-Qur'an di antara dua jendela
        def rak():
            for x in (-.37, .37):
                r.kotak((x, .6, 0), (.035, 1.2, .28), 'kayu', .85)
            r.kotak((0, .6, -.13), (.74, 1.18, .02), 'kayu', .7)
            for y in (.05, .42, .79, 1.2):
                r.kotak((0, y, 0), (.8 if y > 1 else .72, .03, .29), 'kayu', .95)
            for j, y in enumerate((.065, .435, .805)):
                x = -.33
                for i in range(11 if j < 2 else 7):
                    t = .038 + .014 * ((i * 7 + j) % 3)
                    h = .25 if (i + j) % 4 else .22
                    c = ('#2f6b45', '#7a2f2c', '#2f4f7a', '#2f6b45', '#8a6a2c')[(i * 3 + j) % 5]
                    r.kotak((x + t / 2, y + h / 2, .02), (t - .004, h, .19), 'polos', c, .004)
                    r.kotak((x + t / 2, y + h * .78, .02), (t - .003, .012, .192), 'polos', '#d9b45c', 0)
                    x += t
            r.kotak((.0, 1.25, 0), (.3, .06, .2), 'polos', PUTIH, .015)
        r.pada((-X + .17, 0, -1.85), rak, np.pi / 2)

    def timur_isi(r):
        # mukena dan sarung di gantungan
        def gantung():
            r.kotak((0, 1.6, .02), (.62, .07, .03), 'kayu', .75)
            for x, c, h in ((-.2, PUTIH, .75), (.02, '#dfeae6', .7), (.22, '#4f7a5a', .55)):
                r.silinder((x, 1.6, .03), (x, 1.62, .09), .01, n=6, w='#b9bdbf')
                r.pada((x, 1.6, .075), lambda: gorden(r, .19, h, c))
        r.pada((X, 0, -1.85), gantung, -np.pi / 2)

    def langit(r):
        r.lempeng((-X, H, B), (X, H, B), (X, H, D), (-X, H, D), 12, 10, 'polos', NOL, V(.86, .84, .76))
        for i in range(5):
            r.kotak((0, H - .02, B + (i + .5) * (D - B) / 5), (2 * X, .04, .07), 'kayu', .9)
        for x in (-X + .05, X - .05):
            r.kotak((x, H - .05, (B + D) / 2), (.1, .1, D - B), 'kayu', .9)
        for z in (B + .05, D - .05):
            r.kotak((0, H - .05, z), (2 * X, .1, .1), 'kayu', .9)
        for x, z in ((-1.9, -2.2), (1.9, -2.2), (-1.9, .5), (1.9, .5)):
            r.kotak((x, H - .06, z), (1.2, .05, .1), 'polos', PUTIH)
            r.silinder((x - .55, H - .1, z), (x + .55, H - .1, z), .022, n=8, mat='lampu_ruang', w='#fff3d6')
        # kipas gantung
        r.silinder((0, H, -1.0), (0, H - .3, -1.0), .018, n=8, w='#8f9396')
        r.putaran((0, H - .42, -1.0), (0, H - .28, -1.0), [(0, .05), (.2, .12), (.7, .12), (1, .04)], 16, w='#e6ece9')
        for k in range(4):
            a = k * np.pi / 2 + .4
            r.kotak((np.cos(a) * .42, H - .37, -1.0 + np.sin(a) * .42), (.62, .012, .13), 'kayu', .95, .004, putar((0, 1, 0), -a) @ putar((1, 0, 0), .15))

    def inti(r):
        alas(r, -X, X, B, D, 0, 'ubin', V(.85, 1.02, 1.0), lambda p: (p[0] / 1.2, p[2] / 1.2), 14, 11, True)
        alas(r, -.65, .65, B - .7, B, 0, 'ubin', V(.85, 1.02, 1.0), lambda p: (p[0] / 1.2, p[2] / 1.2), 2, 2, True)
        # sajadah imam
        def sajadah(w, d, dasar, isi, y):
            alas(r, -w / 2, w / 2, -d / 2, d / 2, y, w=dasar)
            alas(r, -w / 2 + .05, w / 2 - .05, -d / 2 + .06, d / 2 - .06, y + .002, w='#d9b95c')
            alas(r, -w / 2 + .07, w / 2 - .07, -d / 2 + .08, d / 2 - .08, y + .004, w=isi)
            k = titik_lengkung(w - .3, d - .3)
            P = [(x, y + .006, d / 2 - .13 - q) for x, q in k][::-1]
            r.muka(P, [tuple(range(len(P)))], [(0, 1, 0)] * len(P), np.zeros((len(P), 2)), W(dasar), 'polos', False)
        r.pada((0, 0, B - .02), lambda: sajadah(.72, 1.2, '#8f2f35', '#a8434a', .008))
        # karpet bersaf menghadap mihrab
        x0, n, w, d = -3.6, 9, .8, 1.12
        r.kotak((0, .005, -.86), (7.24, .01, 4 * d + .06), 'polos', '#256043', 0)
        for j in range(4):
            for i in range(n):
                r.pada((x0 + (i + .5) * w, 0, -.86 + (j - 1.5) * d), lambda: sajadah(w - .01, d - .02, '#2b6e4c' if (i + j) % 2 else '#307753', '#3b8a62', .011))

        # rehal dengan kitab terbuka
        def rehal():
            for s in (-1, 1):
                r.kotak((0, .12, 0), (.22, .018, .34), 'kayu', .95, .004, putar((1, 0, 0), s * .85))
            for s in (-1, 1):
                r.kotak((0, .262, s * .075), (.2, .02, .15), 'polos', PUTIH, .006, putar((1, 0, 0), s * -.4))
                r.kotak((0, .25, s * .078), (.22, .012, .165), 'polos', '#2f6b45', .003, putar((1, 0, 0), s * -.4))
        for x, z, a in ((-2.75, -2.2, 1.57), (-2.75, -1.5, 1.5)):
            r.pada((x, .017, z), rehal, a)

        # pembatas saf perempuan
        def pembatas():
            L = 2.5
            for x in (-L / 2, 0, L / 2):
                r.kotak((x, .47, 0), (.05, .94, .05), 'kayu', .85)
                r.kotak((x, .025, 0), (.06, .05, .36), 'kayu', .8)
            for y in (.94, .14):
                r.kotak((0, y, 0), (L + .05, .05, .05), 'kayu', .9)
            r.pada((0, .92, 0), lambda: gorden(r, L * .98, .76, '#4f9a7a', 0))
        r.pada((2.4, .012, -.3), pembatas)

    for nama, fn in (('inti', inti), ('utara', utara), ('utara_isi', utara_isi), ('selatan', selatan), ('selatan_isi', selatan_isi), ('barat', samping('barat', .6)), ('barat_isi', barat_isi), ('timur', samping('timur', 2.4)), ('timur_isi', timur_isi), ('langit', langit)):
        objek(f'dalam_musala_{nama}', y0, fn)
