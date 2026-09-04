import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [locationEnabled, setLocationEnabled] = useState(true);

  const languages = [
    { code: 'hi', name: 'हिंदी', nativeName: 'Hindi' },
    { code: 'en', name: 'English', nativeName: 'English' },
    { code: 'bn', name: 'বাংলা', nativeName: 'Bengali' },
    { code: 'te', name: 'తెలుగు', nativeName: 'Telugu' },
    { code: 'mr', name: 'मराठी', nativeName: 'Marathi' },
    { code: 'ta', name: 'தமிழ்', nativeName: 'Tamil' },
    { code: 'gu', name: 'ગુજરાતી', nativeName: 'Gujarati' },
    { code: 'kn', name: 'ಕನ್ನಡ', nativeName: 'Kannada' },
    { code: 'ml', name: 'മലയാളം', nativeName: 'Malayalam' },
    { code: 'or', name: 'ଓଡ଼ିଆ', nativeName: 'Odia' },
    { code: 'pa', name: 'ਪੰਜਾਬੀ', nativeName: 'Punjabi' },
    { code: 'as', name: 'অসমীয়া', nativeName: 'Assamese' },
  ];

  const changeLanguage = (languageCode: string) => {
    i18n.changeLanguage(languageCode);
    Alert.alert('Language Changed', `Language changed to ${languages.find(l => l.code === languageCode)?.nativeName}`);
  };

  const showLanguageSelector = () => {
    Alert.alert(
      'Select Language',
      'Choose your preferred language',
      languages.map(lang => ({
        text: `${lang.name} (${lang.nativeName})`,
        onPress: () => changeLanguage(lang.code),
      })).concat([{ text: 'Cancel', onPress: () => {} }])
    );
  };

  const menuItems = [
    {
      icon: 'language',
      title: 'Language',
      subtitle: `Current: ${languages.find(l => l.code === i18n.language)?.nativeName || 'Hindi'}`,
      onPress: showLanguageSelector,
    },
    {
      icon: 'notifications',
      title: 'Notifications',
      subtitle: 'Receive updates about your reports',
      rightComponent: (
        <Switch
          value={notificationsEnabled}
          onValueChange={setNotificationsEnabled}
          trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
          thumbColor={notificationsEnabled ? '#2563eb' : '#f3f4f6'}
        />
      ),
    },
    {
      icon: 'location-on',
      title: 'Location Services',
      subtitle: 'Allow location access for better reporting',
      rightComponent: (
        <Switch
          value={locationEnabled}
          onValueChange={setLocationEnabled}
          trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
          thumbColor={locationEnabled ? '#2563eb' : '#f3f4f6'}
        />
      ),
    },
    {
      icon: 'help',
      title: 'Help & Support',
      subtitle: 'Get help with using the app',
      onPress: () => Alert.alert('Help', 'Contact support at support@civicvoice.com'),
    },
    {
      icon: 'info',
      title: 'About',
      subtitle: 'App version and information',
      onPress: () => Alert.alert('About CivicVoice', 'Version 1.0.0\nYour Voice, Your Power'),
    },
    {
      icon: 'privacy-tip',
      title: 'Privacy Policy',
      subtitle: 'How we protect your data',
      onPress: () => Alert.alert('Privacy Policy', 'Your privacy is important to us. We protect your data with industry-standard security measures.'),
    },
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <MaterialIcons name="person" size={48} color="#2563eb" />
        </View>
        <Text style={styles.userName}>Civic User</Text>
        <Text style={styles.userEmail}>user@example.com</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>5</Text>
          <Text style={styles.statLabel}>Reports</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>3</Text>
          <Text style={styles.statLabel}>Resolved</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>2</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
      </View>

      <View style={styles.menuContainer}>
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.menuItem}
            onPress={item.onPress}
          >
            <View style={styles.menuItemLeft}>
              <View style={styles.menuIcon}>
                <MaterialIcons name={item.icon as any} size={24} color="#2563eb" />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
              </View>
            </View>
            {item.rightComponent || (
              <MaterialIcons name="chevron-right" size={24} color="#9ca3af" />
            )}
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.signOutButton}>
        <MaterialIcons name="logout" size={20} color="#ef4444" />
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: 'white',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#6b7280',
  },
  statsContainer: {
    backgroundColor: 'white',
    flexDirection: 'row',
    paddingVertical: 20,
    marginTop: 8,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2563eb',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#e5e7eb',
  },
  menuContainer: {
    backgroundColor: 'white',
    marginTop: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    marginTop: 8,
    padding: 16,
    gap: 8,
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ef4444',
  },
});
