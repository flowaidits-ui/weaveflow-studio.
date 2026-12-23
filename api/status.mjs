export async function GET(request) {
  try {
    if (!process.env.FAL_KEY) {
      return Response.json(
        { error: "FAL_KEY belum dikonfigurasi" },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const requestId = searchParams.get("request_id");

    if (!requestId) {
      return Response.json(
        { error: "request_id wajib diisi" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `https://queue.fal.run/fal-ai/kling-video/v2.6/standard/motion-control/requests/${encodeURIComponent(requestId)}/status`,
      {
        headers: {
          Authorization: `Key ${process.env.FAL_KEY}`
        }
      }
    );

    const result = await response.json();

    return Response.json(result, {
      status: response.status
    });
  } catch (error) {
    return Response.json(
      { error: error.message || "Server error" },
      { status: 500 }
    );
  }
}
