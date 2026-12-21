// One TypeScript source, processed by every toolchain in this image.
// No compiler/runtime/version detection: it only prints what the toolchain
// leaves behind in Function.prototype.toString() and in runtime enum output.
var Mode = /*#__PURE__*/ function(Mode) {
    Mode[Mode["Off"] = 0] = "Off";
    Mode[Mode["On"] = 2] = "On";
    Mode["Auto"] = "auto";
    return Mode;
}(Mode || {});
(function(Wrap) {
    Wrap.seed = 7;
    function double(n) {
        return n * 2;
    }
    Wrap.double = double;
})(Wrap || (Wrap = {}));
class Counter {
    label;
    #n;
    constructor(label, start = 0){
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
const arrow = (x)=>x + 1;
console.log("mode=" + JSON.stringify(Mode));
console.log("wrap=" + Wrap.seed + "," + Wrap.double(3));
console.log("run=" + new Counter("c", 1).bump() + "," + unbox({
    value: 41
}) + "," + arrow(1));
const sections = [
    [
        "Counter",
        Counter.toString()
    ],
    [
        "Counter.bump",
        Counter.prototype.bump.toString()
    ],
    [
        "Wrap.double",
        Wrap.double.toString()
    ],
    [
        "unbox",
        unbox.toString()
    ],
    [
        "arrow",
        arrow.toString()
    ]
];
for (const [label, src] of sections){
    console.log("--- " + label + " ---");
    console.log(src);
}
var Wrap;

