import { SHARE_PATH } from "@/lib/share-link";

/** Tells iPhones to open shared games in the app when it's installed. Apple reads it from here, as JSON. */
export function GET() {
  return Response.json({ applinks: { details: [{ appIDs: ["2W38VTN474.app.matewise.ios"], components: [{ "/": SHARE_PATH }] }] } });
}
