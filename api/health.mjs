
export function GET() {
  return Response.json({
    ok: true,
    message: "WeaveFlow backend aktif",
    falConfigured: Boolean(process.env.FAL_KEY)
  });
}
