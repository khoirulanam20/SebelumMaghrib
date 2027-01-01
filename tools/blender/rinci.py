"""Bagian-bagian halus dari kisi titik: putaran, pipa, pita. Tiap bagian = (titik, muka, uv piksel, warna, normal)."""
import bpy
import numpy as np
from bentuk import V

KANVAS = (1024, 512)
W = lambda h: V(*(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (1, 3, 5)))
satuan = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def sinar(f, asal, arah, langkah=60):
    """Titik pertama di permukaan f dari `asal` ke `arah`."""
    p, d = np.array(asal, np.float32), satuan(np.array(arah, np.float32))
    for _ in range(langkah):
        p = p + d * (f(p)[..., None] * .8)
    return p


def derau(p):
    """Acak halus -1 sampai 1."""
    return (np.sin(p[..., 0] * 1.3 + 2.1 * np.sin(p[..., 1] * .7)) + np.sin(p[..., 1] * 1.7 + 1.3 * np.sin(p[..., 2] * .9)) + np.sin(p[..., 2] * 1.1 + 1.7 * np.sin(p[..., 0] * .8))) / 3


def normal2(L):
    """Normal ke luar penampang tertutup."""
    d = np.roll(L, -1, 0) - np.roll(L, 1, 0)
    n = satuan(np.stack([d[:, 1], -d[:, 0]], -1))
    luas = (L[:, 0] * np.roll(L[:, 1], -1) - np.roll(L[:, 0], -1) * L[:, 1]).sum()
    return n if luas > 0 else -n


def kisi(P, warna, uv=None, tutup=False, ujung=False, hadap=None):
    """Kisi titik (baris, kolom, 3). `tutup` = kolomnya melingkar, `ujung` = baris pertama dan terakhir ditutup."""
    P = np.asarray(P, float)
    nu, nv = P.shape[:2]
    F = []
    for i in range(nu - 1):
        for j in range(nv if tutup else nv - 1):
            k = (j + 1) % nv
            F.append([i * nv + j, i * nv + k, (i + 1) * nv + k, (i + 1) * nv + j])
    T = P.reshape(-1, 3)
    C = np.broadcast_to(warna(T) if callable(warna) else warna, (nu, nv, 3) if not callable(warna) else (nu * nv, 3)).reshape(-1, 3).astype(float)
    U = (np.full((nu * nv, 2), (1020., 508.)) if uv is None else np.asarray(uv, float).reshape(-1, 2)).copy()
    N = normal_dari(T, F)
    if ujung:
        for i in (0, nu - 1):
            c = T[i * nv:(i + 1) * nv].mean(0)
            b = len(T)
            T = np.concatenate([T, T[i * nv:(i + 1) * nv], c[None]])
            C = np.concatenate([C, C[i * nv:(i + 1) * nv], C[i * nv:i * nv + 1]])
            U = np.concatenate([U, U[i * nv:(i + 1) * nv], U[i * nv:i * nv + 1]])
            q = T[i * nv:(i + 1) * nv]
            n = satuan(np.cross(q - c, np.roll(q, -1, 0) - c).sum(0))
            n = n if n @ (c - P.reshape(-1, 3).mean(0)) >= 0 else -n
            N = np.concatenate([N, np.broadcast_to(n, (nv + 1, 3))])
            for j in range(nv):
                F.append([b + j, b + (j + 1) % nv, b + nv])
    F = [f for f in F if len({tuple(np.round(T[i], 7)) for i in f}) > 2]
    # arah muka: ke luar dari sumbu benda, atau ke arah yang diminta
    if hadap is not None:
        if (N @ V(*hadap)).mean() < 0:
            N = -N
    elif tutup:
        m = T[:nu * nv].reshape(nu, nv, 3).mean(1, keepdims=True)
        if ((T[:nu * nv].reshape(nu, nv, 3) - m) * N[:nu * nv].reshape(nu, nv, 3)).sum() < 0:
            N[:nu * nv] *= -1
    return [T, arahkan(T, F, N), U, C, N]


def normal_dari(T, F):
    N = np.zeros_like(T)
    f = np.array([q if len(q) == 4 else [*q, q[2]] for q in F])
    a = np.cross(T[f[:, 2]] - T[f[:, 0]], T[f[:, 3]] - T[f[:, 1]])
    for k in range(4):
        np.add.at(N, f[:, k], a)
    # titik yang menumpuk (kutub, sambungan) memakai normal bersama
    _, i = np.unique(np.round(T, 6), axis=0, return_inverse=True)
    i = i.ravel()
    S = np.zeros((i.max() + 1, 3))
    np.add.at(S, i, N)
    return satuan(S[i])


def arahkan(T, F, N):
    """Balik muka yang urutannya berlawanan dengan normalnya."""
    out = []
    for f in F:
        a, b, c = T[f[0]], T[f[1]], T[f[2]]
        n = np.cross(b - a, c - a)
        if np.linalg.norm(n) < 1e-12 and len(f) == 4:
            n = np.cross(c - a, T[f[3]] - a)
        out.append(f if n @ sum(N[i] for i in f) >= 0 else f[::-1])
    return out


def putaran(profil, n, warna, uv=None):
    """Benda putar: profil (jari-jari, tinggi) dari bawah, lewat luar, ke dalam."""
    pr = np.array(profil, float)
    m = len(pr)
    a = np.linspace(0, 2 * np.pi, n + 1)
    P = np.stack([np.outer(np.cos(a), pr[:, 0]), np.outer(np.sin(a), pr[:, 0]), np.broadcast_to(pr[:, 1], (n + 1, m))], -1)
    U = None
    if uv is not None:
        k, j = np.meshgrid(np.arange(n + 1) / n, np.arange(m), indexing='ij')
        U = np.stack(uv(k, j), -1)
    T, F, U, C, N = kisi(P, np.broadcast_to(warna, (m, 3))[None], uv=U)
    # normal dari profilnya: di sebelah kanan arah jalannya
    d = np.gradient(pr, axis=0)
    s = satuan(np.stack([d[:, 1], -d[:, 0]], -1))
    acu = np.stack([np.outer(np.cos(a), s[:, 0]), np.outer(np.sin(a), s[:, 0]), np.broadcast_to(s[:, 1], (n + 1, m))], -1).reshape(-1, 3)
    N = np.where((N * acu).sum(-1, keepdims=True) < 0, -N, N)
    nol = np.hypot(T[:, 0], T[:, 1]) < 1e-9
    N[nol] = np.stack([0 * s[:, 0], 0 * s[:, 0], np.sign(s[:, 1])], -1)[np.tile(np.arange(m), n + 1)][nol]
    return [T, arahkan(T, F, N), U, C, N]


def _rangka(q, tutup):
    d = satuan(np.roll(q, -1, 0) - np.roll(q, 1, 0)) if tutup else satuan(np.gradient(q, axis=0))
    return d


def pipa(titik_, r, sisi, warna, tutup=False):
    q = np.array(titik_, float)
    d = _rangka(q, tutup)
    r = np.broadcast_to(r, len(q))
    acu = V(0, 0, 1) if abs(d[:, 2]).mean() < .8 else V(1, 0, 0)
    a = satuan(np.cross(d, acu))
    b = np.cross(d, a)
    s = np.arange(sisi) / sisi * 2 * np.pi
    P = q[:, None] + r[:, None, None] * (np.cos(s)[None, :, None] * a[:, None] + np.sin(s)[None, :, None] * b[:, None])
    if tutup:
        P = np.concatenate([P, P[:1]])
    return kisi(P, warna, tutup=True, ujung=not tutup)


def pita(titik_, normal, lebar, tebal, warna, sisi=12):
    """Pita empuk: penampangnya lonjong pipih, `normal` ke arah luar."""
    q = np.array(titik_, float)
    d = _rangka(q, False)
    n = np.array(normal, float)
    n = satuan(n - (n * d).sum(-1, keepdims=True) * d)
    b = np.cross(d, n)
    s = np.arange(sisi) / sisi * 2 * np.pi
    c = np.sign(np.cos(s)) * np.abs(np.cos(s)) ** .6
    t = np.sign(np.sin(s)) * np.abs(np.sin(s)) ** .75
    L, H = np.broadcast_to(lebar, len(q))[:, None, None], np.broadcast_to(tebal, len(q))[:, None, None]
    return kisi(q[:, None] + L * c[None, :, None] * b[:, None] + H * t[None, :, None] * n[:, None], warna, tutup=True, ujung=True)


def cincin(c, R, r, warna, miring=0.0):
    a = np.arange(7) / 7 * 2 * np.pi
    return pipa(np.stack([c[0] + R * np.cos(a), c[1] + R * np.sin(a), c[2] + R * np.sin(a) * miring * .4], -1), r, 3, warna, tutup=True)


def gumpal(c, r, warna, bibit, nu=10, nv=14, kasar=0.0):
    """Bola lonjong, permukaannya boleh sedikit bergelombang."""
    a, b = np.linspace(0, np.pi, nu), np.linspace(0, 2 * np.pi, nv + 1)
    d = np.stack([np.outer(np.sin(a), np.cos(b)), np.outer(np.sin(a), np.sin(b)), np.outer(np.cos(a), np.ones(nv + 1))], -1)
    d[:, -1] = d[:, 0]
    k = 1 + kasar * derau(d * 4.3 + bibit * 1.7)[..., None]
    T, F, U, C, N = kisi(d * V(*r) * k + V(*c), warna)
    N = np.where(((T - V(*c)) * N).sum(-1, keepdims=True) < 0, -N, N)
    return [T, arahkan(T, F, N), U, C, N]


def putar_x(q, a, c):
    """Miringkan satu bagian di sekitar sumbu x."""
    R = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    return [(q[0] - V(*c)) @ R.T + V(*c), q[1], q[2], q[3], q[4] @ R.T]


def jadikan(nama, *isi):
    """Semua bagian jadi satu objek."""
    P, F, U, N, b = [], [], [], [], 0
    for p, f, u, _, n in isi:
        P.append(p)
        U.append(u)
        N.append(n)
        F += [[b + i for i in q] for q in f]
        b += len(p)
    me = bpy.data.meshes.new(nama)
    me.from_pydata(np.concatenate(P).tolist(), [], F)
    me.update()
    me.polygons.foreach_set('use_smooth', [True] * len(F))
    me.normals_split_custom_set_from_vertices(np.concatenate(N).tolist())
    u = np.concatenate(U) / KANVAS
    vi = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get('vertex_index', vi)
    me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.stack([u[:, 0], 1 - u[:, 1]], -1)[vi].astype(np.float32).ravel())
    o = bpy.data.objects.new(nama, me)
    bpy.context.collection.objects.link(o)
    print(f'BENTUK {nama}: {sum(len(f) - 2 for f in F)} segitiga')
    return o


def kemas(o, terang=None, netral=None):
    """Warna titik untuk benda yang warnanya dipilih di game: merah = terang gelapnya, hijau = seberapa netral (1 = logam atau kain krem)."""
    a = o.data.color_attributes['Color']
    c = np.empty(len(a.data) * 4, np.float32)
    a.data.foreach_get('color', c)
    c = c.reshape(-1, 4)
    if terang is not None:
        c[:, 0] = c[:, :3].mean(-1) * terang
        c[:, 1] = netral
    else:
        c[:, 1] = np.clip(c[:, 1] / np.maximum(c[:, 0], 1e-3), 0, 1)
    c[:, 2] = 0
    a.data.foreach_set('color', np.clip(c, 0, 1).ravel())
