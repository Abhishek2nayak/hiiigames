import { renderToReadableStream } from "react-dom/server.browser";
import { ServerRouter, type EntryContext } from "react-router";
import { isbot } from "isbot";

/** Makes the pages. With web streams, which both Node and Cloudflare have. */
export default async function handleRequest(request: Request, status: number, headers: Headers, context: EntryContext) {
  if (request.method === "HEAD") return new Response(null, { status, headers });
  // While building, pages are asked for as "/docs/", but people open "/docs". Both have to make the same page.
  const { location } = context.staticHandlerContext;
  if (process.env.IS_RR_BUILD_REQUEST === "yes") location.pathname = location.pathname.replace(/(.)\/$/, "$1");
  const stream = await renderToReadableStream(<ServerRouter context={context} url={request.url} />, {
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]),
    onError(error) { status = 500; console.error(error); },
  });
  if (isbot(request.headers.get("user-agent") ?? "") || context.isSpaMode) await stream.allReady;
  headers.set("Content-Type", "text/html; charset=utf-8");
  return new Response(stream, { status, headers });
}
