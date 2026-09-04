import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

export interface CommunityMessage {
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
  isModerated?: boolean;
  moderationReason?: string;
}

export interface CommunityChannel {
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
  moderators?: string[];
  rules?: string[];
}

export interface CommunityUser {
  id: string;
  username: string;
  reputation: number;
  isModerator: boolean;
  joinedDate: Date;
  location?: {
    latitude: number;
    longitude: number;
  };
}

class CommunityService {
  private static instance: CommunityService;
  private channels: CommunityChannel[] = [];
  private messages: { [channelId: string]: CommunityMessage[] } = {};
  private currentUser: CommunityUser | null = null;

  static getInstance(): CommunityService {
    if (!CommunityService.instance) {
      CommunityService.instance = new CommunityService();
    }
    return CommunityService.instance;
  }

  async initializeUser(userId: string, username: string, location?: Location.LocationObject): Promise<void> {
    this.currentUser = {
      id: userId,
      username,
      reputation: 100,
      isModerator: false,
      joinedDate: new Date(),
      location: location ? {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      } : undefined,
    };

    await this.loadUserData();
  }

  async loadUserData(): Promise<void> {
    try {
      const userData = await AsyncStorage.getItem('community_user');
      if (userData) {
        this.currentUser = { ...this.currentUser, ...JSON.parse(userData) };
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  }

  async saveUserData(): Promise<void> {
    try {
      if (this.currentUser) {
        await AsyncStorage.setItem('community_user', JSON.stringify(this.currentUser));
      }
    } catch (error) {
      console.error('Error saving user data:', error);
    }
  }

  async getChannels(userLocation?: Location.LocationObject): Promise<CommunityChannel[]> {
    if (this.channels.length === 0) {
      await this.loadDefaultChannels(userLocation);
    }
    return this.channels;
  }

  private async loadDefaultChannels(userLocation?: Location.LocationObject): Promise<void> {
    const defaultChannels: CommunityChannel[] = [
      {
        id: 'local_area',
        name: 'My Neighborhood',
        description: 'Discuss local issues in your area',
        type: 'local',
        memberCount: 156,
        location: userLocation ? {
          latitude: userLocation.coords.latitude,
          longitude: userLocation.coords.longitude,
          radius: 2,
        } : undefined,
        rules: [
          'Be respectful to all community members',
          'Keep discussions relevant to local issues',
          'No spam or promotional content',
          'Report inappropriate behavior to moderators',
        ],
      },
      {
        id: 'citywide',
        name: 'City Updates',
        description: 'City-wide announcements and discussions',
        type: 'citywide',
        memberCount: 2341,
        moderators: ['admin', 'city_official'],
        rules: [
          'Official announcements from city administration',
          'Constructive discussions about city policies',
          'Fact-based information only',
        ],
      },
      {
        id: 'road_issues',
        name: 'Road & Traffic',
        description: 'Discuss road conditions, traffic issues',
        type: 'topic',
        memberCount: 892,
        rules: [
          'Share specific locations and details',
          'Include photos when reporting issues',
          'Coordinate with local authorities',
        ],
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

    this.channels = defaultChannels;
  }

  async getChannelMessages(channelId: string): Promise<CommunityMessage[]> {
    if (!this.messages[channelId]) {
      await this.loadChannelMessages(channelId);
    }
    return this.messages[channelId] || [];
  }

  private async loadChannelMessages(channelId: string): Promise<void> {
    // Mock data - in real app, load from backend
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

    this.messages[channelId] = mockMessages;
  }

  async sendMessage(
    channelId: string,
    message: string,
    type: 'message' | 'report_discussion' | 'announcement' = 'message',
    reportId?: string
  ): Promise<CommunityMessage> {
    if (!this.currentUser) {
      throw new Error('User not initialized');
    }

    const newMessage: CommunityMessage = {
      id: Date.now().toString(),
      userId: this.currentUser.id,
      username: this.currentUser.username,
      message: message.trim(),
      timestamp: new Date(),
      type,
      reportId,
      location: this.currentUser.location,
      reactions: {},
    };

    // Content moderation
    const moderatedMessage = await this.moderateMessage(newMessage);

    if (!this.messages[channelId]) {
      this.messages[channelId] = [];
    }

    this.messages[channelId].push(moderatedMessage);

    // In real app, send to backend
    await this.saveMessagesOffline(channelId);

    return moderatedMessage;
  }

  private async moderateMessage(message: CommunityMessage): Promise<CommunityMessage> {
    // Simple content moderation
    const inappropriateWords = ['spam', 'scam', 'fake', 'lie'];
    const messageText = message.message.toLowerCase();

    for (const word of inappropriateWords) {
      if (messageText.includes(word)) {
        return {
          ...message,
          isModerated: true,
          moderationReason: 'Content flagged for review',
          message: '[Message under review by moderators]',
        };
      }
    }

    return message;
  }

  async addReaction(channelId: string, messageId: string, emoji: string): Promise<void> {
    if (!this.messages[channelId]) return;

    const messageIndex = this.messages[channelId].findIndex(msg => msg.id === messageId);
    if (messageIndex === -1) return;

    const message = this.messages[channelId][messageIndex];
    if (!message.reactions) {
      message.reactions = {};
    }

    message.reactions[emoji] = (message.reactions[emoji] || 0) + 1;

    await this.saveMessagesOffline(channelId);
  }

  async reportMessage(channelId: string, messageId: string, reason: string): Promise<void> {
    // In real app, send report to backend
    console.log(`Message ${messageId} reported for: ${reason}`);
    
    // For now, just log the report
    await AsyncStorage.setItem(
      `report_${messageId}`,
      JSON.stringify({
        channelId,
        messageId,
        reason,
        reportedBy: this.currentUser?.id,
        timestamp: new Date(),
      })
    );
  }

  async linkReportToDiscussion(reportId: string, channelId: string): Promise<CommunityMessage> {
    if (!this.currentUser) {
      throw new Error('User not initialized');
    }

    const discussionMessage: CommunityMessage = {
      id: Date.now().toString(),
      userId: 'system',
      username: 'CivicVoice',
      message: `A new civic report has been submitted. Join the discussion to help resolve this issue.`,
      timestamp: new Date(),
      type: 'report_discussion',
      reportId,
      reactions: {},
    };

    if (!this.messages[channelId]) {
      this.messages[channelId] = [];
    }

    this.messages[channelId].push(discussionMessage);
    await this.saveMessagesOffline(channelId);

    return discussionMessage;
  }

  private async saveMessagesOffline(channelId: string): Promise<void> {
    try {
      await AsyncStorage.setItem(
        `community_messages_${channelId}`,
        JSON.stringify(this.messages[channelId])
      );
    } catch (error) {
      console.error('Error saving messages offline:', error);
    }
  }

  async loadMessagesOffline(channelId: string): Promise<void> {
    try {
      const savedMessages = await AsyncStorage.getItem(`community_messages_${channelId}`);
      if (savedMessages) {
        this.messages[channelId] = JSON.parse(savedMessages);
      }
    } catch (error) {
      console.error('Error loading messages offline:', error);
    }
  }

  async searchMessages(channelId: string, query: string): Promise<CommunityMessage[]> {
    const messages = await this.getChannelMessages(channelId);
    return messages.filter(message =>
      message.message.toLowerCase().includes(query.toLowerCase()) ||
      message.username.toLowerCase().includes(query.toLowerCase())
    );
  }

  getCurrentUser(): CommunityUser | null {
    return this.currentUser;
  }

  async updateUserReputation(points: number): Promise<void> {
    if (this.currentUser) {
      this.currentUser.reputation += points;
      await this.saveUserData();
    }
  }
}

export default CommunityService;
