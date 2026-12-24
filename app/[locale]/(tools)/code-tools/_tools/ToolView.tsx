"use client";

import type { ToolId } from "@/lib/code/tools";
import dynamic from "next/dynamic";
import type { ComponentType } from "react";

/** Each tool is its own bundle, so a page only loads what it needs. */
const TOOLS: Record<ToolId, ComponentType> = {
    json: dynamic(() => import("./JsonTool").then((module) => module.JsonTool)),
    css: dynamic(() => import("./CssTool").then((module) => module.CssTool)),
    yaml: dynamic(() => import("./YamlTool").then((module) => module.YamlTool)),
    sql: dynamic(() => import("./SqlTool").then((module) => module.SqlTool)),
    base64: dynamic(() => import("./Base64Tool").then((module) => module.Base64Tool)),
    url: dynamic(() => import("./UrlTool").then((module) => module.UrlTool)),
    jwt: dynamic(() => import("./JwtTool").then((module) => module.JwtTool)),
    hash: dynamic(() => import("./HashTool").then((module) => module.HashTool)),
    regex: dynamic(() => import("./RegexTool").then((module) => module.RegexTool)),
    diff: dynamic(() => import("./DiffTool").then((module) => module.DiffTool)),
    case: dynamic(() => import("./CaseTool").then((module) => module.CaseTool)),
    svg: dynamic(() => import("./SvgTool").then((module) => module.SvgTool)),
    favicon: dynamic(() => import("./FaviconTool").then((module) => module.FaviconTool)),
    color: dynamic(() => import("./ColorTool").then((module) => module.ColorTool)),
    timestamp: dynamic(() => import("./TimeTool").then((module) => module.TimeTool)),
};

export function ToolView({ tool }: { tool: ToolId }) {
    const Tool = TOOLS[tool];
    return <Tool />;
}
