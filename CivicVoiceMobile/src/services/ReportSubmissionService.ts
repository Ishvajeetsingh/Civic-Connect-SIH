import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import { StandardizedReport } from './ReportTemplateService';
import { OfflineStorageService } from './offlineStorage';

export interface SubmissionResult {
  success: boolean;
  reportId: string;
  referenceNumber?: string;
  estimatedProcessingTime?: string;
  assignedDepartment?: string;
  message: string;
  error?: string;
}

export interface SubmissionQueue {
  id: string;
  report: StandardizedReport;
  timestamp: Date;
  retryCount: number;
  status: 'pending' | 'submitting' | 'failed' | 'submitted';
  lastError?: string;
}

class ReportSubmissionService {
  private static instance: ReportSubmissionService;
  private submissionQueue: SubmissionQueue[] = [];
  private isProcessingQueue = false;

  static getInstance(): ReportSubmissionService {
    if (!ReportSubmissionService.instance) {
      ReportSubmissionService.instance = new ReportSubmissionService();
    }
    return ReportSubmissionService.instance;
  }

  constructor() {
    this.loadSubmissionQueue();
    this.setupNetworkListener();
  }

  async submitReport(report: StandardizedReport): Promise<SubmissionResult> {
    try {
      // Check network connectivity
      const networkState = await Network.getNetworkStateAsync();
      
      if (!networkState.isConnected) {
        // Add to queue for later submission
        await this.addToSubmissionQueue(report);
        return {
          success: false,
          reportId: report.reportId,
          message: 'No internet connection. Report queued for submission when online.',
        };
      }

      // Validate report before submission
      const validation = this.validateReportForSubmission(report);
      if (!validation.isValid) {
        return {
          success: false,
          reportId: report.reportId,
          message: `Validation failed: ${validation.errors.join(', ')}`,
          error: 'VALIDATION_ERROR',
        };
      }

      // Submit report to backend (mock implementation)
      const result = await this.submitToBackend(report);
      
      if (result.success) {
        // Update report status
        const updatedReport = {
          ...report,
          status: 'under_review' as const,
          administrative: {
            ...report.administrative,
            referenceNumber: result.referenceNumber,
            assignedDepartment: result.assignedDepartment,
          },
        };

        // Save updated report
        await OfflineStorageService.saveReport(updatedReport);
        
        // Remove from submission queue if it was queued
        await this.removeFromSubmissionQueue(report.reportId);
      }

      return result;
    } catch (error) {
      console.error('Error submitting report:', error);
      
      // Add to queue for retry
      await this.addToSubmissionQueue(report);
      
      return {
        success: false,
        reportId: report.reportId,
        message: 'Submission failed. Report queued for retry.',
        error: 'SUBMISSION_ERROR',
      };
    }
  }

  private async submitToBackend(report: StandardizedReport): Promise<SubmissionResult> {
    // Mock backend submission - in real app, this would be an API call
    return new Promise((resolve) => {
      setTimeout(() => {
        // Simulate different outcomes based on priority
        const isSuccess = Math.random() > 0.1; // 90% success rate
        
        if (isSuccess) {
          const referenceNumber = `REF-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
          const departments = report.aiAnalysis.relevantDepartments;
          const assignedDepartment = departments[0] || 'Municipal Corporation';
          
          resolve({
            success: true,
            reportId: report.reportId,
            referenceNumber,
            assignedDepartment,
            estimatedProcessingTime: this.calculateProcessingTime(report.priority),
            message: `Report submitted successfully. Reference: ${referenceNumber}`,
          });
        } else {
          resolve({
            success: false,
            reportId: report.reportId,
            message: 'Backend service temporarily unavailable. Please try again.',
            error: 'BACKEND_ERROR',
          });
        }
      }, 2000); // Simulate network delay
    });
  }

  private calculateProcessingTime(priority: string): string {
    switch (priority) {
      case 'critical':
        return '2-4 hours';
      case 'high':
        return '1-2 business days';
      case 'medium':
        return '3-5 business days';
      case 'low':
        return '1-2 weeks';
      default:
        return '3-7 business days';
    }
  }

  private validateReportForSubmission(report: StandardizedReport): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Required fields validation
    if (!report.issue.title || report.issue.title.trim().length < 5) {
      errors.push('Issue title must be at least 5 characters');
    }

    if (!report.issue.description || report.issue.description.trim().length < 20) {
      errors.push('Issue description must be at least 20 characters');
    }

    if (!report.location.coordinates.latitude || !report.location.coordinates.longitude) {
      errors.push('Location coordinates are required');
    }

    if (report.evidence.photos.length === 0) {
      errors.push('At least one photo is required for evidence');
    }

    // AI analysis validation
    if (report.aiAnalysis.confidence < 30) {
      errors.push('AI analysis confidence is too low for automatic submission');
    }

    if (report.aiAnalysis.detectedIssues.length === 0) {
      errors.push('No issues detected in AI analysis');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  async addToSubmissionQueue(report: StandardizedReport): Promise<void> {
    const queueItem: SubmissionQueue = {
      id: `queue_${Date.now()}`,
      report,
      timestamp: new Date(),
      retryCount: 0,
      status: 'pending',
    };

    this.submissionQueue.push(queueItem);
    await this.saveSubmissionQueue();
  }

  async removeFromSubmissionQueue(reportId: string): Promise<void> {
    this.submissionQueue = this.submissionQueue.filter(item => item.report.reportId !== reportId);
    await this.saveSubmissionQueue();
  }

  async processSubmissionQueue(): Promise<void> {
    if (this.isProcessingQueue) return;
    
    this.isProcessingQueue = true;
    
    try {
      const networkState = await Network.getNetworkStateAsync();
      if (!networkState.isConnected) {
        console.log('No network connection, skipping queue processing');
        return;
      }

      const pendingItems = this.submissionQueue.filter(item => 
        item.status === 'pending' || (item.status === 'failed' && item.retryCount < 3)
      );

      for (const item of pendingItems) {
        try {
          item.status = 'submitting';
          await this.saveSubmissionQueue();

          const result = await this.submitToBackend(item.report);
          
          if (result.success) {
            item.status = 'submitted';
            // Remove successful submissions after a delay
            setTimeout(() => {
              this.removeFromSubmissionQueue(item.report.reportId);
            }, 5000);
          } else {
            item.status = 'failed';
            item.retryCount++;
            item.lastError = result.error;
          }
        } catch (error) {
          item.status = 'failed';
          item.retryCount++;
          item.lastError = 'NETWORK_ERROR';
        }

        await this.saveSubmissionQueue();
      }
    } finally {
      this.isProcessingQueue = false;
    }
  }

  async getSubmissionQueue(): Promise<SubmissionQueue[]> {
    return this.submissionQueue;
  }

  async getQueueStats(): Promise<{ pending: number; failed: number; submitting: number }> {
    return {
      pending: this.submissionQueue.filter(item => item.status === 'pending').length,
      failed: this.submissionQueue.filter(item => item.status === 'failed').length,
      submitting: this.submissionQueue.filter(item => item.status === 'submitting').length,
    };
  }

  private async loadSubmissionQueue(): Promise<void> {
    try {
      const queueData = await AsyncStorage.getItem('@submission_queue');
      if (queueData) {
        this.submissionQueue = JSON.parse(queueData).map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp),
        }));
      }
    } catch (error) {
      console.error('Error loading submission queue:', error);
      this.submissionQueue = [];
    }
  }

  private async saveSubmissionQueue(): Promise<void> {
    try {
      await AsyncStorage.setItem('@submission_queue', JSON.stringify(this.submissionQueue));
    } catch (error) {
      console.error('Error saving submission queue:', error);
    }
  }

  private setupNetworkListener(): void {
    // Check network status periodically and process queue when online
    setInterval(async () => {
      const networkState = await Network.getNetworkStateAsync();
      if (networkState.isConnected && this.submissionQueue.length > 0) {
        this.processSubmissionQueue();
      }
    }, 30000); // Check every 30 seconds
  }

  async retryFailedSubmissions(): Promise<void> {
    const failedItems = this.submissionQueue.filter(item => item.status === 'failed');
    
    for (const item of failedItems) {
      if (item.retryCount < 3) {
        item.status = 'pending';
        item.retryCount++;
      }
    }
    
    await this.saveSubmissionQueue();
    await this.processSubmissionQueue();
  }

  async clearSubmissionQueue(): Promise<void> {
    this.submissionQueue = [];
    await AsyncStorage.removeItem('@submission_queue');
  }

  async getReportStatus(reportId: string): Promise<{
    status: string;
    referenceNumber?: string;
    assignedDepartment?: string;
    lastUpdated?: Date;
  } | null> {
    try {
      // In real app, this would query the backend
      const report = await OfflineStorageService.getStandardizedReport(reportId);
      
      if (report) {
        return {
          status: report.status,
          referenceNumber: report.administrative.referenceNumber,
          assignedDepartment: report.administrative.assignedDepartment,
          lastUpdated: report.timestamp,
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error getting report status:', error);
      return null;
    }
  }

  async updateReportStatus(reportId: string, status: string, updates?: Partial<StandardizedReport>): Promise<void> {
    try {
      const report = await OfflineStorageService.getStandardizedReport(reportId);
      
      if (report) {
        const updatedReport = {
          ...report,
          status: status as any,
          ...updates,
        };
        
        await OfflineStorageService.saveReport(updatedReport);
      }
    } catch (error) {
      console.error('Error updating report status:', error);
    }
  }
}

export default ReportSubmissionService;
