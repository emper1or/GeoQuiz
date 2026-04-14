"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import type { GeoObject } from "./quiz-map";

// Fix for default marker icons in Next.js
// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

type MapClickHandlerProps = {
  onClick?: (lat: number, lng: number) => void;
  pinMode?: boolean;
};

function MapClickHandler({ onClick, pinMode }: MapClickHandlerProps) {
  useMapEvents({
    click(e) {
      if (onClick) {
        onClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });

  // Preview marker in pin mode
  const [previewPos, setPreviewPos] = useState<[number, number] | null>(null);
  useMapEvents({
    mousemove(e) {
      if (pinMode) {
        setPreviewPos([e.latlng.lat, e.latlng.lng]);
      }
    },
  });

  return (
    <>
      {pinMode && previewPos && (
        <Marker position={previewPos} opacity={0.5}>
          <Popup>Precise location</Popup>
        </Marker>
      )}
    </>
  );
}

function MapSizeInvalidator() {
  const map = useMap();

  useEffect(() => {
    const invalidate = () => {
      map.invalidateSize();
    };

    const timeoutId = window.setTimeout(invalidate, 0);
    const animationId = window.requestAnimationFrame(invalidate);

    let observer: ResizeObserver | null = null;
    const container = map.getContainer();
    if (typeof ResizeObserver !== "undefined" && container) {
      observer = new ResizeObserver(() => {
        invalidate();
      });
      observer.observe(container);
    }

    return () => {
      window.clearTimeout(timeoutId);
      window.cancelAnimationFrame(animationId);
      observer?.disconnect();
    };
  }, [map]);

  return null;
}

type MapInnerProps = {
  center?: [number, number];
  zoom?: number;
  objects?: GeoObject[];
  onMapClick?: (lat: number, lng: number) => void;
  height?: string;
  pinMode?: boolean;
};

export default function MapInner({
  center = [48.0, 37.0],
  zoom = 6,
  objects = [],
  onMapClick,
  height = "500px",
  pinMode = false,
}: MapInnerProps) {
  return (
    <div
      className={pinMode ? "ring-2 ring-primary ring-offset-2 rounded-lg" : ""}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={true}
        className="w-full rounded-lg border border-border"
        style={{ height, minHeight: height, zIndex: 1 }}
      >
        <MapSizeInvalidator />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {onMapClick && (
          <MapClickHandler onClick={onMapClick} pinMode={pinMode} />
        )}
        {objects.map((obj, index) => (
          <Marker
            key={obj.id || index}
            position={[obj.latitude, obj.longitude]}
          >
            <Popup>
              <div className="p-1">
                <p className="font-medium">{obj.name}</p>
                <p className="text-xs text-muted-foreground">
                  {obj.latitude.toFixed(4)}, {obj.longitude.toFixed(4)}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
