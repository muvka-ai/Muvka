import { ReviewError, readComicReview } from "@/lib/server/comicReviewSource";
import { runComicScreening } from "@/lib/server/comicScreening";
import { serverContext } from "@/lib/server/context";
import { requireProject } from "@/lib/server/guard";
import { readJsonBodyOrNull } from "@/lib/server/requestSecurity";
import { NextResponse } from "next/server";
import { z } from "zod";

type Params = { params: Promise<{ projectId: string; episodeId: string }> };
const request = z
  .object({
    key: z.string().regex(/^[a-f0-9]{64}$/),
    step: z.number().int().nonnegative(),
    locale: z.string().max(20),
    confirmed: z.literal(true),
  })
  .strict();
function failed(e: unknown) {
  if (e instanceof ReviewError) return NextResponse.json({ error: e.code }, { status: e.status });
  if (
    e instanceof Error &&
    ["insufficient_credits", "price_unavailable", "official_server_required"].includes(e.message)
  )
    return NextResponse.json({ error: "review_billing_unavailable" }, { status: 402 });
  return NextResponse.json({ error: "review_unavailable" }, { status: 502 });
}
export async function GET(_req: Request, ctx: Params) {
  const { projectId, episodeId } = await ctx.params;
  if (!(await requireProject(projectId)))
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  try {
    return NextResponse.json(readComicReview(serverContext().db, projectId, episodeId).view, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return failed(e);
  }
}

export async function POST(req: Request, ctx: Params) {
  const { projectId, episodeId } = await ctx.params;
  if (!(await requireProject(projectId)))
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  const input = request.safeParse(await readJsonBodyOrNull(req));
  if (!input.success) return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  try {
    const signal = AbortSignal.any([req.signal, AbortSignal.timeout(120000)]);
    return NextResponse.json(
      await runComicScreening(serverContext().db, projectId, episodeId, input.data, signal),
    );
  } catch (e) {
    return failed(e);
  }
}
