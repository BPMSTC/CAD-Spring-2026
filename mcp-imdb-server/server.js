import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;
const BASE_URL = "https://imdb236.p.rapidapi.com";

if (!RAPIDAPI_KEY) {
  console.error("RAPIDAPI_KEY environment variable is required");
  process.exit(1);
}

function getHeaders() {
  return {
    "x-rapidapi-key": RAPIDAPI_KEY,
    "x-rapidapi-host": "imdb236.p.rapidapi.com",
    "Content-Type": "application/json",
  };
}

async function apiFetch(url) {
  const res = await fetch(url, { headers: getHeaders() });
  if (!res.ok) {
    throw new Error(`IMDB API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

const server = new McpServer({
  name: "imdb-mcp-server",
  version: "1.0.0",
});

server.tool(
  "search_movies",
  "Search for movies by title using IMDB autocomplete",
  { query: z.string().describe("The movie title to search for") },
  async ({ query }) => {
    const data = await apiFetch(
      `${BASE_URL}/api/imdb/autocomplete?query=${encodeURIComponent(query)}`
    );
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

server.tool(
  "get_top_movies",
  "Get the current most popular movies on IMDB",
  {},
  async () => {
    const data = await apiFetch(`${BASE_URL}/api/imdb/most-popular-movies`);
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

server.tool(
  "search_by_genre",
  "Search for movies by genre, sorted by number of votes",
  {
    genre: z.string().describe("Genre name (e.g. Action, Comedy, Drama, Horror, Sci-Fi)"),
    rows: z.number().optional().default(20).describe("Number of results to return"),
  },
  async ({ genre, rows }) => {
    const data = await apiFetch(
      `${BASE_URL}/api/imdb/search?type=movie&genre=${encodeURIComponent(genre)}&rows=${rows}&sortOrder=DESC&sortField=numVotes`
    );
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
