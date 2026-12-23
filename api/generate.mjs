
const MODEL_ID = "fal-ai/kling-video/v2.6/standard/motion-control";

export async function POST(request) {
  try {
    if (!process.env.FAL_KEY) {
      return Response.json(
        { error: "FAL_KEY belum dikonfigurasi" },
        { status: 500 }
      );
    }

    const body = await request.json();

    const {
      image_url,
      video_url,
      prompt = "",
      keep_original_sound = true,
      character_orientation = "video"
    } = body;

    if (!image_url || !video_url) {
      return Response.json(
        { error: "Image URL dan video URL wajib diisi" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `https://queue.fal.run/${MODEL_ID}`,
      {
        method: "POST",
        headers: {
          Authorization: `Key ${process.env.FAL_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          image_url,
          video_url,
          prompt,
          keep_original_sound,
          character_orientation
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return Response.json(
        { error: result.detail || result.message || "Fal.ai request failed" },
        { status: response.status }
      );
    }

    return Response.json(result);
  } catch (error) {
    return Response.json(
      { error: error.message || "Server error" },
      { status: 500 }
    );
  }
}
