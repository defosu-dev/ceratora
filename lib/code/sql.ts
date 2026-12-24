// lib/code/sql.ts

import type { SqlLanguage } from "sql-formatter";

export const SQL_DIALECTS: { id: SqlLanguage; name: string }[] = [
    { id: "sql", name: "SQL" },
    { id: "postgresql", name: "PostgreSQL" },
    { id: "mysql", name: "MySQL" },
    { id: "sqlite", name: "SQLite" },
    { id: "transactsql", name: "T-SQL" },
    { id: "bigquery", name: "BigQuery" },
];

export async function formatSql(
    source: string,
    options: {
        dialect: SqlLanguage;
        keywords: "upper" | "lower" | "preserve";
        tabWidth: number;
        useTabs: boolean;
    },
): Promise<string> {
    const { format } = await import("sql-formatter");
    return format(source, {
        language: options.dialect,
        keywordCase: options.keywords,
        tabWidth: options.tabWidth,
        useTabs: options.useTabs,
        linesBetweenQueries: 1,
    });
}

const SQL_QUOTED =
    /('(?:[^'\\]|\\.|'')*'|"(?:[^"]|"")*"|`[^`]*`)|--[^\n]*|\/\*[\s\S]*?\*\//g;

/** Removes comments and extra space; quoted text stays as it is. */
export function minifySql(source: string): string {
    const quoted: string[] = [];
    // A private character keeps the place of each quoted part.
    return source
        .replace(SQL_QUOTED, (_match, text?: string) => {
            if (text === undefined) return " ";
            quoted.push(text);
            return "\uE000";
        })
        .replace(/\s+/g, " ")
        .replace(/ ?([,;]) ?/g, "$1")
        .replace(/\( /g, "(")
        .replace(/ \)/g, ")")
        .replace(/\) ;/g, ");")
        .replace(/\uE000/g, () => quoted.shift()!)
        .trim();
}
