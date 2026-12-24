
import { createHash } from "node:crypto";

export async function POST(request) {
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return Response.json(
        { error: "Konfigurasi Cloudinary belum lengkap" },
        { status: 500 }
      );
    }

    const body = await request.json();
    const resourceType = body.resource_type;

    if (!["image", "video"].includes(resourceType)) {
      return Response.json(
        { error: "Resource type harus image atau video" },
        { status: 400 }
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = "weaveflow";

    const signatureString =
      `folder=${folder}&timestamp=${timestamp}${apiSecret}`;

    const signature = createHash("sha1")
      .update(signatureString)
      .digest("hex");

    return Response.json({
      cloud_name: cloudName,
      api_key: apiKey,
      timestamp,
      folder,
      signature,
      resource_type: resourceType
    });

  } catch (error) {
    return Response.json(
      { error: error.message || "Upload signing failed" },
      { status: 500 }
    );
  }
}
