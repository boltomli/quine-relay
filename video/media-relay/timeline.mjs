// Shared timeline for video 04 (Media Relay).
// Imported by extract-data.mjs, music.mjs and mix-audio.mjs so the storyboard,
// the soundtrack accents and the MIDI playback window stay in sync.
export const FPS = 30;
export const DURATION = 134;

export const CHAPTERS = [
  { id: 'C0', name: '冷开场', a: 0, b: 18 },
  { id: 'C1', name: '介质盘点', a: 18, b: 34 },
  { id: 'C2', name: '8 棒花插环', a: 34, b: 50 },
  { id: 'C3', name: '实测 01–04', a: 50, b: 80 },
  { id: 'C4', name: '实测 05–08 · MIDI', a: 80, b: 106 },
  { id: 'C5', name: '闭环与第二圈', a: 106, b: 122 },
  { id: 'C6', name: '收尾', a: 122, b: 134 }
];

// The video plays a slowed-down, softened arrangement of the first characters
// of 08_qr.mid (8 chars = 72 notes, one note every 75 ms, 100 ms between chars,
// plus a short ring-out tail). It is still the MIDI's real note sequence.
export const MIDI_PLAY = 6.5;
export const MIDI_WINDOW = { a: 92.0, b: 98.5 };
export const MIDI_SLOW = { chars: 8, noteDt: 0.075, groupGap: 0.10 };

// Visual / audio cue times (seconds).
export const CUES = {
  C0: { img: 0.25, zoom: 3.3, cmd: 7.4, out: 8.3, ring: 12.7 },
  C1: { row: 19.0, step: 1.2, note: 29.6 },
  C2: { row: 34.9, step: 0.55, ring: 35.2 },
  C3: { row: 50.6, step: 0.35, detail: 55.0, img: 61.7, zoom: 62.5, labels: 64.4, decode: 66.5, cmd: 69.5, out: 72.0, tail: 76.5 },
  C4: { row: 80.6, step: 0.30, detail: 85.0, facts: 87.4, pre: 90.5, play: 92.0, vlt: 98.9, close: 102.6 },
  C5: { row: 106.5, step: 0.18, close: 109.4, lap: 110.8 },
  C6: { title: 122.3, card: 124.6, credits: 127.0, closing: 128.4 }
};
