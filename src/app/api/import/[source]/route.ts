import type { NextRequest } from "next/server";
import { fetchGames, fetchLichessGame, ImportError } from "@/lib/importers";

const LICHESS_ID = /^[A-Za-z0-9]{8}$/;

export async function GET(req: NextRequest, ctx: RouteContext<"/api/import/[source]">) {
  const { source } = await ctx.params;
  const q = req.nextUrl.searchParams;
  try {
    if (source === "chesscom" || source === "lichess") {
      return Response.json({ games: await fetchGames(source, (q.get("u") ?? "").trim()) });
    }
    if (source === "lichess-game") {
      const id = (q.get("id") ?? "").trim().slice(0, 8);
      if (!LICHESS_ID.test(id)) throw new ImportError(400, "That doesn't look like a Lichess game link.");
      return Response.json({ games: [await fetchLichessGame(id)] });
    }
    throw new ImportError(404, "Unknown import source.");
  } catch (e) {
    const status = e instanceof ImportError ? e.status : 500;
    const message = e instanceof ImportError ? e.message : "Import failed. Try again in a minute.";
    return Response.json({ error: message }, { status });
  }
}
