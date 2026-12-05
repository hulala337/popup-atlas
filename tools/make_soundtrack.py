"""Synthesize a warm 30.0s studio stereo pentatonic acoustic soundtrack (guzheng/harp + chime + soft breeze) for the Pop-up Atlas 30s trailer."""
import math
import struct
import wave

SR = 44100
DUR = 30.0
N = int(SR * DUR)

# D Major Pentatonic frequencies (warm, sunlit, pastoral & poetic)
NOTES = {
    'D3': 146.83, 'E3': 164.81, 'F#3': 185.00, 'A3': 220.00, 'B3': 246.94,
    'D4': 293.66, 'E4': 329.63, 'F#4': 369.99, 'A4': 440.00, 'B4': 493.88,
    'D5': 587.33, 'E5': 659.25, 'F#5': 739.99, 'A5': 880.00, 'B5': 987.77, 'D6': 1174.66
}

left = [0.0] * N
right = [0.0] * N

def add_pluck(t0, freq, amp=0.18, decay=2.4, pan=0.0, bright=1.0):
    i0 = int(t0 * SR)
    length = min(N - i0, int(SR * min(4.2, decay * 2.2)))
    if length <= 0 or i0 < 0:
        return
    gL = math.sqrt(0.5 * (1.0 - pan)) * amp
    gR = math.sqrt(0.5 * (1.0 + pan)) * amp
    w1 = 2.0 * math.pi * freq / SR
    for k in range(length):
        t = k / SR
        att = 1.0 - math.exp(-t * 160.0)
        env = att * math.exp(-t / decay)
        env2 = att * math.exp(-t / (decay * 0.42))
        env3 = att * math.exp(-t / (decay * 0.18))
        # Warm plucked string + harmonic shimmer
        val = (
            math.sin(w1 * k) * env
            + 0.34 * bright * math.sin(2.0 * w1 * k) * env2
            + 0.13 * bright * math.sin(3.0 * w1 * k) * env3
            + 0.04 * bright * math.sin(5.0 * w1 * k) * env3
        )
        idx = i0 + k
        left[idx] += val * gL
        right[idx] += val * gR

def add_pad(t0, t1, freqs, amp=0.048):
    i0 = max(0, int(t0 * SR))
    i1 = min(N, int(t1 * SR))
    dur = max(0.01, (i1 - i0) / SR)
    for fi, f in enumerate(freqs):
        w = 2.0 * math.pi * f / SR
        pan = -0.35 + (fi / max(1, len(freqs) - 1)) * 0.70
        gL = math.sqrt(0.5 * (1.0 - pan)) * amp
        gR = math.sqrt(0.5 * (1.0 + pan)) * amp
        for idx in range(i0, i1):
            lt = (idx - i0) / SR
            u = lt / dur
            env = math.sin(min(1.0, u / 0.22) * math.pi * 0.5) * math.sin(min(1.0, (1.0 - u) / 0.25) * math.pi * 0.5)
            vib = 1.0 + 0.002 * math.sin(2.0 * math.pi * 4.5 * lt + fi)
            s = (math.sin(w * (idx - i0) * vib) + 0.18 * math.sin(2.0 * w * (idx - i0))) * env
            left[idx] += s * gL
            right[idx] += s * gR

# 6 chord sections matching our 6 trailer scenes (0..5, 5..10, 10..15, 15..21, 21..26.2, 26.2..30)
add_pad(0.0, 5.4, [NOTES['D3'], NOTES['A3'], NOTES['F#4']], 0.050)
add_pad(4.8, 10.4, [NOTES['E3'], NOTES['B3'], NOTES['F#4']], 0.048)
add_pad(9.8, 15.4, [NOTES['D3'], NOTES['A3'], NOTES['E4'], NOTES['A4']], 0.052)
add_pad(14.8, 21.4, [NOTES['B3']*0.5, NOTES['F#3'], NOTES['D4'], NOTES['A4']], 0.056)  # Lantern night warmth
add_pad(20.8, 26.6, [NOTES['D3'], NOTES['A3'], NOTES['E4'], NOTES['B4']], 0.054)       # Alpine crystalline
add_pad(25.8, 30.0, [NOTES['D3'], NOTES['A3'], NOTES['D4'], NOTES['F#4'], NOTES['A4']], 0.060)

# Gentle flowing arpeggio pulse (120 BPM eighth/quarter rhythm)
arp_chords = [
    (0.2, 4.8, ['D4', 'F#4', 'A4', 'D5', 'A4', 'F#4']),
    (5.0, 9.8, ['E4', 'A4', 'B4', 'E5', 'B4', 'A4']),
    (10.0, 14.8, ['F#4', 'A4', 'D5', 'E5', 'F#5', 'D5']),
    (15.0, 20.8, ['D4', 'F#4', 'B4', 'D5', 'A5', 'F#5']),
    (21.0, 26.0, ['E4', 'A4', 'D5', 'E5', 'A5', 'F#5']),
    (26.2, 28.8, ['D4', 'A4', 'D5', 'F#5', 'A5', 'D6']),
]
for t_start, t_end, seq in arp_chords:
    t = t_start
    step = 0
    while t < t_end:
        n = seq[step % len(seq)]
        pan = -0.45 + ((step % 5) / 4.0) * 0.90
        add_pluck(t, NOTES[n], amp=0.11, decay=1.45, pan=pan, bright=0.95)
        t += 0.375
        step += 1

# Expressive pentatonic lead melody (guzheng/celesta) across all 6 chapters
melody = [
    # Scene 1: Opening sunlit valley
    (0.60, 'A4', 0.17, 2.0), (1.35, 'B4', 0.16, 1.8), (2.10, 'D5', 0.20, 2.6),
    (3.20, 'F#5', 0.19, 2.2), (3.95, 'E5', 0.17, 2.0),
    # Scene 2: River boat slalom
    (5.30, 'D5', 0.18, 1.8), (6.05, 'E5', 0.18, 1.7), (6.80, 'F#5', 0.20, 2.2),
    (7.90, 'A5', 0.21, 2.4), (8.85, 'F#5', 0.17, 2.0),
    # Scene 3: Windmill glider soar
    (10.30, 'E5', 0.18, 1.9), (11.05, 'F#5', 0.19, 1.9), (11.80, 'A5', 0.22, 2.6),
    (12.90, 'B5', 0.21, 2.4), (13.80, 'A5', 0.18, 2.2),
    # Scene 4: Canyon & Sky-Lantern Night Festival (expressive shimmer)
    (15.30, 'F#5', 0.20, 2.2), (16.10, 'E5', 0.18, 1.9), (16.90, 'D5', 0.20, 2.4),
    (17.70, 'A5', 0.23, 2.8), (18.60, 'F#5', 0.20, 2.3), (19.50, 'E5', 0.19, 2.4),
    # Scene 5: Glacier ice skate dash
    (21.25, 'D5', 0.19, 1.8), (21.95, 'F#5', 0.20, 1.8), (22.65, 'A5', 0.22, 2.2),
    (23.45, 'B5', 0.22, 2.2), (24.25, 'D6', 0.24, 2.8), (25.25, 'A5', 0.19, 2.2),
    # Scene 6: Grand Finale resolved chord chime
    (26.50, 'F#5', 0.22, 3.2), (27.30, 'D6', 0.24, 3.4), (27.45, 'A5', 0.18, 3.3), (27.60, 'F#5', 0.16, 3.2),
]
for t0, note, amp, dec in melody:
    add_pluck(t0, NOTES[note], amp=amp, decay=dec, pan=math.sin(t0) * 0.22, bright=1.25)

# Master soft limiting + smooth fade-in / fade-out
out_path = r'C:\Users\diaos\.gemini\antigravity\scratch\popup-atlas\tools\trailer_ost.wav'
frames = bytearray()
for i in range(N):
    t = i / SR
    fade = 1.0
    if t < 0.6:
        fade = t / 0.6
    elif t > DUR - 1.6:
        fade = max(0.0, (DUR - t) / 1.6)
    l = math.tanh(left[i] * 1.15) * 0.88 * fade
    r = math.tanh(right[i] * 1.15) * 0.88 * fade
    frames.extend(struct.pack('<hh', int(l * 32767), int(r * 32767)))

with wave.open(out_path, 'wb') as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(frames)

print(f'Synthesized {out_path} ({len(frames):,} PCM bytes, {DUR}s stereo 44.1kHz)')
