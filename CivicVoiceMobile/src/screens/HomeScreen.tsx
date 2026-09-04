import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

export default function HomeScreen({ navigation }: any) {
  const { t } = useTranslation();

  const features = [
    {
      icon: 'chat',
      title: t('features.aiAssistant'),
      description: t('features.aiAssistantDesc'),
      color: '#3b82f6',
    },
    {
      icon: 'mic',
      title: t('features.voiceReporting'),
      description: t('features.voiceReportingDesc'),
      color: '#10b981',
    },
    {
      icon: 'language',
      title: t('features.multiLanguage'),
      description: t('features.multiLanguageDesc'),
      color: '#f59e0b',
    },
    {
      icon: 'cloud-off',
      title: 'Works Offline',
      description: 'Report issues anytime, even without internet connection',
      color: '#8b5cf6',
    },
    {
      icon: 'group',
      title: t('features.community'),
      description: t('features.communityDesc'),
      color: '#ef4444',
    },
    {
      icon: 'security',
      title: t('features.secure'),
      description: t('features.secureDesc'),
      color: '#06b6d4',
    },
  ];

  return (
    <ScrollView style={styles.container}>
      <LinearGradient
        colors={['#2563eb', '#3b82f6']}
        style={styles.header}
      >
        <Text style={styles.title}>{t('home.welcome')}</Text>
        <Text style={styles.subtitle}>{t('home.subtitle')}</Text>
        <TouchableOpacity
          style={styles.getStartedButton}
          onPress={() => navigation.navigate('Chat')}
        >
          <Text style={styles.getStartedText}>{t('home.getStarted')}</Text>
          <MaterialIcons name="arrow-forward" size={20} color="#2563eb" />
        </TouchableOpacity>
      </LinearGradient>

      <View style={styles.featuresContainer}>
        <Text style={styles.featuresTitle}>Key Features</Text>
        {features.map((feature, index) => (
          <View key={index} style={styles.featureCard}>
            <View style={[styles.featureIcon, { backgroundColor: feature.color }]}>
              <MaterialIcons name={feature.icon as any} size={24} color="white" />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>{feature.title}</Text>
              <Text style={styles.featureDescription}>{feature.description}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.actionContainer}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => navigation.navigate('Chat')}
        >
          <MaterialIcons name="chat" size={20} color="white" />
          <Text style={styles.primaryButtonText}>Start Chatting</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => navigation.navigate('Reports')}
        >
          <MaterialIcons name="assignment" size={20} color="#2563eb" />
          <Text style={styles.secondaryButtonText}>View Reports</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    padding: 30,
    paddingTop: 50,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 30,
  },
  getStartedButton: {
    backgroundColor: 'white',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  getStartedText: {
    color: '#2563eb',
    fontWeight: '600',
    fontSize: 16,
  },
  featuresContainer: {
    padding: 20,
  },
  featuresTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 20,
    textAlign: 'center',
  },
  featureCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  actionContainer: {
    padding: 20,
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: 'white',
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#2563eb',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  secondaryButtonText: {
    color: '#2563eb',
    fontSize: 16,
    fontWeight: '600',
  },
});
