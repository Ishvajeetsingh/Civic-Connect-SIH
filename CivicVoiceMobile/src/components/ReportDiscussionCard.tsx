import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

interface ReportDiscussionCardProps {
  reportId: string;
  title: string;
  description: string;
  imageUri?: string;
  location: string;
  timestamp: Date;
  discussionCount: number;
  onPress: () => void;
  onJoinDiscussion: () => void;
}

export default function ReportDiscussionCard({
  reportId,
  title,
  description,
  imageUri,
  location,
  timestamp,
  discussionCount,
  onPress,
  onJoinDiscussion,
}: ReportDiscussionCardProps) {
  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          <View style={styles.locationContainer}>
            <MaterialIcons name="location-on" size={14} color="#6b7280" />
            <Text style={styles.location} numberOfLines={1}>
              {location}
            </Text>
          </View>
        </View>
        {imageUri && (
          <Image source={{ uri: imageUri }} style={styles.thumbnail} />
        )}
      </View>

      <Text style={styles.description} numberOfLines={3}>
        {description}
      </Text>

      <View style={styles.footer}>
        <View style={styles.metaInfo}>
          <Text style={styles.timestamp}>
            {timestamp.toLocaleDateString()}
          </Text>
          <View style={styles.discussionInfo}>
            <MaterialIcons name="chat-bubble-outline" size={16} color="#6b7280" />
            <Text style={styles.discussionCount}>
              {discussionCount} {discussionCount === 1 ? 'comment' : 'comments'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.joinButton}
          onPress={onJoinDiscussion}
        >
          <MaterialIcons name="forum" size={16} color="white" />
          <Text style={styles.joinButtonText}>Join Discussion</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  titleContainer: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  location: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
    flex: 1,
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  description: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 16,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaInfo: {
    flex: 1,
  },
  timestamp: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 4,
  },
  discussionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  discussionCount: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
  },
  joinButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  joinButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
});
