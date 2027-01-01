import { describe, expect, it } from "vitest";
import { changeCase, getSlug, transliterate } from "@/lib/code/case";
import { formatColor, getContrast, getShades, parseColor, toHex } from "@/lib/code/color";
import { formatCss, getRemovedLines } from "@/lib/code/css";
import { detectTool } from "@/lib/code/detect";
import { countRows, getDiff, getPatch } from "@/lib/code/diff";
import { base64ToBytes, bytesToBase64, bytesToText, decodeUrl, encodeUrl, parseUrl, wrapLines } from "@/lib/code/encode";
import { getHash, isSameHash } from "@/lib/code/hash";
import { getLines, type Language, tokenize } from "@/lib/code/highlight";
import { fixJson, parseJson, printJson } from "@/lib/code/json";
import { decodeJwt, getJwtState, verifyJwt } from "@/lib/code/jwt";
import { buildIco } from "@/lib/code/raster";
import { explainPattern, splitPattern } from "@/lib/code/regex";
import { formatSql, minifySql } from "@/lib/code/sql";
import { cleanSvg, countScripts, getSvgColors, getSvgSize, replaceSvgColor, setSvgSize } from "@/lib/code/svg";
import { applyEdits, getOffset, getPosition } from "@/lib/code/text";
import { formatIso, getOffsetName, parseTime } from "@/lib/code/time";
import { jsonToYaml, yamlToJson } from "@/lib/code/yaml";
import { translate } from "@/lib/i18n";
import { regexMessages } from "@/lib/i18n/regex";

const pretty = { indent: "  ", sortKeys: false, shortArrays: true };
const compact = { ...pretty, indent: "" };

describe("json", () => {
    it("formats like the design and keeps numbers as typed", () => {
        const { node, problems } = parseJson('{"id":12345678901234567890,"price":1.0,"roles":["admin","editor"],"empty":{}}');
        expect(problems).toEqual([]);
        expect(printJson(node!, pretty)).toBe(
            '{\n  "id": 12345678901234567890,\n  "price": 1.0,\n  "roles": ["admin", "editor"],\n  "empty": {}\n}',
        );
        expect(printJson(node!, { ...compact, sortKeys: true })).toBe(
            '{"empty":{},"id":12345678901234567890,"price":1.0,"roles":["admin","editor"]}',
        );
    });

    it("finds several problems at their places", () => {
        const text = "{\n  \"name\": 'Mira',\n  \"on\": true,\n}";
        const { problems } = parseJson(text);
        expect(problems.map((problem) => problem.code)).toEqual(["singleQuotes", "trailingComma"]);
        expect(getPosition(text, problems[0].start)).toEqual({ line: 2, column: 11 });
        expect(getPosition(text, problems[1].start)).toEqual({ line: 3, column: 13 });
    });

    it.each([
        ["{'a': 1,}", { a: 1 }],
        ["{a: True, b: None}", { a: true, b: null }],
        ['{"a": 1 "b": 2}', { a: 1, b: 2 }],
        ['{"a" 1}', { a: 1 }],
        ["[1, 2,, 3,]", [1, 2, 3]],
        ['{"a": [1, 2}', { a: [1, 2] }],
        ['// note\n{"a": /* x */ 1}', { a: 1 }],
        ["{“a”: “b”}", { a: "b" }],
        ["{'it\\'s': 'say \"hi\"'}", { "it's": 'say "hi"' }],
        ['{"a": "x\ty"}', { a: "x\ty" }],
        ['{"a": "open,\n"b": 2}', { a: "open", b: 2 }],
        ['{"path": "C:\\Users"}', { path: "C:\\Users" }],
        ["[+1, .5, 0x10, 1_000]", [1, 0.5, 16, 1000]],
        ['{"a": 1};', { a: 1 }],
        ['{"a": {"b": [1', { a: { b: [1] } }],
        ['{"a": , "b": 1}', { a: null, b: 1 }],
        ["{a = 1}", { a: 1 }],
    ])("fixes %s", (text, expected) => {
        expect(parseJson(text).problems.length).toBeGreaterThan(0);
        expect(JSON.parse(fixJson(text))).toEqual(expected);
    });

    it("agrees with JSON.parse on valid input", () => {
        for (const text of ['"a\\u00e9\\n"', "0", "-1.5e+3", "[]", " { } ", '[[],{"a":[null,false]}]', '""']) {
            const { node, problems } = parseJson(text);
            expect(problems).toEqual([]);
            expect(JSON.parse(printJson(node!, pretty))).toEqual(JSON.parse(text));
        }
    });

    it("doesn't hang or crash on hopeless input", () => {
        for (const text of ["", "{", "[[[[", "]", "{{}}", ":", '"', "'", "{,}", "[".repeat(5000), "\u0000", "function a() { return 1 }"]) {
            expect(() => fixJson(text)).not.toThrow();
        }
    });
});

describe("text positions", () => {
    it("converts both ways and applies edits", () => {
        expect(getOffset("ab\ncd", { line: 2, column: 2 })).toBe(4);
        expect(getPosition("ab\ncd", 4)).toEqual({ line: 2, column: 2 });
        expect(applyEdits("abcd", [{ start: 2, end: 3, text: "X" }, { start: 0, end: 1, text: "" }])).toBe("bXd");
    });
});

describe("css, sql, yaml", () => {
    it("formats css and finds removed comments", async () => {
        expect(await formatCss(".a{color:red;&:hover{top:0}}", { tabWidth: 2, useTabs: false })).toBe(
            ".a {\n  color: red;\n  &:hover {\n    top: 0;\n  }\n}\n",
        );
        expect(getRemovedLines("/*! keep */\n/* a\n b */\n.x{}")).toEqual([2, 3]);
    });
    it("formats and minifies sql without touching quoted text", async () => {
        const options = { dialect: "sql", keywords: "upper", tabWidth: 2, useTabs: false } as const;
        expect(await formatSql("select a from b where c='x  y'", options)).toContain("SELECT\n  a\nFROM\n  b");
        expect(minifySql("SELECT a , b -- note\nFROM  t\nWHERE x = 'a  -- b' AND (y = 1) ;")).toBe(
            "SELECT a,b FROM t WHERE x = 'a  -- b' AND (y = 1);",
        );
    });
    it("converts yaml both ways and points at mistakes", async () => {
        expect((await yamlToJson("a: 1\nb: [x, y]", "")).text).toBe('{"a":1,"b":["x","y"]}');
        expect(await jsonToYaml('{"a":1,"b":["x"]}', 2)).toBe("a: 1\nb:\n  - x\n");
        expect((await yamlToJson("a: 1\nb: [x", "")).problems[0]).toMatchObject({ line: 2 });
        expect((await yamlToJson("base: &b {x: 1}\nc: {<<: *b, y: 2}", "")).text).toContain('"c":{"x":1,"y":2}');
    });
});

describe("encoding", () => {
    it("handles Unicode, URL-safe text and binary data", () => {
        const bytes = new TextEncoder().encode("Привіт 👋");
        expect(bytesToText(base64ToBytes(bytesToBase64(bytes))!)).toBe("Привіт 👋");
        expect(bytesToText(base64ToBytes("_-8")!)).toBeNull();
        expect(base64ToBytes("a")).toBeNull();
        expect(base64ToBytes("не base64")).toBeNull();
        expect(wrapLines("abcdef", 4)).toBe("abcd\nef");
    });
    it("encodes and splits addresses", () => {
        expect(encodeUrl("a b&є", "component")).toBe("a%20b%26%D1%94");
        expect(encodeUrl("a b", "form")).toBe("a+b");
        expect(encodeUrl("https://a.b/c d?x=1", "address")).toBe("https://a.b/c%20d?x=1");
        expect(decodeUrl("a%20b%D1%94", "component")).toEqual({ text: "a bє", broken: 0 });
        expect(decodeUrl("100%", "component").broken).toBe(1);
        expect(decodeUrl("%FF", "component")).toEqual({ text: "%FF", broken: 1 });
        expect(parseUrl("https://a.b/c?x=1&y=%D1%94#top")).toEqual({
            origin: "https://a.b", path: "/c", hash: "top", params: [{ key: "x", value: "1" }, { key: "y", value: "є" }],
        });
    });
});

describe("jwt", () => {
    // The example token from RFC 7519 implementations: secret "your-256-bit-secret".
    const token =
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
    it("decodes and verifies", async () => {
        const jwt = decodeJwt(`Bearer ${token}`);
        if (typeof jwt === "string") throw new Error(jwt);
        expect(jwt.payload.name).toBe("John Doe");
        expect(getJwtState(jwt, 0)).toBe("endless");
        expect(await verifyJwt(jwt, "your-256-bit-secret", { base64Secret: false })).toBe("valid");
        expect(await verifyJwt(jwt, "wrong", { base64Secret: false })).toBe("invalid");
    });
    it("verifies a public key signature", async () => {
        const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
        const encode = (value: unknown) => btoa(JSON.stringify(value)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
        const body = `${encode({ alg: "ES256" })}.${encode({ exp: 10 })}`;
        const signature = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, new TextEncoder().encode(body)));
        const jwt = decodeJwt(`${body}.${bytesToBase64(signature).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_")}`);
        if (typeof jwt === "string") throw new Error(jwt);
        const pem = `-----BEGIN PUBLIC KEY-----\n${bytesToBase64(new Uint8Array(await crypto.subtle.exportKey("spki", publicKey)))}\n-----END PUBLIC KEY-----`;
        expect(await verifyJwt(jwt, pem, { base64Secret: false })).toBe("valid");
        expect(await verifyJwt(jwt, JSON.stringify(await crypto.subtle.exportKey("jwk", publicKey)), { base64Secret: false })).toBe("valid");
        expect(await verifyJwt(jwt, "text", { base64Secret: false })).toBe("badKey");
        expect(getJwtState(jwt, 10_000)).toBe("expired");
        expect(getJwtState(jwt, 9_999)).toBe("active");
    });
    it("names the broken part", () => {
        expect(decodeJwt("abc")).toBe("shape");
        expect(decodeJwt("a.b.c")).toBe("header");
    });
});

describe("hash", () => {
    const data = new TextEncoder().encode("abc");
    const plain = { secret: "", output: "hex" } as const;
    it("gives known values", () => {
        expect(getHash("MD5", data, plain)).toBe("900150983cd24fb0d6963f7d28e17f72");
        expect(getHash("SHA-256", data, plain)).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
        expect(getHash("SHA-256", new TextEncoder().encode("what do ya want for nothing?"), { ...plain, secret: "Jefe" })).toBe(
            "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
        );
        expect(isSameHash("BA78  file.zip", "ba78")).toBe(true);
    });
});

describe("case", () => {
    it("splits words and changes case", () => {
        expect(changeCase("user profile URL2", "camelCase")).toBe("userProfileUrl2");
        expect(changeCase("getHTTPResponse", "snake_case")).toBe("get_http_response");
        expect(changeCase("Нова сторінка", "PascalCase")).toBe("НоваСторінка");
        expect(changeCase("one two\nthree four", "kebab-case")).toBe("one-two\nthree-four");
        expect(changeCase("ПРИВІТ, СВІТЕ. ЯК СПРАВИ?", "Sentence case")).toBe("Привіт, світе. Як справи?");
    });
    it("makes slugs from Ukrainian and Russian", () => {
        const options = { separator: "-", maxLength: 0, transliterate: true } as const;
        expect(getSlug("Їжак з'їв щось у Згорах!", options)).toBe("yizhak-ziv-shchos-u-zghorakh");
        expect(getSlug("Объявление ёлки", options)).toBe("obyavlenie-yolki");
        expect(getSlug("Crème brûlée & co", options)).toBe("creme-brulee-co");
        expect(getSlug("one two three", { ...options, maxLength: 9 })).toBe("one-two");
        expect(transliterate("don't")).toBe("don't");
    });
});

describe("diff", () => {
    const before = "server {\n  listen 80;\n  gzip off;\n}";
    const after = "server {\n  listen 443 ssl;\n  gzip on;\n  http2 on;\n}";
    const options = { ignoreSpace: false, ignoreCase: false, words: true };
    it("pairs changed lines and marks words", () => {
        const rows = getDiff(before, after, options);
        expect(rows.map((row) => row.kind)).toEqual(["same", "changed", "changed", "added", "same"]);
        expect(rows[1].beforeRanges).toEqual([{ start: 9, end: 11 }]);
        expect(countRows(rows, "added")).toBe(1);
        expect(countRows(getDiff("A \nb", "a\nb", { ...options, ignoreSpace: true, ignoreCase: true }), "same")).toBe(2);
    });
    it("makes a patch", () => {
        const patch = getPatch(before, after, "nginx.conf");
        expect(patch).toMatch(/^--- a\/nginx.conf\s*\n\+\+\+ b\/nginx.conf\s*\n@@ -1,4 \+1,5 @@/);
    });
});

describe("svg", () => {
    const source =
        '<svg width="24" height="24.000" onload="x()"><!-- Sketch --><circle cx="12" cy="12" r="12" fill="#FF5B1F"/><path fill="none" stroke="red" d="M1.23456 2L3 4"/><script>track()</script></svg>';
    it("cleans and never keeps scripts", async () => {
        const options = { removeEditorData: true, roundNumbers: true, keepViewBox: true, pretty: false };
        const clean = await cleanSvg(source, options);
        expect(clean).not.toMatch(/script|onload|Sketch/);
        expect(await cleanSvg(source, { ...options, removeEditorData: false })).not.toMatch(/script|onload/);
        expect(countScripts(source)).toBe(2);
        await expect(cleanSvg("<svg><g></svg>", options)).rejects.toMatchObject({ problem: { line: 1 } });
    });
    it("reads and changes size and colours", () => {
        expect(getSvgSize(source)).toEqual({ width: 24, height: 24, viewBox: null });
        expect(getSvgSize('<svg viewBox="0 0 10 20" width="5"/>')).toMatchObject({ width: 5, height: 10 });
        expect(setSvgSize(source, 48, 48)).toMatch(/^<svg onload="x\(\)" width="48" height="48" viewBox="0 0 24 24">/);
        expect(getSvgColors(source)).toEqual(["#ff5b1f", "red"]);
        expect(replaceSvgColor(source, "red", "#000")).toContain('stroke="#000"');
    });
});

describe("ico", () => {
    it("points at every image", () => {
        const bytes = buildIco([{ size: 16, png: new Uint8Array([1, 2]) }, { size: 256, png: new Uint8Array([3]) }]);
        const view = new DataView(bytes.buffer);
        expect([view.getUint16(2, true), view.getUint16(4, true), bytes[6], bytes[22]]).toEqual([1, 2, 16, 0]);
        expect(bytes[view.getUint32(34, true)]).toBe(3);
    });
});

describe("time", () => {
    it("reads numbers and dates", () => {
        expect(parseTime("1765531200")).toEqual({ time: 1765531200000, unit: "s" });
        expect(parseTime("1765531200000")).toEqual({ time: 1765531200000, unit: "ms" });
        expect(parseTime("2025-12-12T09:20:00Z")).toEqual({ time: 1765531200000, unit: null });
        expect(parseTime("31.02.2026")).toBeNull();
        expect(parseTime("hello")).toBeNull();
        expect(formatIso(1765531200000, "Europe/Kyiv")).toBe("2025-12-12T11:20:00+02:00");
        expect(getOffsetName(1765531200000, "UTC")).toBe("UTC");
    });
});

describe("color", () => {
    it("reads and writes formats", () => {
        const color = parseColor("#FF5B1F")!;
        expect(formatColor(color)).toEqual({
            hex: "#ff5b1f", rgb: "rgb(255 91 31)", hsl: "hsl(16 100% 56%)", oklch: expect.any(String),
        });
        expect(formatColor(parseColor("red")!).oklch).toBe("oklch(62.8% 0.258 29.2)");
        for (const text of ["rgb(255, 91, 31)", "rgb(255 91 31 / 100%)", "ff5b1f", formatColor(color).oklch]) {
            const parsed = parseColor(text)!;
            expect(Math.abs(parsed.g - color.g)).toBeLessThan(0.01);
        }
        expect(toHex(parseColor("hsl(120 100% 50% / 0.5)")!)).toBe("#00ff0080");
        expect(parseColor("hello")).toBeNull();
        expect(getContrast(parseColor("#000")!, parseColor("#fff")!)).toBeCloseTo(21);
        expect(getShades(color)).toHaveLength(11);
    });
});

describe("regex", () => {
    const t = translate(regexMessages, "en");
    it("explains a pattern", async () => {
        const parts = await explainPattern(String.raw`(?<user>[\w.+-]+)@\d{2,}`, "g", t, "en");
        expect(parts.map((part) => [part.raw, part.text, part.depth])).toEqual([
            [String.raw`(?<user>[\w.+-]+)`, "Group “user”", 0],
            [String.raw`[\w.+-]+`, "One of: a Latin letter, digit or _, ., +, -, 1 or more times", 1],
            ["@", "The “@” character", 0],
            [String.raw`\d{2,}`, "a digit, 2 or more times", 0],
        ]);
        expect(splitPattern("/a\\/b/gi")).toEqual({ pattern: "a\\/b", flags: "gi" });
    });

    it("counts in the plural forms of the language", async () => {
        const explain = async (pattern: string) =>
            (await explainPattern(pattern, "", translate(regexMessages, "uk"), "uk"))[0].text;
        expect(await explain(String.raw`\d{3}`)).toBe("цифра, рівно 3 рази");
        expect(await explain(String.raw`\d{5}`)).toBe("цифра, рівно 5 разів");
    });
});

describe("highlight", () => {
    it("never loses text", () => {
        const samples: [Language, string][] = [
            ["json", '{"a": [1, true, "x\\"y"], // c\n "b": null}'],
            ["css", "/* a */ .btn:hover { color: #fff; margin: .5em 0 } @media (width>1px){a{b:c}}"],
            ["yaml", "a: 1\n- b: 'x' # c\n---\nc: [1, 2]"],
            ["sql", "SELECT count(*) FROM a WHERE b='x' -- c"],
            ["markup", '<svg a="b"><!-- c --><g/></svg>'],
            ["jwt", "Bearer aa.bb.cc"],
            ["url", "https://a.b/?x=%20y&z=1#h"],
        ];
        for (const [language, text] of samples) {
            const tokens = tokenize(text, language);
            expect(tokens.map((token) => token.text).join("")).toBe(text);
            expect(tokens.some((token) => token.kind !== null)).toBe(true);
            const lines = getLines(text, language, [{ start: 2, end: 9, className: "m" }]);
            expect(lines.map((line) => line.map((piece) => piece.text).join("")).join("\n")).toBe(text);
        }
        const marked = getLines("abcdef", null, [{ start: 1, end: 3, className: "m" }]);
        expect(marked[0].map((piece) => [piece.text, piece.className])).toEqual([["a", ""], ["bc", "m"], ["def", ""]]);
    });
});

describe("detectTool", () => {
    it.each([
        ['{"id": 4182}', "json"],
        ["{'id': 4182,}", "json"],
        [".btn { color: red }", "css"],
        ["@media (max-width: 1px) {\n  a { b: c; }\n}", "css"],
        ["eyJhbGciOiJIUzI1NiJ9.eyJhIjoxfQ.x", "jwt"],
        ['<?xml version="1.0"?>\n<svg viewBox="0 0 1 1"></svg>', "svg"],
        ["SGVsbG8gd29ybGQ=", "base64"],
        ["1765531200", "timestamp"],
        ["2026-12-24 10:00", "timestamp"],
        ["https://example.com/?a=1", "url"],
        ["a%20b", "url"],
        ["#FF5B1F", "color"],
        ["rgb(1 2 3)", "color"],
        ["SELECT * FROM users", "sql"],
        ["name: Mira\nroles:\n  - admin", "yaml"],
        ["/^\\d+$/g", "regex"],
        ["Назва моєї статті", "case"],
        ["const a = () => {\n  return { b: 1 };\n};", null],
        ["", null],
    ])("%s → %s", (text, tool) => {
        expect(detectTool(text)).toBe(tool);
    });
});
