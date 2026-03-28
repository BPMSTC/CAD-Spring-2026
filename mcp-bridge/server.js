import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY || "";

const app = express();
app.use(cors());
app.use(express.json());

let mcpClient = null;

async function connectMcp() {
  const serverPath = path.resolve(__dirname, "..", "mcp-imdb-server", "server.js");

  const transport = new StdioClientTransport({
    command: "node",
    args: [serverPath],
    env: { ...process.env, RAPIDAPI_KEY },
  });

  mcpClient = new Client({ name: "mcp-bridge", version: "1.0.0" });
  await mcpClient.connect(transport);

  const { tools } = await mcpClient.listTools();
  console.log(
    `Connected to MCP server. Available tools: ${tools.map((t) => t.name).join(", ")}`
  );
}

function extractJson(result) {
  const text = result.content?.[0]?.text;
  if (!text) return null;
  return JSON.parse(text);
}

app.get("/api/mcp/search", async (req, res) => {
  try {
    const query = req.query.query || req.query.q || "";
    if (!query) return res.status(400).json({ error: "query parameter required" });

    const result = await mcpClient.callTool({
      name: "search_movies",
      arguments: { query },
    });
    res.json(extractJson(result));
  } catch (err) {
    console.error("search_movies error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/mcp/top-movies", async (req, res) => {
  try {
    const result = await mcpClient.callTool({
      name: "get_top_movies",
      arguments: {},
    });
    res.json(extractJson(result));
  } catch (err) {
    console.error("get_top_movies error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/mcp/search-genre", async (req, res) => {
  try {
    const genre = req.query.genre || "";
    if (!genre) return res.status(400).json({ error: "genre parameter required" });

    const rows = parseInt(req.query.rows) || 20;
    const result = await mcpClient.callTool({
      name: "search_by_genre",
      arguments: { genre, rows },
    });
    res.json(extractJson(result));
  } catch (err) {
    console.error("search_by_genre error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/mcp/health", (_req, res) => {
  res.json({ status: mcpClient ? "connected" : "disconnected" });
});

async function main() {
  try {
    await connectMcp();
    app.listen(PORT, () => {
      console.log(`MCP Bridge running on http://localhost:${PORT}`);
      console.log(`  GET /api/mcp/search?query=...`);
      console.log(`  GET /api/mcp/top-movies`);
      console.log(`  GET /api/mcp/search-genre?genre=...`);
      console.log(`  GET /api/mcp/health`);
    });
  } catch (err) {
    console.error("Failed to start MCP bridge:", err);
    process.exit(1);
  }
}

main();
