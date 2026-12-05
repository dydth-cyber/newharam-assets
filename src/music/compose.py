# 뉴하람 시 OST — 작곡: 이 게임을 위해 새로 씀
import sys
sys.path.insert(0, '/home/claude/music')
from synth import *

def chord(root, kind='m'):
    r = n(root); return [r, r + (3 if kind == 'm' else 4), r + 7]

# ================= 1. 테마곡 「불빛의 약속」 (타이틀·결산·엔딩) =================
def theme():
    T = Track(bpm=76, bars=32)
    prog_A = [('D3', 'm'), ('Bb2', 'M'), ('F3', 'M'), ('C3', 'M'), ('D3', 'm'), ('Bb2', 'M'), ('G2', 'm'), ('A2', 'M')]
    prog_B = [('Bb2', 'M'), ('F3', 'M'), ('C3', 'M'), ('D3', 'm'), ('Bb2', 'M'), ('F3', 'M'), ('G2', 'm'), ('D3', 'm')]
    mel_A = [('D5', 0, 1), ('E5', 1, 1), ('F5', 2, 2), ('D5', 4, 3), ('C5', 7, 1), ('A4', 8, 2), ('C5', 10, 1), ('F5', 11, 1), ('E5', 12, 4),
             ('D5', 16, 1), ('E5', 17, 1), ('F5', 18, 1), ('A5', 19, 1), ('G5', 20, 2), ('F5', 22, 1), ('D5', 23, 1), ('E5', 24, 2), ('D5', 26, 1), ('Bb4', 27, 1), ('A4', 28, 4)]
    mel_B = [('F5', 0, 1.5), ('G5', 1.5, 0.5), ('A5', 2, 2), ('C6', 4, 2), ('A5', 6, 1), ('F5', 7, 1), ('G5', 8, 3), ('E5', 11, 1), ('F5', 12, 2), ('D5', 14, 2),
             ('D5', 16, 1), ('Bb4', 17, 1), ('D5', 18, 1), ('F5', 19, 1), ('A5', 20, 3), ('G5', 23, 1), ('F5', 24, 1), ('E5', 25, 1), ('D5', 26, 1), ('C#5', 27, 1), ('D5', 28, 4)]
    for sec in range(4):  # A B A' B'
        base = sec * 32; prog = prog_A if sec % 2 == 0 else prog_B; mel = mel_A if sec % 2 == 0 else mel_B; full = sec >= 2
        for b, (r, k) in enumerate(prog):
            if sec % 2 == 1 and b == 6:  # Gm → A
                pass
            c = chord(r, k); t0 = base + b * 4
            # 왼손 펼침화음 (8분음표)
            pat = [c[0], c[2], c[0] + 12, c[1] + 12, c[2] + 12, c[1] + 12, c[0] + 12, c[2]]
            for i, m in enumerate(pat): T.add('piano', piano(m, 0.45, 0.42 + (0.08 if i == 0 else 0)), t0 + i * 0.5, pan=-0.15)
            T.add('pad', pad([c[0] + 12, c[1] + 12, c[2] + 12], T.sec(4), 0.55 if full else 0.35, cutoff=1500 if full else 1100), t0, pan=0.1)
            if full: T.add('bass', bass(c[0] - 12, T.sec(3.6), 0.55), t0)
        for (s, t, d) in mel:
            T.add('piano', piano(n(s), T.sec(d) * 0.95, 0.72 if not full else 0.8), base + t, pan=0.12)
            if full and sec == 3: T.add('bell', bell(n(s) + 12, 2.5, 0.35), base + t, pan=0.3)
    mix(T, {'piano': (0.9, 0.35), 'pad': (0.8, 0.5), 'bass': (0.9, 0.05), 'bell': (0.7, 0.6)}, 'theme', rt=3.0)

# ================= 2. 낮 탐색 「순환하는 도시」 =================
def day():
    T = Track(bpm=104, bars=32)
    prog = [('C3', 'M'), ('G2', 'M'), ('A2', 'm'), ('F2', 'M'), ('C3', 'M'), ('G2', 'M'), ('F2', 'M'), ('G2', 'M')]
    motif = [(0, 0), (2, 0.5), (4, 1), (7, 1.5), (4, 2.5), (2, 3)]  # (반음 위, 박)
    mel = [('E5', 0, 1), ('G5', 1, 0.5), ('A5', 1.5, 1.5), ('G5', 3, 1), ('E5', 4, 1.5), ('D5', 5.5, 0.5), ('C5', 6, 2), ('D5', 8, 1), ('E5', 9, 1), ('G5', 10, 2), ('F5', 12, 1), ('E5', 13, 1), ('D5', 14, 2),
           ('E5', 16, 1), ('G5', 17, 0.5), ('A5', 17.5, 1.5), ('C6', 19, 1), ('B5', 20, 1.5), ('A5', 21.5, 0.5), ('G5', 22, 2), ('F5', 24, 1), ('E5', 25, 1), ('D5', 26, 1), ('B4', 27, 1), ('C5', 28, 4)]
    for bar in range(32):
        r, k = prog[bar % 8]; c = chord(r, k); t0 = bar * 4; sec = bar // 8
        for (st, bt) in motif: T.add('mar', marimba(c[0] + 24 + st if st < 7 else c[2] + 24, 0.5), t0 + bt, pan=-0.3)
        for bt in (0, 1.5, 2, 3.5): T.add('mar', marimba(c[[0, 2, 1, 2][[0, 1.5, 2, 3.5].index(bt)]] + 12, 0.32), t0 + bt, pan=0.35)
        T.add('bass', bass(c[0] - 12, T.sec(1.6), 0.55, 500), t0); T.add('bass', bass(c[0] - 12, T.sec(0.9), 0.45, 500), t0 + 2.5)
        if sec >= 1:
            T.add('drum', kick(0.5), t0); T.add('drum', kick(0.4), t0 + 2.5)
            for i in range(8): T.add('drum', shaker(0.1 if i % 2 else 0.06), t0 + i * 0.5, pan=0.4)
            T.add('drum', snare(0.12), t0 + 1); T.add('drum', snare(0.12), t0 + 3)
        if sec in (1, 3) or (sec == 2 and bar % 2 == 0):
            T.add('pad', pad([c[0] + 12, c[1] + 12, c[2] + 12], T.sec(4), 0.3, 1400, 0.6, 1.2), t0)
    for sec in (1, 3):
        for (s, t, d) in mel: T.add('lead', pluck(n(s), 0.5), sec * 32 + t, pan=0.1)
    mix(T, {'mar': (0.9, 0.25), 'bass': (0.9, 0.05), 'drum': (0.8, 0.1), 'pad': (0.7, 0.4), 'lead': (0.85, 0.35)}, 'day', rt=1.8)

# ================= 3. 긴장 「들켜버린 마음」 =================
def tension():
    T = Track(bpm=84, bars=24)
    prog = [('E2', [0, 7, 14, 15]), ('C2', [0, 7, 16, 19]), ('A1', [0, 7, 15, 22]), ('B1', [0, 7, 16, 18])]
    for bar in range(24):
        r, iv = prog[(bar // 2) % 4]; root = n(r); t0 = bar * 4; sec = bar // 8
        for i in range(8): T.add('bass', bass(root + 12, T.sec(0.35), 0.5 if i % 2 == 0 else 0.35, 380), t0 + i * 0.5)
        if bar % 2 == 0: T.add('pad', pad([root + 12 + x for x in iv], T.sec(8), 0.45, 900, 2.0, 2.5), t0)
        for i in range(16): T.add('tick', tick_(0.2 if i % 4 == 0 else 0.08), t0 + i * 0.25, pan=0.5 if i % 2 else -0.5)
        if sec >= 1 and bar % 2 == 0: T.add('pno', piano(root + 24, 1.5, 0.5), t0); T.add('pno', piano(root + 31, 1.0, 0.35), t0 + 2.5)
        if sec == 2:
            T.add('drum', kick(0.45), t0); T.add('drum', kick(0.3), t0 + 1.75)
            if bar % 2: T.add('bell', bell(root + 36 + iv[3], 3, 0.25), t0 + 3)
    mix(T, {'bass': (0.9, 0.1), 'pad': (0.8, 0.6), 'tick': (0.6, 0.2), 'pno': (0.8, 0.6), 'drum': (0.8, 0.15), 'bell': (0.6, 0.8)}, 'tension', rt=3.2)

# ================= 4. 밤·기억 「기억의 조각」 =================
def memory():
    T = Track(bpm=60, bars=20)
    prog = [('B2', 'm'), ('G2', 'M'), ('D3', 'M'), ('A2', 'M')]
    mel = [('F#5', 0, 2), ('E5', 2, 1), ('D5', 3, 1), ('E5', 4, 3), (None, 7, 1), ('D5', 8, 1), ('C#5', 9, 1), ('D5', 10, 1), ('A4', 11, 1), ('B4', 12, 4)]
    for bar in range(20):
        r, k = prog[bar % 4]; c = chord(r, k); t0 = bar * 4
        T.add('pad', pad([c[0] + 12, c[1] + 12, c[2] + 12, c[0] + 24], T.sec(4.5), 0.45, 1000, 2.0, 3.0), t0)
        for i, m in enumerate([c[0], c[2], c[1] + 12, c[2] + 12]): T.add('pno', piano(m, 0.9, 0.3), t0 + i * 1.0 + (0.5 if i == 3 else 0), pan=-0.2)
    for start in (4, 12):
        for (s, t, d) in mel:
            if s: T.add('pno', piano(n(s), T.sec(d), 0.55), start * 4 + t, pan=0.15); T.add('bell', bell(n(s) + 12, 3, 0.18), start * 4 + t, pan=0.4)
    mix(T, {'pad': (0.8, 0.7), 'pno': (0.8, 0.7), 'bell': (0.5, 0.9)}, 'memory', rt=4.5)

# ================= 5. 미니게임 「작업 라인」 =================
def game():
    T = Track(bpm=124, bars=32)
    prog = [('A2', 'm'), ('F2', 'M'), ('C3', 'M'), ('G2', 'M')]
    for bar in range(32):
        r, k = prog[bar % 4]; c = chord(r, k); t0 = bar * 4; sec = bar // 8
        arp = [c[0] + 24, c[1] + 24, c[2] + 24, c[1] + 24 + 12 if sec >= 2 else c[0] + 36]
        for i in range(16): T.add('arp', synth_arp(arp[i % 4], T.sec(0.22), 0.55, 1800 + sec * 500), t0 + i * 0.25, pan=0.3 if i % 2 else -0.3)
        for i in range(8): T.add('bass', bass(c[0] - 12 + (12 if i % 2 else 0), T.sec(0.4), 0.55, 700), t0 + i * 0.5)
        T.add('drum', kick(0.75), t0); T.add('drum', kick(0.75), t0 + 1); T.add('drum', kick(0.75), t0 + 2); T.add('drum', kick(0.75), t0 + 3)
        if sec >= 1:
            T.add('drum', snare(0.3), t0 + 1); T.add('drum', snare(0.3), t0 + 3)
            for i in range(8): T.add('drum', hat(0.18 if i % 2 else 0.12, open_=(i % 2 == 1)), t0 + i * 0.5 + 0.0, pan=0.25)
        if sec in (2, 3): T.add('pad', pad([c[0] + 12, c[1] + 12, c[2] + 12], T.sec(4), 0.35, 2000, 0.3, 0.8), t0)
        if sec == 3 and bar % 2 == 0:
            for j, m in enumerate([c[2] + 24, c[1] + 24, c[0] + 24, c[1] + 24]): T.add('lead', pluck(m, 0.45), t0 + j * 1.0)
    mix(T, {'arp': (0.8, 0.2), 'bass': (0.9, 0.05), 'drum': (0.85, 0.08), 'pad': (0.6, 0.4), 'lead': (0.8, 0.3)}, 'game', rt=1.6)

if __name__ == '__main__':
    which = sys.argv[1:] or ['theme', 'day', 'tension', 'memory', 'game']
    for w in which: globals()[w]()
