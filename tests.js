"use strict";

var assert = require("assert");
var equal = require("deep-equal");
var clone = require("clone");
var json0 = require("ot-json0");
let json1 = require("ot-json1");
let diffMatchPatch = require("diff-match-patch");
let textUnicode = require("ot-text-unicode");
var jsondiff = require("./index.js");

var tests = [
	// Tests of equality
	[
		5,
		5,
	],
	[
		"foo",
		"foo",
	],
	[
		["foo"],
		["foo"],
	],
	[
		[],
		[],
	],
	[
		{},
		{},
	],
	// Tests of li/ld
	[
		[],
		["foo"]
	],
	[
		["foo"],
		["bar"]
	],
	[
		["foo", "bar"],
		["bar"]
	],
	[
		["foo", "bar", "quux"],
		["bar"]
	],
	[
		[["foo", "bar"], "bar"],
		["bar", "bar"]
	],
	[
		[["foo", "bar"], "bar"],
		[]
	],
	[
		[[["foo"], "bar"], "quux"],
		["quux"]
	],
	[
		["foo", "bar", "quux"],
		["bar", "quux"]
	],
	// Tests for object/array
	[
		{},
		[]
	],
	[
		[],
		{}
	],
	// Tests for oi/od
	[
		{},
		{"foo":"bar"}
	],
	[
		{"foo":"bar"},
		{"foo":"quux"}
	],
	[
		[	{ foo: 'bar' } ],
		[	{} ]
	],
	// Null tests
	[null, null],
	[null, "foo"],
	[null, 123],
	["foo", null],
	[123, null],
	[null, {}],
	[{}, null],
	// String tests
	// Inspired by https://github.com/google/diff-match-patch/blob/master/javascript/tests/diff_match_patch_test.js
	["abc", "xyz"],
	["1234abcdef", "1234xyz"],
	["1234", "1234xyz"],
	["abc", "xyz"],
	["abcdef1234", "xyz1234"],
	["1234", "xyz1234"],
	["", "abcd"],
	["abc", "abcd"],
	["123456", "abcd"],
	["123456xxx", "xxxabcd"],
	["fi", "\ufb01i"],
	["1234567890", "abcdef"],
	["12345", "23"],
	["1234567890", "a345678z"],
	["a345678z", "1234567890"],
	["abc56789z", "1234567890"],
	["a23456xyz", "1234567890"],
	["121231234123451234123121", "a1234123451234z"],
	["x-=-=-=-=-=-=-=-=-=-=-=-=", "xx-=-=-=-=-=-=-="],
	["-=-=-=-=-=-=-=-=-=-=-=-=y", "-=-=-=-=-=-=-=yy"],
	["qHilloHelloHew", "xHelloHeHulloy"],
	["abcdefghijk", "fgh"],
	["abcdefghijk", "efxhi"],
	["abcdefghijk", "cdefxyhijk"],
	["abcdefghijk", "bxy"],
	["123456789xx0", "3456789x0"],
	["abcdefghijk", "efxyhi"],
	["abcdefghijk", "bcdef"],
	["abcdexyzabcde", "abccde"],
	["abcdefghijklmnopqrstuvwxyz01234567890", "XabXcdXefXghXijXklXmnXopXqrXstXuvXwxXyzX01X23X45X67X89X0"],
	["abcdef1234567890123456789012345678901234567890123456789012345678901234567890uvwxyz", "abcdefuvwxyz"],
	["1234567890123456789012345678901234567890123456789012345678901234567890", "abc"],
	["XY", "XtestY"],
	["XXXXYYYY", "XXXXtestYYYY"],
	["The quick brown fox jumps over the lazy dog.", "Woof"],
	// Big tests
	[
		[],
		["the", {"quick":"brown", "fox":"jumped"}, "over", {"the": ["lazy", "dog"]}]
	],
	[
		["the", {"quick":"brown", "fox":"jumped"}, "over", {"the": ["lazy", "dog"]}],
		[]
	],
	[
		[["the", {"quick":"black", "fox":"jumped"}, "over", {"the": ["lazy", "dog"]}]],
		["the", {"quick":"brown", "fox":"leapt"}, "over", {"the": ["stupid", "dog"]}]
	],
	// Real-life jsonml tests
	[
		[ 'html', {}, [ 'body', {}, '\n\n', '\n\n',     [ 'p', {}, 'Quux!' ] ], '\n' ],
		[ 'html', {}, [ 'body', {}, '\n\n', '\n\n\n\n', [ 'p', {}, 'Quux!' ] ], '\n' ]
	],
	[
		[ 'html', {}, [ 'body', {}, '\n\n', '\n\n', [ 'p', {}, 'Quux!' ] ], '\n' ],
		[ 'html', {}, [ 'body', {}, '\n\n\n\n',     [ 'p', {}, 'Quux!' ] ], '\n' ]
	],
	[
		["html", {},
			["body", {},
				"foo", ["b", {}, "hello"],
				"foo", ["b", {}], ["strong", {}, "bar"]
			]
		],
		["html", {},
			["body", {},
				"foo", ["b", {}], ["strong", {}, "bar"],
				["p", {}]
			]
		]
	],
	[
		["html", {},
			"\n",
			["body", {"contenteditable":""},
				"\n",
				["div", {}, "a"],
				"\n",
				["div", {}, "b"],
				"\n",
				["div", {}, "c"],
				"\n"
			],
			"\n"
		],
		["html", {},
			"\n",
			["body", {"contenteditable":""},
				"\n",
				["div", {}, "b"],
				"\n",
				["div", {}, "c"],
				"\n"
			],
			"\n"
		]
	]
];

// Test whether jsondiff modifies the input/output (it shouldn't).
tests.forEach(function([input, output]) {
	var cinput = clone(input), coutput = clone(output);
	jsondiff(input, output);
	assert(equal(cinput, input));
	assert(equal(coutput, output));
});

// Actual tests for json0
tests.forEach(function([input, output]) {
	var ops = jsondiff(input, output);

	// Don't let json0 mutate the input,
	// so we can use it in later tests.
	input = clone(input);
	ops.forEach(function(op) {
		assert.doesNotThrow(function() {
			input = json0.type.apply(input, [op]);
		}, null, "json0 could not apply transformation");
	});
	assert(equal(input, output));
});

// Actual tests for json1
tests.forEach(function([input, output]) {
	var ops = jsondiff(
		input,
		output,
		diffMatchPatch,
		json1,
		textUnicode
	);
	assert(equal(json1.type.apply(input, ops), output));
});


// JSON1 string regression tests: expected snapshots are the oracle, not
 // diff-match-patch's UTF-16 offsets. Replay serialized ops in both directions.
function checkUnicodePair(input, output, label) {
	var op = jsondiff(input, output, diffMatchPatch, json1, textUnicode);
	var inverse = jsondiff(output, input, diffMatchPatch, json1, textUnicode);
	var replay = json1.type.apply(clone(input), JSON.parse(JSON.stringify(op)));
	assert.deepStrictEqual(replay, output, label + ": forward");
	assert.deepStrictEqual(
		json1.type.apply(clone(output), JSON.parse(JSON.stringify(inverse))),
		input, label + ": reverse"
	);
	assert.deepStrictEqual(
		json1.type.apply(clone(input), json1.type.compose(op, inverse)),
		input, label + ": composition"
	);
}

var prefix = "const title = 'x';\n" + "😀".repeat(6) + "\nconst done = true;\n";
var distant = "😀" + "0123456789".repeat(30) + "𐐷";
var unicodeCases = [
	[prefix, prefix + "console.log('added after emoji');\n"],
	["😀abc", "😀abc!"],
	["😀abc", "😀ac"],
	["😀", "😃"],
	["😀😀", "😃😀"],
	["a😀b😃c", "a😃b😀c"],
	["👩🏽‍💻 code", "👨🏻‍💻 code"],
	["🇺🇳 / 🇺🇸", "🇺🇳 / 🇨🇦"],
	["e\u0301 café", "é cafe\u0301"],
	["中文 العربية 𐐷", "中文! العربية 𐐷"],
	["a\r\n😀\r\nb", "a\n😃\nb"],
	["", "😀"],
	["😀", ""],
	["😀 e\u0301", "😀 e\u0301"],
	["plain text", "plain text!"],
	[distant, "😃" + "0123456789".repeat(15) + "X" + "0123456789".repeat(15) + "𐐷!"],
	["😀".repeat(2048) + "end", "😀".repeat(2048) + "finish"]
];
unicodeCases.forEach(function([before, after], index) {
	checkUnicodePair(before, after, "root fixture " + index);
	checkUnicodePair({ files: [{ text: before }], untouched: "😀" },
		{ files: [{ text: after }], untouched: "😀" }, "nested fixture " + index);
});

// Fixtures from upstream PR #34 (New test cases).
// Preserve the original before/after strings; JSON1 uses code-point offsets,
// not JSON0's UTF-16 offsets or a particular diff decomposition.
var legacyUnicodeCases = [
	["Emoji replacement","1234abcdef","1234😃bcdef"],
	["Emoji insertion","1234abcdef","1234😃abcdef"],
	["Emoji deletion","1234😃abcdef","1234abcdef"],
	["Multiple emoji insertion","1234abcdef","1234😃😃abcdef"],
	["Multiple emoji deletion","1234😃😃abcdef","1234abcdef"],
	["Complex emoji replacement","Hello👋World","Hello🌍World"],
	["Multi-codepoint emoji insertion","text","text👨‍💻"],
	["Multi-codepoint emoji deletion","text👨‍💻more","textmore"],
	["Skin tone modifier emoji insertion","wave👋","wave👋🏽"],
	["Flag emoji replacement","Country🇺🇸flag","Country🇬🇧flag"],
	["Mixed Unicode characters","café🍕naïve","café🌮naïve"],
	["Emoji sequence with ZWJ","family👨‍👩‍👧‍👦end","family👨‍👩‍👧end"],
	["Mathematical symbols","equation∑∞","equation∫∞"],
	["CJK characters","hello世界","hello世間"],
	["Combining diacritical marks","café","café"],
	["Regional indicator symbols","🇺🇸🇬🇧🇫🇷","🇺🇸🇩🇪🇫🇷"]
];
legacyUnicodeCases.forEach(function([name, before, after]) {
	checkUnicodePair({ one: before }, { one: after }, "PR #34: " + name);
	checkUnicodePair(before, after, "PR #34 root: " + name);
});

// The same insertion must use different positional units for JSON0 and JSON1.
var unitBefore = { text: "😀" };
var unitAfter = { text: "😀!" };
var json0UnitOp = jsondiff(unitBefore, unitAfter, diffMatchPatch);
assert.deepStrictEqual(json0UnitOp, [{ p: ["text", 2], si: "!" }]);
assert.deepStrictEqual(json0.type.apply(clone(unitBefore), json0UnitOp), unitAfter);
var json1UnitOp = jsondiff(unitBefore, unitAfter, diffMatchPatch, json1, textUnicode);
assert.deepStrictEqual(json1UnitOp, ["text", { es: [1, "!"] }]);
assert.deepStrictEqual(json1.type.apply(clone(unitBefore), json1UnitOp), unitAfter);

// Generated, reproducible Unicode edits, including inserts, deletes, and
// replacements. Edit by code points so the generator never splits a pair.
var alphabet = ["a", "b", "\n", "\r\n", "\t", "😀", "😃", "𐐷",
	"👩🏽‍💻", "🇺🇳", "e\u0301", "é", "中文", "العربية", "\u200d", "\ufe0f"];
var seeds = [0x12345678, 0x73ad42ef, 1779033703, 0xc0ffee];
seeds.forEach(function(initialSeed) {
	var seed = initialSeed >>> 0;
	function next(limit) {
		seed ^= seed << 13;
		seed ^= seed >>> 17;
		seed ^= seed << 5;
		return (seed >>> 0) % limit;
	}
	function token() { return alphabet[next(alphabet.length)]; }
	for (var sample = 0; sample < 2500; sample++) {
		var sampleSeed = seed >>> 0;
		var before = Array.from({ length: next(40) }, token).join("");
		var points = Array.from(before);
		for (var step = 0; step < 4; step++) {
			var offset = next(points.length + 1);
			var remove = next(4);
			var added = next(3) ? token() : "";
			points.splice(offset, remove, added);
		}
		var after = points.join("");
		var a = { files: { a: { text: before }, b: { text: "untouched 😀" } } };
		var b = { files: { a: { text: after }, b: { text: sample % 3 ? "untouched 😀" : token() } } };
		var label = "seed=" + initialSeed + " sample=" + sample + " sampleSeed=" + sampleSeed;
		try {
			checkUnicodePair(a, b, label);
		} catch (error) {
			throw new Error(label + " before=" + JSON.stringify(a) +
				" after=" + JSON.stringify(b), { cause: error });
		}
	}
});

// Replay a chain of serialized edits, then apply every inverse in reverse order.
var original = { text: "😀 initial 👩🏽‍💻" };
var expected = clone(original), actual = clone(original), inverses = [];
for (var step = 0; step < 256; step++) {
	var points = Array.from(expected.text);
	points.splice((step * 17) % (points.length + 1), step % 3, alphabet[step % alphabet.length]);
	var target = { text: points.join("") };
	var forward = jsondiff(expected, target, diffMatchPatch, json1, textUnicode);
	inverses.push(JSON.parse(JSON.stringify(jsondiff(target, expected, diffMatchPatch, json1, textUnicode))));
	actual = json1.type.apply(actual, JSON.parse(JSON.stringify(forward)));
	assert.deepStrictEqual(actual, target, "chain step " + step);
	expected = target;
}
inverses.reverse().forEach(function(op) { actual = json1.type.apply(actual, op); });
assert.deepStrictEqual(actual, original);

// Concurrent insertions on either side of an astral character must converge.
var common = { text: "a😀b" };
var left = { text: "aL😀b" }, right = { text: "a😀Rb" };
var a = jsondiff(common, left, diffMatchPatch, json1, textUnicode);
var b = jsondiff(common, right, diffMatchPatch, json1, textUnicode);
var aPrime = json1.type.transform(a, b, "left");
var bPrime = json1.type.transform(b, a, "right");
assert.deepStrictEqual(json1.type.apply(left, bPrime), { text: "aL😀Rb" });
assert.deepStrictEqual(json1.type.apply(right, aPrime), { text: "aL😀Rb" });

// Independent edits must both survive, not merely converge to the same
// (possibly incorrect) snapshot. Check the two transform directions.
function checkConcurrentUnicode(base, opA, opB, expected, label) {
	var afterA = json1.type.apply(clone(base), opA);
	var afterB = json1.type.apply(clone(base), opB);
	assert.deepStrictEqual(json1.type.apply(afterB,
		json1.type.transform(opA, opB, "left")), expected, label + ": A after B");
	assert.deepStrictEqual(json1.type.apply(afterA,
		json1.type.transform(opB, opA, "right")), expected, label + ": B after A");
}

function diffText(before, after) {
	return jsondiff({ t: before }, { t: after }, diffMatchPatch, json1, textUnicode);
}

function removeText(offset, value) {
	return json1.editOp(["t"], textUnicode.type, textUnicode.remove(offset, value));
}

function insertText(offset, value) {
	return json1.editOp(["t"], textUnicode.type, textUnicode.insert(offset, value));
}

function replaceText(offset, before, after) {
	return json1.type.compose(removeText(offset, before), insertText(offset, after));
}

// Exact reproduction from @kbadk's review: a shared high surrogate at the
// end of an equality must not swallow the entire preceding ASCII prefix.
var reviewBase = { t: "abc".repeat(5) + "😀" };
var reviewA = diffText(reviewBase.t, "abc".repeat(5) + "😃");
var reviewB = removeText(0, 3);
var reviewExpected = { t: "abc".repeat(4) + "😃" };
assert.deepStrictEqual(reviewA, replaceText(15, "😀", "😃"),
	"review: only replace the emoji");
checkConcurrentUnicode(reviewBase, reviewA, reviewB, reviewExpected, "review reproduction");
checkConcurrentUnicode(reviewBase, reviewA, diffText(reviewBase.t, "abc".repeat(4) + "😀"),
	reviewExpected, "review reproduction with generated deletion");

// Distinct high surrogates with the same low surrogate: the equality
// starts inside the pair and must preserve the following common suffix.
var lowBefore = "\uD83D\uDE00";
var lowAfter = "\uD83E\uDE00";
var suffixBase = { t: lowBefore + "abcdefghij" };
var suffixA = diffText(suffixBase.t, lowAfter + "abcdefghij");
assert.deepStrictEqual(suffixA, replaceText(0, lowBefore, lowAfter),
	"shared low surrogate: only replace the supplementary character");
checkConcurrentUnicode(suffixBase, suffixA, removeText(8, 3),
	{ t: lowAfter + "abcdefg" }, "concurrent suffix deletion");

// One equality can start AND end inside different surrogate pairs. Keep
// its safe interior intact so concurrent changes to that text survive.
var interiorBase = { t: lowBefore + "middle" + "😄" };
var interiorA = diffText(interiorBase.t, lowAfter + "middle" + "😁");
var interiorExpectedOp = json1.type.compose(
	replaceText(0, lowBefore, lowAfter), replaceText(7, "😄", "😁"));
assert.deepStrictEqual(interiorA, interiorExpectedOp,
	"preserve equality between two changed supplementary characters");
checkConcurrentUnicode(interiorBase, interiorA, replaceText(1, "middle", "CENTER"),
	{ t: lowAfter + "CENTER😁" }, "concurrent interior replacement");

// Exercise insertions, deletions and replacements on either side of an
// emoji replacement, including code-point offsets after the emoji.
var aroundBase = { t: "left😀right" };
var aroundA = diffText(aroundBase.t, "left😃right");
[
	["prefix insertion", insertText(2, "!"), "le!ft😃right"],
	["suffix insertion", insertText(7, "!"), "left😃ri!ght"],
	["prefix deletion", removeText(0, 2), "ft😃right"],
	["suffix deletion", removeText(7, 3), "left😃ri"],
	["prefix replacement", replaceText(0, "le", "LE"), "LEft😃right"],
	["suffix replacement", replaceText(7, "ght", "GHT"), "left😃riGHT"]
].forEach(function([label, op, expected]) {
	checkConcurrentUnicode(aroundBase, aroundA, op, { t: expected }, label);
});

// Generated disjoint edits on either side of a surrogate-sharing emoji
// replacement, with independent known merged snapshots.
for (var localitySample = 1; localitySample <= 64; localitySample++) {
	var leftText = "a".repeat(localitySample) + "L";
	var rightText = "R" + "z".repeat(localitySample);
	var localityBase = { t: leftText + "😀" + rightText };
	var localityA = diffText(localityBase.t, leftText + "😃" + rightText);
	assert.deepStrictEqual(localityA, replaceText(leftText.length, "😀", "😃"),
		"generated locality " + localitySample);
	var localityB = diffText(localityBase.t, "!" + leftText + "😀" + rightText.slice(0, -1));
	checkConcurrentUnicode(localityBase, localityA, localityB,
		{ t: "!" + leftText + "😃" + rightText.slice(0, -1) },
		"generated disjoint edits " + localitySample);
}

console.log("Unicode regression fixtures, 10000 generated cases, replay and convergence passed.");

console.log("No errors!");
