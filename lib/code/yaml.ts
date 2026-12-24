// lib/code/yaml.ts

import type { Position } from "./text";

export interface YamlResult {
    text: string;
    problems: (Position & { message: string; offset: number })[];
}

export async function yamlToJson(source: string, indent: string): Promise<YamlResult> {
    const { parseAllDocuments, LineCounter } = await import("yaml");
    const lineCounter = new LineCounter();
    const documents = parseAllDocuments(source, { lineCounter, merge: true });
    const list = Array.isArray(documents) ? documents : [];
    const problems = list
        .flatMap((document) => document.errors)
        .map((error) => {
            const { line, col } = lineCounter.linePos(error.pos[0]);
            return {
                line,
                column: col,
                offset: error.pos[0],
                // The rest repeats the source with a pointer.
                message: error.message.split(/ at line \d+/)[0],
            };
        });
    if (problems.length > 0) return { text: "", problems };
    const values = list.map((document) => document.toJS());
    const value = values.length > 1 ? values : (values[0] ?? null);
    return { text: JSON.stringify(value, null, indent), problems: [] };
}

/** `json` has to be valid. */
export async function jsonToYaml(json: string, indent: number): Promise<string> {
    const { stringify } = await import("yaml");
    return stringify(JSON.parse(json), { indent, lineWidth: 0 });
}
