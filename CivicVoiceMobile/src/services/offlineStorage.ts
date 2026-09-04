import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { StandardizedReport } from './ReportTemplateService';

export interface OfflineReport {
  id: string;
  description: string;
  imageUri?: string;
  location?: Location.LocationObject;
  timestamp: Date;
  aiAnalysis?: string;
  synced: boolean;
}

export interface OfflineMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  synced: boolean;
}

const REPORTS_KEY = '@offline_reports';
const MESSAGES_KEY = '@offline_messages';
const SYNC_QUEUE_KEY = '@sync_queue';

export class OfflineStorageService {
  // Save report offline
  static async saveReportOffline(report: Omit<OfflineReport, 'id' | 'synced'>): Promise<string> {
    try {
      const reportId = Date.now().toString();
      const offlineReport: OfflineReport = {
        ...report,
        id: reportId,
        synced: false,
      };

      const existingReports = await this.getOfflineReports();
      const updatedReports = [...existingReports, offlineReport];
      
      await AsyncStorage.setItem(REPORTS_KEY, JSON.stringify(updatedReports));
      await this.addToSyncQueue('report', reportId);
      
      return reportId;
    } catch (error) {
      console.error('Error saving report offline:', error);
      throw error;
    }
  }

  // Get all offline reports
  static async getOfflineReports(): Promise<OfflineReport[]> {
    try {
      const reportsJson = await AsyncStorage.getItem(REPORTS_KEY);
      return reportsJson ? JSON.parse(reportsJson) : [];
    } catch (error) {
      console.error('Error getting offline reports:', error);
      return [];
    }
  }

  // Save message offline
  static async saveMessageOffline(message: Omit<OfflineMessage, 'id' | 'synced'>): Promise<string> {
    try {
      const messageId = Date.now().toString();
      const offlineMessage: OfflineMessage = {
        ...message,
        id: messageId,
        synced: false,
      };

      const existingMessages = await this.getOfflineMessages();
      const updatedMessages = [...existingMessages, offlineMessage];
      
      await AsyncStorage.setItem(MESSAGES_KEY, JSON.stringify(updatedMessages));
      await this.addToSyncQueue('message', messageId);
      
      return messageId;
    } catch (error) {
      console.error('Error saving message offline:', error);
      throw error;
    }
  }

  // Get all offline messages
  static async getOfflineMessages(): Promise<OfflineMessage[]> {
    try {
      const messagesJson = await AsyncStorage.getItem(MESSAGES_KEY);
      return messagesJson ? JSON.parse(messagesJson) : [];
    } catch (error) {
      console.error('Error getting offline messages:', error);
      return [];
    }
  }

  // Add item to sync queue
  static async addToSyncQueue(type: 'report' | 'message', id: string): Promise<void> {
    try {
      const queueJson = await AsyncStorage.getItem(SYNC_QUEUE_KEY);
      const queue = queueJson ? JSON.parse(queueJson) : [];
      
      queue.push({ type, id, timestamp: new Date().toISOString() });
      await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error('Error adding to sync queue:', error);
    }
  }

  // Get sync queue
  static async getSyncQueue(): Promise<Array<{ type: string; id: string; timestamp: string }>> {
    try {
      const queueJson = await AsyncStorage.getItem(SYNC_QUEUE_KEY);
      return queueJson ? JSON.parse(queueJson) : [];
    } catch (error) {
      console.error('Error getting sync queue:', error);
      return [];
    }
  }

  // Mark item as synced
  static async markAsSynced(type: 'report' | 'message', id: string): Promise<void> {
    try {
      if (type === 'report') {
        const reports = await this.getOfflineReports();
        const updatedReports = reports.map(report => 
          report.id === id ? { ...report, synced: true } : report
        );
        await AsyncStorage.setItem(REPORTS_KEY, JSON.stringify(updatedReports));
      } else {
        const messages = await this.getOfflineMessages();
        const updatedMessages = messages.map(message => 
          message.id === id ? { ...message, synced: true } : message
        );
        await AsyncStorage.setItem(MESSAGES_KEY, JSON.stringify(updatedMessages));
      }

      // Remove from sync queue
      const queue = await this.getSyncQueue();
      const updatedQueue = queue.filter(item => !(item.type === type && item.id === id));
      await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(updatedQueue));
    } catch (error) {
      console.error('Error marking as synced:', error);
    }
  }

  // Get unsynced items count
  static async getUnsyncedCount(): Promise<{ reports: number; messages: number }> {
    try {
      const reports = await this.getOfflineReports();
      const messages = await this.getOfflineMessages();
      
      return {
        reports: reports.filter(r => !r.synced).length,
        messages: messages.filter(m => !m.synced).length,
      };
    } catch (error) {
      console.error('Error getting unsynced count:', error);
      return { reports: 0, messages: 0 };
    }
  }

  // Save standardized report
  static async saveReport(report: StandardizedReport): Promise<string> {
    try {
      const reportKey = `@standardized_report_${report.reportId}`;
      await AsyncStorage.setItem(reportKey, JSON.stringify(report));
      
      // Also save to the regular offline reports for backward compatibility
      const offlineReport: OfflineReport = {
        id: report.reportId,
        description: report.issue.description,
        imageUri: report.evidence.photos[0]?.uri,
        location: report.location.coordinates ? {
          coords: {
            latitude: report.location.coordinates.latitude,
            longitude: report.location.coordinates.longitude,
            altitude: null,
            accuracy: report.location.coordinates.accuracy || null,
            altitudeAccuracy: null,
            heading: null,
            speed: null,
          },
          timestamp: report.timestamp.getTime(),
        } : undefined,
        timestamp: report.timestamp,
        aiAnalysis: report.aiAnalysis.detectedIssues.join(', '),
        synced: false,
      };
      
      const existingReports = await this.getOfflineReports();
      const updatedReports = [...existingReports, offlineReport];
      await AsyncStorage.setItem(REPORTS_KEY, JSON.stringify(updatedReports));
      
      return report.reportId;
    } catch (error) {
      console.error('Error saving standardized report:', error);
      throw error;
    }
  }

  // Get standardized report by ID
  static async getStandardizedReport(reportId: string): Promise<StandardizedReport | null> {
    try {
      const reportKey = `@standardized_report_${reportId}`;
      const reportJson = await AsyncStorage.getItem(reportKey);
      return reportJson ? JSON.parse(reportJson) : null;
    } catch (error) {
      console.error('Error getting standardized report:', error);
      return null;
    }
  }

  // Clear all offline data
  static async clearOfflineData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([REPORTS_KEY, MESSAGES_KEY, SYNC_QUEUE_KEY]);
    } catch (error) {
      console.error('Error clearing offline data:', error);
    }
  }
}
