// Same idea as selfprint.ts, but only erasable syntax (no enum, namespace or
// parameter properties), so strip-only runtimes can execute it unchanged.
function distance2D(p, scale = 1) {
    return Math.hypot(p.x, p.y) * scale;
}
function first(pair) {
    return pair[0];
}
const clamp = (n, lo, hi)=>Math.min(Math.max(n, lo), hi);
const literal = {
    kind: "pt",
    x: 3,
    y: 4
};
console.log("run=" + distance2D(literal) + "," + first([
    "a",
    2
]) + "," + clamp(9, 0, 5));
const sections = [
    [
        "distance2D",
        distance2D.toString()
    ],
    [
        "first",
        first.toString()
    ],
    [
        "clamp",
        clamp.toString()
    ]
];
for (const [label, src] of sections){
    console.log("--- " + label + " ---");
    console.log(src);
}

