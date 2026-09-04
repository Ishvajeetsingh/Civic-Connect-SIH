import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  CivicReport, 
  Department, 
  ReportNotification, 
  DepartmentOfficer,
  ReportWorkflowStep,
  DepartmentWorkload 
} from '../database/models';
import DatabaseService from './DatabaseService';
import { AIReportClassificationService } from './AIReportClassificationService';

export interface RoutingRule {
  id: string;
  name: string;
  conditions: {
    category?: string[];
    priority?: string[];
    location?: {
      areas?: string[];
      coordinates?: {
        lat: number;
        lng: number;
        radius: number; // in kilometers
      };
    };
    timeOfDay?: {
      start: string; // HH:MM format
      end: string;
    };
    dayOfWeek?: string[];
  };
  actions: {
    assignToDepartment: string;
    escalateToPriority?: string;
    notifyOfficers?: string[];
    setResponseTime?: number; // in hours
    addWorkflowSteps?: string[];
  };
  isActive: boolean;
  priority: number; // Higher number = higher priority
}

export interface NotificationTemplate {
  id: string;
  type: 'report_assigned' | 'status_update' | 'escalation' | 'reminder' | 'resolution';
  title: string;
  message: string;
  variables: string[]; // Variables that can be replaced in the template
}

export interface RoutingDecision {
  reportId: string;
  assignedDepartment: string;
  assignedOfficers: string[];
  estimatedResponseTime: number;
  priority: string;
  reasoning: string;
  appliedRules: string[];
  notifications: ReportNotification[];
  workflowSteps: ReportWorkflowStep[];
}

class ReportRoutingService {
  private static instance: ReportRoutingService;
  private dbService: DatabaseService;
  private aiClassificationService: AIReportClassificationService;
  private routingRules: RoutingRule[] = [];
  private notificationTemplates: NotificationTemplate[] = [];

  private readonly STORAGE_KEYS = {
    ROUTING_RULES: '@routing_rules',
    NOTIFICATION_TEMPLATES: '@notification_templates',
    ROUTING_DECISIONS: '@routing_decisions'
  };

  static getInstance(): ReportRoutingService {
    if (!ReportRoutingService.instance) {
      ReportRoutingService.instance = new ReportRoutingService();
    }
    return ReportRoutingService.instance;
  }

  constructor() {
    this.dbService = DatabaseService.getInstance();
    this.aiClassificationService = AIReportClassificationService.getInstance();
    this.initializeService();
  }

  private async initializeService(): Promise<void> {
    try {
      await this.loadRoutingRules();
      await this.loadNotificationTemplates();
      
      if (this.routingRules.length === 0) {
        await this.initializeDefaultRoutingRules();
      }
      
      if (this.notificationTemplates.length === 0) {
        await this.initializeDefaultNotificationTemplates();
      }
    } catch (error) {
      console.error('Error initializing routing service:', error);
    }
  }

  async routeReport(report: CivicReport): Promise<RoutingDecision> {
    try {
      console.log(`Routing report ${report.id} - Category: ${report.category}, Priority: ${report.priority}`);

      // Get AI classification if not already done
      let aiAnalysis = await this.dbService.getAIAnalysis(report.id);
      if (!aiAnalysis) {
        aiAnalysis = await this.aiClassificationService.classifyReport(report);
        await this.dbService.saveAIAnalysis(aiAnalysis);
      }

      // Apply routing rules
      const applicableRules = await this.findApplicableRules(report);
      const routingDecision = await this.makeRoutingDecision(report, aiAnalysis, applicableRules);

      // Update report with routing decision
      const updatedReport: CivicReport = {
        ...report,
        assignment: {
          departmentId: routingDecision.assignedDepartment,
          officerIds: routingDecision.assignedOfficers,
          assignedAt: new Date(),
          estimatedResolution: new Date(Date.now() + routingDecision.estimatedResponseTime * 60 * 60 * 1000),
          priority: routingDecision.priority as any,
          reasoning: routingDecision.reasoning
        },
        priority: routingDecision.priority as any,
        lastUpdated: new Date()
      };

      await this.dbService.saveReport(updatedReport);

      // Create notifications
      await this.createNotifications(routingDecision);

      // Add workflow steps
      await this.addWorkflowSteps(routingDecision);

      // Update department workload
      await this.updateDepartmentWorkload(routingDecision.assignedDepartment);

      // Save routing decision for analytics
      await this.saveRoutingDecision(routingDecision);

      console.log(`Report ${report.id} routed to department ${routingDecision.assignedDepartment}`);
      return routingDecision;

    } catch (error) {
      console.error('Error routing report:', error);
      throw error;
    }
  }

  private async findApplicableRules(report: CivicReport): Promise<RoutingRule[]> {
    const applicableRules: RoutingRule[] = [];
    const currentTime = new Date();

    for (const rule of this.routingRules) {
      if (!rule.isActive) continue;

      let isApplicable = true;

      // Check category conditions
      if (rule.conditions.category && !rule.conditions.category.includes(report.category)) {
        isApplicable = false;
      }

      // Check priority conditions
      if (rule.conditions.priority && !rule.conditions.priority.includes(report.priority)) {
        isApplicable = false;
      }

      // Check location conditions
      if (rule.conditions.location) {
        if (rule.conditions.location.areas) {
          const reportArea = report.location.address.area || '';
          if (!rule.conditions.location.areas.includes(reportArea)) {
            isApplicable = false;
          }
        }

        if (rule.conditions.location.coordinates) {
          const distance = this.calculateDistance(
            report.location.coordinates.latitude,
            report.location.coordinates.longitude,
            rule.conditions.location.coordinates.lat,
            rule.conditions.location.coordinates.lng
          );
          if (distance > rule.conditions.location.coordinates.radius) {
            isApplicable = false;
          }
        }
      }

      // Check time conditions
      if (rule.conditions.timeOfDay) {
        const currentHour = currentTime.getHours();
        const currentMinute = currentTime.getMinutes();
        const currentTimeMinutes = currentHour * 60 + currentMinute;

        const [startHour, startMinute] = rule.conditions.timeOfDay.start.split(':').map(Number);
        const [endHour, endMinute] = rule.conditions.timeOfDay.end.split(':').map(Number);
        const startTimeMinutes = startHour * 60 + startMinute;
        const endTimeMinutes = endHour * 60 + endMinute;

        if (currentTimeMinutes < startTimeMinutes || currentTimeMinutes > endTimeMinutes) {
          isApplicable = false;
        }
      }

      // Check day of week conditions
      if (rule.conditions.dayOfWeek) {
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const currentDay = dayNames[currentTime.getDay()];
        if (!rule.conditions.dayOfWeek.includes(currentDay)) {
          isApplicable = false;
        }
      }

      if (isApplicable) {
        applicableRules.push(rule);
      }
    }

    // Sort by priority (higher number = higher priority)
    return applicableRules.sort((a, b) => b.priority - a.priority);
  }

  private async makeRoutingDecision(
    report: CivicReport,
    aiAnalysis: any,
    applicableRules: RoutingRule[]
  ): Promise<RoutingDecision> {
    let assignedDepartment = '';
    let assignedOfficers: string[] = [];
    let estimatedResponseTime = 24; // Default 24 hours
    let priority = report.priority;
    let reasoning = 'Default routing based on category';
    const appliedRules: string[] = [];

    // Apply the highest priority rule first
    if (applicableRules.length > 0) {
      const primaryRule = applicableRules[0];
      assignedDepartment = primaryRule.actions.assignToDepartment;
      appliedRules.push(primaryRule.id);
      reasoning = `Routed using rule: ${primaryRule.name}`;

      if (primaryRule.actions.escalateToPriority) {
        priority = primaryRule.actions.escalateToPriority;
      }

      if (primaryRule.actions.notifyOfficers) {
        assignedOfficers = primaryRule.actions.notifyOfficers;
      }

      if (primaryRule.actions.setResponseTime) {
        estimatedResponseTime = primaryRule.actions.setResponseTime;
      }
    }

    // Fallback to AI classification if no rules matched
    if (!assignedDepartment && aiAnalysis?.classification?.suggestedDepartment) {
      assignedDepartment = aiAnalysis.classification.suggestedDepartment;
      reasoning = `AI-based routing to ${assignedDepartment} (confidence: ${aiAnalysis.classification.confidence}%)`;
    }

    // Final fallback to default department
    if (!assignedDepartment) {
      assignedDepartment = 'public_works'; // Default department
      reasoning = 'Fallback routing to default department';
    }

    // Get available officers from the assigned department
    if (assignedOfficers.length === 0) {
      const department = await this.dbService.getDepartment(assignedDepartment);
      if (department && department.officers.length > 0) {
        // Assign to officers with lowest current workload
        const availableOfficers = department.officers
          .filter(officer => officer.isActive && officer.isAvailable)
          .sort((a, b) => (a.currentWorkload || 0) - (b.currentWorkload || 0))
          .slice(0, 2); // Assign to top 2 available officers

        assignedOfficers = availableOfficers.map(officer => officer.id);
      }
    }

    // Adjust response time based on priority
    const priorityMultipliers = {
      'critical': 0.25,  // 25% of base time
      'high': 0.5,       // 50% of base time
      'medium': 1.0,     // 100% of base time
      'low': 2.0         // 200% of base time
    };

    estimatedResponseTime *= priorityMultipliers[priority as keyof typeof priorityMultipliers] || 1.0;

    // Create notifications
    const notifications: ReportNotification[] = [];

    // Notification for citizen
    notifications.push({
      id: `notif_${Date.now()}_citizen`,
      reportId: report.id,
      recipientId: report.citizenId,
      recipientType: 'citizen',
      type: 'report_assigned',
      title: 'Report Assigned',
      message: `Your report has been assigned to ${assignedDepartment}. Expected response time: ${Math.round(estimatedResponseTime)} hours.`,
      isRead: false,
      timestamp: new Date(),
      priority: 'medium',
      actionRequired: false
    });

    // Notifications for assigned officers
    assignedOfficers.forEach(officerId => {
      notifications.push({
        id: `notif_${Date.now()}_${officerId}`,
        reportId: report.id,
        recipientId: officerId,
        recipientType: 'officer',
        type: 'report_assigned',
        title: 'New Report Assigned',
        message: `New ${priority} priority report assigned: ${report.title}`,
        isRead: false,
        timestamp: new Date(),
        priority: priority === 'critical' ? 'high' : 'medium',
        actionRequired: true
      });
    });

    // Create workflow steps
    const workflowSteps: ReportWorkflowStep[] = [];

    workflowSteps.push({
      id: `step_${Date.now()}_routing`,
      reportId: report.id,
      step: 'Report Routed',
      status: 'completed',
      timestamp: new Date(),
      performedBy: 'system',
      details: reasoning
    });

    if (appliedRules.length > 0) {
      workflowSteps.push({
        id: `step_${Date.now()}_rules`,
        reportId: report.id,
        step: 'Routing Rules Applied',
        status: 'completed',
        timestamp: new Date(),
        performedBy: 'system',
        details: `Applied rules: ${appliedRules.join(', ')}`
      });
    }

    return {
      reportId: report.id,
      assignedDepartment,
      assignedOfficers,
      estimatedResponseTime,
      priority,
      reasoning,
      appliedRules,
      notifications,
      workflowSteps
    };
  }

  private async createNotifications(decision: RoutingDecision): Promise<void> {
    for (const notification of decision.notifications) {
      try {
        // Save notification to database (would be implemented in DatabaseService)
        // For now, we'll store them in AsyncStorage
        const notifications = await this.getStoredNotifications();
        notifications.push(notification);
        await AsyncStorage.setItem('@notifications', JSON.stringify(notifications));

        // In a real app, this would also trigger push notifications
        console.log(`Notification created: ${notification.title} for ${notification.recipientType} ${notification.recipientId}`);
      } catch (error) {
        console.error('Error creating notification:', error);
      }
    }
  }

  private async addWorkflowSteps(decision: RoutingDecision): Promise<void> {
    for (const step of decision.workflowSteps) {
      await this.dbService.addWorkflowStep(step);
    }
  }

  private async updateDepartmentWorkload(departmentId: string): Promise<void> {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Get current reports assigned to this department
      const assignedReports = await this.dbService.getReportsByDepartment(departmentId);
      const todayReports = assignedReports.filter(r => 
        r.assignment.assignedAt && r.assignment.assignedAt >= today
      );

      const workload: DepartmentWorkload = {
        departmentId,
        date: today,
        assignedReports: todayReports.length,
        pendingReports: todayReports.filter(r => 
          ['submitted', 'under_review', 'assigned', 'in_progress'].includes(r.status)
        ).length,
        resolvedReports: todayReports.filter(r => r.status === 'resolved').length,
        averageResponseTime: 0, // Would be calculated based on actual data
        workloadScore: Math.min(100, todayReports.length * 10) // Simple scoring system
      };

      await this.dbService.updateDepartmentWorkload(departmentId, workload);
    } catch (error) {
      console.error('Error updating department workload:', error);
    }
  }

  private async saveRoutingDecision(decision: RoutingDecision): Promise<void> {
    try {
      const decisions = await this.getStoredRoutingDecisions();
      decisions.push({
        ...decision,
        timestamp: new Date()
      });
      await AsyncStorage.setItem(this.STORAGE_KEYS.ROUTING_DECISIONS, JSON.stringify(decisions));
    } catch (error) {
      console.error('Error saving routing decision:', error);
    }
  }

  // Notification Management
  async getNotificationsForUser(userId: string, userType: 'citizen' | 'officer'): Promise<ReportNotification[]> {
    try {
      const notifications = await this.getStoredNotifications();
      return notifications
        .filter(n => n.recipientId === userId && n.recipientType === userType)
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    } catch (error) {
      console.error('Error getting notifications:', error);
      return [];
    }
  }

  async markNotificationAsRead(notificationId: string): Promise<void> {
    try {
      const notifications = await this.getStoredNotifications();
      const notification = notifications.find(n => n.id === notificationId);
      if (notification) {
        notification.isRead = true;
        await AsyncStorage.setItem('@notifications', JSON.stringify(notifications));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  async sendStatusUpdateNotification(reportId: string, newStatus: string, message?: string): Promise<void> {
    try {
      const report = await this.dbService.getReport(reportId);
      if (!report) return;

      const notification: ReportNotification = {
        id: `notif_${Date.now()}_status`,
        reportId,
        recipientId: report.citizenId,
        recipientType: 'citizen',
        type: 'status_update',
        title: 'Report Status Updated',
        message: message || `Your report status has been updated to: ${newStatus}`,
        isRead: false,
        timestamp: new Date(),
        priority: 'medium',
        actionRequired: false
      };

      const notifications = await this.getStoredNotifications();
      notifications.push(notification);
      await AsyncStorage.setItem('@notifications', JSON.stringify(notifications));

    } catch (error) {
      console.error('Error sending status update notification:', error);
    }
  }

  // Utility Methods
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Radius of the Earth in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const d = R * c; // Distance in kilometers
    return d;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI/180);
  }

  private async getStoredNotifications(): Promise<ReportNotification[]> {
    try {
      const data = await AsyncStorage.getItem('@notifications');
      const notifications = data ? JSON.parse(data) : [];
      return notifications.map((n: any) => ({
        ...n,
        timestamp: new Date(n.timestamp)
      }));
    } catch (error) {
      console.error('Error getting stored notifications:', error);
      return [];
    }
  }

  private async getStoredRoutingDecisions(): Promise<any[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEYS.ROUTING_DECISIONS);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting stored routing decisions:', error);
      return [];
    }
  }

  private async loadRoutingRules(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEYS.ROUTING_RULES);
      this.routingRules = data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading routing rules:', error);
      this.routingRules = [];
    }
  }

  private async loadNotificationTemplates(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEYS.NOTIFICATION_TEMPLATES);
      this.notificationTemplates = data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading notification templates:', error);
      this.notificationTemplates = [];
    }
  }

  private async initializeDefaultRoutingRules(): Promise<void> {
    const defaultRules: RoutingRule[] = [
      {
        id: 'critical_emergency',
        name: 'Critical Emergency Response',
        conditions: {
          priority: ['critical']
        },
        actions: {
          assignToDepartment: 'emergency_services',
          setResponseTime: 1, // 1 hour
          escalateToPriority: 'critical'
        },
        isActive: true,
        priority: 100
      },
      {
        id: 'road_maintenance_business_hours',
        name: 'Road Maintenance During Business Hours',
        conditions: {
          category: ['Road Maintenance'],
          timeOfDay: {
            start: '08:00',
            end: '17:00'
          },
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
        },
        actions: {
          assignToDepartment: 'public_works',
          setResponseTime: 24
        },
        isActive: true,
        priority: 50
      },
      {
        id: 'street_lighting_urgent',
        name: 'Street Lighting Urgent Response',
        conditions: {
          category: ['Street Lighting'],
          priority: ['high', 'critical']
        },
        actions: {
          assignToDepartment: 'electrical',
          setResponseTime: 4 // 4 hours
        },
        isActive: true,
        priority: 75
      }
    ];

    this.routingRules = defaultRules;
    await AsyncStorage.setItem(this.STORAGE_KEYS.ROUTING_RULES, JSON.stringify(defaultRules));
  }

  private async initializeDefaultNotificationTemplates(): Promise<void> {
    const defaultTemplates: NotificationTemplate[] = [
      {
        id: 'report_assigned',
        type: 'report_assigned',
        title: 'Report Assigned',
        message: 'Your report "{{reportTitle}}" has been assigned to {{departmentName}}. Expected response: {{responseTime}} hours.',
        variables: ['reportTitle', 'departmentName', 'responseTime']
      },
      {
        id: 'status_update',
        type: 'status_update',
        title: 'Report Status Update',
        message: 'Your report "{{reportTitle}}" status has been updated to {{newStatus}}.',
        variables: ['reportTitle', 'newStatus']
      },
      {
        id: 'escalation',
        type: 'escalation',
        title: 'Report Escalated',
        message: 'Report "{{reportTitle}}" has been escalated due to {{reason}}.',
        variables: ['reportTitle', 'reason']
      }
    ];

    this.notificationTemplates = defaultTemplates;
    await AsyncStorage.setItem(this.STORAGE_KEYS.NOTIFICATION_TEMPLATES, JSON.stringify(defaultTemplates));
  }

  // Public API for managing routing rules
  async addRoutingRule(rule: RoutingRule): Promise<void> {
    this.routingRules.push(rule);
    await AsyncStorage.setItem(this.STORAGE_KEYS.ROUTING_RULES, JSON.stringify(this.routingRules));
  }

  async updateRoutingRule(ruleId: string, updates: Partial<RoutingRule>): Promise<void> {
    const index = this.routingRules.findIndex(r => r.id === ruleId);
    if (index !== -1) {
      this.routingRules[index] = { ...this.routingRules[index], ...updates };
      await AsyncStorage.setItem(this.STORAGE_KEYS.ROUTING_RULES, JSON.stringify(this.routingRules));
    }
  }

  async getRoutingRules(): Promise<RoutingRule[]> {
    return [...this.routingRules];
  }
}

export default ReportRoutingService;
