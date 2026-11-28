import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Place } from '@/context/StepOutContext';
import { useColors } from '@/hooks/useColors';
import { Coordinates } from '@/services/location';

export function ExploreMap({
  base,
  places,
  onPressPlace,
  showRoute = false,
}: {
  base?: Coordinates | null;
  places: Place[];
  onPressPlace: (place: Place) => void;
  showRoute?: boolean;
}) {
  const colors = useColors();
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const apiKey = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY;

  useEffect(() => {
    if (!base || !mapElementRef.current) return;

    if (!mapRef.current) {
      mapRef.current = L.map(mapElementRef.current, {
        zoomControl: true,
        attributionControl: true,
      });
      L.tileLayer(
        `https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey=${apiKey || ''}`,
        {
          attribution: '&copy; OpenStreetMap contributors &copy; Geoapify',
          maxZoom: 20,
        },
      ).addTo(mapRef.current);
    }

    mapRef.current.setView([base.latitude, base.longitude], 13);
    mapRef.current.invalidateSize();

    mapRef.current.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.CircleMarker || layer instanceof L.Polyline) {
        mapRef.current?.removeLayer(layer);
      }
    });

    L.circleMarker([base.latitude, base.longitude], {
      radius: 8,
      color: '#F26D5B',
      fillColor: '#F26D5B',
      fillOpacity: 0.9,
      weight: 3,
    })
      .bindTooltip('Your base location')
      .addTo(mapRef.current);

    if (showRoute && places.length) {
      L.polyline(
        [[base.latitude, base.longitude], ...places.map((place) => [place.coordinate.latitude, place.coordinate.longitude] as [number, number])],
        { color: '#F26D5B', weight: 3, opacity: 0.8, dashArray: '6 7' },
      ).addTo(mapRef.current);
    }

    places.slice(0, 3).forEach((place, index) => {
      const marker = L.marker([place.coordinate.latitude, place.coordinate.longitude], {
        icon: L.divIcon({
          className: 'stepout-map-marker',
          html: `<div style="width:30px;height:30px;border-radius:15px;background:${place.accent};border:3px solid #FFFDF8;display:flex;align-items:center;justify-content:center;color:#18352D;font-weight:800;font-family:sans-serif;font-size:12px;box-shadow:0 2px 6px rgba(0,0,0,.25)">${index + 1}</div>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        }),
      })
        .bindTooltip(place.name)
        .addTo(mapRef.current!);
      marker.on('click', () => onPressPlace(place));
    });
  }, [base, places, onPressPlace, apiKey, showRoute]);

  useEffect(() => () => {
    mapRef.current?.remove();
    mapRef.current = null;
  }, []);

  if (!base) {
    return (
      <View style={[styles.fallback, { backgroundColor: colors.secondary }]}>
        <Text style={[styles.emptyText, { color: colors.foreground }]}>Choose a location to see the map.</Text>
      </View>
    );
  }

  return (
    <View style={styles.fallback}>
      <div ref={mapElementRef} style={{ width: '100%', height: '100%' }} />
      <View pointerEvents="none" style={[styles.attribution, { backgroundColor: colors.card }]}>
        <Text style={styles.attributionText}>© OpenStreetMap contributors · © Geoapify</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { height: 290, borderRadius: 28, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#DCE9DD' },
  emptyText: { fontSize: 12, fontWeight: '700' },
  attribution: { position: 'absolute', right: 8, bottom: 8, borderRadius: 7, paddingHorizontal: 7, paddingVertical: 4 },
  attributionText: { color: '#18352D', fontSize: 8 },
});
