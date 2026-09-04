import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, Chip, FAB } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Header from '../components/Header';

interface Report {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'resolved';
  category: string;
  location: string;
  date: Date;
  priority: 'low' | 'medium' | 'high';
}

const ReportsScreen = () => {
  const { t } = useTranslation();
  
  const [reports] = useState<Report[]>([
    {
      id: '1',
      title: 'सड़क पर गड्ढे',
      description: 'मुख्य सड़क पर बड़े गड्ढे हैं जो यातायात में समस्या पैदा कर रहे हैं',
      status: 'in_progress',
      category: 'Infrastructure',
      location: 'MG Road, Sector 14',
      date: new Date('2024-01-15'),
      priority: 'high',
    },
    {
      id: '2',
      title: 'Street Light Not Working',
      description: 'Street lights have been non-functional for the past week',
      status: 'pending',
      category: 'Utilities',
      location: 'Park Avenue, Block B',
      date: new Date('2024-01-14'),
      priority: 'medium',
    },
    {
      id: '3',
      title: 'गंदगी की समस्या',
      description: 'कूड़ा-करकट सफाई नहीं हो रही है कई दिनों से',
      status: 'resolved',
      category: 'Sanitation',
      location: 'Green Colony, Phase 2',
      date: new Date('2024-01-10'),
      priority: 'medium',
    },
  ]);

  const getStatusColor = (status: Report['status']) => {
    switch (status) {
      case 'pending': return '#f59e0b';
      case 'in_progress': return '#3b82f6';
      case 'resolved': return '#10b981';
      default: return '#64748b';
    }
  };

  const getStatusText = (status: Report['status']) => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'in_progress': return 'In Progress';
      case 'resolved': return 'Resolved';
      default: return status;
    }
  };

  const getPriorityColor = (priority: Report['priority']) => {
    switch (priority) {
      case 'high': return '#dc2626';
      case 'medium': return '#f59e0b';
      case 'low': return '#10b981';
      default: return '#64748b';
    }
  };

  const renderReport = ({ item }: { item: Report }) => (
    <Card style={styles.reportCard}>
      <Card.Content>
        <View style={styles.reportHeader}>
          <Text style={styles.reportTitle}>{item.title}</Text>
          <Chip
            style={[styles.statusChip, { backgroundColor: getStatusColor(item.status) + '20' }]}
            textStyle={[styles.statusText, { color: getStatusColor(item.status) }]}
          >
            {getStatusText(item.status)}
          </Chip>
        </View>
        
        <Text style={styles.reportDescription} numberOfLines={2}>
          {item.description}
        </Text>
        
        <View style={styles.reportMeta}>
          <View style={styles.metaItem}>
            <Icon name="location-on" size={14} color="#64748b" />
            <Text style={styles.metaText}>{item.location}</Text>
          </View>
          <View style={styles.metaItem}>
            <Icon name="category" size={14} color="#64748b" />
            <Text style={styles.metaText}>{item.category}</Text>
          </View>
        </View>
        
        <View style={styles.reportFooter}>
          <Text style={styles.dateText}>
            {item.date.toLocaleDateString('hi-IN')}
          </Text>
          <View style={styles.priorityContainer}>
            <View style={[
              styles.priorityDot,
              { backgroundColor: getPriorityColor(item.priority) }
            ]} />
            <Text style={styles.priorityText}>
              {item.priority.charAt(0).toUpperCase() + item.priority.slice(1)} Priority
            </Text>
          </View>
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Header />
      
      <View style={styles.content}>
        <View style={styles.headerSection}>
          <Text style={styles.screenTitle}>My Reports</Text>
          <Text style={styles.screenSubtitle}>
            Track your civic issue reports
          </Text>
        </View>

        <FlatList
          data={reports}
          renderItem={renderReport}
          keyExtractor={(item) => item.id}
          style={styles.reportsList}
          contentContainerStyle={styles.reportsContent}
          showsVerticalScrollIndicator={false}
        />

        <FAB
          icon="add"
          style={styles.fab}
          onPress={() => {
            // Navigate to create report screen
          }}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  content: {
    flex: 1,
  },
  headerSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  screenSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  reportsList: {
    flex: 1,
  },
  reportsContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  reportCard: {
    marginBottom: 16,
    elevation: 2,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    flex: 1,
    marginRight: 8,
  },
  statusChip: {
    height: 24,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  reportDescription: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
    marginBottom: 12,
  },
  reportMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  metaText: {
    fontSize: 12,
    color: '#64748b',
    marginLeft: 4,
  },
  reportFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 12,
    color: '#64748b',
  },
  priorityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  priorityText: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '500',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#2563eb',
  },
});

export default ReportsScreen;
