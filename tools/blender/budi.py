"""Tokoh utama, mengikuti Character Sheet di folder design. Jalankan lewat `npm run models`."""
import os
import sys
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from anak import *  # noqa: E402,F403

bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------- jadikan mesh ----------
o = {}
o['kepala'] = mesh('kepala', kepala, (-.32, -.24, .7), (.32, .29, 1.33), .007, 9000)
o['batok'] = mesh('batok', batok, (-.27, -.25, .82), (.27, .33, 1.34), .01, 1600)
o['rambut'], nada_rambut = helaian('rambut', HELAI)
KOTAK_KAUS = ((-.3, -.15, .43), (.3, .15, .83), .005)
o['kaus'], bagian_kaus = satukan('kaus', mesh('badan', kaus_badan, *KOTAK_KAUS, 4900), mesh('lengan', kaus_lengan, *KOTAK_KAUS, 2600))
o['celana'] = mesh('celana', celana, (-.23, -.14, .21), (.23, .14, .53), .005, 5500)
*JARI_, tulang_jari = jari_tangan(12, 6)
o['kulit'], bagian_kulit = satukan('kulit', mesh('kulit', kulit, (-.32, -.17, 0.0), (.32, .1, .76), .0036, 9800), tuple(JARI_))
_sandal = sandal_rinci()
o['sandal'], _ = satukan('sandal', *[(q[0], q[1], q[4]) for q in _sandal])
krem_sandal = np.concatenate([q[3][:, 1] for q in _sandal])
_hias = tali_tas() + hiasan_tas()
o['tas'], bagian_tas = satukan('tas', mesh('tas', tas, (-.2, -.15, .4), (.2, .27, .84), .004, 5600), *[(q[0], q[1], q[4]) for q in _hias])
netral_tas = np.concatenate([np.zeros((bagian_tas == 0).sum())] + [q[3][:, 1] for q in _hias])

uv_datar(o['kepala'], (-.22, .22, .81, 1.25), 'pojok')
uv_datar(o['kaus'], (-.26, .26, .45, .82), 'atlas')


def jahitan(p):
    """Jarak ke sambungan lengan raglan: positif = lengan. Dihitung di 3D supaya ketiak tetap rapi."""
    q = np.abs(p[:, 0])
    z = p[:, 2]
    garis = q - np.interp(z, [.60, .65, .70, .75, .80], [.143, .123, .103, .081, .054])
    lipatan = badan_kaus(p) - lengan_kaus(p) + 0.012  # sedikit di badan, supaya bagian dalam lengan ikut merah
    # di bawah ketiak jahitan mengikuti lipatan, di atasnya garis miring ke leher
    k = smoothstep(.63, .685, z)
    return lipatan * (1 - k) + garis * k


def jahitan_badan(p):
    """Kain badan di bawah ketiak tetap putih sampai ke lipatannya, jadi tidak ada lidah merah saat tangan diangkat."""
    k = smoothstep(.655, .70, p[:, 2])
    return jahitan(p) * k + np.minimum(jahitan(p), -.006) * (1 - k)


uv_nilai(o['kaus'], lambda p: np.where(bagian_kaus == 1, np.maximum(jahitan(p), 0.004), jahitan_badan(p)), lambda p: (cermin(p) - V(*BAHU)) @ ARAH)
uv_datar(o['celana'], (-.26, .26, .22, .52), 'atlas')

semua = [v for k, v in o.items() if k != 'tas']
KULIT_GELAP = (0.62, 0.36, 0.28)
teduh(o['kepala'], semua, gelap=KULIT_GELAP, jarak=0.12, rata=14)
teduh(o['kulit'], semua, gelap=KULIT_GELAP, jarak=0.09)
teduh(o['batok'], [o['rambut']], jarak=0.05, gelap=(0.4, 0.36, 0.38), rata=2)
teduh(o['rambut'], [o['rambut'], o['kepala']], jarak=0.05, gelap=(0.42, 0.37, 0.38), warna=lambda p: nada_rambut, rata=5)
teduh(o['kaus'], semua, lantai=tersembunyi(titik(o['kaus']), bagian_kaus, badan_bahu, lengan_bulat))
teduh(o['celana'], semua)
def netral(o, n):
    """Alfa warna titik: 1 = ikut warna pilihan pemain, 0 = krem (dibaca kid.ts)."""
    a = o.data.color_attributes['Color']
    c = np.empty(len(a.data) * 4, np.float32)
    a.data.foreach_get('color', c)
    c[3::4] = 1 - n
    a.data.foreach_set('color', c)


teduh(o['sandal'], [o['sandal']], jarak=.04, rata=1)  # tanpa kakinya: sandal ini juga terlihat saat terlepas
netral(o['sandal'], krem_sandal)
teduh(o['tas'], semua + [o['tas']], jarak=0.1)
netral(o['tas'], netral_tas)

# ---------- kerangka ----------
rangka = kerangka('rangka', SENDI)
bobot(o['kepala'], rangka, bobot_kepala(titik(o['kepala'])))
for k in ('rambut', 'batok'):
    bobot(o[k], rangka, {'leher': 1.0})
bobot(o['kaus'], rangka, bobot_kain(titik(o['kaus']), bagian_kaus))
bobot(o['celana'], rangka, bobot_celana(titik(o['celana'])))
bobot(o['kulit'], rangka, bobot_jari(bobot_kulit(titik(o['kulit'])), bagian_kulit, tulang_jari))
bobot(o['sandal'], rangka, {'kaki' + s: k for s, k in sisi(titik(o['sandal'])).items()})
bobot(o['tas'], rangka, bobot_tas(titik(o['tas'])))

for k, v in o.items():
    v.data.materials.append(bpy.data.materials.new(k))
bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format='GLB', export_animations=False, export_yup=True,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_skins=True)
from hemat import urut_tulang  # noqa: E402
urut_tulang(sys.argv[-1])
