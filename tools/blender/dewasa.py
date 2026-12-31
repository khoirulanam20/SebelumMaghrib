"""Bentuk badan orang dewasa: sekitar 3,5 kepala, segaya dengan tokoh anak. Dipakai warga.py."""
from anak import *  # noqa: F401,F403

BAHU2, SIKU2, TANGAN2 = (0.156, 0.01, 1.165), (0.224, 0.018, 0.93), (0.252, -0.012, 0.742)
PAHA2, LUTUT2, KAKI2 = (0.09, 0, 0.74), (0.1, 0, 0.41), (0.106, 0.014, 0.09)
BESAR_TANGAN = 1.14
ke_tangan2 = lambda p: (p - V(*TANGAN)) * BESAR_TANGAN + V(*TANGAN2)
SENDI2 = dict(bahu=(.045, .012, 1.172), **{n: tuple(ke_tangan2(V(*v)).tolist()) for n, v in POROS_JARI.items()}, pinggul=(0, 0, .77), dada=(0, 0, .9), leher=(0, .02, 1.275), lengan=BAHU2, siku=SIKU2, paha=PAHA2, lutut=LUTUT2, kaki=KAKI2)
SKALA_KEPALA = 0.88  # kepala anak dikecilkan terhadap leher; dipakai juga di villager.ts lewat posisi tulang
ARAH2 = (V(*SIKU2) - V(*BAHU2)) / np.linalg.norm(V(*SIKU2) - V(*BAHU2))
ARAH_BAWAH = (V(*TANGAN2) - V(*SIKU2)) / np.linalg.norm(V(*TANGAN2) - V(*SIKU2))
TEBAL_Z = [.66, .74, .82, .9, .98, 1.06, 1.13, 1.18, 1.215, 1.24]
LEBAR = dict(
    pria=([.186, .185, .178, .169, .166, .167, .158, .127, .09, .066], [.144, .143, .136, .126, .12, .116, .108, .095, .078, .064]),
    wanita=([.186, .186, .17, .152, .15, .153, .143, .115, .083, .064], [.138, .136, .125, .112, .111, .113, .104, .09, .075, .062]),
)


def ke_anak(q, asal, tujuan, skala):
    """Pindahkan titik ke ruang tokoh anak, supaya telapak dan sandalnya bisa dipakai lagi."""
    return (q - V(*asal)) / skala + V(*tujuan)


def badan2(p, jenis, r=0.0):
    a, b = (np.interp(p[..., Z], TEBAL_Z, t) + r for t in LEBAR[jenis])
    return (np.sqrt((p[..., X] / a) ** 2 + (p[..., Y] / b) ** 2) - 1) * np.minimum(a, b) * 0.85


def lengan2(p, panjang, r=0.0):
    q = cermin(p)
    ujung = V(*BAHU2) + ARAH2 * panjang
    d = gabung(kerucut(q, (0.1, 0.006, 1.17), BAHU2, 0.06 + r, 0.063 + r), kerucut(q, BAHU2, ujung + ARAH2 * 0.04, 0.063 + r, 0.074 + r), 0.02)
    return iris(d, (q - ujung) @ ARAH2, 0.006)


def atasan(jenis, bawah, panjang, kerah, rongga_lengan=True):
    def f(p):
        q, z = cermin(p), p[..., Z]
        d = iris(iris(badan2(p, jenis) - 0.003 * smoothstep(bawah + 0.024, bawah + 0.02, z), bawah - z, 0.006), z - 1.225, 0.006)
        d = gabung(d, lengan2(p, panjang), 0.03)
        y = p[..., Y]
        if kerah:
            # kerah kemeja: pita miring yang terbuka di depan, dengan dua ujung lancip
            rr = np.hypot(p[..., X], y - 0.014)
            pita = np.abs(rr - np.interp(z, [1.19, 1.25], [.09, .07])) - 0.011
            pita = iris(iris(pita, np.abs(z - 1.222 - 0.1 * y) - 0.023, 0.006), -(y + 0.055 - 0.4 * np.abs(p[..., X])) - 0.0, 0.004)
            d = gabung(d, pita, 0.004)
            d = gabung(d, kerucut(q, (0.042, -0.066, 1.216), (0.056, -0.098, 1.172), 0.02, 0.011), 0.005)
        else:
            d = gabung(d, np.sqrt((np.hypot(p[..., X], y - 0.012) - 0.071) ** 2 + ((z - 1.213 - 0.1 * y) / 1.25) ** 2) - 0.0115, 0.009)
        d = potong(d, kerucut(p, (0, 0.012, 1.19), (0, 0.012, 1.4), 0.058, 0.058), 0.003)
        d = potong(d, np.maximum(badan2(p, jenis, -0.013), z - bawah - 0.06), 0.004)
        if not rongga_lengan:
            return d
        s = (q - V(*BAHU2)) @ ARAH2
        return potong(d, np.maximum(lengan2(p, panjang + 0.1, -0.012), panjang - 0.035 - s), 0.004)
    return f


def atasan_belah(jenis, bawah, panjang, kerah):
    badan = lambda p: gabung(badan2(p, jenis), kerucut(cermin(p), (0.1, 0.006, 1.17), BAHU2, 0.06, 0.055), 0.03)
    lengan = lambda p: iris(kerucut(cermin(p), BAHU2, V(*BAHU2) + ARAH2 * (panjang + 0.04), 0.063, 0.074), (cermin(p) - V(*BAHU2)) @ ARAH2 - panjang - 0.003, 0.006)
    return (*bagi(atasan(jenis, bawah, panjang, kerah), atasan(jenis, bawah, panjang, kerah, False), badan, lengan, (1.0, 1.1)), badan, lengan)


def lengan_panjang(p):
    """Disambung ke bawah lengan baju pendek, sampai pergelangan."""
    q = cermin(p)
    ujung = V(*TANGAN2) + ARAH_BAWAH * -0.01
    d = gabung(kerucut(q, V(*BAHU2) + ARAH2 * 0.1, SIKU2, 0.062, 0.056), kerucut(q, SIKU2, ujung + ARAH_BAWAH * 0.03, 0.056, 0.05), 0.03)
    s = (q - ujung) @ ARAH_BAWAH
    d = iris(d - 0.0025 * smoothstep(-0.024, -0.02, s), s, 0.006)
    return potong(d, np.maximum(kerucut(q, SIKU2, ujung + ARAH_BAWAH * 0.05, 0.04, 0.041), -0.05 - s), 0.004)


def lengan_kulit(p):
    q = cermin(p)
    d = gabung(kerucut(q, V(*BAHU2) + ARAH2 * 0.135, SIKU2, 0.045, 0.043), kerucut(q, SIKU2, TANGAN2, 0.043, 0.034), 0.012)
    d = gabung(d, telapak_dasar(ke_anak(q, TANGAN2, TANGAN, BESAR_TANGAN)) * BESAR_TANGAN, 0.014)
    return np.minimum(d, kerucut(p, (0, 0.012, 1.17), (0, 0.022, 1.3), 0.056, 0.05))


def kaki_kulit(p):
    q = cermin(p)
    betis = gabung(kerucut(q, (0.101, 0.004, 0.38), (0.103, 0.012, 0.24), 0.052, 0.053), kerucut(q, (0.103, 0.012, 0.24), KAKI2, 0.053, 0.042), 0.03)
    f = putar_z(ke_anak(q, KAKI2, KAKI, 1.2), KAKI, PUTAR_KAKI)
    return gabung(betis, telapak_kaki(f) * 1.2, 0.034)


def sandal2(p):
    return sandal(ke_anak(cermin(p), KAKI2, KAKI, 1.2)) * 1.2


def celana_panjang(p):
    q, z = cermin(p), p[..., Z]
    a = np.interp(z, [.6, .68, .78, .84], [.17, .17, .16, .15])
    b = np.interp(z, [.6, .68, .78, .84], [.118, .12, .114, .105])
    pinggul = iris(iris((np.sqrt((p[..., X] / a) ** 2 + (p[..., Y] / b) ** 2) - 1) * b * 0.85, z - 0.82, 0.01), 0.64 - z, 0.03)

    def kaki(r):
        cx = np.interp(z, [.08, .41, .7], [.106, .1, .084])
        w = np.interp(z, [.08, .41, .7], [.068, .077, .086]) + r
        h = np.interp(z, [.08, .41, .7], [.078, .088, .108]) + r
        return (np.sqrt(((q[..., X] - cx) / w) ** 2 + ((p[..., Y] - np.interp(z, [.08, .4], [.012, 0])) / h) ** 2) - 1) * w * 0.85

    k = iris(iris(kaki(0.003 * smoothstep(0.108, 0.104, z)), 0.078 - z, 0.006), z - 0.72, 0.02)
    d = gabung(pinggul, k, 0.02)
    d = potong(d, np.maximum(kaki(-0.012), z - 0.12), 0.004)
    return potong(d, np.maximum(q[..., X] - 0.003, z - 0.6), 0.008)


def rok(atas, bawah, a, b, lipit, dalam):
    """Rok melebar dengan lipit halus. a dan b: (jari-jari atas, bawah)."""
    def luar(p, r=0.0):
        t = (atas - p[..., Z]) / (atas - bawah)
        u = np.clip(t, 0, 1)
        k = u ** 0.8
        g = 1 + lipit * smoothstep(0.12, 1, u) * np.cos(14 * np.arctan2(p[..., X], -p[..., Y]))
        ra, rb = (a[0] + (a[1] - a[0]) * k) * g + r, (b[0] + (b[1] - b[0]) * k) * g + r
        return (np.sqrt((p[..., X] / ra) ** 2 + (p[..., Y] / rb) ** 2) - 1) * np.minimum(ra, rb) * 0.85

    def f(p):
        z = p[..., Z]
        d = iris(iris(luar(p) - 0.003 * smoothstep(bawah + 0.024, bawah + 0.02, z), bawah - z, 0.006), z - atas, 0.01)
        return potong(d, np.maximum(luar(p, -0.013), z - bawah - dalam), 0.004)
    return f


# ---------- bobot tulang ----------
bobot_atasan = lambda p, bagian: bobot_kain(p, bagian, (.085, .148), (.99, 1.12), (1.0, .82))


def bobot_lengan(p):
    leher = np.abs(p[:, 0]) < 0.075
    naik = smoothstep(1.21, 1.28, p[:, 2])
    bawah = smoothstep(-.045, .045, (cermin(p) - V(*SIKU2)) @ ((ARAH2 + ARAH_BAWAH) / np.linalg.norm(ARAH2 + ARAH_BAWAH)))
    w = {'dada': leher * (1 - naik), 'leher': leher * naik}
    for s, k in sisi(p).items():
        w['lengan' + s] = ~leher * k * (1 - bawah)
        w['siku' + s] = ~leher * k * bawah
    return w


def bobot_kaki(p):
    tumit = smoothstep(.12, .066, p[:, 2])
    w = {}
    for s, k in sisi(p).items():
        w['lutut' + s] = k * (1 - tumit)
        w['kaki' + s] = k * tumit
    return w


def bobot_celana_panjang(p):
    turun, betis = smoothstep(.71, .56, p[:, 2]), smoothstep(.47, .35, p[:, 2])
    w = {'pinggul': 1 - turun}
    for s, k in sisi(p, .014).items():
        w['paha' + s] = turun * k * (1 - betis)
        w['lutut' + s] = turun * k * betis
    return w


def bobot_rok(atas, bawah, ikut, lebar, lutut=None):
    """Kain mengikuti paha makin ke bawah; di tengah badan kiri dan kanan bercampur. `ikut` = (depan, belakang). Sisi depan ikut penuh, supaya lutut yang terangkat tidak menembusnya."""
    def f(p):
        turun = smoothstep(atas, bawah, p[:, 2]) * (ikut[1] + (ikut[0] - ikut[1]) * smoothstep(.05, -.05, p[:, 1]))
        b = turun * .85 * smoothstep(lutut + .06, lutut - .08, p[:, 2]) if lutut else 0 * turun
        w = {'pinggul': 1 - turun}
        for s, k in sisi(p, lebar).items():
            w['paha' + s] = (turun - b) * k
            w['lutut' + s] = b * k
        return w
    return f
