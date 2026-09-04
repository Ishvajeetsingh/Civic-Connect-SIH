import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { StandardizedReport } from '../services/ReportTemplateService';
import { OfflineStorageService } from '../services/offlineStorage';
import ReportSubmissionService from '../services/ReportSubmissionService';
import ReportExportService from '../services/ReportExportService';
import StandardizedReportPreview from '../components/StandardizedReportPreview';

interface ReportHistoryItem {
  report: StandardizedReport;
  submissionStatus: 'draft' | 'queued' | 'submitted' | 'failed';
}

export default function ReportHistoryScreen({ navigation }: any) {
  const [reports, setReports] = useState<ReportHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedReport, setSelectedReport] = useState<StandardizedReport | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [queueStats, setQueueStats] = useState({ pending: 0, failed: 0, submitting: 0 });

  const submissionService = ReportSubmissionService.getInstance();
  const exportService = ReportExportService.getInstance();

  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, [])
  );

  useEffect(() => {
    loadQueueStats();
    const interval = setInterval(loadQueueStats, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const loadReports = async () => {
    try {
      setIsLoading(true);
      
      // Load offline reports (legacy format)
      const offlineReports = await OfflineStorageService.getOfflineReports();
      
      // Load standardized reports
      const reportItems: ReportHistoryItem[] = [];
      
      for (const offlineReport of offlineReports) {
        const standardizedReport = await OfflineStorageService.getStandardizedReport(offlineReport.id);
        
        if (standardizedReport) {
          reportItems.push({
            report: standardizedReport,
            submissionStatus: offlineReport.synced ? 'submitted' : 'draft',
          });
        }
      }

      // Check submission queue status
      const submissionQueue = await submissionService.getSubmissionQueue();
      
      // Update status based on queue
      for (const item of reportItems) {
        const queueItem = submissionQueue.find(q => q.report.reportId === item.report.reportId);
        if (queueItem) {
          switch (queueItem.status) {
            case 'pending':
              item.submissionStatus = 'queued';
              break;
            case 'submitting':
              item.submissionStatus = 'queued';
              break;
            case 'failed':
              item.submissionStatus = 'failed';
              break;
            case 'submitted':
              item.submissionStatus = 'submitted';
              break;
          }
        }
      }

      // Sort by timestamp (newest first)
      reportItems.sort((a, b) => b.report.timestamp.getTime() - a.report.timestamp.getTime());
      
      setReports(reportItems);
    } catch (error) {
      console.error('Error loading reports:', error);
      Alert.alert('Error', 'Failed to load report history');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const loadQueueStats = async () => {
    try {
      const stats = await submissionService.getQueueStats();
      setQueueStats(stats);
    } catch (error) {
      console.error('Error loading queue stats:', error);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadReports();
  };

  const handleReportPress = (report: StandardizedReport) => {
    setSelectedReport(report);
    setShowPreview(true);
  };

  const handleSubmitReport = async (report: StandardizedReport) => {
    try {
      const result = await submissionService.submitReport(report);
      
      if (result.success) {
        Alert.alert('Success', result.message);
        loadReports(); // Refresh the list
      } else {
        Alert.alert('Submission Failed', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to submit report');
    }
  };

  const handleExportReport = async (report: StandardizedReport) => {
    try {
      Alert.alert(
        'Export Report',
        'Choose export format:',
        [
          {
            text: 'Text File',
            onPress: () => exportReport(report, 'text'),
          },
          {
            text: 'JSON File',
            onPress: () => exportReport(report, 'json'),
          },
          {
            text: 'CSV File',
            onPress: () => exportReport(report, 'csv'),
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to export report');
    }
  };

  const exportReport = async (report: StandardizedReport, format: 'text' | 'json' | 'csv') => {
    try {
      await exportService.shareReport(report, {
        format,
        includeImages: true,
        includeMetadata: true,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to export report');
    }
  };

  const handleRetryFailedSubmissions = async () => {
    try {
      await submissionService.retryFailedSubmissions();
      Alert.alert('Success', 'Retrying failed submissions...');
      loadReports();
    } catch (error) {
      Alert.alert('Error', 'Failed to retry submissions');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted': return '#10b981';
      case 'queued': return '#f59e0b';
      case 'failed': return '#ef4444';
      case 'draft': return '#6b7280';
      default: return '#6b7280';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'submitted': return 'check-circle';
      case 'queued': return 'schedule';
      case 'failed': return 'error';
      case 'draft': return 'draft';
      default: return 'help';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return '#dc2626';
      case 'high': return '#ea580c';
      case 'medium': return '#d97706';
      case 'low': return '#65a30d';
      default: return '#6b7280';
    }
  };

  const renderReportItem = ({ item }: { item: ReportHistoryItem }) => (
    <TouchableOpacity
      style={styles.reportItem}
      onPress={() => handleReportPress(item.report)}
    >
      <View style={styles.reportHeader}>
        <View style={styles.reportInfo}>
          <Text style={styles.reportTitle} numberOfLines={2}>
            {item.report.issue.title}
          </Text>
          <Text style={styles.reportCategory}>{item.report.issue.category}</Text>
          <Text style={styles.reportDate}>
            {item.report.timestamp.toLocaleDateString()} • {item.report.timestamp.toLocaleTimeString()}
          </Text>
        </View>
        
        <View style={styles.reportStatus}>
          <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(item.report.priority) }]}>
            <Text style={styles.priorityText}>{item.report.priority.toUpperCase()}</Text>
          </View>
          
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.submissionStatus) }]}>
            <MaterialIcons 
              name={getStatusIcon(item.submissionStatus) as any} 
              size={16} 
              color="white" 
            />
            <Text style={styles.statusText}>{item.submissionStatus.toUpperCase()}</Text>
          </View>
        </View>
      </View>

      <View style={styles.reportDetails}>
        <View style={styles.locationInfo}>
          <MaterialIcons name="location-on" size={14} color="#6b7280" />
          <Text style={styles.locationText} numberOfLines={1}>
            {item.report.location.address.street || 'Location not specified'}
          </Text>
        </View>
        
        <Text style={styles.reportDescription} numberOfLines={2}>
          {item.report.issue.description}
        </Text>
      </View>

      <View style={styles.reportActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleExportReport(item.report)}
        >
          <MaterialIcons name="file-download" size={16} color="#2563eb" />
          <Text style={styles.actionButtonText}>Export</Text>
        </TouchableOpacity>

        {item.submissionStatus === 'draft' && (
          <TouchableOpacity
            style={[styles.actionButton, styles.submitButton]}
            onPress={() => handleSubmitReport(item.report)}
          >
            <MaterialIcons name="send" size={16} color="white" />
            <Text style={[styles.actionButtonText, styles.submitButtonText]}>Submit</Text>
          </TouchableOpacity>
        )}

        {item.submissionStatus === 'failed' && (
          <TouchableOpacity
            style={[styles.actionButton, styles.retryButton]}
            onPress={() => handleSubmitReport(item.report)}
          >
            <MaterialIcons name="refresh" size={16} color="white" />
            <Text style={[styles.actionButtonText, styles.retryButtonText]}>Retry</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>Report History</Text>
      
      {(queueStats.pending > 0 || queueStats.failed > 0 || queueStats.submitting > 0) && (
        <View style={styles.queueStats}>
          {queueStats.submitting > 0 && (
            <View style={styles.queueStat}>
              <ActivityIndicator size="small" color="#f59e0b" />
              <Text style={styles.queueStatText}>{queueStats.submitting} submitting</Text>
            </View>
          )}
          {queueStats.pending > 0 && (
            <View style={styles.queueStat}>
              <MaterialIcons name="schedule" size={16} color="#f59e0b" />
              <Text style={styles.queueStatText}>{queueStats.pending} queued</Text>
            </View>
          )}
          {queueStats.failed > 0 && (
            <TouchableOpacity 
              style={styles.queueStat}
              onPress={handleRetryFailedSubmissions}
            >
              <MaterialIcons name="error" size={16} color="#ef4444" />
              <Text style={[styles.queueStatText, styles.failedText]}>
                {queueStats.failed} failed (tap to retry)
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialIcons name="assignment" size={64} color="#d1d5db" />
      <Text style={styles.emptyStateTitle}>No Reports Yet</Text>
      <Text style={styles.emptyStateText}>
        Start reporting civic issues to see your history here
      </Text>
      <TouchableOpacity
        style={styles.createReportButton}
        onPress={() => navigation.navigate('Camera')}
      >
        <MaterialIcons name="add" size={20} color="white" />
        <Text style={styles.createReportButtonText}>Create Report</Text>
      </TouchableOpacity>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading reports...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={reports}
        renderItem={renderReportItem}
        keyExtractor={item => item.report.reportId}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
        contentContainerStyle={reports.length === 0 ? styles.emptyContainer : styles.listContainer}
        showsVerticalScrollIndicator={false}
      />

      {selectedReport && (
        <StandardizedReportPreview
          report={selectedReport}
          visible={showPreview}
          onClose={() => {
            setShowPreview(false);
            setSelectedReport(null);
          }}
          onSubmit={handleSubmitReport}
          onEdit={(report) => {
            // Navigate to edit screen or show edit modal
            console.log('Edit report:', report.reportId);
          }}
        />
      )}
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  queueStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  queueStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  queueStatText: {
    fontSize: 12,
    color: '#6b7280',
  },
  failedText: {
    color: '#ef4444',
    textDecorationLine: 'underline',
  },
  listContainer: {
    paddingBottom: 20,
  },
  emptyContainer: {
    flex: 1,
  },
  reportItem: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginVertical: 8,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  reportInfo: {
    flex: 1,
    marginRight: 12,
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  reportCategory: {
    fontSize: 14,
    color: '#2563eb',
    marginBottom: 4,
  },
  reportDate: {
    fontSize: 12,
    color: '#6b7280',
  },
  reportStatus: {
    alignItems: 'flex-end',
    gap: 6,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '600',
    color: 'white',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    color: 'white',
  },
  reportDetails: {
    marginBottom: 12,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
    flex: 1,
  },
  reportDescription: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  reportActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#2563eb',
    gap: 4,
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563eb',
  },
  submitButton: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  submitButtonText: {
    color: 'white',
  },
  retryButton: {
    backgroundColor: '#ef4444',
    borderColor: '#ef4444',
  },
  retryButtonText: {
    color: 'white',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  createReportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563eb',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  createReportButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
