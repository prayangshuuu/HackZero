import { ActionButton, Page, Panel } from "../../../components/ui";
import { requireSession } from "../../../lib/session";

type Coordinates = { latitude?: string; longitude?: string };
const input = "rounded border border-slate-600 bg-slate-950 p-2";

function coordinate(value: string | undefined, max: number) {
  if (typeof value !== "string" || !/^-?\d{1,3}(?:\.\d{1,7})?$/.test(value))
    return null;
  const number = Number(value);
  return Math.abs(number) <= max ? number : null;
}

export default async function Maps({
  searchParams,
}: {
  searchParams: Promise<Coordinates>;
}) {
  await requireSession();
  const { latitude, longitude } = await searchParams;
  const lat = coordinate(latitude, 85);
  const lon = coordinate(longitude, 180);
  let map: URL | undefined;
  if (lat !== null && lon !== null) {
    map = new URL("https://www.openstreetmap.org/export/embed.html");
    const bbox = [
      Math.max(-180, lon - 0.05),
      Math.max(-85, lat - 0.04),
      Math.min(180, lon + 0.05),
      Math.min(85, lat + 0.04),
    ];
    map.search = new URLSearchParams({
      bbox: bbox.join(","),
      layer: "mapnik",
      marker: `${lat},${lon}`,
    }).toString();
  }

  return (
    <Page title="Maps">
      <Panel title="Locate coordinates">
        <form
          action="/dashboard/maps"
          method="get"
          className="flex flex-wrap items-end gap-3"
        >
          <label className="grid gap-1">
            Latitude
            <input
              name="latitude"
              type="number"
              min="-85"
              max="85"
              step="any"
              defaultValue={lat ?? 3.139}
              className={input}
              required
            />
          </label>
          <label className="grid gap-1">
            Longitude
            <input
              name="longitude"
              type="number"
              min="-180"
              max="180"
              step="any"
              defaultValue={lon ?? 101.6869}
              className={input}
              required
            />
          </label>
          <ActionButton>Load OpenStreetMap</ActionButton>
        </form>
        {!map && (latitude !== undefined || longitude !== undefined) && (
          <p role="alert" className="text-rose-300">
            Enter valid latitude and longitude values with up to seven decimal
            places.
          </p>
        )}
      </Panel>
      {map && (
        <section aria-label="Map preview" className="space-y-2">
          <iframe
            title="OpenStreetMap coordinate preview"
            src={map.toString()}
            referrerPolicy="no-referrer"
            className="h-96 w-full rounded-xl border border-slate-700 bg-slate-900"
            loading="lazy"
          />
          <a
            href="https://www.openstreetmap.org/copyright"
            className="text-emerald-300 underline"
          >
            © OpenStreetMap contributors
          </a>
        </section>
      )}
    </Page>
  );
}
