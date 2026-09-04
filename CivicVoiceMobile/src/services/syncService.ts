import { OfflineStorageService, OfflineReport, OfflineMessage } from './offlineStorage';
import { GeminiApiService } from './geminiApi';

export class SyncService {
  private static instance: SyncService;
  private geminiService: GeminiApiService | null = null;
  private isSyncing = false;

  static getInstance(): SyncService {
    if (!SyncService.instance) {
      SyncService.instance = new SyncService();
    }
    return SyncService.instance;
  }

  setGeminiService(service: GeminiApiService) {
    this.geminiService = service;
  }

  async syncOfflineData(): Promise<{ success: boolean; synced: number; failed: number }> {
    if (this.isSyncing) {
      return { success: false, synced: 0, failed: 0 };
    }

    this.isSyncing = true;
    let syncedCount = 0;
    let failedCount = 0;

    try {
      // Sync reports
      const reports = await OfflineStorageService.getOfflineReports();
      const unsyncedReports = reports.filter(r => !r.synced);

      for (const report of unsyncedReports) {
        try {
          // Simulate API call to sync report
          await this.syncReport(report);
          await OfflineStorageService.markAsSynced('report', report.id);
          syncedCount++;
        } catch (error) {
          console.error(`Failed to sync report ${report.id}:`, error);
          failedCount++;
        }
      }

      // Sync messages
      const messages = await OfflineStorageService.getOfflineMessages();
      const unsyncedMessages = messages.filter(m => !m.synced);

      for (const message of unsyncedMessages) {
        try {
          // Simulate API call to sync message
          await this.syncMessage(message);
          await OfflineStorageService.markAsSynced('message', message.id);
          syncedCount++;
        } catch (error) {
          console.error(`Failed to sync message ${message.id}:`, error);
          failedCount++;
        }
      }

      return { success: true, synced: syncedCount, failed: failedCount };
    } catch (error) {
      console.error('Sync process failed:', error);
      return { success: false, synced: syncedCount, failed: failedCount };
    } finally {
      this.isSyncing = false;
    }
  }

  private async syncReport(report: OfflineReport): Promise<void> {
    // Simulate API call - replace with actual backend integration
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log(`Synced report: ${report.id}`);
        resolve();
      }, 1000);
    });
  }

  private async syncMessage(message: OfflineMessage): Promise<void> {
    // Simulate API call - replace with actual backend integration
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log(`Synced message: ${message.id}`);
        resolve();
      }, 500);
    });
  }

  async getUnsyncedCount(): Promise<{ reports: number; messages: number }> {
    return await OfflineStorageService.getUnsyncedCount();
  }

  isSyncInProgress(): boolean {
    return this.isSyncing;
  }
}
