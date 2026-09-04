import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, Button, Avatar } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'expo-linear-gradient';
import Header from '../components/Header';
import LanguageSelector from '../components/LanguageSelector';

const { width } = Dimensions.get('window');

const HomeScreen = () => {
  const { t } = useTranslation();

  const features = [
    {
      icon: 'chat',
      title: t('features.aiAssistant'),
      description: t('features.aiAssistantDesc'),
      color: '#2563eb',
      bgColor: '#eff6ff',
    },
    {
      icon: 'mic',
      title: t('features.voiceReporting'),
      description: t('features.voiceReportingDesc'),
      color: '#7c3aed',
      bgColor: '#f3e8ff',
    },
    {
      icon: 'language',
      title: t('features.multiLanguage'),
      description: t('features.multiLanguageDesc'),
      color: '#059669',
      bgColor: '#ecfdf5',
    },
    {
      icon: 'smartphone',
      title: t('features.mobileFirst'),
      description: t('features.mobileFirstDesc'),
      color: '#dc2626',
      bgColor: '#fef2f2',
    },
    {
      icon: 'people',
      title: t('features.community'),
      description: t('features.communityDesc'),
      color: '#ea580c',
      bgColor: '#fff7ed',
    },
    {
      icon: 'security',
      title: t('features.secure'),
      description: t('features.secureDesc'),
      color: '#0891b2',
      bgColor: '#f0f9ff',
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <Header />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <LinearGradient
          colors={['#2563eb', '#7c3aed']}
          style={styles.heroSection}
        >
          <View style={styles.heroContent}>
            <Text style={styles.heroTitle}>{t('home.welcome')}</Text>
            <Text style={styles.heroSubtitle}>{t('home.subtitle')}</Text>
            <Button
              mode="contained"
              onPress={() => {}}
              style={styles.heroButton}
              labelStyle={styles.heroButtonText}
            >
              {t('home.getStarted')}
            </Button>
          </View>
        </LinearGradient>

        {/* Quick Stats */}
        <View style={styles.statsSection}>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>10K+</Text>
              <Text style={styles.statLabel}>Active Users</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>5K+</Text>
              <Text style={styles.statLabel}>Issues Resolved</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>12+</Text>
              <Text style={styles.statLabel}>Languages</Text>
            </View>
          </View>
        </View>

        {/* Features Section */}
        <View style={styles.featuresSection}>
          <Text style={styles.sectionTitle}>{t('app.tagline')}</Text>
          <Text style={styles.sectionSubtitle}>
            AI की शक्ति से सिविक समस्याओं को रिपोर्ट करें और समाधान पाएं
          </Text>

          <View style={styles.featuresGrid}>
            {features.map((feature, index) => (
              <Card key={index} style={styles.featureCard}>
                <Card.Content style={styles.featureContent}>
                  <View style={[styles.featureIcon, { backgroundColor: feature.bgColor }]}>
                    <Icon name={feature.icon} size={24} color={feature.color} />
                  </View>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureDescription}>{feature.description}</Text>
                </Card.Content>
              </Card>
            ))}
          </View>
        </View>

        {/* CTA Section */}
        <LinearGradient
          colors={['#059669', '#0891b2']}
          style={styles.ctaSection}
        >
          <View style={styles.ctaContent}>
            <Text style={styles.ctaTitle}>आपका शहर, आपकी जिम्मेदारी</Text>
            <Text style={styles.ctaSubtitle}>
              आज ही सिविक वॉयस से जुड़ें और अपने समुदाय में बदलाव लाएं।
            </Text>
            <View style={styles.ctaButtons}>
              <Button
                mode="contained"
                onPress={() => {}}
                style={styles.ctaButton}
                labelStyle={styles.ctaButtonText}
              >
                <Icon name="smartphone" size={16} color="#ffffff" />
                {' '}{t('home.downloadApp')}
              </Button>
              <Button
                mode="outlined"
                onPress={() => {}}
                style={styles.ctaButtonOutline}
                labelStyle={styles.ctaButtonOutlineText}
              >
                <Icon name="web" size={16} color="#ffffff" />
                {' '}{t('home.startOnWeb')}
              </Button>
            </View>
          </View>
        </LinearGradient>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollView: {
    flex: 1,
  },
  heroSection: {
    paddingHorizontal: 20,
    paddingVertical: 40,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  heroContent: {
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 10,
  },
  heroSubtitle: {
    fontSize: 16,
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 30,
    opacity: 0.9,
  },
  heroButton: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
  },
  heroButtonText: {
    color: '#2563eb',
    fontWeight: 'bold',
  },
  statsSection: {
    paddingHorizontal: 20,
    paddingVertical: 30,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 5,
  },
  featuresSection: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 10,
  },
  sectionSubtitle: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 30,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureCard: {
    width: (width - 50) / 2,
    marginBottom: 15,
    elevation: 2,
  },
  featureContent: {
    alignItems: 'center',
    padding: 15,
  },
  featureIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 8,
  },
  featureDescription: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 16,
  },
  ctaSection: {
    marginHorizontal: 20,
    marginBottom: 30,
    borderRadius: 15,
    paddingHorizontal: 20,
    paddingVertical: 30,
  },
  ctaContent: {
    alignItems: 'center',
  },
  ctaTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 10,
  },
  ctaSubtitle: {
    fontSize: 14,
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 25,
    opacity: 0.9,
  },
  ctaButtons: {
    flexDirection: 'column',
    gap: 10,
    width: '100%',
  },
  ctaButton: {
    backgroundColor: '#ffffff',
  },
  ctaButtonText: {
    color: '#059669',
    fontWeight: 'bold',
  },
  ctaButtonOutline: {
    borderColor: '#ffffff',
    borderWidth: 1,
  },
  ctaButtonOutlineText: {
    color: '#ffffff',
  },
});

export default HomeScreen;
