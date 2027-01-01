"""Semua benda kampung, dibagi ke beberapa file GLB yang dibuat bersamaan: kampung (gang, perabot, dan semua tekstur), kampung_rumah, kampung_tempat, kampung_dalam, dan kampung_markas (benteng, markas, dan tungku).

Tiap objek bernama dipasang sendiri-sendiri di game. Bahan dengan nama yang sama dipakai bersama."""
import json
import os
import sys
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bangunan import *  # noqa: E402,F403
from tempat import *  # noqa: E402,F403

bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------- rumah Budi, mengikuti lembar turnaround ----------
def rumah(nama='rumah', jenis='budi', mat='tembok', cat=(1, 1, 1), palet=None, jauh=False):
    """jenis 'budi' = lembar rumah tokoh, 'A' dan 'B' = rumah warga dengan jumlah segitiga lebih sedikit."""
    r = Rakit(jenis != 'budi', jauh)
    y0 = .3
    X, BLK, DPN, TERAS = 3.45, -3.05, 1.2, 3.2  # setengah lebar, dinding belakang, dinding depan, tepi teras
    BUB = (-.92, 5.05)
    depan = mulus([BUB, (.3, 4.02), (1.35, 3.24), (2.45, 2.92), (3.78, 2.62)], 5)
    belakang = mulus([BUB, (-1.9, 4.24), (-2.9, 3.42), (-3.82, 2.72)], 4)

    def atap(z):
        return np.interp(z, depan[:, 0], depan[:, 1]) if z > BUB[0] else np.interp(-z, -belakang[:, 0], belakang[:, 1])

    # alas dan lantai
    r.kotak((0, y0 / 2 - .04, (BLK + TERAS) / 2 - .05), (7.24, y0 + .06, TERAS - BLK + .22), 'semen', .92, .03)
    r.lempeng((-3.5, y0, TERAS - .05), (3.5, y0, TERAS - .05), (3.5, y0, DPN), (-3.5, y0, DPN), 14, 5, 'ubin', lambda p: (p[0] / 1.2, p[2] / 1.2))
    r.kotak((0, .07, TERAS + .3), (1.7, .15, .52), 'semen', 1.0, .03)

    # dinding
    d = .07
    dinding(r, (-X, DPN), (X, DPN), lambda q: atap(q[1]) - d, y0, mat, w=cat)
    dinding(r, (X, BLK), (-X, BLK), lambda q: atap(q[1]) - d, y0, mat, geser=1.7, w=cat)
    for s in (-1, 1):
        a, b = (s * X, DPN if s > 0 else BLK), (s * X, BLK if s > 0 else DPN)
        dinding(r, a, b, lambda q: atap(q[1]) - d, y0, mat, geser=3.1 if s > 0 else .6, lapis=14, w=cat)

    # atap
    L = 4.0
    r.genteng(depan, -L, L, melebar=.14, seed=2, palet=palet)
    r.genteng(belakang, -L, L, melebar=.05, seed=3, palet=palet)
    r.bubungan((-L - .05, BUB[1] + .03, BUB[0]), (L + .05, BUB[1] + .03, BUB[0]), w=(palet or ['#c55c36'])[0])
    r.kotak((0, BUB[1] + .17, BUB[0]), (.3, .2, .3), 'genteng', '#c55c36', .05)
    for pr, s in ((depan, 1), (belakang, -1)):
        ruas = np.concatenate([pr[:-1:2], pr[-1:]]) if jauh else pr  # dari jauh lengkungnya cukup separuh ruas
        for i in range(len(ruas) - 1):
            (z0, h0), (z1, h1) = ruas[i], ruas[i + 1]
            a, b = (-L, h0 - .035, z0), (L, h0 - .035, z0)
            c, e = (L, h1 - .035, z1), (-L, h1 - .035, z1)
            q = (a, b, c, e) if s > 0 else (b, a, e, c)
            # papan bawah atap
            r.lempeng(*q, 2 if jauh else 6, 1, 'kayu', lambda p: (p[0] / 1.1, p[2] / .6), .6)
            for x in (-L + .02, L - .02):
                r.balok((x, h0 - .07, z0), (x, h1 - .07, z1), .2, .07, 'kayu', .8, (0, 1, 0), .01)
        # kasau
        z0, h0 = pr[-6 if s > 0 else -4]
        for x in np.linspace(-3.5, 3.5, 11):
            if jauh:  # yang terlihat dari bawah hanya muka bawahnya
                k = [(x + q * .03, h - .145, z) for q, h, z in ((-1, h0, z0), (1, h0, z0), (1, pr[-1][1], pr[-1][0]), (-1, pr[-1][1], pr[-1][0]))]
                r.muka(k, [(0, 1, 2, 3)[::s]], [(0, -1, 0)] * 4, np.zeros((4, 2)), W(.6), 'kayu')
            else:
                r.balok((x, h0 - .1, z0), (x, pr[-1][1] - .1, pr[-1][0]), .09, .06, 'kayu', .72, (0, 1, 0), .008)
    r.kotak((0, depan[-1][1] - .1, depan[-1][0] + .0), (2 * L + .22, .19, .07), 'kayu', .86)
    r.kotak((0, belakang[-1][1] - .1, belakang[-1][0]), (2 * L + .1, .19, .07), 'kayu', .86)
    # ujung gording di segitiga samping
    for s in (-1, 1):
        for z in (-2.95, -1.95, .15, 1.15):
            r.kotak((s * (X + .27), atap(z) - .17, z), (.62, .13, .13), 'kayu', .78)
        r.kotak((s * (X + .3), BUB[1] - .22, BUB[0]), (.66, .16, .16), 'kayu', .78)

    # rangka teras
    zt, yt = TERAS - .22, atap(TERAS - .22) - .13
    for s in (-1, 1):
        x = s * 3.32
        tiang(r, x, zt, y0, yt - .1)
        r.kotak((x, yt - .24, (zt + DPN) / 2), (.11, .16, zt - DPN), 'kayu', .86)
        r.balok((x, yt - .85, zt), (x, yt - .22, zt - .6), .09, .09, 'kayu', .84, (0, 1, 0))
        r.balok((x, yt - .85, zt), (x - s * .62, yt - .2, zt), .09, .09, 'kayu', .84, (0, 1, 0))
    r.kotak((0, yt - .1, zt), (7.2, .17, .14), 'kayu', .9)

    # pintu dan jendela
    r.pada((0, y0, DPN), lambda: pintu(r))
    for x in (-1.75, 1.75):
        r.pada((x, y0 + 1.5, DPN), lambda: jendela(r))
    for s in (-1, 1):
        def samping():
            jendela(r, .95, 1.15, .16, tertutup=jenis == 'B')
            miring = [(.02, 1.42), (.62, 1.1)]
            r.genteng(miring, -.78, .78, .22, .24, seed=8 + s, palet=palet)
            r.lempeng((.76, 1.06, .62), (-.76, 1.06, .62), (-.76, 1.38, .02), (.76, 1.38, .02), 2, 1, 'kayu', lambda p: (p[0], p[2]), .6)
            for q in (-.66, .66):
                r.balok((q, .74, .03), (q, 1.08, .5), .06, .06, 'kayu', .8, (0, 1, 0))
                r.kotak((q, 1.03, .3), (.06, .06, .56), 'kayu', .8)
        r.pada((s * X, y0 + 1.45, -1.0), samping, s * np.pi / 2)

    # belakang: pintu papan, jendela terbuka, talang
    def bagian_belakang():
        r.pada((1.95, 0, 0), lambda: pintu(r, .86, 1.95, False, False))
        r.pada((-1.7, 1.45, 0), lambda: jendela(r, .95, 1.1, .1, kosong=jenis == 'budi'))
        for x in (1.62, 2.28):
            r.kotak((x, -.18, .42), (.07, .24, .5), 'kayu', .75)
        for i in range(2):
            r.kotak((1.95, -.05 - i * .12, .3 + i * .22), (.95, .05, .24), 'kayu', .95)
        p = mulus([(3.25, 2.45, .72), (3.25, 2.36, .5), (3.25, 2.2, .12), (3.25, 2.0, .09), (3.25, .1, .09), (3.25, -.1, .12), (3.25, -.16, .3)], 4)
        r.pipa(p, .055, 9, w='#8f9699')
        for y in (.5, 1.75):
            r.putaran((3.25, y, .09), (3.25, y + .07, .09), [(0, .066), (1, .066)], 10, w='#737b7f')
        r.pipa(mulus([(-2.9, .2, 0), (-2.9, .2, .12), (-2.9, .02, .2), (-2.9, -.18, .22)], 4), .05, 9, w='#7c8488')
    r.pada((0, y0, BLK), bagian_belakang, np.pi)

    # isi teras
    r.pada((-1.85, y0, DPN + .42), lambda: bangku(r))
    if jenis != 'B':
        r.pada((-2.62, yt - .16, zt - .42), lambda: sangkar(r))
    else:
        r.pada((1.85, y0, DPN + .4), lambda: bangku_kecil(r))
    r.pada((2.98, y0 + 1.5, DPN), lambda: meteran(r))
    r.pipa([(2.98, y0 + 1.66, DPN + .04), (2.98, atap(DPN) - .12, DPN + .04)], .012, 5, w='#4a4f52')
    r.silinder((0, atap(2) - .06, 2.1), (0, atap(2) - .3, 2.1), .008, n=5, w='#33373a')
    r.putaran((0, atap(2) - .42, 2.1), (0, atap(2) - .28, 2.1), [(0, .02, '#fff3cf'), (.3, .055, '#fff3cf'), (.7, .045, '#fff3cf'), (1, .025, '#6a6f72')], 4 if jauh else 10, paksa=True, ujung=not jauh)
    for x, j, c, s in ((-3.35, 0, '#8fb9a5', 1.15), (-2.95, 1, '#d4574a', 1.0), (-2.58, 1, '#e3b13e', .95)) if jenis != 'B' else ((2.6, 2, '#5b97c4', 1.2), (3.1, 0, '#d4574a', 1.1)):
        r.pada((x, 0, TERAS + .28), lambda: pot(r, j, c, s))
    for z, j, c, s in ((.75, 2, '#e3b13e', 1.4), (.36, 1, '#5b97c4', 1.05)):
        r.pada((X + .42, 0, z), lambda: pot(r, j, c, s))
    # sandal di tangga
    sandal(r, .5, .147, TERAS + .33, '#c8504a', .12)
    r.jadi(nama, sinar=20 if jenis == 'budi' and not jauh else 12)


# ---------- gang, ukurannya dibaca dari data yang sama dengan game ----------
DATA = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/world/desa.json'), encoding='utf8'))


def kanstin(r, a, b, z, sumbu=0):
    n = round((b - a) / .5)
    for i in range(n):
        c = V(1.18, 1.17, 1.14) if i % 2 else V(.42, .42, .43)
        t = a + (i + .5) * (b - a) / n
        u = (b - a) / n - .01
        r.kotak((t, .05, z) if sumbu == 0 else (z, .05, t), (u, .2, .17) if sumbu == 0 else (.17, .2, u), 'semen', c, .025)


def gang(g):
    r = Rakit()
    x0, x1 = g['x0'], g['x1']
    O = (x0 + x1) / 2
    H = (x1 - x0) / 2
    uv = lambda p: ((p[0] + O) / 3.4, (p[2] - 34) / 3.4)
    r.lempeng((-H, .06, 2.0), (H, .06, 2.0), (H, .06, -2.02), (-H, .06, -2.02), int(H * 2), 8, 'paving', uv)
    # selokan: dua dinding semen, dasar, air
    n = round(H)
    for z in (-2.1, -2.9):
        for i in range(n):
            r.kotak((-H + (i + .5) * 2 * H / n, -.2 + acak.uniform(-.008, .008), z), (2 * H / n - .015, .62, .2), 'semen', acak.uniform(.9, 1.06), .02)
    # ujungnya terbuka: selokan bersambung dengan bagian melengkung yang dibentuk di game
    r.lempeng((-H, -.42, -2.18), (H, -.42, -2.18), (H, -.42, -2.82), (-H, -.42, -2.82), n, 1, 'semen', lambda p: (p[0] / 2, p[2] / 2), .6)
    P, F, C = [], [], []
    m = int(H * 5)
    for i in range(m + 1):
        for z in (-2.19, -2.4, -2.6, -2.81):
            x = -H + i / m * 2 * H
            P.append((x, -.27, z))
            k = np.sin(x * 2.1 + z * 7) * .5 + np.sin(x * 5.3 - z * 4) * .5
            C.append(W('#6fa9ad') * (1 + .16 * k) if k < .72 else W('#c4e0dd'))
    for i in range(m):
        for k in range(3):
            q = i * 4 + k
            F.append((q, q + 4, q + 5, q + 1))
    r.muka(P, F, [(0, 1, 0)] * len(P), np.zeros((len(P), 2)), np.array(C), 'polos', True)
    # jembatan ke tiap rumah dan papan semen penutup
    for x in g['jembatan']:
        r.kotak((x - O, .1, -2.5), (2.4, .12, 1.14), 'semen', acak.uniform(1.0, 1.1), .025)
    for x, w in g['papan']:
        r.kotak((x - O, .09, -2.5), (w, .09, 1.06), 'semen', acak.uniform(.92, 1.06), .02, putar((0, 1, 0), acak.uniform(-.03, .03)))
    kanstin(r, -H, H, 2.09)
    for x in g['polisi']:
        for i in range(9):
            z = -1.75 + (i + .5) * 3.5 / 9
            r.putaran((x - O, .01, z - .19), (x - O, .01, z + .19), [(0, .13), (1, .13)], 14, w='#e8b53a' if i % 2 else '#3a3b3d')
    # rumput di sela
    for i in range(int(H * 1.6)):
        x, z = acak.uniform(-H, H), (-3.06 if i % 3 else 2.24)
        if any(abs(x + O - q) < 1.5 for q in g['jembatan']):
            continue
        r.pada((x, 0, z), lambda: rumput(r, i))
    r.jadi(g['nama'], ao=.35, sinar=12)


def jalan(g):
    """Gang membujur. Kanstin terputus di perempatan dengan gang melintang (z -37..-32)."""
    r = Rakit()
    O, H = (g['z0'] + g['z1']) / 2, (g['z1'] - g['z0']) / 2
    uv = lambda p: (p[0] / 3.4 + .3, (p[2] + O) / 3.4)
    r.lempeng((-2, .055, H), (2, .055, H), (2, .055, -H), (-2, .055, -H), 6, int(H * 1.4), 'paving', uv)
    ruas = [(g['z0'], -37), (-31.8, g['z1'])] if g['z0'] < -40 else [(g['z0'], g['z1'])]
    for a, b in ruas:
        for s in (-1, 1):
            kanstin(r, a - O, b - O, s * 2.08, 2)
    for i in range(int(H)):
        z, s = acak.uniform(-H, H), acak.choice([-1, 1])
        if not -38 < z + O < -30:
            r.pada((s * 2.24, 0, z), lambda: rumput(r, i))
    r.jadi(g['nama'], ao=0)


def buat(nama, fn, *a, ao=.35, ringan=False, jauh=False, **k):
    r = Rakit(ringan, jauh)
    fn(r, *a, **k)
    r.jadi(nama, ao=ao, sinar=12)


TUA = ('#b8674a', '#a95a40', '#c27656', '#9d5038', '#b26246')
BAGIAN = os.path.splitext(os.path.basename(sys.argv[-1]))[0]
PAKAI_TEKSTUR[0] = BAGIAN == 'kampung'

# tiap bangunan punya kembaran "_jauh" yang dipakai game saat pemain jauh darinya
if BAGIAN == 'kampung_rumah':
    for jauh in (False, True):
        t = '_jauh' if jauh else ''
        rumah('rumah' + t, jauh=jauh)
        rumah('rumah_a' + t, 'A', 'tembok', (1.02, .93, .86), jauh=jauh)
        rumah('rumah_a2' + t, 'A', 'tembok_biru', (.9, .97, 1.03), TUA, jauh=jauh)
        rumah('rumah_b' + t, 'B', 'tembok_merah', (1.03, 1.03, 1.08), jauh=jauh)
        rumah('rumah_b2' + t, 'B', 'tembok', (1.03, .98, .8), TUA, jauh=jauh)
elif BAGIAN == 'kampung_tempat':
    for nama, fn in (('rumah_c', rumah_c), ('warung', warung), ('rental', rental), ('pos_ronda', pos_ronda), ('musala', musala)):
        buat(nama, fn, ringan=True)
        if nama != 'pos_ronda':
            buat(nama + '_jauh', fn, jauh=True)
elif BAGIAN == 'kampung_markas':
    from markas import alas_main, benteng, markas, tungku
    for nama, fn, ao in (('benteng', benteng, .35), ('markas', markas, .35), ('tungku', tungku, .2), ('alas_main', alas_main, 0)):
        buat(nama, fn, ao=ao)
        buat(nama + '_jauh', fn, ao=ao, jauh=True)
elif BAGIAN == 'kampung_desa':
    from desa import SEMUA
    for nama, fn, ao in SEMUA:
        buat(nama, fn, ao=ao)
        buat(nama + '_jauh', fn, ao=ao, jauh=True)
elif BAGIAN == 'kampung_dalam':
    from dalam import dalam_musala, dalam_rumah
    dalam_rumah()
    dalam_musala()
else:
    # contoh semua bahan, supaya tekstur untuk dua file lain ikut tersimpan di sini
    r = Rakit()
    for i, m in enumerate([*TEKSTUR, 'polos', 'daun', 'cahaya']):
        r.lempeng((i, 0, 0), (i + .1, 0, 0), (i + .1, .1, 0), (i, .1, 0), 1, 1, m, lambda p: (p[0], p[1]))
    r.jadi('bahan', ao=0)
    # hanya potongan lurus di depan rumah Budi; gang lain dibentuk di game (src/world/jalan.ts)
    gang(DATA['potongan_gang'])
    for nama, fn in (('gerobak', gerobak), ('telepon', telepon_umum), ('pompa', pompa), ('ban', tong_ban), ('toren', toren), ('tiang', tiang_listrik)):
        buat(nama, fn, ringan=nama == 'toren')
    for nama, fn, a in (('antena', antena, ()), ('sepeda', sepeda, ()), ('pagar', pagar_bambu, (2.4, 1)), ('pagar2', pagar_bambu, (2.4, 2)), ('jemuran', jemuran, ()), ('pohon', pohon, ()), ('semak', semak, (1,)), ('semak_bunga', semak, (2, '#e8a5b0')), ('rumput', rumput, (4,))):
        buat(nama, fn, *a, ao=0)
    buat('pohon_jauh', pohon, ao=0, rapat=.3)
    buat('pagar_kayu', pagar_kayu, ao=0, ringan=True)
    buat('tembok', tembok_rendah, 3.0, 1.0, 0)
    buat('tembok2', tembok_rendah, 3.0, .95, 1)
    buat('tembok_ujung', pilar_tembok)
    for i, (j, c, s) in enumerate(((0, '#5b97c4', 1.2), (1, '#d4574a', 1.1), (2, '#e3b13e', 1.35))):
        acaknya = acak.bit_generator.state
        buat(f'pot{i + 1}', pot, j, c, s)
        acak.bit_generator.state = acaknya  # daunnya tumbuh di tempat yang sama
        buat(f'pot{i + 1}_jauh', pot, j, c, s, kasar=True)
    buat('ban_jauh', tong_ban, kasar=True)
    buat('jemuran_jauh', jemuran_jauh, ao=0, jauh=True)
    buat('pompa_jauh', pompa_jauh, jauh=True)
    buat('telepon_jauh', telepon_umum, jauh=True)
    buat('toren_jauh', toren, kasar=True, ringan=True)
    # jendela rumah, untuk gedung yang dibentuk di game (src/world/pusat.ts)
    buat('jendela', jendela, 1.15, 1.1, ao=0, ringan=True)
    buat('jendela_jauh', jendela, 1.15, 1.1, ao=0, jauh=True)

bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format='GLB', export_animations=False, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=16, export_draco_normal_quantization=10, export_draco_texcoord_quantization=16, export_draco_color_quantization=10)
