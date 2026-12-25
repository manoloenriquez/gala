/** Universal Links: lets the iOS app open shared post/place/profile/collection URLs. */
export const dynamic = "force-static";

export function GET() {
  const team = process.env.APPLE_TEAM_ID;
  const bundle = process.env.IOS_BUNDLE_ID ?? "ph.gala.app";
  const appIDs = team ? [`${team}.${bundle}`] : [];
  return Response.json({
    applinks: {
      details: [
        {
          appIDs,
          components: [
            { "/": "/p/*", comment: "Posts" },
            { "/": "/place/*", comment: "Places" },
            { "/": "/u/*", comment: "Profiles" },
            { "/": "/c/*", comment: "Collections" },
          ],
        },
      ],
    },
  });
}
