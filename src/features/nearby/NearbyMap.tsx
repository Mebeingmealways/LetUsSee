import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Default Leaflet marker assets aren't bundler-friendly — point them at CDN.
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/images/marker-shadow.png",
});

interface NearbyMapProps {
  me: { lat: number; lon: number };
  them: { lat: number; lon: number };
}

const OSRM_BASE =
  import.meta.env.VITE_OSRM_BASE || "https://router.project-osrm.org";

interface OsrmRoute {
  geometry: { coordinates: [number, number][] };
  duration: number;
  distance: number;
}

function FitBounds({ a, b }: { a: [number, number]; b: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.fitBounds(L.latLngBounds([a, b]).pad(0.4));
  }, [map, a, b]);
  return null;
}

export function NearbyMap({ me, them }: NearbyMapProps) {
  const [route, setRoute] = useState<[number, number][] | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const url = `${OSRM_BASE}/route/v1/foot/${me.lon},${me.lat};${them.lon},${them.lat}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`OSRM ${res.status}`);
        const data: { routes: OsrmRoute[] } = await res.json();
        if (cancelled) return;
        const r = data.routes[0];
        if (!r) throw new Error("No route");
        setRoute(r.geometry.coordinates.map(([lon, lat]) => [lat, lon]));
        setDistance(r.distance);
        setDuration(r.duration);
      } catch (e) {
        if (!cancelled) setErr((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [me.lat, me.lon, them.lat, them.lon]);

  const meLL: [number, number] = [me.lat, me.lon];
  const themLL: [number, number] = [them.lat, them.lon];

  return (
    <div className="glass-strong overflow-hidden rounded-2xl">
      <div className="h-72 w-full">
        <MapContainer
          center={meLL}
          zoom={15}
          style={{ height: "100%", width: "100%", background: "#0b1020" }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='© <a href="https://osm.org/copyright">OpenStreetMap</a> contributors'
          />
          <Marker position={meLL} />
          <Marker position={themLL} />
          {route && <Polyline positions={route} pathOptions={{ weight: 4 }} />}
          <FitBounds a={meLL} b={themLL} />
        </MapContainer>
      </div>
      <div className="flex items-center justify-between px-4 py-2 text-xs">
        {err && <span className="text-rose-300">Route unavailable</span>}
        {!err && distance != null && (
          <>
            <span>
              {(distance / 1000).toFixed(distance < 1000 ? 2 : 1)} km on foot
            </span>
            {duration != null && (
              <span className="subtle">
                ~{Math.max(1, Math.round(duration / 60))} min walk
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
