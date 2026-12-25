/** Android App Links verification. */
export const dynamic = "force-static";

export function GET() {
  const fingerprints = (process.env.ANDROID_SHA256_CERT_FINGERPRINTS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!fingerprints.length) return Response.json([]);
  return Response.json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: process.env.ANDROID_PACKAGE ?? "ph.gala.app",
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ]);
}
