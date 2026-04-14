import dynamic from "next/dynamic";

export type GeoObject = {
  id?: string;
  name: string;
  latitude: number;
  longitude: number;
  order_index?: number;
};

type QuizMapProps = {
  center?: [number, number];
  zoom?: number;
  objects?: GeoObject[];
  onMapClick?: (lat: number, lng: number) => void;
  height?: string;
  pinMode?: boolean;
};

// Dynamically import the actual map to avoid SSR issues with Leaflet
const MapInner = dynamic(() => import("./map-inner"), {
  ssr: false,
  loading: () => (
    <div
      className="w-full rounded-lg border border-border bg-muted/30 flex items-center justify-center"
      style={{ minHeight: "500px" }}
    >
      <p className="text-muted-foreground">Loading map...</p>
    </div>
  ),
});

export function QuizMap({
  center = [48.0, 37.0],
  zoom = 6,
  objects = [],
  onMapClick,
  height = "500px",
  pinMode = false,
}: QuizMapProps) {
  return (
    <MapInner
      center={center}
      zoom={zoom}
      objects={objects}
      onMapClick={onMapClick}
      height={height}
      pinMode={pinMode}
    />
  );
}
