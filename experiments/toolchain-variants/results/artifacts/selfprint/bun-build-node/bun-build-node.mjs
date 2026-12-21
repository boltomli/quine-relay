// selfprint.ts
var Mode;
((Mode) => {
  Mode[Mode["Off"] = 0] = "Off";
  Mode[Mode["On"] = 2] = "On";
  Mode["Auto"] = "auto";
})(Mode ||= {});
var Wrap;
((Wrap) => {
  Wrap.seed = 7;
  function double(n) {
    return n * 2;
  }
  Wrap.double = double;
})(Wrap ||= {});

class Counter {
  label;
  #n;
  constructor(label, start = 0) {
    this.label = label;
    this.#n = start;
  }
  bump(by = 1) {
    return this.#n += by;
  }
}
function unbox(box) {
  return box.value;
}
var arrow = (x) => x + 1;
console.log("mode=" + JSON.stringify(Mode));
console.log("wrap=" + Wrap.seed + "," + Wrap.double(3));
console.log("run=" + new Counter("c", 1).bump() + "," + unbox({ value: 41 }) + "," + arrow(1));
var sections = [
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
