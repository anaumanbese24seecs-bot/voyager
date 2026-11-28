import { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';

function MapFocus({ center, zoom, markers }) {
  const map = useMap();
  useEffect(() => {
    if (!center) return;
    map.setView([center.lat, center.lng], zoom || 13, { animate: true });
  }, [center?.lat, center?.lng, zoom, map]);
  useEffect(() => {
    if (markers?.length > 1) {
      const bounds = markers.map((marker) => [marker.lat, marker.lng]);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markers?.length, map]);
  return null;
}

export default function MapView({
  center = { lat: 33.6844, lng: 73.0479 },
  zoom = 13,
  markers = [],
  height = 320,
  onSelect,
  className = '',
}) {
  const validMarkers = markers.filter(
    (marker) => Number.isFinite(Number(marker.lat)) && Number.isFinite(Number(marker.lng))
  );
  return (
    <div className={`v-map ${className}`.trim()} style={{ height }}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={zoom}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapFocus center={center} zoom={zoom} markers={validMarkers} />
        {validMarkers.map((marker, index) => (
          <CircleMarker
            key={marker.id || `${marker.lat}-${marker.lng}-${index}`}
            center={[Number(marker.lat), Number(marker.lng)]}
            radius={marker.active ? 11 : 8}
            pathOptions={{
              color: marker.active ? '#342820' : '#D94B3F',
              fillColor: marker.active ? '#D5A72E' : '#D94B3F',
              fillOpacity: 0.85,
              weight: 2,
            }}
            eventHandlers={{ click: () => onSelect?.(marker) }}
          >
            <Popup>
              <strong>{marker.name}</strong>
              {marker.subtitle && (
                <>
                  <br />
                  <span>{marker.subtitle}</span>
                </>
              )}
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
