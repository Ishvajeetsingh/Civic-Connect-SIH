import * as FileSystem from 'expo-file-system';
import { Share } from 'react-native';
import { StandardizedReport } from './ReportTemplateService';

export interface ExportOptions {
  format: 'json' | 'text' | 'csv';
  includeImages: boolean;
  includeMetadata: boolean;
}

class ReportExportService {
  private static instance: ReportExportService;

  static getInstance(): ReportExportService {
    if (!ReportExportService.instance) {
      ReportExportService.instance = new ReportExportService();
    }
    return ReportExportService.instance;
  }

  async exportReport(report: StandardizedReport, options: ExportOptions): Promise<string> {
    try {
      let content: string;
      let fileName: string;
      let mimeType: string;

      switch (options.format) {
        case 'json':
          content = this.generateJSONExport(report, options);
          fileName = `report_${report.reportId}.json`;
          mimeType = 'application/json';
          break;
        case 'csv':
          content = this.generateCSVExport(report, options);
          fileName = `report_${report.reportId}.csv`;
          mimeType = 'text/csv';
          break;
        case 'text':
        default:
          content = this.generateTextExport(report, options);
          fileName = `report_${report.reportId}.txt`;
          mimeType = 'text/plain';
          break;
      }

      // Write to file
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(fileUri, content, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      return fileUri;
    } catch (error) {
      console.error('Error exporting report:', error);
      throw new Error('Failed to export report');
    }
  }

  async shareReport(report: StandardizedReport, options: ExportOptions): Promise<void> {
    try {
      const fileUri = await this.exportReport(report, options);
      const content = await FileSystem.readAsStringAsync(fileUri);
      
      await Share.share({
        message: content,
        title: `Civic Report: ${report.reportId}`,
      });
    } catch (error) {
      console.error('Error sharing report:', error);
      throw error;
    }
  }

  private generateJSONExport(report: StandardizedReport, options: ExportOptions): string {
    const exportData: any = {
      ...report,
      exportMetadata: options.includeMetadata ? {
        exportedAt: new Date().toISOString(),
        exportedBy: 'CivicVoice Mobile App',
        version: '1.0',
        includeImages: options.includeImages,
      } : undefined,
    };

    if (!options.includeImages) {
      exportData.evidence = {
        ...exportData.evidence,
        photos: exportData.evidence.photos.map((photo: any) => ({
          ...photo,
          uri: '[Image data excluded from export]',
        })),
      };
    }

    return JSON.stringify(exportData, null, 2);
  }

  private generateTextExport(report: StandardizedReport, options: ExportOptions): string {
    const sections: string[] = [];

    // Header
    sections.push('CIVIC ISSUE REPORT');
    sections.push('='.repeat(50));
    sections.push(`Report ID: ${report.reportId}`);
    sections.push(`Date Created: ${report.timestamp.toLocaleDateString()} ${report.timestamp.toLocaleTimeString()}`);
    sections.push(`Status: ${report.status.toUpperCase()}`);
    sections.push('');

    // Issue Classification
    sections.push('ISSUE CLASSIFICATION');
    sections.push('-'.repeat(30));
    sections.push(`Category: ${report.issue.category}`);
    sections.push(`Subcategory: ${report.issue.subcategory || 'Not specified'}`);
    sections.push(`Severity: ${report.issue.severity.toUpperCase()}`);
    sections.push(`Priority: ${report.priority.toUpperCase()}`);
    sections.push(`Type: ${report.reportType}`);
    sections.push('');

    // Location Details
    sections.push('LOCATION DETAILS');
    sections.push('-'.repeat(30));
    sections.push(`Coordinates: ${report.location.coordinates.latitude.toFixed(6)}, ${report.location.coordinates.longitude.toFixed(6)}`);
    if (report.location.coordinates.accuracy) {
      sections.push(`Accuracy: ±${report.location.coordinates.accuracy}m`);
    }
    sections.push(`Street: ${report.location.address.street || 'Not specified'}`);
    sections.push(`Area: ${report.location.address.area || 'Not specified'}`);
    sections.push(`City: ${report.location.address.city || 'Not specified'}`);
    sections.push(`Ward: ${report.location.ward || 'Not specified'}`);
    sections.push('');

    // Issue Description
    sections.push('ISSUE DESCRIPTION');
    sections.push('-'.repeat(30));
    sections.push(`Title: ${report.issue.title}`);
    sections.push(`Description:`);
    sections.push(report.issue.description);
    sections.push(`Affected Area: ${report.issue.affectedArea.replace('_', ' ')}`);
    sections.push(`Estimated Impact: ${report.issue.estimatedImpact} people affected`);
    sections.push('');

    // AI Analysis
    sections.push('AI ANALYSIS');
    sections.push('-'.repeat(30));
    sections.push(`Confidence Level: ${report.aiAnalysis.confidence}%`);
    sections.push(`Detected Issues:`);
    report.aiAnalysis.detectedIssues.forEach((issue, index) => {
      sections.push(`  ${index + 1}. ${issue}`);
    });
    sections.push(`Suggested Category: ${report.aiAnalysis.suggestedCategory}`);
    sections.push(`Suggested Priority: ${report.aiAnalysis.suggestedPriority.toUpperCase()}`);
    sections.push('');

    // Recommended Actions
    sections.push('RECOMMENDED ACTIONS');
    sections.push('-'.repeat(30));
    report.aiAnalysis.recommendedActions.forEach((action, index) => {
      sections.push(`${index + 1}. ${action}`);
    });
    sections.push('');

    // Department Assignment
    sections.push('DEPARTMENT ASSIGNMENT');
    sections.push('-'.repeat(30));
    sections.push(`Relevant Departments:`);
    report.aiAnalysis.relevantDepartments.forEach((dept, index) => {
      sections.push(`  ${index + 1}. ${dept}`);
    });
    sections.push(`Estimated Resolution Time: ${report.aiAnalysis.estimatedResolutionTime}`);
    sections.push('');

    // Evidence
    if (report.evidence.photos.length > 0) {
      sections.push('EVIDENCE');
      sections.push('-'.repeat(30));
      sections.push(`Photos Attached: ${report.evidence.photos.length}`);
      if (options.includeImages) {
        report.evidence.photos.forEach((photo, index) => {
          sections.push(`  ${index + 1}. ${photo.uri} (${photo.timestamp.toLocaleString()})`);
        });
      } else {
        sections.push('  [Image data not included in text export]');
      }
      sections.push('');
    }

    // Reporter Information
    sections.push('REPORTER INFORMATION');
    sections.push('-'.repeat(30));
    sections.push(`Reporter: ${report.reporter.isAnonymous ? 'Anonymous' : report.reporter.name || 'Registered User'}`);
    sections.push(`Reporting History: ${report.reporter.reportingHistory.totalReports} total reports, ${report.reporter.reportingHistory.resolvedReports} resolved`);
    sections.push(`Reputation Score: ${report.reporter.reportingHistory.reputation}`);
    sections.push('');

    // Administrative Details
    if (report.administrative.assignedDepartment || report.administrative.assignedOfficer) {
      sections.push('ADMINISTRATIVE DETAILS');
      sections.push('-'.repeat(30));
      if (report.administrative.assignedDepartment) {
        sections.push(`Assigned Department: ${report.administrative.assignedDepartment}`);
      }
      if (report.administrative.assignedOfficer) {
        sections.push(`Assigned Officer: ${report.administrative.assignedOfficer}`);
      }
      if (report.administrative.referenceNumber) {
        sections.push(`Reference Number: ${report.administrative.referenceNumber}`);
      }
      sections.push(`Public Visibility: ${report.administrative.publicVisibility ? 'Yes' : 'No'}`);
      sections.push(`Follow-up Required: ${report.administrative.followUpRequired ? 'Yes' : 'No'}`);
      sections.push('');
    }

    // Metadata
    if (options.includeMetadata) {
      sections.push('EXPORT METADATA');
      sections.push('-'.repeat(30));
      sections.push(`Exported At: ${new Date().toLocaleString()}`);
      sections.push(`Exported By: CivicVoice Mobile App`);
      sections.push(`Export Format: Text`);
      sections.push(`Images Included: ${options.includeImages ? 'Yes' : 'No'}`);
    }

    return sections.join('\n');
  }

  private generateCSVExport(report: StandardizedReport, options: ExportOptions): string {
    const headers = [
      'Report ID',
      'Timestamp',
      'Status',
      'Priority',
      'Severity',
      'Category',
      'Title',
      'Description',
      'Latitude',
      'Longitude',
      'Street',
      'Area',
      'City',
      'Affected Area',
      'Estimated Impact',
      'AI Confidence',
      'Detected Issues',
      'Recommended Actions',
      'Relevant Departments',
      'Estimated Resolution Time',
      'Photos Count',
      'Reporter Type',
      'Public Visibility',
    ];

    const values = [
      report.reportId,
      report.timestamp.toISOString(),
      report.status,
      report.priority,
      report.issue.severity,
      report.issue.category,
      `"${report.issue.title.replace(/"/g, '""')}"`,
      `"${report.issue.description.replace(/"/g, '""')}"`,
      report.location.coordinates.latitude,
      report.location.coordinates.longitude,
      `"${report.location.address.street || ''}"`,
      `"${report.location.address.area || ''}"`,
      `"${report.location.address.city || ''}"`,
      report.issue.affectedArea,
      report.issue.estimatedImpact,
      report.aiAnalysis.confidence,
      `"${report.aiAnalysis.detectedIssues.join('; ')}"`,
      `"${report.aiAnalysis.recommendedActions.join('; ')}"`,
      `"${report.aiAnalysis.relevantDepartments.join('; ')}"`,
      `"${report.aiAnalysis.estimatedResolutionTime}"`,
      report.evidence.photos.length,
      report.reporter.isAnonymous ? 'Anonymous' : 'Registered',
      report.administrative.publicVisibility ? 'Yes' : 'No',
    ];

    const csvContent = [headers.join(','), values.join(',')];

    if (options.includeMetadata) {
      csvContent.push('');
      csvContent.push('Export Metadata');
      csvContent.push(`Exported At,${new Date().toISOString()}`);
      csvContent.push('Exported By,CivicVoice Mobile App');
      csvContent.push('Export Format,CSV');
      csvContent.push(`Images Included,${options.includeImages ? 'Yes' : 'No'}`);
    }

    return csvContent.join('\n');
  }

  private getMimeType(format: string): string {
    switch (format) {
      case 'json':
        return 'application/json';
      case 'csv':
        return 'text/csv';
      case 'text':
      default:
        return 'text/plain';
    }
  }

  async exportMultipleReports(reports: StandardizedReport[], options: ExportOptions): Promise<string> {
    try {
      let content: string;
      let fileName: string;

      switch (options.format) {
        case 'json':
          content = JSON.stringify({
            reports,
            exportMetadata: options.includeMetadata ? {
              exportedAt: new Date().toISOString(),
              exportedBy: 'CivicVoice Mobile App',
              version: '1.0',
              totalReports: reports.length,
              includeImages: options.includeImages,
            } : undefined,
          }, null, 2);
          fileName = `civic_reports_${new Date().toISOString().split('T')[0]}.json`;
          break;
        case 'csv':
          content = this.generateMultipleCSVExport(reports, options);
          fileName = `civic_reports_${new Date().toISOString().split('T')[0]}.csv`;
          break;
        case 'text':
        default:
          content = reports.map(report => this.generateTextExport(report, options)).join('\n\n' + '='.repeat(80) + '\n\n');
          fileName = `civic_reports_${new Date().toISOString().split('T')[0]}.txt`;
          break;
      }

      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(fileUri, content, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      return fileUri;
    } catch (error) {
      console.error('Error exporting multiple reports:', error);
      throw new Error('Failed to export reports');
    }
  }

  private generateMultipleCSVExport(reports: StandardizedReport[], options: ExportOptions): string {
    const headers = [
      'Report ID',
      'Timestamp',
      'Status',
      'Priority',
      'Severity',
      'Category',
      'Title',
      'Description',
      'Latitude',
      'Longitude',
      'Street',
      'Area',
      'City',
      'Affected Area',
      'Estimated Impact',
      'AI Confidence',
      'Detected Issues',
      'Recommended Actions',
      'Relevant Departments',
      'Estimated Resolution Time',
      'Photos Count',
      'Reporter Type',
      'Public Visibility',
    ];

    const rows = [headers.join(',')];

    reports.forEach(report => {
      const values = [
        report.reportId,
        report.timestamp.toISOString(),
        report.status,
        report.priority,
        report.issue.severity,
        report.issue.category,
        `"${report.issue.title.replace(/"/g, '""')}"`,
        `"${report.issue.description.replace(/"/g, '""')}"`,
        report.location.coordinates.latitude,
        report.location.coordinates.longitude,
        `"${report.location.address.street || ''}"`,
        `"${report.location.address.area || ''}"`,
        `"${report.location.address.city || ''}"`,
        report.issue.affectedArea,
        report.issue.estimatedImpact,
        report.aiAnalysis.confidence,
        `"${report.aiAnalysis.detectedIssues.join('; ')}"`,
        `"${report.aiAnalysis.recommendedActions.join('; ')}"`,
        `"${report.aiAnalysis.relevantDepartments.join('; ')}"`,
        `"${report.aiAnalysis.estimatedResolutionTime}"`,
        report.evidence.photos.length,
        report.reporter.isAnonymous ? 'Anonymous' : 'Registered',
        report.administrative.publicVisibility ? 'Yes' : 'No',
      ];
      rows.push(values.join(','));
    });

    if (options.includeMetadata) {
      rows.push('');
      rows.push('Export Metadata');
      rows.push(`Exported At,${new Date().toISOString()}`);
      rows.push('Exported By,CivicVoice Mobile App');
      rows.push('Export Format,CSV');
      rows.push(`Total Reports,${reports.length}`);
      rows.push(`Images Included,${options.includeImages ? 'Yes' : 'No'}`);
    }

    return rows.join('\n');
  }
}

export default ReportExportService;
