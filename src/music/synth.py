# 뉴하람 시 배경 음악 — 직접 작곡·합성 (외부 음원 없음)
import numpy as np, subprocess, sys
from scipy.signal import butter, sosfilt, fftconvolve

SR = 32000
rng = np.random.default_rng(7)
mtof = lambda m: 440.0 * 2 ** ((m - 69) / 12)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def n(s):  # 'D5', 'Bb4', 'C#5' → midi
    p = NOTE[s[0]]; i = 1
    while i < len(s) and s[i] in '#b': p += 1 if s[i] == '#' else -1; i += 1
    return p + 12 * (int(s[i:]) + 1)

class Track:
    def __init__(self, bpm, bars, beats=4):
        self.bpm, self.bars, self.beats = bpm, bars, beats
        self.spb = 60 / bpm; self.L = int(bars * beats * self.spb * SR); self.tail = int(5 * SR)
        self.buses = {}
    def bus(self, name):
        if name not in self.buses: self.buses[name] = np.zeros((2, self.L + self.tail))
        return self.buses[name]
    def add(self, name, sig, t_beats, pan=0.0, gain=1.0):
        b = self.bus(name); i = int(t_beats * self.spb * SR); j = min(b.shape[1], i + len(sig))
        if i >= b.shape[1]: return
        l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
        b[0, i:j] += sig[:j - i] * l * gain * 1.414; b[1, i:j] += sig[:j - i] * r * gain * 1.414
    def sec(self, beats): return beats * self.spb

def env_adsr(N, a, d, s, r_start, r):
    t = np.arange(N) / SR; e = np.ones(N)
    e = np.where(t < a, t / max(a, 1e-4), e)
    dd = (t >= a) & (t < a + d); e[dd] = 1 - (1 - s) * (t[dd] - a) / d
    e[(t >= a + d)] = s
    rr = t >= r_start; e[rr] = e[rr] * np.exp(-(t[rr] - r_start) / max(r / 4, 1e-3))
    return e

def lowpass(x, fc, order=2): return sosfilt(butter(order, fc, 'low', fs=SR, output='sos'), x)
def highpass(x, fc, order=2): return sosfilt(butter(order, fc, 'high', fs=SR, output='sos'), x)
def bandpass(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)

# ---------- 악기 ----------
def piano(m, dur, vel=0.7):
    f = mtof(m); T = dur + 2.5; N = int(T * SR); t = np.arange(N) / SR
    B = 0.00025 * (f / 261) ** 0.5; out = np.zeros(N); bright = 0.5 + vel * 0.6
    for k in range(1, 13):
        fk = k * f * np.sqrt(1 + B * k * k)
        if fk > SR / 2.2: break
        amp = (1 / k ** (1.35 - 0.35 * bright)) * (0.6 if k == 2 else 1)
        tau = (3.2 if f < 300 else 2.0) / (1 + 0.45 * (k - 1)) * (261 / f) ** 0.35
        det = 1 + 0.00035 * (k % 3 - 1)
        out += amp * (np.sin(2 * np.pi * fk * t) + 0.6 * np.sin(2 * np.pi * fk * det * t + 0.3)) * np.exp(-t / tau)
    ham = bandpass(rng.standard_normal(int(0.02 * SR)), 800, 5000) * np.exp(-np.arange(int(0.02 * SR)) / (0.004 * SR)) * 0.25
    out[:len(ham)] += ham
    rel = t > dur; out[rel] *= np.exp(-(t[rel] - dur) / 0.18)
    out *= np.minimum(1, t / 0.003)
    return out * vel * 0.16

def pad(ms, dur, vel=0.5, cutoff=1800, att=1.2, rel=2.0):
    T = dur + rel; N = int(T * SR); t = np.arange(N) / SR; out = np.zeros(N)
    for m in ms:
        f0 = mtof(m)
        for dt in (-0.006, 0.0, 0.007):
            f = f0 * (1 + dt); ph = rng.random() * 6.28
            K = int(min(24, 5000 / f))
            for k in range(1, K + 1): out += np.sin(2 * np.pi * f * k * t + ph * k) / k
    out = lowpass(out, cutoff)
    e = env_adsr(N, att, 0.5, 0.85, dur, rel) * (1 + 0.06 * np.sin(2 * np.pi * 0.25 * t))
    return out * e * vel * 0.03 / max(1, len(ms) ** 0.5)

def marimba(m, vel=0.6):
    f = mtof(m); N = int(1.6 * SR); t = np.arange(N) / SR
    out = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.45) + 0.35 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t / 0.08) + 0.12 * np.sin(2 * np.pi * 9.2 * f * t) * np.exp(-t / 0.03)
    return out * np.minimum(1, t / 0.002) * vel * 0.22

def pluck(m, vel=0.6, decay=0.996):  # 카르플루스-스트롱
    f = mtof(m); N = int(1.8 * SR); P = int(SR / f)
    buf = rng.uniform(-1, 1, P); out = np.zeros(N)
    for i in range(N):
        out[i] = buf[i % P]; buf[i % P] = decay * 0.5 * (buf[i % P] + buf[(i + 1) % P])
    return lowpass(out, 4500) * vel * 0.3

def bell(m, dur=2.5, vel=0.5):
    f = mtof(m); N = int(dur * SR); t = np.arange(N) / SR
    idx = 2.2 * np.exp(-t / 0.6)
    out = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * 3.5 * t)) * np.exp(-t / 1.1)
    return out * np.minimum(1, t / 0.002) * vel * 0.12

def bass(m, dur, vel=0.6, cutoff=600):
    f = mtof(m); N = int((dur + 0.4) * SR); t = np.arange(N) / SR
    out = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * 2 * f * t) + 0.2 * np.sign(np.sin(2 * np.pi * f * t)) * 0.5
    out = lowpass(out, cutoff); e = env_adsr(N, 0.008, 0.2, 0.7, dur, 0.15)
    return out * e * vel * 0.22

def synth_arp(m, dur, vel=0.5, cutoff=2600):
    f = mtof(m); N = int((dur + 0.3) * SR); t = np.arange(N) / SR
    sq = np.sign(np.sin(2 * np.pi * f * t)) + 0.5 * np.sign(np.sin(2 * np.pi * f * 1.005 * t))
    out = lowpass(sq, cutoff); e = env_adsr(N, 0.004, 0.12, 0.35, dur, 0.12)
    return out * e * vel * 0.07

def kick(vel=0.8):
    N = int(0.4 * SR); t = np.arange(N) / SR; f = 45 + 80 * np.exp(-t / 0.03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16) * vel * 0.55
def snare(vel=0.6):
    N = int(0.3 * SR); t = np.arange(N) / SR
    return (bandpass(rng.standard_normal(N), 1500, 7000) * np.exp(-t / 0.07) * 0.8 + np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.05) * 0.5) * vel * 0.35
def hat(vel=0.4, open_=False):
    N = int((0.25 if open_ else 0.06) * SR); t = np.arange(N) / SR
    return highpass(rng.standard_normal(N), 7000) * np.exp(-t / (0.08 if open_ else 0.015)) * vel * 0.25
def shaker(vel=0.3):
    N = int(0.09 * SR); t = np.arange(N) / SR
    return bandpass(rng.standard_normal(N), 4000, 11000) * np.sin(np.pi * t / t[-1]) * vel * 0.18
def tick_(vel=0.3):
    N = int(0.03 * SR); t = np.arange(N) / SR
    return bandpass(rng.standard_normal(N), 2500, 6000) * np.exp(-t / 0.005) * vel * 0.4

# ---------- 공간 ----------
def reverb_ir(rt=2.6, pre=0.02):
    N = int(rt * SR); t = np.arange(N) / SR
    ir = np.zeros((2, N + int(pre * SR)))
    for c in range(2):
        nz = rng.standard_normal(N) * np.exp(-6.9 * t / rt)
        nz = lowpass(nz, 6000 - 3000 * c * 0)  # 밝기
        ir[c, int(pre * SR):] = nz
    ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
    return ir

def mix(track, sends, out_name, rt=2.6, master=0.9):
    total = np.zeros((2, track.L + track.tail)); wet_in = np.zeros_like(total)
    for name, b in track.buses.items():
        g_dry, g_wet = sends.get(name, (1.0, 0.2)); total += b * g_dry; wet_in += b * g_wet
    ir = reverb_ir(rt)
    for c in range(2): total[c] += fftconvolve(wet_in[c], ir[c])[:total.shape[1]] * 0.9
    # 이어 붙이기 (반복 재생이 매끄럽게)
    L = track.L; total[:, :track.tail] += total[:, L:L + track.tail]; total = total[:, :L]
    total = highpass(total, 30)
    peak = np.abs(total).max(); total = total / peak * 0.95
    total = np.tanh(total * 1.4) / np.tanh(1.4) * master
    pcm = (total.T * 32767).astype(np.int16)
    raw = f'/tmp/{out_name}.raw'; pcm.tofile(raw)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', raw, '-c:a', 'libvorbis', '-q:a', '3', f'/home/claude/newharam-assets/audio/music/{out_name}.ogg'], check=True)
    print(out_name, round(L / SR, 1), 's')
