// One TypeScript source, processed by every toolchain in this image.
// No compiler/runtime/version detection: it only prints what the toolchain
// leaves behind in Function.prototype.toString() and in runtime enum output.
type Tag = "alpha" | "beta";

interface Box<T> {
  value: T;
  tag?: Tag;
}

enum Mode {
  Off = 0,
  On = 1 << 1,
  Auto = "auto",
}

namespace Wrap {
  export const seed: number = 7;
  export function double(n: number): number {
    return n * 2;
  }
}

class Counter {
  #n: number;
  constructor(public readonly label: string, start: number = 0) {
    this.#n = start;
  }
  bump(by: number = 1): number {
    return (this.#n += by);
  }
}

function unbox<T extends Box<number>>(box: T): T["value"] {
  return box.value satisfies number;
}

const arrow = (x: number): number => x + 1;

console.log("mode=" + JSON.stringify(Mode));
console.log("wrap=" + Wrap.seed + "," + Wrap.double(3));
console.log("run=" + new Counter("c", 1).bump() + "," + unbox({ value: 41 }) + "," + arrow(1));

const sections: Array<[string, string]> = [
  ["Counter", Counter.toString()],
  ["Counter.bump", Counter.prototype.bump.toString()],
  ["Wrap.double", Wrap.double.toString()],
  ["unbox", unbox.toString()],
  ["arrow", arrow.toString()],
];

for (const [label, src] of sections) {
  console.log("--- " + label + " ---");
  console.log(src);
}
