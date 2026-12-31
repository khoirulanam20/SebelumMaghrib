"""Perkecil GLB tanpa kehilangan yang terlihat: normal, UV, warna, dan bobot disimpan dalam bilangan bulat (KHR_mesh_quantization)."""
import json
import struct
import numpy as np

JENIS = {5126: np.float32, 5123: np.uint16, 5121: np.uint8, 5125: np.uint32}
JUMLAH = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)


TULANG_BARU = ('bahu', 'jempol', 'telunjuk', 'jari')


def urut_tulang(berkas):
    """Blender mengurutkan tulang menurut abjad. Di sini yang baru dipindah ke belakang, supaya nomor 13 tulang lama tidak berubah."""
    raw = bytearray(open(berkas, 'rb').read())
    n = struct.unpack('<I', raw[12:16])[0]
    j = json.loads(raw[20:20 + n])

    def larik(i):
        a = j['accessors'][i]
        v = j['bufferViews'][a['bufferView']]
        assert 'byteStride' not in v
        m = JUMLAH[a['type']]
        return np.frombuffer(raw, JENIS[a['componentType']], a['count'] * m, 28 + n + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, m)

    pindah = {}
    for k, s in enumerate(j['skins']):
        urut = sorted(range(len(s['joints'])), key=lambda i: j['nodes'][s['joints'][i]]['name'].startswith(TULANG_BARU))
        s['joints'] = [s['joints'][i] for i in urut]
        d = larik(s['inverseBindMatrices'])
        d[:] = d[urut].copy()
        pindah[k] = np.argsort(urut)
    sudah = set()
    for o in j['nodes']:
        if 'skin' in o:
            for p in j['meshes'][o['mesh']]['primitives']:
                i = p['attributes']['JOINTS_0']
                assert i not in sudah
                sudah.add(i)
                d = larik(i)
                d[:] = pindah[o['skin']][d]
    t = json.dumps(j, separators=(',', ':')).encode()
    raw[20:20 + n] = t + b' ' * (n - len(t))
    open(berkas, 'wb').write(raw)


def hemat(berkas):
    raw = open(berkas, 'rb').read()
    n = struct.unpack('<I', raw[12:16])[0]
    j = json.loads(raw[20:20 + n])
    isi = raw[28 + n:]
    keluar, tampilan = bytearray(), []

    def baca(a):
        v = j['bufferViews'][a['bufferView']]
        m = JUMLAH[a['type']]
        return np.frombuffer(isi, JENIS[a['componentType']], a['count'] * m, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, m)

    def simpan(a, d, target=None):
        while len(keluar) % 4:
            keluar.append(0)
        b = d.tobytes()
        v = dict(buffer=0, byteOffset=len(keluar), byteLength=len(b))
        if target:
            v['target'] = target
        if target == 34962 and d.itemsize * d.shape[1] % 4:
            raise ValueError('lebar titik harus kelipatan 4')
        tampilan.append(v)
        keluar.extend(b)
        a['bufferView'] = len(tampilan) - 1
        a.pop('byteOffset', None)

    dipakai = {}
    for m in j['meshes']:
        for p in m['primitives']:
            dipakai[p['indices']] = 'indeks'
            for k, i in p['attributes'].items():
                dipakai[i] = k
    for i, a in enumerate(j['accessors']):
        d, k = baca(a), dipakai.get(i)
        if k == 'NORMAL':
            q = np.zeros((len(d), 4), np.int8)
            q[:, :3] = np.round(d * 127)
            v = q
            a.update(componentType=5120, normalized=True)
            simpan(a, v, 34962)
            tampilan[-1]['byteStride'] = 4
        elif k == 'TEXCOORD_0' and d.max() <= 1.6 and d.min() >= -0.3:
            # dipadatkan: 0..65535 mewakili -0,5..2 (dibaca lagi di villager.ts)
            simpan(a, np.round((np.clip(d, -.5, 2) + .5) / 2.5 * 65535).astype(np.uint16), 34962)
            a.update(componentType=5123, normalized=True)
        elif k == 'COLOR_0':
            simpan(a, np.round(d / 65535 * 255).astype(np.uint8), 34962)
            a.update(componentType=5121, normalized=True)
        elif k == 'WEIGHTS_0':
            q = np.round(d * 255).astype(int)
            q[np.arange(len(q)), q.argmax(1)] += 255 - q.sum(1)
            simpan(a, q.astype(np.uint8), 34962)
            a.update(componentType=5121, normalized=True)
        else:
            simpan(a, d, None if k is None else 34963 if k == 'indeks' else 34962)
        for x in ('min', 'max'):
            if k not in ('POSITION',):
                a.pop(x, None)
    j['bufferViews'], j['buffers'] = tampilan, [dict(byteLength=len(keluar))]
    for x in ('extensionsUsed', 'extensionsRequired'):
        j[x] = sorted({*j.get(x, []), 'KHR_mesh_quantization'})
    while len(keluar) % 4:
        keluar.append(0)
    t = json.dumps(j, separators=(',', ':')).encode()
    t += b' ' * (-len(t) % 4)
    j_ = struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(keluar)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(keluar), 0x004E4942)
    open(berkas, 'wb').write(j_ + keluar)
    print(f'BENTUK GLB: {len(raw) // 1024} KB menjadi {(len(j_) + len(keluar)) // 1024} KB')
