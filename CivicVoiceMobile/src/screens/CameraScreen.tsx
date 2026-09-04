import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  Modal,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import * as MediaLibrary from 'expo-media-library';
import * as Location from 'expo-location';
import * as Network from 'expo-network';
import { GeminiApiService } from '../services/geminiApi';
import { ENV, validateApiKey } from '../config/environment';
import { OfflineStorageService } from '../services/offlineStorage';
import ReportTemplateService from '../services/ReportTemplateService';

interface CapturedPhoto {
  uri: string;
  timestamp: Date;
  location?: Location.LocationObject;
}

export default function CameraScreen({ navigation }: any) {
  const { t } = useTranslation();
  const [facing, setFacing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [mediaPermission, requestMediaPermission] = MediaLibrary.usePermissions();
  const [capturedPhoto, setCapturedPhoto] = useState<CapturedPhoto | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportDescription, setReportDescription] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [geminiService, setGeminiService] = useState<GeminiApiService | null>(null);
  const [currentLocation, setCurrentLocation] = useState<Location.LocationObject | null>(null);
  const [locationPermission, setLocationPermission] = useState<Location.PermissionStatus | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const cameraRef = useRef<CameraView>(null);

  useEffect(() => {
    if (validateApiKey()) {
      setGeminiService(new GeminiApiService(ENV.GEMINI_API_KEY));
    }
    requestLocationPermission();
    
    // Monitor network status
    const checkNetworkStatus = async () => {
      try {
        const networkState = await Network.getNetworkStateAsync();
        setIsOnline(networkState.isConnected ?? false);
      } catch (error) {
        console.error('Error checking network status:', error);
        setIsOnline(false);
      }
    };

    checkNetworkStatus();
    const interval = setInterval(checkNetworkStatus, 5000); // Check every 5 seconds
    
    return () => clearInterval(interval);
  }, []);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(status);
      
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setCurrentLocation(location);
      }
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>We need your permission to show the camera</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
          base64: false,
        });
        
        if (photo) {
          setCapturedPhoto({
            uri: photo.uri,
            timestamp: new Date(),
            location: currentLocation || undefined,
          });
          setShowReportModal(true);
          
          // Auto-analyze the image with AI
          if (geminiService) {
            analyzeImage();
          }
        }
      } catch (error) {
        console.error('Error taking picture:', error);
        Alert.alert('Error', 'Failed to take picture');
      }
    }
  };

  const analyzeImage = async () => {
    if (!geminiService || !capturedPhoto) return;
    
    setIsAnalyzing(true);
    try {
      const analysisPrompt = `Analyze this image for civic issues and generate a standardized report.`;
      
      // Create context for image analysis
      const context = {
        location: currentLocation,
        recentReports: [], // Could be loaded from storage
        conversationHistory: [],
        currentTopic: 'standardized_report_generation'
      };
      
      // Generate standardized report instead of basic analysis
      const standardizedReport = await geminiService.generateStandardizedReport(analysisPrompt, context);
      setAiAnalysis(standardizedReport);
      
      // Also generate structured report data
      const reportTemplateService = ReportTemplateService.getInstance();
      const structuredReport = reportTemplateService.generateStandardizedReport(
        standardizedReport,
        currentLocation,
        reportDescription,
        capturedPhoto ? [{ uri: capturedPhoto.uri, timestamp: capturedPhoto.timestamp }] : []
      );
      
      // Store the structured report for later use
      await OfflineStorageService.saveReport(structuredReport);
      
      setReportDescription(standardizedReport.substring(0, 200) + '...');
      
      // Navigate to chat screen with the standardized report
      navigateToChatWithStandardizedReport(standardizedReport, structuredReport);
      
    } catch (error) {
      console.error('Error analyzing image:', error);
      setAiAnalysis('Unable to analyze image automatically. Please describe the issue manually.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const navigateToChatWithStandardizedReport = (standardizedReport: string, structuredReport: any) => {
    // Navigate to chat screen with standardized report
    navigation.navigate('Chat', {
      initialMessage: `I've generated a standardized civic report based on your image:\n\n${standardizedReport}\n\nThis report has been formatted according to municipal standards and includes all necessary details for proper processing. Would you like to review, modify, or submit this report?`,
      imageUri: capturedPhoto?.uri,
      location: currentLocation,
      analysisResult: standardizedReport,
      structuredReport: structuredReport,
      reportType: 'standardized'
    });
  };

  const navigateToChatWithImageAnalysis = (analysis: string) => {
    // Navigate to chat screen and pass the image analysis
    navigation.navigate('Chat', {
      initialMessage: `I've analyzed your uploaded image. Here's what I found:\n\n${analysis}\n\nWould you like me to help you create a detailed report or provide more information about this issue?`,
      imageUri: capturedPhoto?.uri,
      location: currentLocation,
      analysisResult: analysis
    });
  };

  const savePhoto = async () => {
    if (!capturedPhoto) return;
    
    try {
      if (!mediaPermission?.granted) {
        const { status } = await requestMediaPermission();
        if (status !== 'granted') {
          Alert.alert('Permission needed', 'Please grant media library permission to save photos');
          return;
        }
      }

      await MediaLibrary.saveToLibraryAsync(capturedPhoto.uri);
      Alert.alert('Success', 'Photo saved to gallery');
    } catch (error) {
      console.error('Error saving photo:', error);
      Alert.alert('Error', 'Failed to save photo');
    }
  };

  const submitReport = async () => {
    if (!capturedPhoto || !reportDescription.trim()) {
      Alert.alert('Incomplete Report', 'Please add a description for your report');
      return;
    }

    try {
      if (!isOnline) {
        // Save report offline
        await OfflineStorageService.saveReportOffline({
          description: reportDescription,
          imageUri: capturedPhoto.uri,
          location: currentLocation || undefined,
          timestamp: new Date(),
          aiAnalysis: aiAnalysis,
        });
        
        Alert.alert(
          'Report Saved Offline',
          'Your report has been saved locally and will be synced when you\'re back online.',
          [{ text: 'OK' }]
        );
      } else {
        // Navigate to chat with the report details for further assistance
        navigation.navigate('Chat', {
          initialMessage: `I've submitted a civic report with the following details:\n\nDescription: ${reportDescription}\n\nLocation: ${currentLocation ? `${currentLocation.coords.latitude.toFixed(4)}, ${currentLocation.coords.longitude.toFixed(4)}` : 'Not available'}\n\nAI Analysis: ${aiAnalysis}\n\nHow can I help you track this report or provide additional assistance?`,
          imageUri: capturedPhoto.uri,
          location: currentLocation,
          reportData: {
            description: reportDescription,
            analysis: aiAnalysis,
            timestamp: new Date(),
            location: currentLocation
          }
        });
      }
    } catch (error) {
      console.error('Error submitting report:', error);
      Alert.alert('Error', 'Failed to save report. Please try again.');
      return;
    }

    // Reset the form
    setShowReportModal(false);
    setCapturedPhoto(null);
    setReportDescription('');
    setAiAnalysis('');
  };

  const retakePhoto = () => {
    setCapturedPhoto(null);
    setShowReportModal(false);
    setReportDescription('');
    setAiAnalysis('');
  };

  const formatLocation = (location: Location.LocationObject) => {
    const lat = location.coords.latitude.toFixed(6);
    const lng = location.coords.longitude.toFixed(6);
    return `${lat}, ${lng}`;
  };

  const formatDateTime = (date: Date) => {
    const dateStr = date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const timeStr = date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
    return { dateStr, timeStr };
  };

  const GeotagOverlay = ({ photo }: { photo: CapturedPhoto }) => {
    const { dateStr, timeStr } = formatDateTime(photo.timestamp);
    
    return (
      <View style={styles.geotagOverlay}>
        <View style={styles.geotagContainer}>
          <View style={styles.geotagRow}>
            <MaterialIcons name="access-time" size={14} color="white" />
            <Text style={styles.geotagText}>{dateStr} {timeStr}</Text>
          </View>
          {photo.location && (
            <View style={styles.geotagRow}>
              <MaterialIcons name="location-on" size={14} color="white" />
              <Text style={styles.geotagText}>{formatLocation(photo.location)}</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <CameraView style={styles.camera} facing={facing} ref={cameraRef}>
        <View style={styles.overlay}>
          <View style={styles.topControls}>
            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => navigation.goBack()}
            >
              <MaterialIcons name="arrow-back" size={24} color="white" />
            </TouchableOpacity>
            <View style={styles.titleContainer}>
              <Text style={styles.title}>Report Issue</Text>
              {!isOnline && (
                <View style={styles.offlineIndicator}>
                  <MaterialIcons name="cloud-off" size={16} color="#f59e0b" />
                  <Text style={styles.offlineText}>Offline</Text>
                </View>
              )}
            </View>
            <TouchableOpacity style={styles.controlButton} onPress={toggleCameraFacing}>
              <MaterialIcons name="flip-camera-ios" size={24} color="white" />
            </TouchableOpacity>
          </View>

          <View style={styles.bottomControls}>
            <View style={styles.captureContainer}>
              <TouchableOpacity style={styles.captureButton} onPress={takePicture}>
                <View style={styles.captureInner} />
              </TouchableOpacity>
            </View>
            <Text style={styles.instruction}>Tap to capture civic issue</Text>
          </View>
        </View>
      </CameraView>

      <Modal
        visible={showReportModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={retakePhoto}>
              <Text style={styles.modalButton}>Retake</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Submit Report</Text>
            <TouchableOpacity onPress={submitReport}>
              <Text style={[styles.modalButton, styles.submitButton]}>Submit</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {capturedPhoto && (
              <View style={styles.imageContainer}>
                <Image source={{ uri: capturedPhoto.uri }} style={styles.previewImage} />
                <GeotagOverlay photo={capturedPhoto} />
              </View>
            )}

            <View style={styles.analysisSection}>
              <Text style={styles.sectionTitle}>AI Analysis</Text>
              {isAnalyzing ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color="#2563eb" />
                  <Text style={styles.loadingText}>Analyzing image...</Text>
                </View>
              ) : (
                <Text style={styles.analysisText}>
                  {aiAnalysis || 'No analysis available'}
                </Text>
              )}
            </View>

            <View style={styles.descriptionSection}>
              <Text style={styles.sectionTitle}>Description</Text>
              <TextInput
                style={styles.descriptionInput}
                value={reportDescription}
                onChangeText={setReportDescription}
                placeholder="Describe the civic issue you're reporting..."
                multiline
                numberOfLines={4}
                maxLength={500}
              />
              <Text style={styles.characterCount}>
                {reportDescription.length}/500 characters
              </Text>
            </View>

            <TouchableOpacity style={styles.savePhotoButton} onPress={savePhoto}>
              <MaterialIcons name="save" size={20} color="#2563eb" />
              <Text style={styles.savePhotoText}>Save Photo to Gallery</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'black',
  },
  message: {
    textAlign: 'center',
    paddingBottom: 10,
    color: 'white',
    fontSize: 16,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'space-between',
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
  },
  controlButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleContainer: {
    alignItems: 'center',
  },
  title: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  offlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  offlineText: {
    color: '#f59e0b',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  bottomControls: {
    alignItems: 'center',
    paddingBottom: 50,
  },
  captureContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#2563eb',
  },
  captureInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2563eb',
  },
  instruction: {
    color: 'white',
    fontSize: 14,
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    alignSelf: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  modalButton: {
    fontSize: 16,
    color: '#2563eb',
    fontWeight: '600',
  },
  submitButton: {
    color: '#10b981',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  imageContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  previewImage: {
    width: '100%',
    height: 300,
    borderRadius: 12,
  },
  geotagOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  geotagContainer: {
    padding: 12,
  },
  geotagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  geotagText: {
    color: 'white',
    fontSize: 12,
    marginLeft: 6,
    fontFamily: 'monospace',
  },
  analysisSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 10,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
  },
  loadingText: {
    marginLeft: 10,
    color: '#6b7280',
  },
  analysisText: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
    padding: 15,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
  },
  descriptionSection: {
    marginBottom: 20,
  },
  descriptionInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  characterCount: {
    textAlign: 'right',
    fontSize: 12,
    color: '#6b7280',
    marginTop: 5,
  },
  savePhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#2563eb',
    borderRadius: 8,
    marginBottom: 20,
  },
  savePhotoText: {
    marginLeft: 8,
    color: '#2563eb',
    fontSize: 16,
    fontWeight: '600',
  },
});
