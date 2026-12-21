var Mode = /* @__PURE__ */ ((Mode2) => {
  Mode2[Mode2["Off"] = 0] = "Off";
  Mode2[Mode2["On"] = 2] = "On";
  Mode2["Auto"] = "auto";
  return Mode2;
})(Mode || {});
var Wrap;
((Wrap2) => {
  Wrap2.seed = 7;
  function double(n) {
    return n * 2;
  }
  Wrap2.double = double;
})(Wrap || (Wrap = {}));
class Counter {
  constructor(label, start = 0) {
    this.label = label;
    this.#n = start;
  }
  label;
  #n;
  bump(by = 1) {
    return this.#n += by;
  }
}
function unbox(box) {
  return box.value;
}
const arrow = (x) => x + 1;
console.log("mode=" + JSON.stringify(Mode));
console.log("wrap=" + Wrap.seed + "," + Wrap.double(3));
console.log("run=" + new Counter("c", 1).bump() + "," + unbox({ value: 41 }) + "," + arrow(1));
const sections = [
  ["Counter", Counter.toString()],
  ["Counter.bump", Counter.prototype.bump.toString()],
  ["Wrap.double", Wrap.double.toString()],
  ["unbox", unbox.toString()],
  ["arrow", arrow.toString()]
];
for (const [label, src] of sections) {
  console.log("--- " + label + " ---");
  console.log(src);
}
