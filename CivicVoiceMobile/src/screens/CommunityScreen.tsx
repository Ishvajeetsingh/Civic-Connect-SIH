import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import * as Location from 'expo-location';
import { OfflineStorageService } from '../services/offlineStorage';
import * as Network from 'expo-network';

interface CommunityMessage {
  id: string;
  userId: string;
  username: string;
  message: string;
  timestamp: Date;
  location?: {
    latitude: number;
    longitude: number;
    area?: string;
  };
  type: 'message' | 'report_discussion' | 'announcement';
  reportId?: string;
  reactions?: { [key: string]: number };
}

interface CommunityChannel {
  id: string;
  name: string;
  description: string;
  type: 'local' | 'citywide' | 'topic';
  memberCount: number;
  lastMessage?: CommunityMessage;
  location?: {
    latitude: number;
    longitude: number;
    radius: number; // in km
  };
}

export default function CommunityScreen({ navigation }: any) {
  const { t } = useTranslation();
  const [channels, setChannels] = useState<CommunityChannel[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<CommunityChannel | null>(null);
  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [currentLocation, setCurrentLocation] = useState<Location.LocationObject | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showChannelModal, setShowChannelModal] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    initializeCommunity();
    checkNetworkStatus();
  }, []);

  const checkNetworkStatus = async () => {
    try {
      const networkState = await Network.getNetworkStateAsync();
      setIsOnline(networkState.isConnected ?? false);
    } catch (error) {
      setIsOnline(false);
    }
  };

  const initializeCommunity = async () => {
    setIsLoading(true);
    try {
      await getCurrentLocation();
      await loadCommunityChannels();
      await loadDefaultChannel();
    } catch (error) {
      console.error('Error initializing community:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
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

  const loadCommunityChannels = async () => {
    // Mock data - in real app, load from backend based on user location
    const mockChannels: CommunityChannel[] = [
      {
        id: 'local_area',
        name: 'My Neighborhood',
        description: 'Discuss local issues in your area',
        type: 'local',
        memberCount: 156,
        location: currentLocation ? {
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
          radius: 2, // 2km radius
        } : undefined,
      },
      {
        id: 'citywide',
        name: 'City Updates',
        description: 'City-wide announcements and discussions',
        type: 'citywide',
        memberCount: 2341,
      },
      {
        id: 'road_issues',
        name: 'Road & Traffic',
        description: 'Discuss road conditions, traffic issues',
        type: 'topic',
        memberCount: 892,
      },
      {
        id: 'waste_management',
        name: 'Waste & Cleanliness',
        description: 'Garbage collection, cleanliness issues',
        type: 'topic',
        memberCount: 634,
      },
      {
        id: 'utilities',
        name: 'Water & Electricity',
        description: 'Utility-related discussions',
        type: 'topic',
        memberCount: 445,
      },
    ];

    setChannels(mockChannels);
  };

  const loadDefaultChannel = async () => {
    if (channels.length > 0) {
      const defaultChannel = channels[0];
      setSelectedChannel(defaultChannel);
      await loadChannelMessages(defaultChannel.id);
    }
  };

  const loadChannelMessages = async (channelId: string) => {
    setIsLoading(true);
    try {
      // Mock messages - in real app, load from backend
      const mockMessages: CommunityMessage[] = [
        {
          id: '1',
          userId: 'user1',
          username: 'Rajesh K.',
          message: 'Has anyone noticed the pothole on Main Street getting worse?',
          timestamp: new Date(Date.now() - 3600000),
          type: 'message',
          reactions: { '👍': 5, '😢': 2 },
        },
        {
          id: '2',
          userId: 'user2',
          username: 'Priya S.',
          message: 'Yes! I reported it yesterday through the app. Hope they fix it soon.',
          timestamp: new Date(Date.now() - 1800000),
          type: 'message',
          reactions: { '👍': 3 },
        },
        {
          id: '3',
          userId: 'admin',
          username: 'City Admin',
          message: 'We have received multiple reports about Main Street. Repair work is scheduled for next week.',
          timestamp: new Date(Date.now() - 900000),
          type: 'announcement',
          reactions: { '🎉': 8, '👍': 12 },
        },
      ];

      setMessages(mockMessages);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedChannel) return;

    const message: CommunityMessage = {
      id: Date.now().toString(),
      userId: 'current_user',
      username: 'You',
      message: newMessage.trim(),
      timestamp: new Date(),
      type: 'message',
      location: currentLocation ? {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      } : undefined,
    };

    try {
      if (!isOnline) {
        // Save message offline
        await OfflineStorageService.saveMessageOffline({
          text: newMessage.trim(),
          isUser: true,
          timestamp: new Date(),
        });
        Alert.alert('Message Saved', 'Your message will be sent when you\'re back online.');
      } else {
        // In real app, send to backend
        setMessages(prev => [...prev, message]);
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
      
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message. Please try again.');
    }
  };

  const selectChannel = async (channel: CommunityChannel) => {
    setSelectedChannel(channel);
    setShowChannelModal(false);
    await loadChannelMessages(channel.id);
  };

  const addReaction = (messageId: string, emoji: string) => {
    setMessages(prev =>
      prev.map(msg =>
        msg.id === messageId
          ? {
              ...msg,
              reactions: {
                ...msg.reactions,
                [emoji]: (msg.reactions?.[emoji] || 0) + 1,
              },
            }
          : msg
      )
    );
  };

  const renderMessage = ({ item }: { item: CommunityMessage }) => (
    <View style={[
      styles.messageContainer,
      item.type === 'announcement' && styles.announcementMessage,
    ]}>
      <View style={styles.messageHeader}>
        <Text style={styles.username}>{item.username}</Text>
        <Text style={styles.timestamp}>
          {item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      <Text style={styles.messageText}>{item.message}</Text>
      
      {item.reactions && Object.keys(item.reactions).length > 0 && (
        <View style={styles.reactionsContainer}>
          {Object.entries(item.reactions).map(([emoji, count]) => (
            <TouchableOpacity
              key={emoji}
              style={styles.reactionButton}
              onPress={() => addReaction(item.id, emoji)}
            >
              <Text style={styles.reactionText}>{emoji} {count}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      
      <View style={styles.messageActions}>
        <TouchableOpacity onPress={() => addReaction(item.id, '👍')}>
          <MaterialIcons name="thumb-up" size={16} color="#6b7280" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => addReaction(item.id, '❤️')}>
          <MaterialIcons name="favorite" size={16} color="#6b7280" />
        </TouchableOpacity>
        <TouchableOpacity>
          <MaterialIcons name="reply" size={16} color="#6b7280" />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderChannel = ({ item }: { item: CommunityChannel }) => (
    <TouchableOpacity
      style={styles.channelItem}
      onPress={() => selectChannel(item)}
    >
      <View style={styles.channelInfo}>
        <Text style={styles.channelName}>{item.name}</Text>
        <Text style={styles.channelDescription}>{item.description}</Text>
        <Text style={styles.memberCount}>{item.memberCount} members</Text>
      </View>
      <MaterialIcons name="chevron-right" size={24} color="#6b7280" />
    </TouchableOpacity>
  );

  if (isLoading && !selectedChannel) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading community...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setShowChannelModal(true)}>
          <View style={styles.channelSelector}>
            <Text style={styles.headerTitle}>
              {selectedChannel?.name || 'Community'}
            </Text>
            <MaterialIcons name="keyboard-arrow-down" size={20} color="white" />
          </View>
        </TouchableOpacity>
        
        {!isOnline && (
          <View style={styles.offlineIndicator}>
            <MaterialIcons name="cloud-off" size={16} color="#f59e0b" />
            <Text style={styles.offlineText}>Offline</Text>
          </View>
        )}
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        style={styles.messagesList}
        contentContainerStyle={styles.messagesContent}
      />

      {/* Input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          value={newMessage}
          onChangeText={setNewMessage}
          placeholder="Share with your community..."
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[styles.sendButton, !newMessage.trim() && styles.sendButtonDisabled]}
          onPress={sendMessage}
          disabled={!newMessage.trim()}
        >
          <MaterialIcons name="send" size={20} color="white" />
        </TouchableOpacity>
      </View>

      {/* Channel Selection Modal */}
      <Modal
        visible={showChannelModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Community Channels</Text>
            <TouchableOpacity onPress={() => setShowChannelModal(false)}>
              <MaterialIcons name="close" size={24} color="#1f2937" />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={channels}
            renderItem={renderChannel}
            keyExtractor={item => item.id}
            style={styles.channelsList}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  header: {
    backgroundColor: '#2563eb',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  channelSelector: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 8,
  },
  offlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  offlineText: {
    color: '#f59e0b',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
  },
  messageContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  announcementMessage: {
    backgroundColor: '#eff6ff',
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  username: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  timestamp: {
    fontSize: 12,
    color: '#6b7280',
  },
  messageText: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 22,
    marginBottom: 12,
  },
  reactionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  reactionButton: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  reactionText: {
    fontSize: 12,
    color: '#374151',
  },
  messageActions: {
    flexDirection: 'row',
    gap: 16,
  },
  inputContainer: {
    backgroundColor: 'white',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#9ca3af',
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
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  channelsList: {
    flex: 1,
  },
  channelItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  channelInfo: {
    flex: 1,
  },
  channelName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  channelDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  memberCount: {
    fontSize: 12,
    color: '#9ca3af',
  },
});
