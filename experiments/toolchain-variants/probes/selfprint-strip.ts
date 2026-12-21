// Same idea as selfprint.ts, but only erasable syntax (no enum, namespace or
// parameter properties), so strip-only runtimes can execute it unchanged.
type Pair<A, B> = [A, B];

interface Point {
  kind: string;
  x: number;
  y: number;
}

function distance2D(p: Point, scale: number = 1): number {
  return Math.hypot(p.x, p.y) * scale;
}

function first<A, B>(pair: Pair<A, B>): A {
  return pair[0];
}

const clamp = (n: number, lo: number, hi: number): number => Math.min(Math.max(n, lo), hi);

const literal = { kind: "pt", x: 3, y: 4 } satisfies Point;

console.log("run=" + distance2D(literal) + "," + first(["a", 2]) + "," + clamp(9, 0, 5));

const sections: Array<[string, string]> = [
  ["distance2D", distance2D.toString()],
  ["first", first.toString()],
  ["clamp", clamp.toString()],
];

for (const [label, src] of sections) {
  console.log("--- " + label + " ---");
  console.log(src);
}
