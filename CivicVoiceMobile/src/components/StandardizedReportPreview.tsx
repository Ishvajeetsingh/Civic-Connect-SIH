import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  Share,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { StandardizedReport } from '../services/ReportTemplateService';

interface StandardizedReportPreviewProps {
  report: StandardizedReport;
  visible: boolean;
  onClose: () => void;
  onSubmit?: (report: StandardizedReport) => void;
  onEdit?: (report: StandardizedReport) => void;
}

export default function StandardizedReportPreview({
  report,
  visible,
  onClose,
  onSubmit,
  onEdit,
}: StandardizedReportPreviewProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!onSubmit) return;
    
    setIsSubmitting(true);
    try {
      await onSubmit(report);
      Alert.alert('Success', 'Report submitted successfully!');
      onClose();
    } catch (error) {
      Alert.alert('Error', 'Failed to submit report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleShare = async () => {
    try {
      const reportText = generateReportText(report);
      await Share.share({
        message: reportText,
        title: `Civic Report: ${report.issue.title}`,
      });
    } catch (error) {
      console.error('Error sharing report:', error);
    }
  };

  const generateReportText = (report: StandardizedReport): string => {
    return `
CIVIC ISSUE REPORT
Report ID: ${report.reportId}
Date: ${report.timestamp.toLocaleDateString()}

ISSUE DETAILS:
Title: ${report.issue.title}
Category: ${report.issue.category}
Severity: ${report.issue.severity}
Priority: ${report.priority}

LOCATION:
Coordinates: ${report.location.coordinates.latitude.toFixed(4)}, ${report.location.coordinates.longitude.toFixed(4)}
Address: ${report.location.address.street || 'Not specified'}

DESCRIPTION:
${report.issue.description}

AI ANALYSIS:
${report.aiAnalysis.detectedIssues.join(', ')}
Confidence: ${report.aiAnalysis.confidence}%
Estimated Resolution: ${report.aiAnalysis.estimatedResolutionTime}

RECOMMENDED ACTIONS:
${report.aiAnalysis.recommendedActions.map((action, index) => `${index + 1}. ${action}`).join('\n')}

ASSIGNED DEPARTMENT:
${report.aiAnalysis.relevantDepartments.join(', ')}
    `.trim();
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

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'severe': return '#dc2626';
      case 'major': return '#ea580c';
      case 'moderate': return '#d97706';
      case 'minor': return '#65a30d';
      default: return '#6b7280';
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>Report Preview</Text>
            <Text style={styles.reportId}>ID: {report.reportId}</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <MaterialIcons name="close" size={24} color="#374151" />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Status Bar */}
          <View style={styles.statusBar}>
            <View style={[styles.statusBadge, { backgroundColor: getPriorityColor(report.priority) }]}>
              <Text style={styles.statusText}>{report.priority.toUpperCase()}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: getSeverityColor(report.issue.severity) }]}>
              <Text style={styles.statusText}>{report.issue.severity.toUpperCase()}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: '#2563eb' }]}>
              <Text style={styles.statusText}>{report.status.toUpperCase()}</Text>
            </View>
          </View>

          {/* Issue Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Issue Details</Text>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Title:</Text>
              <Text style={styles.value}>{report.issue.title}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Category:</Text>
              <Text style={styles.value}>{report.issue.category}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Description:</Text>
              <Text style={styles.valueMultiline}>{report.issue.description}</Text>
            </View>
          </View>

          {/* Location Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location</Text>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Coordinates:</Text>
              <Text style={styles.value}>
                {report.location.coordinates.latitude.toFixed(4)}, {report.location.coordinates.longitude.toFixed(4)}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Address:</Text>
              <Text style={styles.value}>
                {report.location.address.street || 'To be determined'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Affected Area:</Text>
              <Text style={styles.value}>{report.issue.affectedArea.replace('_', ' ')}</Text>
            </View>
          </View>

          {/* AI Analysis */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>AI Analysis</Text>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Confidence:</Text>
              <Text style={styles.value}>{report.aiAnalysis.confidence}%</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Detected Issues:</Text>
              <Text style={styles.valueMultiline}>
                {report.aiAnalysis.detectedIssues.join(', ')}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Estimated Impact:</Text>
              <Text style={styles.value}>{report.issue.estimatedImpact} people affected</Text>
            </View>
          </View>

          {/* Recommended Actions */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recommended Actions</Text>
            {report.aiAnalysis.recommendedActions.map((action, index) => (
              <View key={index} style={styles.actionItem}>
                <Text style={styles.actionNumber}>{index + 1}.</Text>
                <Text style={styles.actionText}>{action}</Text>
              </View>
            ))}
          </View>

          {/* Department Assignment */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Department Assignment</Text>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Relevant Departments:</Text>
              <Text style={styles.valueMultiline}>
                {report.aiAnalysis.relevantDepartments.join(', ')}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Estimated Resolution:</Text>
              <Text style={styles.value}>{report.aiAnalysis.estimatedResolutionTime}</Text>
            </View>
          </View>

          {/* Evidence */}
          {report.evidence.photos.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Evidence</Text>
              <View style={styles.infoRow}>
                <Text style={styles.label}>Photos:</Text>
                <Text style={styles.value}>{report.evidence.photos.length} attached</Text>
              </View>
            </View>
          )}

          {/* Timestamp */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Report Information</Text>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Created:</Text>
              <Text style={styles.value}>
                {report.timestamp.toLocaleDateString()} at {report.timestamp.toLocaleTimeString()}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Reporter:</Text>
              <Text style={styles.value}>
                {report.reporter.isAnonymous ? 'Anonymous' : 'Registered User'}
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.secondaryButton} 
            onPress={handleShare}
          >
            <MaterialIcons name="share" size={20} color="#2563eb" />
            <Text style={styles.secondaryButtonText}>Share</Text>
          </TouchableOpacity>

          {onEdit && (
            <TouchableOpacity 
              style={styles.secondaryButton} 
              onPress={() => onEdit(report)}
            >
              <MaterialIcons name="edit" size={20} color="#2563eb" />
              <Text style={styles.secondaryButtonText}>Edit</Text>
            </TouchableOpacity>
          )}

          {onSubmit && (
            <TouchableOpacity 
              style={[styles.primaryButton, isSubmitting && styles.disabledButton]} 
              onPress={handleSubmit}
              disabled={isSubmitting}
            >
              <MaterialIcons 
                name={isSubmitting ? "hourglass-empty" : "send"} 
                size={20} 
                color="white" 
              />
              <Text style={styles.primaryButtonText}>
                {isSubmitting ? 'Submitting...' : 'Submit Report'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  reportId: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  statusBar: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 16,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  infoRow: {
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 2,
  },
  value: {
    fontSize: 14,
    color: '#6b7280',
  },
  valueMultiline: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  actionNumber: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginRight: 8,
    minWidth: 20,
  },
  actionText: {
    fontSize: 14,
    color: '#6b7280',
    flex: 1,
    lineHeight: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2563eb',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  secondaryButtonText: {
    color: '#2563eb',
    fontSize: 14,
    fontWeight: '600',
  },
  disabledButton: {
    backgroundColor: '#9ca3af',
  },
});
