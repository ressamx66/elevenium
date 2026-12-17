import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const root = fileURLToPath(new URL(".", import.meta.url));
const file = name => fileURLToPath(new URL(name, import.meta.url));
const servers = [
  {
    name: "OpenBone",
    args: [file("node_modules/@openbone/mcp/dist/bin.js"), "--no-bridge", "--project", file("walk-east.obone")],
    tool: "get_summary",
    input: {},
  },
  {
    name: "Rigby2D",
    args: [file("vendor/rigby2d/src/mcp/server.js"), "--root", root],
    tool: "inspect_project",
    input: { path: file("walk-east.spine.json") },
  },
];

for (const server of servers) {
  const client = new Client({ name: "kervanci-local-check", version: "1.0.0" });
  const transport = new StdioClientTransport({ command: process.execPath, args: server.args, cwd: root });
  try {
    await client.connect(transport, { timeout: 10000 });
    const { tools } = await client.listTools({}, { timeout: 10000 });
    assert.ok(tools.some(tool => tool.name === server.tool), server.tool);
    const result = await client.callTool({ name: server.tool, arguments: server.input }, undefined, { timeout: 10000 });
    assert.ok(!result.isError, JSON.stringify(result));
    const summary = JSON.stringify(result);
    assert.match(summary, /walk_east/);
    console.log(`${server.name} ${client.getServerVersion()?.version}: ${tools.length} tools; ${server.tool} found walk_east`);
  } finally {
    await client.close();
  }
}
