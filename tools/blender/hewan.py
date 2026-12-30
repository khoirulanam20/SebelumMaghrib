"""Ayam dan kucing kampung, mengikuti lembar "Hewan Kampung". Tiap hewan satu mesh berwarna titik dengan kerangka kecil."""
import os
import sys
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bentuk import *  # noqa: E402,F403
from hemat import hemat  # noqa: E402

bpy.ops.wm.read_factory_settings(use_empty=True)
X, Y, Z = 0, 1, 2
cermin = lambda p: np.concatenate([np.abs(p[..., :1]), p[..., 1:]], -1)


def rgb(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def campur(a, b, t):
    t = np.asarray(t)[..., None]
    return a * (1 - t) + b * t


def bola(nama, c, r, seg=130):
    lo, hi = V(*c) - V(*r) * 1.3, V(*c) + V(*r) * 1.3
    return mesh(nama, lambda p: elips(p, c, r), lo, hi, min(r) / 3.2, seg)


def satukan(nama, bagian, sendi, induk):
    """bagian: (objek, warna(p), bobot(p)). Hasilnya satu mesh dengan kerangka."""
    P, N, C, F, W = [], [], [], [], {n: [] for n in sendi}
    for ob, warna, bobot in bagian:
        p, b = titik(ob), sum(len(q) for q in P)
        a = np.empty(len(p) * 4, np.float32)
        ob.data.color_attributes['Color'].data.foreach_get('color', a)
        P.append(p)
        N.append(normal_titik(ob))
        C.append(a.reshape(-1, 4)[:, :3] * (warna(p) if callable(warna) else warna))
        F += [[b + i for i in f.vertices] for f in ob.data.polygons]
        w = bobot(p) if callable(bobot) else {bobot: 1.0}
        for n in sendi:
            W[n].append(np.broadcast_to(np.asarray(w.get(n, 0.0), np.float32), len(p)))
        bpy.data.objects.remove(ob)
    P, N, C = (np.concatenate(q) for q in (P, N, C))
    me = bpy.data.meshes.new(nama)
    me.from_pydata(P.tolist(), [], F)
    me.polygons.foreach_set('use_smooth', [True] * len(F))
    me.normals_split_custom_set_from_vertices(N.tolist())
    a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.concatenate([np.clip(C, 0, 1), np.ones((len(P), 1))], -1).astype(np.float32).ravel())
    me.color_attributes.active_color = a
    ob = bpy.data.objects.new(nama, me)
    bpy.context.collection.objects.link(ob)
    arm = bpy.data.armatures.new('r_' + nama)
    rangka = bpy.data.objects.new('r_' + nama, arm)
    bpy.context.collection.objects.link(rangka)
    bpy.context.view_layer.objects.active = rangka
    bpy.ops.object.mode_set(mode='EDIT')
    for n, pos in sendi.items():
        t = arm.edit_bones.new(f'{nama}_{n}')
        t.head, t.tail = pos, (pos[0], pos[1], pos[2] + 0.03)
        if n in induk:
            t.parent = arm.edit_bones[f'{nama}_{induk[n]}']
    bpy.ops.object.mode_set(mode='OBJECT')
    for n in sendi:
        g, w = ob.vertex_groups.new(name=f'{nama}_{n}'), np.concatenate(W[n])
        for i in np.nonzero(w > 0.004)[0]:
            g.add([int(i)], float(w[i]), 'REPLACE')
    ob.parent = rangka
    ob.modifiers.new('rangka', 'ARMATURE').object = rangka
    ob.data.materials.append(bahan)
    print(f'BENTUK {nama}: {sum(len(f) - 2 for f in F)} segitiga seluruhnya')


bahan = bpy.data.materials.new('hewan')
opsi = dict(sinar=48, rata=2, gelap=(.5, .42, .46))


# ---------- ayam ----------
def ayam(nama, jantan):
    n = 1.0 if jantan else 0.0
    leher0, kepala0 = V(0, -.075, .27), V(0, -.125 + .01 * (1 - n), .385 + .035 * n)

    def sayap(p):
        q = cermin(p)
        s = q[..., Y] - .03
        d = elips(q + V(0, 0, .15) * s[..., None], (.083 + .006 * (1 - n), .035, .245), (.028, .108, .062))
        return d + .003 * np.cos(q[..., Z] * 170 + s * 60) * smoothstep(-.03, .05, s)

    def badan(p):
        q = cermin(p)
        d = gabung(elips(p, (0, .015, .225), (.092 + .008 * (1 - n), .135, .092)), elips(p, (0, -.06, .24), (.082, .085, .09)), .04)
        d = gabung(d, kerucut(p, (0, .09, .25), (0, .165, .315), .06, .028), .05)
        d = gabung(d, kerucut(p, leher0, kepala0 - V(0, 0, .03), .072, .043), .045)
        d = gabung(d, elips(p, kepala0, (.042, .047, .046)), .022)
        d = gabung(d, kerucut(q, (.045, .0, .19), (.046, .005, .125), .042, .02), .025)
        return gabung(d, sayap(p), .008)

    def kaki(p):
        q = cermin(p)
        a = V(.046, .005, .013)
        d = kerucut(q, (.046, .005, .14), a, .0105, .009)
        for u, v in ((0, -.062), (-.03, -.05), (.032, -.048), (0, .034)):
            d = gabung(d, kerucut(q, a, a + V(u, v, -.004), .0095, .0065), .006)
        return iris(d, .001 - p[..., Z], .002)

    def merah(p):
        q = cermin(p)
        d = np.full(p.shape[:-1], 9., np.float32)
        s = .72 + .38 * n
        for y, z, r in ((-.036, .042, .017), (-.012, .056, .021), (.014, .056, .02), (.036, .042, .017)):
            c = kepala0 + V(0, y * s, z * s)
            d = gabung(d, elips(p, c, (.0085, r * s, r * 1.45 * s)), .006)
        d = gabung(d, elips(p, kepala0 + V(0, 0, .036), (.0085, .042 * s, .02)), .01)
        d = np.minimum(d, elips(q, kepala0 + V(.014, -.036, -.045 - .012 * n), (.0105, .014, .024 + .012 * n)))  # pial
        return np.minimum(d, elips(q, kepala0 + V(.036, -.012, -.008), (.009, .02, .019)))  # pipi

    paruh = lambda p: gabung(kerucut(p, kepala0 + V(0, -.036, .002), kepala0 + V(0, -.078, -.008), .017, .004), kerucut(p, kepala0 + V(0, -.036, -.008), kepala0 + V(0, -.064, -.014), .012, .004), .004)
    b = {}
    b['badan'] = mesh('b', badan, (-.14, -.2, .08), (.14, .22, .5), .008, 1500)
    b['kaki'] = mesh('k', kaki, (-.1, -.08, -.01), (.1, .06, .16), .0035, 460)
    b['merah'] = mesh('m', merah, (-.07, -.23, .28), (.07, -.02, .54), .0045, 420)
    b['paruh'] = mesh('p', paruh, (-.03, -.23, .33), (.03, -.13, .45), .0035, 90)
    # bulu ekor
    bulu = []
    if jantan:
        for i, (x, tinggi, panjang, w) in enumerate([(0, .56, .30, .028), (.018, .535, .335, .027), (-.018, .53, .33, .027), (.03, .47, .35, .025), (-.03, .465, .35, .025), (.024, .40, .33, .023), (-.024, .395, .33, .023), (.0, .50, .25, .03)]):
            a, m, c = V(x * .6, .12, .29), V(x * 1.6, .17 + .02 * (i % 3), tinggi + .02), V(x * 2.4, panjang, tinggi - .12)
            bulu.append(((lambda t, a=a, m=m, c=c, x=x: ((1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * c, V(1 if x >= 0 else -1, 0, .15))), w, .3))
    else:
        for i, (x, y, z, w) in enumerate([(0, .245, .435, .03), (.016, .262, .405, .03), (-.016, .262, .405, .03), (.028, .262, .365, .027), (-.028, .262, .365, .027)]):
            a, c = V(x * .8, .11, .27), V(x * 1.5, y, z)
            bulu.append(((lambda t, a=a, c=c, x=x: (a + (c - a) * t, V(1 if x >= 0 else -1, 0, .1))), w, .3))
    b['ekor'], nada = helaian('e', bulu, baris=8, keliling=6)
    semua = [b['badan'], b['ekor']]
    for k, v in b.items():
        teduh(v, semua, jarak=.06, **opsi)
    H = lambda p: smoothstep(leher0[2] - .02, leher0[2] + .05, p[:, 2] - .35 * (p[:, 1] + .075)) * smoothstep(.0, -.05, p[:, 1])

    def warna(p):
        q = np.abs(p[:, 0])
        s = smoothstep(.004, -.002, sayap(p))
        serat = (.5 + .5 * np.sin(p[:, 1] * 95 + np.cos(p[:, 2] * 120 + q * 60) * 1.4)) * .22
        if jantan:
            c = campur(rgb('#1f5a52'), rgb('#17433f'), smoothstep(.2, .14, p[:, 2]))
            c = campur(c, rgb('#a8431f'), smoothstep(.255, .285, p[:, 2] + .12 * p[:, 1]))
            c = campur(c, campur(rgb('#b5481f'), rgb('#7d2f1a'), smoothstep(.24, .2, p[:, 2])), s)
            c = campur(c, rgb('#1f5a52'), s * smoothstep(.08, .11, p[:, 1]))
            lh = smoothstep(.235, .275, p[:, 2] - .5 * (p[:, 1] + .1)) * smoothstep(.0, -.04, p[:, 1])
            c = campur(c, campur(rgb('#e58a2a'), rgb('#c2521f'), smoothstep(.33, .42, p[:, 2])), lh)
        else:
            c = campur(rgb('#c98545'), rgb('#dba565'), smoothstep(.22, .13, p[:, 2]))
            c = campur(c, rgb('#b06a34'), s)
            c = campur(c, campur(rgb('#b5642c'), rgb('#9c4f26'), smoothstep(.3, .4, p[:, 2])), smoothstep(.25, .31, p[:, 2] - .4 * (p[:, 1] + .1)) * smoothstep(.02, -.04, p[:, 1]))
        return c * (1 - serat * smoothstep(-.02, .02, p[:, 1]))[:, None]

    ekor = campur(rgb('#1c4f4a'), rgb('#2f7d6c'), np.clip(nada[:, 0] - .75, 0, 1) * 2) * nada if jantan else campur(rgb('#5a3626'), rgb('#8a5530'), .2 + 0 * nada[:, 0]) * nada
    kaki_bobot = lambda p: {'kakiL': (p[:, 0] > 0) * 1., 'kakiR': (p[:, 0] <= 0) * 1.}
    daftar = [(b['badan'], warna, lambda p: {'kepala': H(p), 'badan': 1 - H(p)}), (b['kaki'], rgb('#e0a23c'), kaki_bobot), (b['merah'], rgb('#d42f2a'), 'kepala'),
              (b['paruh'], rgb('#eeb040'), 'kepala'), (b['ekor'], ekor, 'badan')]
    for s in (1, -1):
        for r, c, geser in ((.0115, '#f2c14a', 0), (.0088, '#1c1210', .0045), (.0034, '#ffffff', .0105)):
            pos = kepala0 + V(s * (.0375 + geser), -.018 - (.003 if r < .004 else 0), .011 + (.004 if r < .004 else 0))
            m = bola('mata', pos, (r * .7, r, r), 90)
            teduh(m, [m], jarak=.001, sinar=4, rata=0)
            daftar.append((m, rgb(c), 'kepala'))
    satukan(nama, daftar, dict(badan=(0, 0, .2), kepala=tuple(leher0.tolist()), kakiL=(.046, .005, .15), kakiR=(-.046, .005, .15)), dict(kepala='badan', kakiL='badan', kakiR='badan'))


ayam('jago', True)
ayam('babon', False)


# ---------- kucing ----------
KP = V(0, -.185, .305)
EKOR = lengkung([(0, .135, .215), (0, .19, .235), (0, .225, .3), (0, .222, .385), (0, .25, .445)], 5)


def badan_kucing(p):
    q = cermin(p)
    d = gabung(elips(p, (0, .075, .178), (.072, .1, .074)), elips(p, (0, -.07, .185), (.068, .085, .08)), .06)
    d = gabung(d, kerucut(p, (0, -.1, .21), KP + V(0, .02, -.02), .055, .052), .035)
    depan = gabung(kerucut(q, (.036, -.1, .16), (.036, -.104, .03), .032, .0225), elips(q, (.036, -.114, .018), (.025, .033, .019)), .012)
    paha = gabung(elips(q, (.045, .1, .145), (.034, .052, .062)), kerucut(q, (.044, .12, .11), (.042, .11, .03), .028, .021), .025)
    belakang = gabung(paha, elips(q, (.042, .097, .018), (.025, .035, .019)), .012)
    d = gabung(gabung(d, depan, .025), belakang, .025)
    return iris(d, .001 - p[..., Z], .003)


def kepala_kucing(p):
    q = cermin(p)
    d = elips(p, KP, (.093, .08, .078))
    d = gabung(d, elips(q, KP + V(.045, -.012, -.022), (.05, .055, .045)), .03)
    d = gabung(d, elips(q, KP + V(.013, -.072, -.028), (.02, .018, .0165)), .012)
    telinga = kerucut(q, KP + V(.05, .004, .05), KP + V(.071, .004, .108), .033, .006)
    telinga = iris(telinga, np.abs(p[..., Y] - KP[1] - .006) - .0135, .008)
    telinga = potong(telinga, kerucut(q, KP + V(.05, -.016, .05), KP + V(.068, -.012, .094), .021, .002), .004)
    return gabung(d, telinga, .012)


PUTIH, ORANYE, GELAP, MUDA = rgb('#f8f0e6'), rgb('#e08a35'), rgb('#54443d'), rgb('#f2b7ac')
BERCAK = [((.05, .1, .24), .062, ORANYE), ((-.05, .02, .245), .06, ORANYE), ((-.05, .13, .2), .05, ORANYE), ((.06, -.02, .225), .04, ORANYE), ((.04, .045, .262), .034, GELAP), ((-.045, .085, .25), .036, GELAP),
          ((.075, .13, .19), .034, GELAP), ((-.07, -.045, .21), .036, GELAP), ((0, -.02, .27), .03, GELAP), ((.07, -.09, .15), .026, GELAP)]


def warna_badan(p):
    c = np.broadcast_to(PUTIH, p.shape).copy()
    geser = .008 * np.sin(p[:, 1] * 60 + p[:, 2] * 45) + .005 * np.cos(p[:, 0] * 90 + p[:, 2] * 70)
    for pusat, r, w in BERCAK:
        c = campur(c, w, smoothstep(r + .004, r - .004, np.linalg.norm(p - V(*pusat), axis=1) + geser))
    return c


def warna_kepala(p):
    x, y, z = (p - KP).T
    c = campur(ORANYE, GELAP, smoothstep(.002, -.002, x))
    belang = smoothstep(.55, .8, np.sin(x * 160)) * smoothstep(.02, .04, z) * smoothstep(.01, .02, x) * .3
    c = campur(c, rgb('#b8621f'), belang)
    putih = np.maximum(.012 + .62 * np.maximum(.028 - z, 0) - np.abs(x), -.02 - z - .16 * np.abs(x)) * smoothstep(.03, -.01, y)
    c = campur(c, PUTIH, smoothstep(-.002, .003, putih) * smoothstep(.04, .0, y))
    dalam = elips(np.abs(p) * [1, 0, 0] + p * [0, 1, 1], KP + V(.06, -.012, .068), (.0175, .0125, .032))
    return campur(c, MUDA, smoothstep(.003, -.001, dalam))


def warna_ekor(p):
    t = np.array([np.argmin(np.linalg.norm(np.array(EKOR) - q, axis=1)) for q in p]) / (len(EKOR) - 1)
    c = campur(ORANYE, GELAP, smoothstep(.1, .4, np.sin(t * 21)))
    return campur(c, PUTIH, smoothstep(.84, .9, t))


def garis(nama, titik_, r):
    pts = [V(*q) for q in titik_]
    lo, hi = np.min(pts, 0) - .012, np.max(pts, 0) + .012
    return mesh(nama, lambda p: jalur(p, pts, [r] * len(pts)), lo, hi, r * .8, 160)


b = {'badan': mesh('b', badan_kucing, (-.12, -.27, -.01), (.12, .21, .34), .006, 3200),
     'kepala': mesh('kp', kepala_kucing, (-.12, -.3, .19), (.12, -.08, .44), .0055, 1900),
     'ekor': mesh('ek', lambda p: jalur(p, EKOR, np.interp(np.arange(len(EKOR)), [0, len(EKOR) - 1], [.0225, .0195])), (-.04, .09, .17), (.04, .29, .49), .006, 420)}
semua = list(b.values())
for v in semua:
    teduh(v, semua, jarak=.07, **opsi)


def bobot_badan(p):
    turun, k = smoothstep(.15, .1, p[:, 2]), p[:, 0] > 0
    dpn = p[:, 1] < 0
    naik = smoothstep(.23, .275, p[:, 2]) * smoothstep(-.1, -.14, p[:, 1])
    w = {'badan': (1 - turun) * (1 - naik), 'kepala': naik}
    for n, m in (('kakiDL', dpn & k), ('kakiDR', dpn & ~k), ('kakiBL', ~dpn & k), ('kakiBR', ~dpn & ~k)):
        w[n] = turun * m
    return w


def bobot_ekor(p):
    a, c = smoothstep(.13, .2, p[:, 1]), smoothstep(.28, .36, p[:, 2])
    return {'badan': 1 - a, 'ekor1': a * (1 - c), 'ekor2': a * c}


daftar = [(b['badan'], warna_badan, bobot_badan), (b['kepala'], warna_kepala, 'kepala'), (b['ekor'], warna_ekor, bobot_ekor)]
kecil = [(bola('hidung', KP + V(0, -.0905, -.016), (.0085, .006, .006), 60), rgb('#e88a86'))]
for s in (1, -1):
    for r, c, d in (((.0245, .012, .0255), '#2a1a16', 0), ((.0215, .012, .0225), '#e9b62f', .0022), ((.0135, .012, .0175), '#1a100e', .0042), ((.005, .006, .0055), '#ffffff', .0105)):
        kilau = r[0] < .006
        kecil.append((bola('mata', KP + V(s * .0385 + (.006 if kilau else 0), -.0655 - d, .004 + (.008 if kilau else 0)), r, 130 if not kilau else 60), rgb(c)))
    kecil.append((garis('mulut', [KP + V(0, -.0915, -.026), KP + V(s * .008, -.0905, -.0345), KP + V(s * .02, -.0835, -.031)], .0018), rgb('#7a3b32')))
for m, w in kecil:
    teduh(m, [m], jarak=.001, sinar=4, rata=0)
    daftar.append((m, w, 'kepala'))
satukan('kucing', daftar, dict(badan=(0, .08, .17), kepala=(0, -.13, .25), ekor1=(0, .135, .215), ekor2=(0, .225, .3), kakiDL=(.036, -.1, .16), kakiDR=(-.036, -.1, .16), kakiBL=(.045, .1, .15), kakiBR=(-.045, .1, .15)),
        dict(kepala='badan', ekor1='badan', ekor2='ekor1', kakiDL='badan', kakiDR='badan', kakiBL='badan', kakiBR='badan'))

bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format='GLB', export_animations=False, export_yup=True,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_skins=True)
hemat(sys.argv[-1])
