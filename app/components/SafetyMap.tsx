'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import { Circle, CircleMarker, MapContainer, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import type { MapComplex, MapStation } from '@/amplify/functions/shared/response';
import { LEVEL_OPACITY, SAFETY } from './Planner';

const INDIA_CENTRE: [number, number] = [22.5, 80];
const UNKNOWN = '#9e9e9e';

interface Point {
  lat: number;
  lon: number;
}

function ClickToPick({ onPick }: { onPick: (lat: number, lon: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function FlyTo({ point }: { point: Point | null }) {
  const map = useMap();
  useEffect(() => {
    if (point) map.flyTo([point.lat, point.lon], Math.max(map.getZoom(), 11), { duration: 0.8 });
  }, [map, point]);
  return null;
}

export default function SafetyMap({
  complexes,
  stations,
  point,
  radiusKm,
  nearby,
  onPick,
}: {
  complexes: MapComplex[];
  stations: MapStation[];
  point: Point | null;
  radiusKm: number;
  nearby: Set<string>;
  onPick: (lat: number, lon: number) => void;
}) {
  return (
    <MapContainer center={INDIA_CENTRE} zoom={5} minZoom={4} preferCanvas className="h-full w-full" worldCopyJump={false}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickToPick onPick={onPick} />
      <FlyTo point={point} />

      {stations.map((s) => (
        <CircleMarker
          key={s.id}
          center={[s.lat, s.lon]}
          radius={2.5}
          bubblingMouseEvents={false}
          pathOptions={{ color: '#37474f', weight: 1, fillColor: '#eceff1', fillOpacity: s.freshness === 'Old' || !s.freshness ? 0.3 : 0.9 }}
        >
          <Tooltip>
            {s.name}
            <br />
            {s.pm25 !== undefined ? `${Math.round(s.pm25)} µg/m³ · ${s.freshness} (${s.ageH!.toFixed(1)} h ago)` : 'no recent report'}
          </Tooltip>
        </CircleMarker>
      ))}

      {complexes.map((c) => {
        const color = c.now ? SAFETY[c.now.action].color : UNKNOWN;
        const opacity = LEVEL_OPACITY[c.level];
        const isNear = nearby.has(c.id);
        return (
          <CircleMarker
            key={c.id}
            center={[c.lat, c.lon]}
            radius={isNear ? 8 : 5}
            bubblingMouseEvents={false}
            eventHandlers={{ click: () => onPick(c.lat, c.lon) }}
            pathOptions={{
              color: isNear ? '#111' : color,
              weight: isNear ? 2 : 1,
              opacity,
              fillColor: color,
              fillOpacity: 0.85 * opacity,
            }}
          >
            <Tooltip>
              <b>{c.name}</b>
              <br />
              {c.now ? `${SAFETY[c.now.action].label} now (${c.now.category}), ${c.level.toLowerCase()} confidence` : 'No forecast'}
            </Tooltip>
          </CircleMarker>
        );
      })}

      {point && (
        <>
          <Circle
            center={[point.lat, point.lon]}
            radius={radiusKm * 1000}
            interactive={false}
            pathOptions={{ color: '#1f6f4a', weight: 1.5, dashArray: '6 6', fillOpacity: 0.04 }}
          />
          <CircleMarker
            center={[point.lat, point.lon]}
            radius={9}
            interactive={false}
            pathOptions={{ color: '#fff', weight: 3, fillColor: '#1565c0', fillOpacity: 1 }}
          />
        </>
      )}
    </MapContainer>
  );
}
