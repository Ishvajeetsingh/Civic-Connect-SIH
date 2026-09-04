import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import * as Location from 'expo-location';
import { GeminiApiService } from '../services/geminiApi';
import { ENV, validateApiKey } from '../config/environment';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  context?: {
    location?: Location.LocationObject;
    previousReports?: string[];
    currentIssueType?: string;
  };
}

interface ChatContext {
  location?: Location.LocationObject;
  recentReports: string[];
  conversationHistory: Message[];
  currentTopic?: string;
}

export default function ChatScreen({ route }: any) {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [geminiService, setGeminiService] = useState<GeminiApiService | null>(null);
  const [chatContext, setChatContext] = useState<ChatContext>({
    recentReports: [],
    conversationHistory: [],
  });
  const [isInputFocused, setIsInputFocused] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const audioRef = useRef<Audio.Recording>(null);

  useEffect(() => {
    // Initialize Gemini API service
    if (validateApiKey()) {
      setGeminiService(new GeminiApiService(ENV.GEMINI_API_KEY));
    } else {
      Alert.alert(
        'API Key Required',
        'Please configure your Gemini API key in src/config/environment.ts to use the chatbot feature.',
        [{ text: 'OK' }]
      );
    }

    // Get user location for context
    getCurrentLocation();
    
    // Load recent reports from storage (mock data for now)
    loadRecentReports();

    // Check if we have navigation params with image analysis
    const { initialMessage, imageUri, location, analysisResult, reportData } = route?.params || {};
    
    if (initialMessage) {
      // If we have an initial message from camera screen, use it
      const aiMessage: Message = {
        id: '1',
        text: initialMessage,
        isUser: false,
        timestamp: new Date(),
        context: {
          location: location,
          currentIssueType: analysisResult ? 'image_analysis' : 'report_submission'
        }
      };
      setMessages([aiMessage]);
      
      // Update chat context with the provided data
      if (location) {
        setChatContext(prev => ({ ...prev, location }));
      }
      if (analysisResult) {
        setChatContext(prev => ({ ...prev, currentTopic: 'image_analysis' }));
      }
    } else {
      // Add default contextual message
      const defaultMessage: Message = {
        id: '1',
        text: getContextualWelcomeMessage(),
        isUser: false,
        timestamp: new Date(),
      };
      setMessages([defaultMessage]);
    }

    // Cleanup function
    return () => {
      stopRecording();
    };
  }, [t, route?.params]);

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setChatContext(prev => ({ ...prev, location }));
      }
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const loadRecentReports = () => {
    // Mock recent reports - in real app, load from AsyncStorage
    const mockReports = [
      'Pothole reported on Main Street',
      'Broken streetlight on Park Avenue',
      'Garbage collection issue in Sector 5'
    ];
    setChatContext(prev => ({ ...prev, recentReports: mockReports }));
  };

  const getContextualWelcomeMessage = () => {
    const hour = new Date().getHours();
    let greeting = 'Hello!';
    
    if (hour < 12) greeting = 'Good morning!';
    else if (hour < 17) greeting = 'Good afternoon!';
    else greeting = 'Good evening!';
    
    return `${greeting} I'm your civic assistant. I can help you report issues, track existing reports, and provide information about civic services. What can I help you with today?

नमस्ते! मैं आपका सिविक असिस्टेंट हूं। मैं आपकी समस्याओं की रिपोर्ट करने, मौजूदा रिपोर्ट्स को ट्रैक करने, और सिविक सेवाओं की जानकारी देने में मदद कर सकता हूं। आप हिंदी या अंग्रेजी में बात कर सकते हैं।`;
  };

  const detectLanguage = (text: string): string => {
    const hindiPattern = /[\u0900-\u097F]/;
    if (hindiPattern.test(text)) {
      return 'hi-IN';
    }
    return 'en-US';
  };

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: text.trim(),
      isUser: true,
      timestamp: new Date(),
      context: {
        location: chatContext.location,
        previousReports: chatContext.recentReports,
      },
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');

    // Update conversation history
    setChatContext(prev => ({
      ...prev,
      conversationHistory: [...prev.conversationHistory, userMessage].slice(-10), // Keep last 10 messages
    }));

    if (!geminiService) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Chatbot is not available. Please configure your API key.',
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
      return;
    }

    setIsLoading(true);

    try {
      const aiResponseText = await geminiService.generateContextualCivicResponse(
        text.trim(),
        {
          location: chatContext.location,
          recentReports: chatContext.recentReports,
          conversationHistory: chatContext.conversationHistory,
          currentTopic: detectCurrentTopic(text.trim()),
        }
      );
      
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        text: aiResponseText,
        isUser: false,
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, aiResponse]);
      
      // Update context with AI response
      setChatContext(prev => ({
        ...prev,
        conversationHistory: [...prev.conversationHistory, aiResponse].slice(-10),
        currentTopic: detectCurrentTopic(text.trim()),
      }));
      
    } catch (error) {
      console.error('Error getting AI response:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: error instanceof Error ? error.message : 'Sorry, I encountered an error. Please try again.',
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const detectCurrentTopic = (text: string): string => {
    const lowerText = text.toLowerCase();
    if (lowerText.includes('pothole') || lowerText.includes('road')) return 'road_issues';
    if (lowerText.includes('light') || lowerText.includes('street')) return 'lighting';
    if (lowerText.includes('garbage') || lowerText.includes('waste')) return 'waste_management';
    if (lowerText.includes('water') || lowerText.includes('drainage')) return 'water_issues';
    if (lowerText.includes('noise') || lowerText.includes('pollution')) return 'pollution';
    return 'general';
  };

  const startRecording = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(Audio.RECORDING_OPTIONS_PRESET_HIGH_QUALITY);
      await recording.startAsync();
      audioRef.current = recording;
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start voice recording', err);
      Alert.alert('Error', 'Failed to start voice recording');
    }
  };

  const stopRecording = async () => {
    if (!isRecording) return;

    try {
      const recording = audioRef.current;
      if (recording) {
        await recording.stopAndUnloadAsync();
        const uri = recording.getURI();
        setInputText('Transcription: ' + uri);
      }
      setIsRecording(false);
    } catch (error) {
      console.error('Error stopping voice recording:', error);
      setIsRecording(false);
    }
  };

  const speakMessage = (text: string) => {
    const language = detectLanguage(text);
    Speech.speak(text, {
      language: language,
      rate: 0.9,
      pitch: 1.0,
    });
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Input Container moved to top */}
      <View style={styles.inputContainer}>
        <View style={styles.inputRow}>
          <TextInput
            style={[
              styles.textInput,
              isInputFocused && styles.textInputFocused
            ]}
            value={inputText}
            onChangeText={setInputText}
            placeholder={t('chat.placeholder')}
            placeholderTextColor="#9ca3af"
            multiline
            maxLength={500}
            onFocus={() => setIsInputFocused(true)}
            onBlur={() => setIsInputFocused(false)}
            autoCorrect={true}
            autoCapitalize="sentences"
            returnKeyType="send"
            blurOnSubmit={false}
          />
          <TouchableOpacity
            style={[styles.recordButton, isRecording && styles.recordingButton]}
            onPress={isRecording ? stopRecording : startRecording}
          >
            <MaterialIcons
              name={isRecording ? 'stop' : 'mic'}
              size={24}
              color={isRecording ? '#ef4444' : '#6b7280'}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sendButton, (!inputText.trim() || isLoading) && styles.sendButtonDisabled]}
            onPress={() => sendMessage(inputText)}
            disabled={!inputText.trim() || isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <MaterialIcons name="send" size={20} color="white" />
            )}
          </TouchableOpacity>
        </View>
        {isRecording && (
          <Text style={styles.recordingText}>{t('chat.recording')}</Text>
        )}
      </View>

      {/* Messages Container */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((message) => (
          <View
            key={message.id}
            style={[
              styles.messageContainer,
              message.isUser ? styles.userMessage : styles.aiMessage,
            ]}
          >
            <View
              style={[
                styles.messageBubble,
                message.isUser ? styles.userBubble : styles.aiBubble,
              ]}
            >
              <Text
                style={[
                  styles.messageText,
                  message.isUser ? styles.userText : styles.aiText,
                ]}
              >
                {message.text}
              </Text>
              {!message.isUser && (
                <TouchableOpacity
                  style={styles.speakButton}
                  onPress={() => speakMessage(message.text)}
                >
                  <MaterialIcons name="volume-up" size={16} color="#6b7280" />
                </TouchableOpacity>
              )}
            </View>
            
            {/* Show uploaded image if available */}
            {route?.params?.imageUri && message.id === '1' && (
              <View style={styles.imagePreview}>
                <Image 
                  source={{ uri: route.params.imageUri }} 
                  style={styles.analysisImage}
                  resizeMode="cover"
                />
                <Text style={styles.imageCaption}>Analyzed Image</Text>
              </View>
            )}
            
            <Text style={styles.timestamp}>
              {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        ))}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  inputContainer: {
    backgroundColor: 'white',
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  textInput: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 100,
    minHeight: 44,
    backgroundColor: '#ffffff',
    color: '#1f2937',
    textAlignVertical: 'center',
  },
  textInputFocused: {
    borderColor: '#2563eb',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  recordButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  recordingButton: {
    backgroundColor: '#fee2e2',
    borderColor: '#fecaca',
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  sendButtonDisabled: {
    backgroundColor: '#9ca3af',
    shadowOpacity: 0,
    elevation: 0,
  },
  recordingText: {
    textAlign: 'center',
    color: '#ef4444',
    fontSize: 14,
    marginTop: 8,
    fontWeight: '500',
  },
  messagesContainer: {
    flex: 1,
    padding: 16,
  },
  messagesContent: {
    paddingBottom: 20,
  },
  messageContainer: {
    marginBottom: 16,
  },
  userMessage: {
    alignItems: 'flex-end',
  },
  aiMessage: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 18,
    position: 'relative',
  },
  userBubble: {
    backgroundColor: '#2563eb',
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    backgroundColor: 'white',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  userText: {
    color: 'white',
  },
  aiText: {
    color: '#1f2937',
  },
  speakButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    padding: 4,
  },
  timestamp: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  imagePreview: {
    marginTop: 12,
    alignItems: 'center',
  },
  analysisImage: {
    width: 200,
    height: 150,
    borderRadius: 8,
    marginBottom: 8,
  },
  imageCaption: {
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
  },
});
