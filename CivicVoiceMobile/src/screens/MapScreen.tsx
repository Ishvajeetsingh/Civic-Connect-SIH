import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Alert,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

const { width, height } = Dimensions.get('window');

export default function MapScreen() {
  const { t } = useTranslation();
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<'india' | 'user'>('india');

  // Default to India's center coordinates
  const indiaCenter = {
    latitude: 20.5937,
    longitude: 78.9629,
    zoom: 5
  };

  useEffect(() => {
    initializeMap();
  }, []);

  const initializeMap = async () => {
    setLoading(false);
    getCurrentLocation();
  };

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      
      setUserLocation({
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      });
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const zoomToIndia = () => {
    setCurrentView('india');
  };

  const zoomToUserLocation = () => {
    if (userLocation) {
      setCurrentView('user');
    } else {
      getCurrentLocation();
    }
  };

  const getMapHTML = () => {
    const location = currentView === 'user' && userLocation ? userLocation : indiaCenter;
    const zoom = currentView === 'user' ? 15 : 5;
    
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>India Map</title>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
            body { margin: 0; padding: 0; }
            #map { height: 100vh; width: 100vw; }
        </style>
    </head>
    <body>
        <div id="map"></div>
        <script>
            var map = L.map('map').setView([${location.latitude}, ${location.longitude}], ${zoom});
            
            // Use OpenStreetMap tiles (free)
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors',
                maxZoom: 19
            }).addTo(map);
            
            ${userLocation && currentView === 'user' ? `
            // Add user location marker
            var userMarker = L.marker([${userLocation.latitude}, ${userLocation.longitude}])
                .addTo(map)
                .bindPopup('Your Location')
                .openPopup();
            ` : ''}
            
            // Disable zoom controls for mobile
            map.touchZoom.enable();
            map.doubleClickZoom.enable();
            map.scrollWheelZoom.enable();
            map.boxZoom.enable();
            map.keyboard.enable();
            
            // Handle map events
            map.on('moveend', function() {
                var center = map.getCenter();
                var zoom = map.getZoom();
                window.ReactNativeWebView?.postMessage(JSON.stringify({
                    type: 'mapMove',
                    latitude: center.lat,
                    longitude: center.lng,
                    zoom: zoom
                }));
            });
        </script>
    </body>
    </html>
    `;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading Map...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        style={styles.map}
        source={{ html: getMapHTML() }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={false}
        scalesPageToFit={true}
        scrollEnabled={false}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'mapMove') {
              console.log('Map moved to:', data.latitude, data.longitude);
            }
          } catch (error) {
            console.error('Error parsing WebView message:', error);
          }
        }}
      />

      {/* Control Buttons */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity
          style={[styles.controlButton, currentView === 'india' && styles.activeButton]}
          onPress={zoomToIndia}
        >
          <MaterialIcons name="public" size={24} color={currentView === 'india' ? "#fff" : "#2563eb"} />
          <Text style={[styles.controlButtonText, currentView === 'india' && styles.activeButtonText]}>India</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, currentView === 'user' && styles.activeButton]}
          onPress={zoomToUserLocation}
        >
          <MaterialIcons name="my-location" size={24} color={currentView === 'user' ? "#fff" : "#2563eb"} />
          <Text style={[styles.controlButtonText, currentView === 'user' && styles.activeButtonText]}>My Location</Text>
        </TouchableOpacity>
      </View>

      {/* Info Panel */}
      <View style={styles.infoPanel}>
        <Text style={styles.infoPanelTitle}>India Map</Text>
        <Text style={styles.infoPanelText}>
          Interactive map of India using OpenStreetMap. Tap controls to navigate or find your location.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  controlsContainer: {
    position: 'absolute',
    top: 50,
    right: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 10,
    padding: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    marginVertical: 2,
    borderRadius: 8,
    backgroundColor: 'white',
    minWidth: 120,
  },
  activeButton: {
    backgroundColor: '#2563eb',
  },
  controlButtonText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#2563eb',
    fontWeight: '500',
  },
  activeButtonText: {
    color: '#fff',
  },
  infoPanel: {
    position: 'absolute',
    bottom: 20,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 10,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  infoPanelTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2563eb',
    marginBottom: 5,
  },
  infoPanelText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});
