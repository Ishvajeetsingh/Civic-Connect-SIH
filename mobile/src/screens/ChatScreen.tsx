import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TextInput, Button, Card, Avatar } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import Header from '../components/Header';

interface Message {
  id: string;
  type: 'user' | 'ai';
  content: string;
  timestamp: Date;
  isVoice?: boolean;
}

const ChatScreen = () => {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'ai',
      content: t('chat.initialMessage'),
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    // Scroll to bottom when new messages are added
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const handleSendMessage = () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');

    // Simulate AI response
    setTimeout(() => {
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'ai',
        content: getAIResponse(input),
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, aiMessage]);
    }, 1000);
  };

  const getAIResponse = (userInput: string): string => {
    // Simple response logic - in real app, this would call an AI service
    const responses = [
      'मैं आपकी समस्या समझ गया हूं। कृपया अपना स्थान साझा करें या फिर मुझे बताएं कि यह समस्या कहां है?',
      'आपकी रिपोर्ट के लिए धन्यवाद। मैं इसे संबंधित विभाग को भेज रहा हूं। क्या आप कोई फोटो भी साझा करना चाहेंगे?',
      'यह एक महत्वपूर्ण मुद्दा है। मैं आपकी रिपोर्ट तैयार कर रहा हूं। कृपया कुछ और विवरण दें।',
      'आपकी समस्या का समाधान जल्द ही होगा। क्या आप इस क्षेत्र की अन्य समस्याओं के बारे में भी बताना चाहेंगे?',
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  };

  const startRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Please grant microphone permission to use voice recording.');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(recording);
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording', err);
      Alert.alert('Error', 'Failed to start recording');
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    try {
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      
      // In a real app, you would send this audio to a speech-to-text service
      // For now, we'll simulate with a placeholder message
      const voiceMessage: Message = {
        id: Date.now().toString(),
        type: 'user',
        content: 'Voice message: मेरे इलाके में सड़क पर गड्ढे हैं',
        timestamp: new Date(),
        isVoice: true,
      };

      setMessages(prev => [...prev, voiceMessage]);
      setRecording(null);

      // Simulate AI response
      setTimeout(() => {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'ai',
          content: 'मैंने आपका वॉयस मैसेज सुना है। सड़क के गड्ढों की समस्या के लिए आपका स्थान चाहिए। कृपया अपना पता साझा करें।',
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, aiMessage]);
      }, 1500);
    } catch (err) {
      console.error('Failed to stop recording', err);
    }
  };

  const handleVoicePress = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <View style={[
      styles.messageContainer,
      item.type === 'user' ? styles.userMessage : styles.aiMessage
    ]}>
      <View style={styles.messageContent}>
        {item.type === 'ai' && (
          <Avatar.Icon
            size={32}
            icon="robot"
            style={styles.avatar}
          />
        )}
        <View style={[
          styles.messageBubble,
          item.type === 'user' ? styles.userBubble : styles.aiBubble
        ]}>
          {item.isVoice && (
            <View style={styles.voiceIndicator}>
              <Icon name="mic" size={16} color="#64748b" />
              <Text style={styles.voiceText}>Voice Message</Text>
            </View>
          )}
          <Text style={[
            styles.messageText,
            item.type === 'user' ? styles.userText : styles.aiText
          ]}>
            {item.content}
          </Text>
          <Text style={[
            styles.timestamp,
            item.type === 'user' ? styles.userTimestamp : styles.aiTimestamp
          ]}>
            {item.timestamp.toLocaleTimeString('hi-IN', {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </Text>
        </View>
        {item.type === 'user' && (
          <Avatar.Icon
            size={32}
            icon="account"
            style={styles.avatar}
          />
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Header />
      
      <KeyboardAvoidingView
        style={styles.chatContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Chat Header */}
        <View style={styles.chatHeader}>
          <View style={styles.chatHeaderContent}>
            <Avatar.Icon size={40} icon="robot" style={styles.chatAvatar} />
            <View style={styles.chatHeaderText}>
              <Text style={styles.chatTitle}>{t('chat.title')}</Text>
              <Text style={styles.chatSubtitle}>{t('chat.subtitle')}</Text>
            </View>
          </View>
        </View>

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          style={styles.messagesList}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
        />

        {/* Input */}
        <View style={styles.inputContainer}>
          <View style={styles.inputRow}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={t('chat.placeholder')}
              style={styles.textInput}
              multiline
              maxLength={500}
              right={
                <TextInput.Icon
                  icon="camera"
                  onPress={() => Alert.alert('Camera', 'Camera functionality coming soon!')}
                />
              }
            />
            <TouchableOpacity
              style={[
                styles.voiceButton,
                isRecording && styles.voiceButtonRecording
              ]}
              onPress={handleVoicePress}
            >
              <Icon
                name={isRecording ? 'stop' : 'mic'}
                size={24}
                color={isRecording ? '#dc2626' : '#2563eb'}
              />
            </TouchableOpacity>
            <Button
              mode="contained"
              onPress={handleSendMessage}
              disabled={!input.trim()}
              style={styles.sendButton}
            >
              <Icon name="send" size={16} color="#ffffff" />
            </Button>
          </View>
          <Text style={styles.inputHint}>
            हिंदी, अंग्रेजी और 10+ भाषाओं में टाइप करें या बोलें
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  chatContainer: {
    flex: 1,
  },
  chatHeader: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  chatHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatAvatar: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  chatHeaderText: {
    marginLeft: 12,
    flex: 1,
  },
  chatTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  chatSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  messagesList: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  messagesContent: {
    paddingVertical: 16,
  },
  messageContainer: {
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  userMessage: {
    alignItems: 'flex-end',
  },
  aiMessage: {
    alignItems: 'flex-start',
  },
  messageContent: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    maxWidth: '85%',
  },
  avatar: {
    marginHorizontal: 8,
  },
  messageBubble: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: '100%',
  },
  userBubble: {
    backgroundColor: '#2563eb',
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 4,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  voiceIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  voiceText: {
    fontSize: 10,
    color: '#64748b',
    marginLeft: 4,
    fontStyle: 'italic',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  userText: {
    color: '#ffffff',
  },
  aiText: {
    color: '#1e293b',
  },
  timestamp: {
    fontSize: 10,
    marginTop: 4,
  },
  userTimestamp: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  aiTimestamp: {
    color: '#64748b',
  },
  inputContainer: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#f8fafc',
    maxHeight: 100,
  },
  voiceButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  voiceButtonRecording: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputHint: {
    fontSize: 10,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 8,
  },
});

export default ChatScreen;
