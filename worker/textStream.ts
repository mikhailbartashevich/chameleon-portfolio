/** Streams text at the pace the client reads. */
export function streamText(pieces: AsyncGenerator<string>, contentType: string): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await pieces.next();
        if (done) controller.close();
        else controller.enqueue(encoder.encode(value));
      } catch {
        // The client fills in whatever is missing.
        controller.close();
      }
    },
    async cancel() {
      await pieces.return(undefined);
    },
  });
  return new Response(body, {
    headers: { "content-type": `${contentType}; charset=utf-8`, "cache-control": "no-store" },
  });
}
