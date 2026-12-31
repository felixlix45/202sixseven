/**
 * 7-Song Pure Web Audio 8-Bit Chiptune Sequencer & Playlist Engine.
 * Zero external audio assets; routes into RetroAudio's dedicated BGM gain bus.
 * Features lookahead scheduling, clean note-stop on switch/pause, tab catch-up guard,
 * and automatic playlist cycling.
 */

const NOTE_BASE = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

function noteToMidi(note) {
  if (note === null || note === undefined || note === '-' || note === 'R') return null;
  if (typeof note === 'number') return Number.isFinite(note) ? note : null;
  const match = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(String(note).trim());
  if (!match) return null;
  const letter = match[1].toUpperCase();
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  const octave = Number(match[3]);
  return (octave + 1) * 12 + NOTE_BASE[letter] + accidental;
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Converts sequential [note, durationBeats] pairs into scheduled events:
 * [{ beat, midi, dur }]
 */
function seq(pairs, startBeat = 0) {
  const out = [];
  let cursor = startBeat;
  for (const [rawNote, dur] of pairs) {
    const midi = noteToMidi(rawNote);
    if (midi !== null && dur > 0) {
      out.push({ beat: cursor, midi, dur });
    }
    cursor += dur;
  }
  return out;
}

function seqBars(bars, beatsPerBar) {
  const out = [];
  let beat = 0;
  for (const bar of bars) {
    let local = 0;
    for (const [rawNote, dur] of bar) {
      const midi = noteToMidi(rawNote);
      if (midi !== null && dur > 0) {
        out.push({ beat: beat + local, midi, dur });
      }
      local += dur;
    }
    beat += beatsPerBar;
  }
  return out;
}

function makeArpBars(chords, beatsPerBar, step = 0.5) {
  const out = [];
  for (let i = 0; i < chords.length; i++) {
    const chord = chords[i];
    if (!chord || chord.length === 0) continue;
    const barStart = i * beatsPerBar;
    const steps = Math.floor(beatsPerBar / step);
    for (let s = 0; s < steps; s++) {
      const note = chord[s % chord.length];
      const rawMidi = noteToMidi(note);
      if (rawMidi !== null) {
        const midi = rawMidi >= 60 ? rawMidi - 12 : rawMidi;
        out.push({ beat: barStart + s * step, midi, dur: step * 0.88 });
      }
    }
  }
  return out;
}

function makeWaltzDrums(barCount) {
  const drums = [];
  for (let b = 0; b < barCount; b++) {
    const t = b * 3;
    drums.push({ beat: t + 0, type: 'kick' });
    drums.push({ beat: t + 1, type: 'bell' });
    drums.push({ beat: t + 2, type: 'bell' });
    if (b % 4 === 3) {
      drums.push({ beat: t + 2.5, type: 'hat' });
    }
  }
  return drums;
}

function makeStandardDrums(barCount, style = 'festive') {
  const drums = [];
  for (let b = 0; b < barCount; b++) {
    const t = b * 4;
    if (style === 'arcade') {
      drums.push({ beat: t + 0, type: 'kick' });
      drums.push({ beat: t + 1, type: 'snare' });
      drums.push({ beat: t + 2, type: 'kick' });
      drums.push({ beat: t + 2.5, type: 'kick' });
      drums.push({ beat: t + 3, type: 'snare' });
      for (let h = 0; h < 8; h++) {
        drums.push({ beat: t + h * 0.5, type: h % 2 === 1 ? 'hat' : 'bell' });
      }
      if (b % 4 === 3) {
        drums.push({ beat: t + 3.5, type: 'snare' });
      }
    } else if (style === 'sleigh') {
      drums.push({ beat: t + 0, type: 'kick' });
      drums.push({ beat: t + 1, type: 'snare' });
      drums.push({ beat: t + 2, type: 'kick' });
      drums.push({ beat: t + 3, type: 'snare' });
      for (let h = 0; h < 8; h++) {
        drums.push({ beat: t + h * 0.5, type: 'bell' });
      }
    } else if (style === 'ballad') {
      drums.push({ beat: t + 0, type: 'kick' });
      drums.push({ beat: t + 2, type: 'snare' });
      drums.push({ beat: t + 1, type: 'hat' });
      drums.push({ beat: t + 3, type: 'hat' });
    } else if (style === 'march') {
      drums.push({ beat: t + 0, type: 'kick' });
      drums.push({ beat: t + 1, type: 'snare' });
      drums.push({ beat: t + 2, type: 'kick' });
      drums.push({ beat: t + 3, type: 'snare' });
      if (b % 4 === 3) {
        drums.push({ beat: t + 3.5, type: 'snare' });
      }
    } else if (style === 'celesta') {
      drums.push({ beat: t + 0.5, type: 'bell' });
      drums.push({ beat: t + 1.5, type: 'hat' });
      drums.push({ beat: t + 2.5, type: 'bell' });
      drums.push({ beat: t + 3.5, type: 'hat' });
    }
  }
  return drums;
}

// =============================================================================
// 1. WE WISH YOU A MERRY CHRISTMAS (G Major, 3/4, 138 BPM) — 25 bars
// =============================================================================
function buildWeWish() {
  const leadBars = [
    // Intro count-in + pickup "We"
    [['-', 2], ['D4', 1]],
    // A section
    [['G4', 1], ['G4', 0.5], ['A4', 0.5], ['G4', 0.5], ['F#4', 0.5]],
    [['E4', 1], ['E4', 1], ['E4', 1]],
    [['A4', 1], ['A4', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 0.5]],
    [['F#4', 1], ['D4', 1], ['D4', 1]],
    [['B4', 1], ['B4', 0.5], ['C5', 0.5], ['B4', 0.5], ['A4', 0.5]],
    [['G4', 1], ['E4', 1], ['D4', 0.5], ['D4', 0.5]],
    [['E4', 1], ['A4', 1], ['F#4', 1]],
    [['G4', 2], ['D4', 1]],
    // B section ("Good tidings we bring...")
    [['G4', 1], ['G4', 1], ['G4', 1]],
    [['F#4', 2], ['F#4', 1]],
    [['G4', 1], ['F#4', 1], ['E4', 1]],
    [['D4', 2], ['A4', 1]],
    [['B4', 1], ['A4', 1], ['G4', 1]],
    [['D5', 1], ['D4', 1], ['D4', 0.5], ['D4', 0.5]],
    [['E4', 1], ['A4', 1], ['F#4', 1]],
    [['G4', 2], ['D4', 1]],
    // A' festive reprise (harmony sparkle up in upper register)
    [['G5', 1], ['G5', 0.5], ['A5', 0.5], ['G5', 0.5], ['F#5', 0.5]],
    [['E5', 1], ['E5', 1], ['E5', 1]],
    [['A5', 1], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 0.5]],
    [['F#5', 1], ['D5', 1], ['D5', 1]],
    [['B5', 1], ['B5', 0.5], ['C6', 0.5], ['B5', 0.5], ['A5', 0.5]],
    [['G5', 1], ['E5', 1], ['D5', 0.5], ['D5', 0.5]],
    [['E5', 1], ['A5', 1], ['F#5', 1]],
    [['G5', 3]],
  ];

  const chords = [
    ['G4', 'B4', 'D5'],
    ['G4', 'B4', 'D5'],
    ['C4', 'E4', 'G4'],
    ['A4', 'C5', 'E5'],
    ['D4', 'F#4', 'A4'],
    ['G4', 'B4', 'D5'],
    ['C4', 'E4', 'G4'],
    ['C4', 'D4', 'F#4'],
    ['G4', 'B4', 'D5'],
    ['G4', 'B4', 'D5'],
    ['D4', 'F#4', 'A4'],
    ['E4', 'G4', 'B4'],
    ['D4', 'F#4', 'A4'],
    ['G4', 'B4', 'D5'],
    ['D4', 'F#4', 'A4'],
    ['C4', 'D4', 'F#4'],
    ['G4', 'B4', 'D5'],
    ['G4', 'B4', 'D5'],
    ['C4', 'E4', 'G4'],
    ['A4', 'C5', 'E5'],
    ['D4', 'F#4', 'A4'],
    ['G4', 'B4', 'D5'],
    ['C4', 'E4', 'G4'],
    ['C4', 'D4', 'F#4'],
    ['G4', 'B4', 'D5'],
  ];

  const bassRoots = [
    'G2', 'G2', 'C3', 'A2', 'D3', 'G2', 'C3', 'D3', 'G2',
    'G2', 'D3', 'E3', 'D3', 'G2', 'D3', 'D3', 'G2',
    'G2', 'C3', 'A2', 'D3', 'G2', 'C3', 'D3', 'G2',
  ];
  const bass = bassRoots.flatMap((r, i) =>
    i === 24
      ? [{ beat: i * 3, midi: noteToMidi(r), dur: 2.8 }]
      : [
          { beat: i * 3, midi: noteToMidi(r), dur: 0.9 },
          { beat: i * 3 + 1, midi: noteToMidi(r) + 7, dur: 0.7 },
          { beat: i * 3 + 2, midi: noteToMidi(r) + 12, dur: 0.7 },
        ]
  );

  return {
    totalBeats: leadBars.length * 3,
    lead: seqBars(leadBars, 3),
    harmony: makeArpBars(chords, 3, 1.0),
    bass,
    drums: makeWaltzDrums(leadBars.length),
    leadType: 'square',
    leadVol: 0.14,
    harmVol: 0.055,
    bassVol: 0.16,
    drumVol: 0.09,
  };
}

// =============================================================================
// 2. AULD LANG SYNE (F Major, 4/4, 108 BPM) — 17 bars
// =============================================================================
function buildAuldLangSyne() {
  const leadBars = [
    // Pickup bar ("Should")
    [['-', 3], ['C4', 1]],
    // Verse
    [['F4', 1.5], ['F4', 0.5], ['F4', 1], ['A4', 1]],
    [['G4', 1.5], ['F4', 0.5], ['G4', 1], ['A4', 1]],
    [['F4', 1.5], ['F4', 0.5], ['A4', 1], ['C5', 1]],
    [['D5', 3], ['D5', 1]],
    [['C5', 1.5], ['A4', 0.5], ['A4', 1], ['F4', 1]],
    [['G4', 1.5], ['F4', 0.5], ['G4', 1], ['A4', 0.5], ['G4', 0.5]],
    [['F4', 1.5], ['D4', 0.5], ['D4', 1], ['C4', 1]],
    [['F4', 3], ['D5', 1]],
    // Chorus
    [['C5', 1.5], ['A4', 0.5], ['A4', 1], ['F4', 1]],
    [['G4', 1.5], ['F4', 0.5], ['G4', 1], ['D5', 1]],
    [['C5', 1.5], ['A4', 0.5], ['A4', 1], ['C5', 1]],
    [['D5', 3], ['F5', 1]],
    [['C5', 1.5], ['A4', 0.5], ['A4', 1], ['F4', 1]],
    [['G4', 1.5], ['F4', 0.5], ['G4', 1], ['A4', 0.5], ['G4', 0.5]],
    [['F4', 1.5], ['D4', 0.5], ['D4', 1], ['C4', 1]],
    [['F4', 4]],
  ];

  const chords = [
    ['F4', 'A4', 'C5'],
    ['F4', 'A4', 'C5'],
    ['E4', 'G4', 'Bb4'],
    ['D4', 'F4', 'A4'],
    ['Bb4', 'D5', 'F5'],
    ['F4', 'A4', 'C5'],
    ['C4', 'E4', 'G4'],
    ['Bb3', 'D4', 'F4'],
    ['F4', 'A4', 'C5'],
    ['F4', 'A4', 'C5'],
    ['C4', 'E4', 'G4'],
    ['F4', 'A4', 'C5'],
    ['Bb4', 'D5', 'F5'],
    ['F4', 'A4', 'C5'],
    ['C4', 'E4', 'G4'],
    ['Bb3', 'D4', 'F4'],
    ['F4', 'A4', 'C5'],
  ];

  const bassRoots = [
    'F2', 'F2', 'C3', 'D3', 'Bb2', 'F2', 'C3', 'Bb2', 'F2',
    'F2', 'C3', 'D3', 'Bb2', 'F2', 'C3', 'Bb2', 'F2',
  ];
  const bass = bassRoots.flatMap((r, i) =>
    i === 16
      ? [{ beat: i * 4, midi: noteToMidi(r), dur: 3.8 }]
      : [
          { beat: i * 4, midi: noteToMidi(r), dur: 1.8 },
          { beat: i * 4 + 2, midi: noteToMidi(r) + 7, dur: 1.8 },
        ]
  );

  return {
    totalBeats: leadBars.length * 4,
    lead: seqBars(leadBars, 4),
    harmony: makeArpBars(chords, 4, 0.5),
    bass,
    drums: makeStandardDrums(leadBars.length, 'ballad'),
    leadType: 'square',
    leadVol: 0.135,
    harmVol: 0.05,
    bassVol: 0.165,
    drumVol: 0.075,
  };
}

// =============================================================================
// 3. HELLO 2027! — Original 8-Bit Festival & Fireworks Theme (C Major, 4/4, 146 BPM)
// =============================================================================
function buildHello2027() {
  const leadBars = [
    // A section: Bouncy festival arcade hook (8 bars)
    [['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['E5', 0.5], ['C6', 1], ['G5', 1]],
    [['B5', 0.5], ['G5', 0.5], ['D5', 0.5], ['G5', 0.5], ['B5', 1], ['D6', 1]],
    [['C6', 0.5], ['A5', 0.5], ['E5', 0.5], ['A5', 0.5], ['C6', 1], ['A5', 1]],
    [['F5', 0.5], ['A5', 0.5], ['C6', 0.5], ['A5', 0.5], ['G5', 2]],
    [['E5', 0.5], ['G5', 0.5], ['C6', 0.5], ['E6', 0.5], ['D6', 1], ['C6', 1]],
    [['B5', 0.5], ['D6', 0.5], ['G6', 0.5], ['D6', 0.5], ['B5', 1], ['G5', 1]],
    [['A5', 0.5], ['C6', 0.5], ['F6', 0.5], ['C6', 0.5], ['A5', 1], ['F5', 1]],
    [['G5', 0.5], ['A5', 0.5], ['B5', 0.5], ['C6', 0.5], ['D6', 1], ['B5', 1]],
    // B section: Playful "6-7!" jump motif (8 bars)
    [['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['E5', 0.5], ['C6', 1], ['A5', 1]],
    [['F5', 0.5], ['A5', 0.5], ['C6', 0.5], ['A5', 0.5], ['F5', 1], ['A5', 1]],
    [['G5', 0.5], ['C6', 0.5], ['E6', 0.5], ['C6', 0.5], ['G5', 1], ['C6', 1]],
    [['D6', 0.5], ['B5', 0.5], ['G5', 0.5], ['B5', 0.5], ['D6', 2]],
    [['F5', 0.5], ['A5', 0.5], ['D6', 0.5], ['A5', 0.5], ['F5', 1], ['D5', 1]],
    [['E5', 0.5], ['G5', 0.5], ['B5', 0.5], ['G5', 0.5], ['E5', 1], ['G5', 1]],
    [['F5', 0.5], ['G5', 0.5], ['A5', 0.5], ['B5', 0.5], ['C6', 1], ['D6', 1]],
    [['G5', 0.5], ['B5', 0.5], ['D6', 0.5], ['F6', 0.5], ['G6', 2]],
    // C section: Fireworks Finale Turnaround (4 bars)
    [['E6', 0.5], ['D6', 0.5], ['C6', 0.5], ['G5', 0.5], ['E6', 1], ['C6', 1]],
    [['F6', 0.5], ['E6', 0.5], ['D6', 0.5], ['C6', 0.5], ['A5', 1], ['F5', 1]],
    [['G5', 0.5], ['B5', 0.5], ['D6', 0.5], ['G6', 0.5], ['F6', 0.5], ['E6', 0.5], ['D6', 0.5], ['B5', 0.5]],
    [['C6', 1], ['G5', 0.5], ['E5', 0.5], ['C6', 2]],
  ];

  const chords = [
    ['C5', 'E5', 'G5'], ['G4', 'B4', 'D5'], ['A4', 'C5', 'E5'], ['F4', 'A4', 'C5'],
    ['C5', 'E5', 'G5'], ['G4', 'B4', 'D5'], ['F4', 'A4', 'C5'], ['G4', 'B4', 'D5'],
    ['A4', 'C5', 'E5'], ['F4', 'A4', 'C5'], ['C5', 'E5', 'G5'], ['G4', 'B4', 'D5'],
    ['D4', 'F4', 'A4'], ['E4', 'G4', 'B4'], ['F4', 'A4', 'C5'], ['G4', 'B4', 'D5'],
    ['C5', 'E5', 'G5'], ['F4', 'A4', 'C5'], ['G4', 'B4', 'D5'], ['C5', 'E5', 'G5'],
  ];

  const bassRoots = [
    'C3', 'G2', 'A2', 'F2', 'C3', 'G2', 'F2', 'G2',
    'A2', 'F2', 'C3', 'G2', 'D3', 'E3', 'F2', 'G2',
    'C3', 'F2', 'G2', 'C3',
  ];
  const bass = bassRoots.flatMap((r, i) => {
    const m = noteToMidi(r);
    return [
      { beat: i * 4 + 0, midi: m, dur: 0.45 },
      { beat: i * 4 + 0.5, midi: m + 12, dur: 0.4 },
      { beat: i * 4 + 1, midi: m, dur: 0.45 },
      { beat: i * 4 + 1.5, midi: m + 12, dur: 0.4 },
      { beat: i * 4 + 2, midi: m + 7, dur: 0.45 },
      { beat: i * 4 + 2.5, midi: m + 12, dur: 0.4 },
      { beat: i * 4 + 3, midi: m + 7, dur: 0.45 },
      { beat: i * 4 + 3.5, midi: m + 5, dur: 0.4 },
    ];
  });

  return {
    totalBeats: leadBars.length * 4,
    lead: seqBars(leadBars, 4),
    harmony: makeArpBars(chords, 4, 0.25),
    bass,
    drums: makeStandardDrums(leadBars.length, 'arcade'),
    leadType: 'square',
    leadVol: 0.135,
    harmVol: 0.042,
    bassVol: 0.175,
    drumVol: 0.095,
  };
}

// =============================================================================
// 4. JINGLE BELLS (G Major, 4/4, 142 BPM) — 24 bars (Full Chorus + Full Verse)
// =============================================================================
function buildJingleBells() {
  const leadBars = [
    // Chorus (8 bars)
    [['B4', 1], ['B4', 1], ['B4', 2]],
    [['B4', 1], ['B4', 1], ['B4', 2]],
    [['B4', 1], ['D5', 1], ['G4', 1.5], ['A4', 0.5]],
    [['B4', 4]],
    [['C5', 1], ['C5', 1], ['C5', 1.5], ['C5', 0.5]],
    [['C5', 1], ['B4', 1], ['B4', 1], ['B4', 0.5], ['B4', 0.5]],
    [['B4', 1], ['A4', 1], ['A4', 1], ['B4', 1]],
    [['A4', 2], ['D5', 2]],
    // Verse ("Dashing through the snow...", 16 bars)
    [['D4', 1], ['B4', 1], ['A4', 1], ['G4', 1]],
    [['D4', 3], ['D4', 0.5], ['D4', 0.5]],
    [['D4', 1], ['B4', 1], ['A4', 1], ['G4', 1]],
    [['E4', 4]],
    [['E4', 1], ['C5', 1], ['B4', 1], ['A4', 1]],
    [['F#4', 4]],
    [['D5', 1], ['D5', 1], ['C5', 1], ['A4', 1]],
    [['B4', 4]],
    [['D4', 1], ['B4', 1], ['A4', 1], ['G4', 1]],
    [['D4', 4]],
    [['D4', 1], ['B4', 1], ['A4', 1], ['G4', 1]],
    [['E4', 3], ['E4', 1]],
    [['E4', 1], ['C5', 1], ['B4', 1], ['A4', 1]],
    [['D5', 1], ['D5', 1], ['D5', 1], ['D5', 1]],
    [['E5', 1], ['D5', 1], ['C5', 1], ['A4', 1]],
    [['G4', 4]],
  ];

  const chords = [
    ['G4', 'B4', 'D5'], ['G4', 'B4', 'D5'], ['G4', 'B4', 'D5'], ['G4', 'B4', 'D5'],
    ['C4', 'E4', 'G4'], ['G4', 'B4', 'D5'], ['A4', 'C#5', 'E5'], ['D4', 'F#4', 'A4'],
    ['G4', 'B4', 'D5'], ['G4', 'B4', 'D5'], ['G4', 'B4', 'D5'], ['C4', 'E4', 'G4'],
    ['A4', 'C5', 'E5'], ['D4', 'F#4', 'A4'], ['D4', 'F#4', 'C5'], ['G4', 'B4', 'D5'],
    ['G4', 'B4', 'D5'], ['G4', 'B4', 'D5'], ['G4', 'B4', 'D5'], ['C4', 'E4', 'G4'],
    ['A4', 'C5', 'E5'], ['D4', 'F#4', 'A4'], ['D4', 'F#4', 'C5'], ['G4', 'B4', 'D5'],
  ];

  const bassRoots = [
    'G2', 'G2', 'G2', 'G2', 'C3', 'G2', 'A2', 'D3',
    'G2', 'G2', 'G2', 'C3', 'A2', 'D3', 'D3', 'G2',
    'G2', 'G2', 'G2', 'C3', 'A2', 'D3', 'D3', 'G2',
  ];
  const bass = bassRoots.flatMap((r, i) => [
    { beat: i * 4, midi: noteToMidi(r), dur: 0.9 },
    { beat: i * 4 + 1, midi: noteToMidi(r) + 7, dur: 0.8 },
    { beat: i * 4 + 2, midi: noteToMidi(r), dur: 0.9 },
    { beat: i * 4 + 3, midi: noteToMidi(r) + 7, dur: 0.8 },
  ]);

  return {
    totalBeats: leadBars.length * 4,
    lead: seqBars(leadBars, 4),
    harmony: makeArpBars(chords, 4, 0.5),
    bass,
    drums: makeStandardDrums(leadBars.length, 'sleigh'),
    leadType: 'square',
    leadVol: 0.14,
    harmVol: 0.05,
    bassVol: 0.16,
    drumVol: 0.09,
  };
}

// =============================================================================
// 5. DECK THE HALLS (F Major, 4/4, 134 BPM) — 16 bars (A-A-B-A')
// =============================================================================
function buildDeckTheHalls() {
  const barA = [
    [['C5', 1.5], ['Bb4', 0.5], ['A4', 1], ['G4', 1]],
    [['F4', 1], ['G4', 1], ['A4', 1], ['F4', 1]],
    [['G4', 0.5], ['A4', 0.5], ['Bb4', 0.5], ['G4', 0.5], ['A4', 1.5], ['G4', 0.5]],
    [['F4', 1], ['E4', 1], ['F4', 2]],
  ];
  const leadBars = [
    ...barA,
    ...barA,
    // B section ("Troll the ancient Yuletide carol...")
    [['G4', 1.5], ['A4', 0.5], ['Bb4', 1], ['G4', 1]],
    [['A4', 1.5], ['Bb4', 0.5], ['C5', 1], ['G4', 1]],
    [['A4', 0.5], ['B4', 0.5], ['C5', 1], ['D5', 0.5], ['E5', 0.5], ['F5', 1]],
    [['E5', 1], ['D5', 1], ['C5', 2]],
    // A' finale
    [['C5', 1.5], ['Bb4', 0.5], ['A4', 1], ['G4', 1]],
    [['F4', 1], ['G4', 1], ['A4', 1], ['F4', 1]],
    [['D5', 0.5], ['D5', 0.5], ['D5', 0.5], ['D5', 0.5], ['C5', 1.5], ['Bb4', 0.5]],
    [['A4', 1], ['G4', 1], ['F4', 2]],
  ];

  const chords = [
    ['F4', 'A4', 'C5'], ['F4', 'A4', 'C5'], ['C4', 'E4', 'G4'], ['F4', 'A4', 'C5'],
    ['F4', 'A4', 'C5'], ['F4', 'A4', 'C5'], ['C4', 'E4', 'G4'], ['F4', 'A4', 'C5'],
    ['C4', 'E4', 'G4'], ['F4', 'A4', 'C5'], ['D4', 'F4', 'A4'], ['C4', 'E4', 'G4'],
    ['F4', 'A4', 'C5'], ['F4', 'A4', 'C5'], ['Bb3', 'D4', 'F4'], ['F4', 'A4', 'C5'],
  ];

  const bassRoots = [
    'F2', 'F2', 'C3', 'F2',
    'F2', 'F2', 'C3', 'F2',
    'C3', 'F2', 'D3', 'C3',
    'F2', 'F2', 'Bb2', 'F2',
  ];
  const bass = bassRoots.flatMap((r, i) => [
    { beat: i * 4, midi: noteToMidi(r), dur: 0.9 },
    { beat: i * 4 + 1, midi: noteToMidi(r) + 12, dur: 0.8 },
    { beat: i * 4 + 2, midi: noteToMidi(r) + 7, dur: 0.9 },
    { beat: i * 4 + 3, midi: noteToMidi(r) + 12, dur: 0.8 },
  ]);

  return {
    totalBeats: leadBars.length * 4,
    lead: seqBars(leadBars, 4),
    harmony: makeArpBars(chords, 4, 0.5),
    bass,
    drums: makeStandardDrums(leadBars.length, 'march'),
    leadType: 'square',
    leadVol: 0.14,
    harmVol: 0.052,
    bassVol: 0.16,
    drumVol: 0.085,
  };
}

// =============================================================================
// 6. ODE TO JOY — 2027 Anthem (D Major, 4/4, 126 BPM) — 16 bars (A-A'-B-A')
// =============================================================================
function buildOdeToJoy() {
  const leadBars = [
    // A
    [['F#5', 1], ['F#5', 1], ['G5', 1], ['A5', 1]],
    [['A5', 1], ['G5', 1], ['F#5', 1], ['E5', 1]],
    [['D5', 1], ['D5', 1], ['E5', 1], ['F#5', 1]],
    [['F#5', 1.5], ['E5', 0.5], ['E5', 2]],
    // A'
    [['F#5', 1], ['F#5', 1], ['G5', 1], ['A5', 1]],
    [['A5', 1], ['G5', 1], ['F#5', 1], ['E5', 1]],
    [['D5', 1], ['D5', 1], ['E5', 1], ['F#5', 1]],
    [['E5', 1.5], ['D5', 0.5], ['D5', 2]],
    // B
    [['E5', 1], ['E5', 1], ['F#5', 1], ['D5', 1]],
    [['E5', 1], ['F#5', 0.5], ['G5', 0.5], ['F#5', 1], ['D5', 1]],
    [['E5', 1], ['F#5', 0.5], ['G5', 0.5], ['F#5', 1], ['E5', 1]],
    [['D5', 1], ['E5', 1], ['A4', 2]],
    // A' finale
    [['F#5', 1], ['F#5', 1], ['G5', 1], ['A5', 1]],
    [['A5', 1], ['G5', 1], ['F#5', 1], ['E5', 1]],
    [['D5', 1], ['D5', 1], ['E5', 1], ['F#5', 1]],
    [['E5', 1.5], ['D5', 0.5], ['D5', 2]],
  ];

  const chords = [
    ['D4', 'F#4', 'A4'], ['A4', 'C#5', 'E5'], ['B3', 'D4', 'F#4'], ['A4', 'C#5', 'E5'],
    ['D4', 'F#4', 'A4'], ['A4', 'C#5', 'E5'], ['G4', 'B4', 'D5'], ['D4', 'F#4', 'A4'],
    ['A4', 'C#5', 'E5'], ['D4', 'F#4', 'A4'], ['A4', 'C#5', 'E5'], ['A4', 'C#5', 'E5'],
    ['D4', 'F#4', 'A4'], ['A4', 'C#5', 'E5'], ['G4', 'B4', 'D5'], ['D4', 'F#4', 'A4'],
  ];

  const bassRoots = [
    'D3', 'A2', 'B2', 'A2',
    'D3', 'A2', 'G2', 'D3',
    'A2', 'D3', 'A2', 'A2',
    'D3', 'A2', 'G2', 'D3',
  ];
  const bass = bassRoots.flatMap((r, i) => [
    { beat: i * 4, midi: noteToMidi(r), dur: 1.75 },
    { beat: i * 4 + 2, midi: noteToMidi(r) + 7, dur: 1.75 },
  ]);

  return {
    totalBeats: leadBars.length * 4,
    lead: seqBars(leadBars, 4),
    harmony: makeArpBars(chords, 4, 0.5),
    bass,
    drums: makeStandardDrums(leadBars.length, 'march'),
    leadType: 'square',
    leadVol: 0.135,
    harmVol: 0.052,
    bassVol: 0.165,
    drumVol: 0.085,
  };
}

// =============================================================================
// 7. DANCE OF THE SUGAR PLUM FAIRY (E Minor, 4/4, 114 BPM) — 16 bars (Celesta)
// =============================================================================
function buildSugarPlum() {
  const leadBars = [
    // 2-bar iconic pizzicato intro
    [['-', 4]],
    [['-', 4]],
    // A1
    [['-', 1], ['G5', 0.5], ['E5', 0.5], ['G5', 0.5], ['-', 0.5], ['F#5', 1]],
    [['D#5', 0.5], ['-', 0.5], ['E5', 0.5], ['-', 0.5], ['D5', 0.5], ['D5', 0.5], ['D5', 0.5], ['-', 0.5]],
    [['C#5', 0.5], ['C#5', 0.5], ['C#5', 0.5], ['-', 0.5], ['C5', 0.5], ['C5', 0.5], ['C5', 0.5], ['-', 0.5]],
    [['B4', 0.5], ['E5', 0.5], ['C5', 0.5], ['E5', 0.5], ['B4', 1], ['-', 1]],
    // A2 (rising crystal variation)
    [['-', 1], ['G5', 0.5], ['E5', 0.5], ['G5', 0.5], ['-', 0.5], ['B5', 1]],
    [['C6', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 0.5], ['F#5', 1], ['D#5', 1]],
    [['E5', 0.5], ['F#5', 0.5], ['G5', 0.5], ['A5', 0.5], ['B5', 0.5], ['C6', 0.5], ['B5', 0.5], ['A5', 0.5]],
    [['G5', 0.5], ['F#5', 0.5], ['E5', 0.5], ['D#5', 0.5], ['E5', 1], ['-', 1]],
    // B (cascading celesta shimmer)
    [['E6', 0.5], ['D#6', 0.5], ['D6', 0.5], ['C#6', 0.5], ['C6', 0.5], ['B5', 0.5], ['A#5', 0.5], ['A5', 0.5]],
    [['G#5', 0.5], ['G5', 0.5], ['F#5', 0.5], ['F5', 0.5], ['E5', 0.5], ['G5', 0.5], ['B5', 1]],
    [['C6', 0.5], ['A5', 0.5], ['F#5', 0.5], ['D#5', 0.5], ['B4', 0.5], ['D#5', 0.5], ['F#5', 0.5], ['A5', 0.5]],
    [['B5', 0.5], ['G5', 0.5], ['E5', 0.5], ['B4', 0.5], ['G4', 1], ['-', 1]],
    // Turnaround cadence
    [['-', 1], ['G5', 0.5], ['E5', 0.5], ['G5', 0.5], ['-', 0.5], ['F#5', 1]],
    [['D#5', 0.5], ['B4', 0.5], ['E5', 1], ['E5', 2]],
  ];

  const chords = [
    ['E4', 'G4', 'B4'], ['E4', 'G4', 'B4'],
    ['E4', 'G4', 'B4'], ['C4', 'E4', 'G4'], ['B3', 'D#4', 'F#4'], ['E4', 'G4', 'B4'],
    ['E4', 'G4', 'B4'], ['A4', 'C5', 'E5'], ['B4', 'D#5', 'F#5'], ['E4', 'G4', 'B4'],
    ['E4', 'G4', 'B4'], ['C4', 'E4', 'G4'], ['B3', 'D#4', 'F#4'], ['E4', 'G4', 'B4'],
    ['E4', 'G4', 'B4'], ['E4', 'G4', 'B4'],
  ];

  // Classic pizzicato alternating E-B bass bounce
  const bass = [];
  for (let i = 0; i < leadBars.length; i++) {
    const t = i * 4;
    const isB = i === 4 || i === 8 || i === 12;
    const root = isB ? 'B2' : 'E2';
    const fifth = isB ? 'F#3' : 'B2';
    bass.push({ beat: t + 0, midi: noteToMidi(root), dur: 0.45 });
    bass.push({ beat: t + 1, midi: noteToMidi(fifth), dur: 0.45 });
    bass.push({ beat: t + 2, midi: noteToMidi(root), dur: 0.45 });
    bass.push({ beat: t + 3, midi: noteToMidi(fifth), dur: 0.45 });
  }

  return {
    totalBeats: leadBars.length * 4,
    lead: seqBars(leadBars, 4),
    harmony: makeArpBars(chords, 4, 1.0),
    bass,
    drums: makeStandardDrums(leadBars.length, 'celesta'),
    leadType: 'celesta',
    leadVol: 0.145,
    harmVol: 0.04,
    bassVol: 0.155,
    drumVol: 0.06,
  };
}

export const TRACKS = [
  {
    id: 'we-wish',
    title: 'We Wish You a Merry Christmas',
    shortTitle: 'WE WISH YOU...',
    theme: 'XMAS',
    bpm: 138,
    beatsPerBar: 3,
    loopsPerCycle: 1,
    build: buildWeWish,
  },
  {
    id: 'auld-lang-syne',
    title: 'Auld Lang Syne',
    shortTitle: 'AULD LANG SYNE',
    theme: '2027',
    bpm: 108,
    beatsPerBar: 4,
    loopsPerCycle: 1,
    build: buildAuldLangSyne,
  },
  {
    id: 'hello-2027',
    title: 'Hello 2027! (8-Bit Festival)',
    shortTitle: 'HELLO 2027!',
    theme: '2027',
    bpm: 146,
    beatsPerBar: 4,
    loopsPerCycle: 1,
    build: buildHello2027,
  },
  {
    id: 'jingle-bells',
    title: 'Jingle Bells',
    shortTitle: 'JINGLE BELLS',
    theme: 'XMAS',
    bpm: 142,
    beatsPerBar: 4,
    loopsPerCycle: 1,
    build: buildJingleBells,
  },
  {
    id: 'deck-the-halls',
    title: 'Deck the Halls',
    shortTitle: 'DECK THE HALLS',
    theme: 'XMAS',
    bpm: 134,
    beatsPerBar: 4,
    loopsPerCycle: 1,
    build: buildDeckTheHalls,
  },
  {
    id: 'ode-to-joy',
    title: 'Ode to Joy (2027 Anthem)',
    shortTitle: 'ODE TO JOY',
    theme: '2027',
    bpm: 126,
    beatsPerBar: 4,
    loopsPerCycle: 1,
    build: buildOdeToJoy,
  },
  {
    id: 'sugar-plum',
    title: 'Dance of the Sugar Plum Fairy',
    shortTitle: 'SUGAR PLUM',
    theme: 'WINTER',
    bpm: 114,
    beatsPerBar: 4,
    loopsPerCycle: 1,
    build: buildSugarPlum,
  },
];

// =============================================================================
// 8. 6-7 MIDNIGHT HYPERDRIVE (BONUS) — E Minor / G Major, 4/4, 152 BPM — 16 bars
// =============================================================================
function buildSixSevenHyperdrive() {
  const leadBars = [
    // A section: Driving neon octave hook (4 bars)
    [['E5', 0.5], ['G5', 0.5], ['B5', 0.5], ['E6', 0.5], ['D6', 0.5], ['B5', 0.5], ['G5', 0.5], ['B5', 0.5]],
    [['C6', 0.5], ['G5', 0.5], ['E5', 0.5], ['G5', 0.5], ['C6', 1], ['E6', 0.5], ['D6', 0.5]],
    [['D6', 0.5], ['A5', 0.5], ['F#5', 0.5], ['A5', 0.5], ['D6', 0.5], ['F#6', 0.5], ['E6', 0.5], ['D6', 0.5]],
    [['B5', 0.5], ['D6', 0.5], ['G6', 0.5], ['D6', 0.5], ['B5', 1], ['G5', 0.5], ['F#5', 0.5]],
    // A' lift: Ascending turbo call-and-response (4 bars)
    [['E5', 0.5], ['B5', 0.5], ['E6', 0.5], ['B5', 0.5], ['G6', 1], ['F#6', 0.5], ['E6', 0.5]],
    [['C6', 0.5], ['E6', 0.5], ['G6', 0.5], ['E6', 0.5], ['C6', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 0.5]],
    [['A5', 0.5], ['C6', 0.5], ['E6', 0.5], ['A6', 0.5], ['G6', 0.5], ['F#6', 0.5], ['E6', 0.5], ['D6', 0.5]],
    [['B5', 0.5], ['D#6', 0.5], ['F#6', 0.5], ['D#6', 0.5], ['B5', 1], ['F#6', 1]],
    // B section: Playful "6-7!" hyper-syncopated jump riff (4 bars)
    [['E6', 0.5], ['-', 0.25], ['F#6', 0.25], ['G6', 0.5], ['E6', 0.5], ['B5', 0.5], ['D6', 0.5], ['E6', 0.5], ['G6', 0.5]],
    [['F#6', 0.5], ['-', 0.25], ['E6', 0.25], ['D6', 0.5], ['A5', 0.5], ['D6', 0.5], ['E6', 0.5], ['F#6', 0.5], ['A6', 0.5]],
    [['G6', 0.5], ['E6', 0.5], ['C6', 0.5], ['E6', 0.5], ['G6', 0.5], ['F#6', 0.5], ['E6', 0.5], ['C6', 0.5]],
    [['D6', 0.5], ['B5', 0.5], ['G5', 0.5], ['B5', 0.5], ['D6', 1], ['G6', 1]],
    // C section: Midnight fireworks climax turnaround (4 bars)
    [['E6', 0.5], ['F#6', 0.5], ['G6', 0.5], ['B6', 0.5], ['A6', 0.5], ['G6', 0.5], ['F#6', 0.5], ['E6', 0.5]],
    [['C6', 0.5], ['D6', 0.5], ['E6', 0.5], ['G6', 0.5], ['F#6', 0.5], ['E6', 0.5], ['D6', 0.5], ['C6', 0.5]],
    [['B5', 0.5], ['D6', 0.5], ['F#6', 0.5], ['A6', 0.5], ['G6', 0.5], ['F#6', 0.5], ['D#6', 0.5], ['B5', 0.5]],
    [['E6', 0.5], ['B5', 0.5], ['G5', 0.5], ['B5', 0.5], ['E6', 2]],
  ];

  const chords = [
    ['E4', 'G4', 'B4'], ['C4', 'E4', 'G4'], ['D4', 'F#4', 'A4'], ['G4', 'B4', 'D5'],
    ['E4', 'G4', 'B4'], ['C4', 'E4', 'G4'], ['A4', 'C5', 'E5'], ['B3', 'D#4', 'F#4'],
    ['E4', 'G4', 'B4'], ['D4', 'F#4', 'A4'], ['C4', 'E4', 'G4'], ['G4', 'B4', 'D5'],
    ['E4', 'G4', 'B4'], ['C4', 'E4', 'G4'], ['B3', 'D#4', 'F#4'], ['E4', 'G4', 'B4'],
  ];

  const bassRoots = [
    'E2', 'C3', 'D3', 'G2',
    'E2', 'C3', 'A2', 'B2',
    'E2', 'D3', 'C3', 'G2',
    'E2', 'C3', 'B2', 'E2',
  ];
  const bass = bassRoots.flatMap((r, i) => {
    const m = noteToMidi(r);
    return [
      { beat: i * 4 + 0, midi: m, dur: 0.42 },
      { beat: i * 4 + 0.5, midi: m + 12, dur: 0.36 },
      { beat: i * 4 + 1, midi: m, dur: 0.42 },
      { beat: i * 4 + 1.5, midi: m + 12, dur: 0.36 },
      { beat: i * 4 + 2, midi: m + 7, dur: 0.42 },
      { beat: i * 4 + 2.5, midi: m + 12, dur: 0.36 },
      { beat: i * 4 + 3, midi: m + 7, dur: 0.42 },
      { beat: i * 4 + 3.5, midi: m + 10, dur: 0.36 },
    ];
  });

  return {
    totalBeats: leadBars.length * 4,
    lead: seqBars(leadBars, 4),
    harmony: makeArpBars(chords, 4, 0.25),
    bass,
    drums: makeStandardDrums(leadBars.length, 'arcade'),
    leadType: 'square',
    leadVol: 0.14,
    harmVol: 0.045,
    bassVol: 0.18,
    drumVol: 0.1,
  };
}

export const BONUS_TRACK = {
  id: 'six-seven-hyperdrive',
  title: '6-7 Midnight Hyperdrive (Bonus)',
  shortTitle: '6-7 HYPERDRIVE',
  theme: 'BONUS',
  bpm: 152,
  beatsPerBar: 4,
  loopsPerCycle: 1,
  bonus: true,
  build: buildSixSevenHyperdrive,
};

// Keep seq helper used/verified cleanly if needed
export { seq };

export class ChiptunePlayer {
  constructor(audio, { onStateChange } = {}) {
    this._audio = audio;
    this._onStateChange = typeof onStateChange === 'function' ? onStateChange : null;

    this._bonusUnlocked = false;
    this._tracks = TRACKS;
    this._trackIndex = 0;
    this._playing = false;
    this._userPaused = false;
    this._autoCycle = true;

    this._timerId = null;
    this._usingWorkerTimer = false;
    this._data = null;
    this._nextBeat = 0;
    this._nextNoteTime = 0;
    this._loopCount = 0;
    this._activeNodes = [];

    this._onVisibilityChange = () => {
      if (typeof document === 'undefined' || document.hidden) return;
      if (this._playing && !this._userPaused && this._audio) {
        const ctx = this._audio.getContext();
        if (!ctx || ctx.state !== 'running') {
          if (typeof this._audio.unlock === 'function') {
            this._audio.unlock({ fromGesture: false });
          }
        } else if (this._timerId === null) {
          this._startScheduler();
        } else {
          this._scheduleTick();
        }
        this._emitChange();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._onVisibilityChange);
    }
  }

  setBonusTrackUnlocked(unlocked) {
    const nextUnlocked = Boolean(unlocked);
    if (this._bonusUnlocked === nextUnlocked) return this.getState();

    this._bonusUnlocked = nextUnlocked;
    this._tracks = nextUnlocked ? [...TRACKS, BONUS_TRACK] : TRACKS;

    if (this._trackIndex >= this._tracks.length) {
      this._stopActiveNodes();
      this._loadTrackData(0);
      const ctx = this._audio && this._audio.getContext();
      if (this._playing && ctx) {
        this._nextNoteTime = ctx.currentTime + 0.06;
      }
    }

    this._emitChange();
    return this.getState();
  }

  getTracks() {
    return this._tracks.map((t, index) => ({
      index,
      id: t.id,
      title: t.title,
      shortTitle: t.shortTitle,
      theme: t.theme,
      bpm: t.bpm,
      beatsPerBar: t.beatsPerBar,
      bonus: Boolean(t.bonus),
    }));
  }

  getState() {
    const track = this._tracks[this._trackIndex];
    const audioRunning = Boolean(
      this._audio &&
        (typeof this._audio.isRunning === 'function'
          ? this._audio.isRunning()
          : this._audio.getContext()?.state === 'running')
    );
    const audioState =
      this._audio && typeof this._audio.getState === 'function'
        ? this._audio.getState()
        : this._audio?.getContext()?.state || 'uninitialized';
    return {
      playing: this._playing,
      trackIndex: this._trackIndex,
      track: {
        id: track.id,
        title: track.title,
        shortTitle: track.shortTitle,
        theme: track.theme,
        bpm: track.bpm,
        bonus: Boolean(track.bonus),
      },
      total: this._tracks.length,
      volume: this._audio ? this._audio.getBgmVolume() : 0.45,
      userPaused: this._userPaused,
      autoCycle: this._autoCycle,
      bonusUnlocked: this._bonusUnlocked,
      audioRunning,
      audioState,
    };
  }

  _emitChange() {
    if (this._onStateChange) {
      this._onStateChange(this.getState());
    }
  }

  _syncMediaMetadata() {
    if (!this._audio || typeof this._audio.setMediaMetadata !== 'function') return;
    const track = this._tracks[this._trackIndex];
    if (!track) return;
    this._audio.setMediaMetadata({
      title: track.title,
      artist: '8-Bit Jukebox',
      album: '2026 → 2027 New Year Countdown',
    });
  }

  _syncMediaPlaybackState(state) {
    if (!this._audio || typeof this._audio.setMediaPlaybackState !== 'function') return;
    this._audio.setMediaPlaybackState(state);
  }

  _loadTrackData(index) {
    const wrapped = ((index % this._tracks.length) + this._tracks.length) % this._tracks.length;
    this._trackIndex = wrapped;
    const track = this._tracks[wrapped];
    const built = track.build();
    this._data = {
      ...built,
      bpm: track.bpm,
      loopsPerCycle: track.loopsPerCycle || 1,
      leadIdx: 0,
      harmIdx: 0,
      bassIdx: 0,
      drumIdx: 0,
      leadSorted: [...built.lead].sort((a, b) => a.beat - b.beat),
      harmSorted: [...built.harmony].sort((a, b) => a.beat - b.beat),
      bassSorted: [...built.bass].sort((a, b) => a.beat - b.beat),
      drumSorted: [...built.drums].sort((a, b) => a.beat - b.beat),
    };
    this._nextBeat = 0;
    this._loopCount = 0;
    this._syncMediaMetadata();
  }

  _stopActiveNodes() {
    const ctx = this._audio && this._audio.getContext();
    const now = ctx ? ctx.currentTime : 0;
    const nodes = this._activeNodes;
    this._activeNodes = [];
    for (const entry of nodes) {
      try {
        if (entry.gain && ctx) {
          entry.gain.gain.cancelScheduledValues(now);
          entry.gain.gain.setTargetAtTime(0.0001, now, 0.008);
        }
        if (entry.node) {
          entry.node.stop(now + 0.025);
        }
      } catch {
        // Node may already have stopped
      }
    }
  }

  _pruneActiveNodes() {
    const ctx = this._audio && this._audio.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._activeNodes = this._activeNodes.filter((e) => e.stopAt > now);
  }

  tryAutoPlay() {
    if (this._userPaused || this._playing) return false;
    return this.play({ fromGesture: false });
  }

  startFromGesture() {
    if (this._userPaused || this._playing) return false;
    return this.play({ fromGesture: true });
  }

  onAudioUnlocked() {
    if (!this._playing || this._userPaused || !this._audio) return;
    const ctx = this._audio.getContext();
    if (ctx && ctx.state === 'running') {
      if (!this._data) {
        this._loadTrackData(this._trackIndex);
      } else {
        this._syncMediaMetadata();
      }
      this._syncMediaPlaybackState('playing');
      this._nextNoteTime = ctx.currentTime + 0.04;
      if (this._timerId === null) {
        this._startScheduler();
      } else {
        this._scheduleTick();
      }
    }
    this._emitChange();
  }

  play({ fromGesture = true } = {}) {
    if (!this._audio) return false;
    this._audio.unlock({ fromGesture });
    const ctx = this._audio.getContext();
    if (!ctx) return false;

    this._userPaused = false;

    if (!this._data) {
      this._loadTrackData(this._trackIndex);
    } else {
      this._syncMediaMetadata();
    }

    this._playing = true;
    this._nextNoteTime = ctx.currentTime + 0.05;
    if (fromGesture || ctx.state === 'running') {
      this._syncMediaPlaybackState('playing');
    }
    if (ctx.state === 'running') {
      this._startScheduler();
    }
    this._emitChange();
    return true;
  }

  pause({ byUser = true } = {}) {
    if (byUser) {
      this._userPaused = true;
    }
    this._playing = false;
    this._clearScheduler();
    this._stopActiveNodes();
    this._syncMediaPlaybackState(byUser ? 'paused' : 'none');
    this._emitChange();
  }

  togglePlay() {
    const audioRunning = Boolean(
      this._audio &&
        (typeof this._audio.isRunning === 'function'
          ? this._audio.isRunning()
          : this._audio.getContext()?.state === 'running')
    );
    if (this._playing && !audioRunning) {
      return this.play();
    }
    if (this._playing) {
      this.pause({ byUser: true });
      return false;
    }
    return this.play();
  }

  next() {
    return this.selectTrack(this._trackIndex + 1, { autoPlay: true });
  }

  prev() {
    return this.selectTrack(this._trackIndex - 1, { autoPlay: true });
  }

  selectTrack(index, { autoPlay = true } = {}) {
    this._stopActiveNodes();
    this._loadTrackData(index);
    const ctx = this._audio && this._audio.getContext();
    if (autoPlay) {
      this._userPaused = false;
      this._audio && this._audio.unlock();
      const activeCtx = this._audio && this._audio.getContext();
      if (activeCtx) {
        this._playing = true;
        this._nextNoteTime = activeCtx.currentTime + 0.06;
        this._syncMediaPlaybackState('playing');
        this._startScheduler();
      }
    } else if (this._playing && ctx) {
      this._nextNoteTime = ctx.currentTime + 0.06;
    }
    this._emitChange();
    return this.getState();
  }

  setVolume(vol) {
    if (!this._audio) return 0;
    const updated = this._audio.setBgmVolume(vol);
    this._emitChange();
    return updated;
  }

  _clearScheduler() {
    if (this._timerId === null) return;
    if (this._usingWorkerTimer && this._audio && typeof this._audio.clearBackgroundInterval === 'function') {
      this._audio.clearBackgroundInterval(this._timerId);
    } else {
      clearInterval(this._timerId);
    }
    this._timerId = null;
    this._usingWorkerTimer = false;
  }

  _startScheduler() {
    this._clearScheduler();
    if (this._audio && typeof this._audio.createBackgroundInterval === 'function') {
      this._usingWorkerTimer = true;
      this._timerId = this._audio.createBackgroundInterval(() => this._scheduleTick(), 100);
    } else {
      this._usingWorkerTimer = false;
      this._timerId = setInterval(() => this._scheduleTick(), 100);
    }
    this._scheduleTick();
  }

  _scheduleTick() {
    if (!this._playing || !this._data || !this._audio) return;
    const ctx = this._audio.getContext();
    const dest = this._audio.getBgmDestination();
    if (!ctx || !dest || ctx.state !== 'running') return;

    this._pruneActiveNodes();

    const now = ctx.currentTime;
    // Tab catch-up guard so browser throttling never causes a burst of stacked notes
    if (this._nextNoteTime < now - 0.15) {
      this._nextNoteTime = now + 0.04;
    }

    // 1.8s lookahead prevents gaps even if background timers are clamped to >= 1s
    const lookaheadEnd = now + 1.8;
    const d = this._data;
    const secPerBeat = 60 / d.bpm;

    while (this._nextNoteTime < lookaheadEnd) {
      const windowBeats = (lookaheadEnd - this._nextNoteTime) / secPerBeat;
      const advanceBeats = Math.max(0.05, windowBeats);
      const targetBeat = this._nextBeat + advanceBeats;

      // Schedule Lead
      while (d.leadIdx < d.leadSorted.length && d.leadSorted[d.leadIdx].beat < targetBeat) {
        const ev = d.leadSorted[d.leadIdx++];
        const startT = this._nextNoteTime + (ev.beat - this._nextBeat) * secPerBeat;
        const durSec = Math.max(0.03, ev.dur * secPerBeat * 0.86);
        this._scheduleLead(ctx, dest, ev.midi, startT, durSec, d.leadType, d.leadVol);
      }

      // Schedule Harmony / Arpeggio
      while (d.harmIdx < d.harmSorted.length && d.harmSorted[d.harmIdx].beat < targetBeat) {
        const ev = d.harmSorted[d.harmIdx++];
        const startT = this._nextNoteTime + (ev.beat - this._nextBeat) * secPerBeat;
        const durSec = Math.max(0.028, ev.dur * secPerBeat * 0.84);
        this._scheduleTone(
          ctx,
          dest,
          'square',
          midiToFreq(ev.midi),
          startT,
          durSec,
          d.harmVol,
          d.harmIdx % 2 === 0 ? 4 : -4
        );
      }

      // Schedule Triangle Bass
      while (d.bassIdx < d.bassSorted.length && d.bassSorted[d.bassIdx].beat < targetBeat) {
        const ev = d.bassSorted[d.bassIdx++];
        const startT = this._nextNoteTime + (ev.beat - this._nextBeat) * secPerBeat;
        const durSec = Math.max(0.035, ev.dur * secPerBeat * 0.9);
        this._scheduleTone(ctx, dest, 'triangle', midiToFreq(ev.midi), startT, durSec, d.bassVol, 0);
      }

      // Schedule Retro Percussion
      while (d.drumIdx < d.drumSorted.length && d.drumSorted[d.drumIdx].beat < targetBeat) {
        const ev = d.drumSorted[d.drumIdx++];
        const startT = this._nextNoteTime + (ev.beat - this._nextBeat) * secPerBeat;
        this._scheduleDrum(ctx, dest, ev.type, startT, d.drumVol);
      }

      if (targetBeat >= d.totalBeats) {
        const beatsLeft = Math.max(0, d.totalBeats - this._nextBeat);
        const endT = this._nextNoteTime + beatsLeft * secPerBeat;
        this._loopCount += 1;
        if (this._autoCycle && this._loopCount >= d.loopsPerCycle) {
          this._loadTrackData(this._trackIndex + 1);
          this._nextNoteTime = endT + 0.55;
          this._emitChange();
          break;
        } else {
          d.leadIdx = 0;
          d.harmIdx = 0;
          d.bassIdx = 0;
          d.drumIdx = 0;
          this._nextBeat = 0;
          this._nextNoteTime = endT;
        }
      } else {
        this._nextBeat = targetBeat;
        this._nextNoteTime += advanceBeats * secPerBeat;
        break;
      }
    }
  }

  _scheduleLead(ctx, dest, midi, startT, durSec, leadType, volume) {
    const freq = midiToFreq(midi);
    if (leadType === 'celesta') {
      // Crystalline music-box celesta (bell triangle + sparkling octave square)
      this._scheduleTone(ctx, dest, 'triangle', freq, startT, durSec * 1.15, volume, 0, 0.002);
      this._scheduleTone(ctx, dest, 'square', freq * 2, startT, Math.min(durSec, 0.14), volume * 0.24, 6, 0.001);
    } else {
      this._scheduleTone(ctx, dest, 'square', freq, startT, durSec, volume, 0, 0.004);
    }
  }

  _scheduleTone(ctx, dest, type, freq, startT, durSec, volume, detune = 0, attack = 0.004) {
    try {
      const t0 = Math.max(ctx.currentTime, startT);
      const t1 = t0 + Math.max(0.02, durSec);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (detune) osc.detune.setValueAtTime(detune, t0);

      const safeAttack = Math.min(attack, durSec * 0.25);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(volume, t0 + safeAttack);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0008, volume * 0.58), t0 + durSec * 0.42);
      gain.gain.exponentialRampToValueAtTime(0.0001, t1);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(t0);
      osc.stop(t1 + 0.02);

      this._activeNodes.push({ node: osc, gain, stopAt: t1 + 0.03 });
    } catch {
      // Ignore scheduling errors
    }
  }

  _scheduleDrum(ctx, dest, type, startT, volume) {
    try {
      const t0 = Math.max(ctx.currentTime, startT);
      if (type === 'kick') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(140, t0);
        osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.085);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(volume * 1.45, t0 + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.095);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t0);
        osc.stop(t0 + 0.11);
        this._activeNodes.push({ node: osc, gain, stopAt: t0 + 0.12 });
        return;
      }

      const buffer = this._audio && this._audio.getNoiseBuffer();
      if (!buffer) return;
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      let dur = 0.055;
      let vol = volume;

      if (type === 'snare') {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(2200, t0);
        filter.Q.setValueAtTime(1.1, t0);
        dur = 0.075;
        vol = volume * 0.95;
      } else if (type === 'bell') {
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(5800, t0);
        filter.Q.setValueAtTime(2.0, t0);
        dur = 0.048;
        vol = volume * 0.42;
      } else {
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(4600, t0);
        filter.Q.setValueAtTime(1.2, t0);
        dur = 0.032;
        vol = volume * 0.35;
      }

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      const maxOffset = Math.max(0, buffer.duration - dur - 0.05);
      src.start(t0, Math.random() * maxOffset, dur + 0.02);
      src.stop(t0 + dur + 0.02);
      this._activeNodes.push({ node: src, gain, stopAt: t0 + dur + 0.03 });
    } catch {
      // Ignore scheduling errors
    }
  }
}
