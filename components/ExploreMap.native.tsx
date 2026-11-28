import { StyleSheet, Text, View } from 'react-native';
import MapView, { Circle, Marker, Polyline, UrlTile } from 'react-native-maps';
import { Place } from '@/context/StepOutContext';
import { useColors } from '@/hooks/useColors';

import { Coordinates } from '@/services/location';

export function ExploreMap({ base, places, onPressPlace, showRoute = false }: { base: Coordinates | null; places: Place[]; onPressPlace: (place: Place) => void; showRoute?: boolean }) {
  const colors = useColors();
  const geoapifyApiKey = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY;
  if (!base) {
    return <View style={[styles.emptyMap, { backgroundColor: colors.secondary }]}><Text style={{ color: colors.foreground }}>Choose a location to see the map.</Text></View>;
  }
  return (
    <View style={styles.mapContainer}>
      <MapView
        style={StyleSheet.absoluteFill}
        region={{ ...base, latitudeDelta: 0.055, longitudeDelta: 0.055 }}
        showsUserLocation
      >
        {geoapifyApiKey ? (
          <UrlTile
            urlTemplate={`https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey=${geoapifyApiKey}`}
            maximumZ={20}
          />
        ) : null}
        <Circle
          center={base}
          radius={1400}
          fillColor="rgba(242,109,91,0.08)"
          strokeColor="rgba(242,109,91,0.25)"
        />
        {showRoute && places.length ? (
          <Polyline
            coordinates={[base, ...places.map((place) => place.coordinate)]}
            strokeColor="#F26D5B"
            strokeWidth={3}
            lineDashPattern={[6, 7]}
          />
        ) : null}
        <Marker coordinate={base} title="Your base location" pinColor={colors.foreground} />
        {places.slice(0, 3).map((place, index) => (
          <Marker
            key={place.id}
            coordinate={place.coordinate}
            title={place.name}
            description={place.distance}
            pinColor={place.accent}
            onPress={() => onPressPlace(place)}
          >
            <View style={[styles.nativeMarker, { backgroundColor: place.accent }]}>
              <Text style={styles.markerText}>{index + 1}</Text>
            </View>
          </Marker>
        ))}
      </MapView>
      <View style={styles.attribution} pointerEvents="none">
        <Text style={styles.attributionText}>© OpenStreetMap contributors · © Geoapify</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapContainer: { height: 290, borderRadius: 28, overflow: 'hidden' },
  emptyMap: { height: 290, borderRadius: 28, alignItems: 'center', justifyContent: 'center', padding: 20 },
  attribution: { position: 'absolute', right: 6, bottom: 4, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.82)', paddingHorizontal: 4, paddingVertical: 2 },
  attributionText: { color: '#18352D', fontSize: 8 },
  nativeMarker: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FFFDF8' },
  markerText: { color: '#18352D', fontSize: 12, fontWeight: '800' },
});