import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  CivicReport, 
  User, 
  Department, 
  AIAnalysisResult, 
  ReportCategory,
  AIClassificationRule,
  ReportWorkflowStep,
  ReportComment,
  ReportNotification,
  DepartmentWorkload,
  ReportAnalytics
} from '../database/models';
import { StandardizedReport } from './ReportTemplateService';

export interface DatabaseQuery {
  table: string;
  where?: { [key: string]: any };
  orderBy?: { field: string; direction: 'asc' | 'desc' };
  limit?: number;
  offset?: number;
}

export interface DatabaseTransaction {
  operations: Array<{
    type: 'insert' | 'update' | 'delete';
    table: string;
    data: any;
    where?: { [key: string]: any };
  }>;
}

class DatabaseService {
  private static instance: DatabaseService;
  private isInitialized = false;
  private readonly DB_VERSION = 1;
  private readonly DB_NAME = 'CivicVoiceDB';

  // Storage keys for different data types
  private readonly STORAGE_KEYS = {
    REPORTS: '@civic_reports',
    USERS: '@users',
    DEPARTMENTS: '@departments',
    AI_ANALYSIS: '@ai_analysis',
    CATEGORIES: '@categories',
    CLASSIFICATION_RULES: '@classification_rules',
    WORKFLOW_STEPS: '@workflow_steps',
    COMMENTS: '@comments',
    NOTIFICATIONS: '@notifications',
    WORKLOAD: '@department_workload',
    ANALYTICS: '@report_analytics',
    DB_VERSION: '@db_version',
    SYNC_STATUS: '@sync_status'
  };

  static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      await this.checkAndMigrate();
      await this.initializeDefaultData();
      this.isInitialized = true;
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Database initialization failed:', error);
      throw error;
    }
  }

  private async checkAndMigrate(): Promise<void> {
    const currentVersion = await AsyncStorage.getItem(this.STORAGE_KEYS.DB_VERSION);
    const version = currentVersion ? parseInt(currentVersion) : 0;

    if (version < this.DB_VERSION) {
      await this.runMigrations(version);
      await AsyncStorage.setItem(this.STORAGE_KEYS.DB_VERSION, this.DB_VERSION.toString());
    }
  }

  private async runMigrations(fromVersion: number): Promise<void> {
    console.log(`Running database migrations from version ${fromVersion} to ${this.DB_VERSION}`);
    
    // Migration logic would go here
    // For now, we'll just ensure all storage keys exist
    for (const key of Object.values(this.STORAGE_KEYS)) {
      const exists = await AsyncStorage.getItem(key);
      if (!exists && key !== this.STORAGE_KEYS.DB_VERSION) {
        await AsyncStorage.setItem(key, JSON.stringify([]));
      }
    }
  }

  private async initializeDefaultData(): Promise<void> {
    // Initialize default departments if none exist
    const departments = await this.getDepartments();
    if (departments.length === 0) {
      await this.initializeDefaultDepartments();
    }

    // Initialize default categories if none exist
    const categories = await this.getCategories();
    if (categories.length === 0) {
      await this.initializeDefaultCategories();
    }
  }

  // Report Operations
  async saveReport(report: CivicReport): Promise<string> {
    try {
      const reports = await this.getReports();
      const existingIndex = reports.findIndex(r => r.id === report.id);
      
      if (existingIndex !== -1) {
        reports[existingIndex] = { ...report, lastUpdated: new Date() };
      } else {
        reports.push(report);
      }

      await AsyncStorage.setItem(this.STORAGE_KEYS.REPORTS, JSON.stringify(reports));
      
      // Update sync status
      await this.markForSync('reports', report.id);
      
      return report.id;
    } catch (error) {
      console.error('Error saving report:', error);
      throw error;
    }
  }

  async getReport(reportId: string): Promise<CivicReport | null> {
    try {
      const reports = await this.getReports();
      return reports.find(r => r.id === reportId || r.reportId === reportId) || null;
    } catch (error) {
      console.error('Error getting report:', error);
      return null;
    }
  }

  async getReports(query?: Partial<DatabaseQuery>): Promise<CivicReport[]> {
    try {
      const reportsData = await AsyncStorage.getItem(this.STORAGE_KEYS.REPORTS);
      let reports: CivicReport[] = reportsData ? JSON.parse(reportsData) : [];

      // Convert date strings back to Date objects
      reports = reports.map(report => ({
        ...report,
        timestamp: new Date(report.timestamp),
        lastUpdated: new Date(report.lastUpdated),
        assignment: {
          ...report.assignment,
          assignedAt: report.assignment.assignedAt ? new Date(report.assignment.assignedAt) : undefined,
          estimatedResolution: report.assignment.estimatedResolution ? new Date(report.assignment.estimatedResolution) : undefined,
          actualResolution: report.assignment.actualResolution ? new Date(report.assignment.actualResolution) : undefined,
        }
      }));

      // Apply query filters
      if (query?.where) {
        reports = this.applyWhereClause(reports, query.where);
      }

      // Apply ordering
      if (query?.orderBy) {
        reports = this.applyOrderBy(reports, query.orderBy);
      }

      // Apply pagination
      if (query?.offset || query?.limit) {
        const start = query.offset || 0;
        const end = query.limit ? start + query.limit : undefined;
        reports = reports.slice(start, end);
      }

      return reports;
    } catch (error) {
      console.error('Error getting reports:', error);
      return [];
    }
  }

  async updateReportStatus(reportId: string, status: string, updates?: Partial<CivicReport>): Promise<void> {
    try {
      const report = await this.getReport(reportId);
      if (!report) {
        throw new Error(`Report ${reportId} not found`);
      }

      const updatedReport: CivicReport = {
        ...report,
        status: status as any,
        lastUpdated: new Date(),
        ...updates
      };

      await this.saveReport(updatedReport);

      // Add workflow step
      await this.addWorkflowStep({
        id: `step_${Date.now()}`,
        reportId: report.id,
        step: `Status changed to ${status}`,
        status: 'completed',
        timestamp: new Date(),
        performedBy: 'system'
      });

    } catch (error) {
      console.error('Error updating report status:', error);
      throw error;
    }
  }

  async getReportsByDepartment(departmentId: string): Promise<CivicReport[]> {
    return this.getReports({
      where: { 'assignment.departmentId': departmentId }
    });
  }

  async getReportsByStatus(status: string): Promise<CivicReport[]> {
    return this.getReports({
      where: { status }
    });
  }

  async getReportsByPriority(priority: string): Promise<CivicReport[]> {
    return this.getReports({
      where: { priority },
      orderBy: { field: 'timestamp', direction: 'desc' }
    });
  }

  // AI Analysis Operations
  async saveAIAnalysis(analysis: AIAnalysisResult): Promise<string> {
    try {
      const analyses = await this.getAIAnalyses();
      const existingIndex = analyses.findIndex(a => a.id === analysis.id);
      
      if (existingIndex !== -1) {
        analyses[existingIndex] = analysis;
      } else {
        analyses.push(analysis);
      }

      await AsyncStorage.setItem(this.STORAGE_KEYS.AI_ANALYSIS, JSON.stringify(analyses));
      return analysis.id;
    } catch (error) {
      console.error('Error saving AI analysis:', error);
      throw error;
    }
  }

  async getAIAnalysis(reportId: string): Promise<AIAnalysisResult | null> {
    try {
      const analyses = await this.getAIAnalyses();
      return analyses.find(a => a.reportId === reportId) || null;
    } catch (error) {
      console.error('Error getting AI analysis:', error);
      return null;
    }
  }

  private async getAIAnalyses(): Promise<AIAnalysisResult[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEYS.AI_ANALYSIS);
      const analyses = data ? JSON.parse(data) : [];
      
      // Convert date strings back to Date objects
      return analyses.map((analysis: any) => ({
        ...analysis,
        timestamp: new Date(analysis.timestamp)
      }));
    } catch (error) {
      console.error('Error getting AI analyses:', error);
      return [];
    }
  }

  // Department Operations
  async getDepartments(): Promise<Department[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEYS.DEPARTMENTS);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting departments:', error);
      return [];
    }
  }

  async getDepartment(departmentId: string): Promise<Department | null> {
    try {
      const departments = await this.getDepartments();
      return departments.find(d => d.id === departmentId) || null;
    } catch (error) {
      console.error('Error getting department:', error);
      return null;
    }
  }

  async updateDepartmentWorkload(departmentId: string, workload: DepartmentWorkload): Promise<void> {
    try {
      const workloads = await this.getDepartmentWorkloads();
      const existingIndex = workloads.findIndex(w => w.departmentId === departmentId);
      
      if (existingIndex !== -1) {
        workloads[existingIndex] = workload;
      } else {
        workloads.push(workload);
      }

      await AsyncStorage.setItem(this.STORAGE_KEYS.WORKLOAD, JSON.stringify(workloads));
    } catch (error) {
      console.error('Error updating department workload:', error);
      throw error;
    }
  }

  private async getDepartmentWorkloads(): Promise<DepartmentWorkload[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEYS.WORKLOAD);
      const workloads = data ? JSON.parse(data) : [];
      
      return workloads.map((workload: any) => ({
        ...workload,
        date: new Date(workload.date)
      }));
    } catch (error) {
      console.error('Error getting department workloads:', error);
      return [];
    }
  }

  // Category Operations
  async getCategories(): Promise<ReportCategory[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEYS.CATEGORIES);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting categories:', error);
      return [];
    }
  }

  async getCategory(categoryId: string): Promise<ReportCategory | null> {
    try {
      const categories = await this.getCategories();
      return categories.find(c => c.id === categoryId) || null;
    } catch (error) {
      console.error('Error getting category:', error);
      return null;
    }
  }

  // Workflow Operations
  async addWorkflowStep(step: ReportWorkflowStep): Promise<void> {
    try {
      const steps = await this.getWorkflowSteps();
      steps.push(step);
      await AsyncStorage.setItem(this.STORAGE_KEYS.WORKFLOW_STEPS, JSON.stringify(steps));
    } catch (error) {
      console.error('Error adding workflow step:', error);
      throw error;
    }
  }

  async getWorkflowSteps(reportId?: string): Promise<ReportWorkflowStep[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEYS.WORKFLOW_STEPS);
      let steps: ReportWorkflowStep[] = data ? JSON.parse(data) : [];
      
      // Convert date strings back to Date objects
      steps = steps.map(step => ({
        ...step,
        timestamp: new Date(step.timestamp)
      }));

      if (reportId) {
        steps = steps.filter(s => s.reportId === reportId);
      }

      return steps.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    } catch (error) {
      console.error('Error getting workflow steps:', error);
      return [];
    }
  }

  // Comment Operations
  async addComment(comment: ReportComment): Promise<void> {
    try {
      const comments = await this.getComments();
      comments.push(comment);
      await AsyncStorage.setItem(this.STORAGE_KEYS.COMMENTS, JSON.stringify(comments));
    } catch (error) {
      console.error('Error adding comment:', error);
      throw error;
    }
  }

  async getComments(reportId?: string): Promise<ReportComment[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEYS.COMMENTS);
      let comments: ReportComment[] = data ? JSON.parse(data) : [];
      
      // Convert date strings back to Date objects
      comments = comments.map(comment => ({
        ...comment,
        timestamp: new Date(comment.timestamp)
      }));

      if (reportId) {
        comments = comments.filter(c => c.reportId === reportId);
      }

      return comments.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    } catch (error) {
      console.error('Error getting comments:', error);
      return [];
    }
  }

  // Analytics Operations
  async generateReportAnalytics(period: 'daily' | 'weekly' | 'monthly' | 'yearly'): Promise<ReportAnalytics> {
    try {
      const reports = await this.getReports();
      const now = new Date();
      let startDate: Date;
      let endDate = now;

      // Calculate date range based on period
      switch (period) {
        case 'daily':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'weekly':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'monthly':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'yearly':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
      }

      const periodReports = reports.filter(r => 
        r.timestamp >= startDate && r.timestamp <= endDate
      );

      const analytics: ReportAnalytics = {
        id: `analytics_${Date.now()}`,
        period,
        startDate,
        endDate,
        totalReports: periodReports.length,
        resolvedReports: periodReports.filter(r => r.status === 'resolved').length,
        pendingReports: periodReports.filter(r => ['submitted', 'under_review', 'assigned', 'in_progress'].includes(r.status)).length,
        averageResolutionTime: this.calculateAverageResolutionTime(periodReports),
        categoryStats: this.calculateCategoryStats(periodReports),
        priorityStats: this.calculatePriorityStats(periodReports),
        locationStats: this.calculateLocationStats(periodReports),
        departmentStats: await this.calculateDepartmentStats(periodReports),
        aiStats: await this.calculateAIStats(periodReports)
      };

      return analytics;
    } catch (error) {
      console.error('Error generating analytics:', error);
      throw error;
    }
  }

  // Utility Methods
  private applyWhereClause(data: any[], where: { [key: string]: any }): any[] {
    return data.filter(item => {
      return Object.entries(where).every(([key, value]) => {
        const itemValue = this.getNestedValue(item, key);
        return itemValue === value;
      });
    });
  }

  private applyOrderBy(data: any[], orderBy: { field: string; direction: 'asc' | 'desc' }): any[] {
    return data.sort((a, b) => {
      const aValue = this.getNestedValue(a, orderBy.field);
      const bValue = this.getNestedValue(b, orderBy.field);
      
      if (aValue < bValue) return orderBy.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return orderBy.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  private calculateAverageResolutionTime(reports: CivicReport[]): number {
    const resolvedReports = reports.filter(r => 
      r.status === 'resolved' && r.assignment.actualResolution
    );

    if (resolvedReports.length === 0) return 0;

    const totalTime = resolvedReports.reduce((sum, report) => {
      const start = report.timestamp.getTime();
      const end = report.assignment.actualResolution!.getTime();
      return sum + (end - start);
    }, 0);

    return totalTime / resolvedReports.length / (1000 * 60 * 60); // Convert to hours
  }

  private calculateCategoryStats(reports: CivicReport[]): Array<{
    category: string;
    count: number;
    percentage: number;
    averageResolutionTime: number;
  }> {
    const categoryMap = new Map<string, CivicReport[]>();
    
    reports.forEach(report => {
      const category = report.category;
      if (!categoryMap.has(category)) {
        categoryMap.set(category, []);
      }
      categoryMap.get(category)!.push(report);
    });

    return Array.from(categoryMap.entries()).map(([category, categoryReports]) => ({
      category,
      count: categoryReports.length,
      percentage: (categoryReports.length / reports.length) * 100,
      averageResolutionTime: this.calculateAverageResolutionTime(categoryReports)
    }));
  }

  private calculatePriorityStats(reports: CivicReport[]): {
    critical: number;
    high: number;
    medium: number;
    low: number;
  } {
    return {
      critical: reports.filter(r => r.priority === 'critical').length,
      high: reports.filter(r => r.priority === 'high').length,
      medium: reports.filter(r => r.priority === 'medium').length,
      low: reports.filter(r => r.priority === 'low').length,
    };
  }

  private calculateLocationStats(reports: CivicReport[]): Array<{
    area: string;
    count: number;
    percentage: number;
    topCategories: string[];
  }> {
    const locationMap = new Map<string, CivicReport[]>();
    
    reports.forEach(report => {
      const area = report.location.address.area || 'Unknown';
      if (!locationMap.has(area)) {
        locationMap.set(area, []);
      }
      locationMap.get(area)!.push(report);
    });

    return Array.from(locationMap.entries()).map(([area, areaReports]) => {
      const categoryCount = new Map<string, number>();
      areaReports.forEach(report => {
        const count = categoryCount.get(report.category) || 0;
        categoryCount.set(report.category, count + 1);
      });

      const topCategories = Array.from(categoryCount.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([category]) => category);

      return {
        area,
        count: areaReports.length,
        percentage: (areaReports.length / reports.length) * 100,
        topCategories
      };
    });
  }

  private async calculateDepartmentStats(reports: CivicReport[]): Promise<Array<{
    departmentId: string;
    assignedReports: number;
    resolvedReports: number;
    averageResolutionTime: number;
    satisfactionScore: number;
  }>> {
    const departments = await this.getDepartments();
    
    return departments.map(dept => {
      const deptReports = reports.filter(r => r.assignment.departmentId === dept.id);
      const resolvedReports = deptReports.filter(r => r.status === 'resolved');
      
      return {
        departmentId: dept.id,
        assignedReports: deptReports.length,
        resolvedReports: resolvedReports.length,
        averageResolutionTime: this.calculateAverageResolutionTime(deptReports),
        satisfactionScore: 85 // Mock satisfaction score
      };
    });
  }

  private async calculateAIStats(reports: CivicReport[]): Promise<{
    accuracyRate: number;
    averageConfidence: number;
    correctClassifications: number;
    incorrectClassifications: number;
    manualOverrides: number;
  }> {
    const analyses = await this.getAIAnalyses();
    const reportAnalyses = analyses.filter(a => 
      reports.some(r => r.id === a.reportId)
    );

    if (reportAnalyses.length === 0) {
      return {
        accuracyRate: 0,
        averageConfidence: 0,
        correctClassifications: 0,
        incorrectClassifications: 0,
        manualOverrides: 0
      };
    }

    const totalConfidence = reportAnalyses.reduce((sum, a) => sum + a.classification.confidence, 0);
    
    return {
      accuracyRate: 85, // Mock accuracy rate
      averageConfidence: totalConfidence / reportAnalyses.length,
      correctClassifications: Math.floor(reportAnalyses.length * 0.85),
      incorrectClassifications: Math.floor(reportAnalyses.length * 0.15),
      manualOverrides: Math.floor(reportAnalyses.length * 0.1)
    };
  }

  private async markForSync(table: string, id: string): Promise<void> {
    try {
      const syncData = await AsyncStorage.getItem(this.STORAGE_KEYS.SYNC_STATUS);
      const syncStatus = syncData ? JSON.parse(syncData) : {};
      
      if (!syncStatus[table]) {
        syncStatus[table] = [];
      }
      
      if (!syncStatus[table].includes(id)) {
        syncStatus[table].push(id);
      }
      
      await AsyncStorage.setItem(this.STORAGE_KEYS.SYNC_STATUS, JSON.stringify(syncStatus));
    } catch (error) {
      console.error('Error marking for sync:', error);
    }
  }

  private async initializeDefaultDepartments(): Promise<void> {
    const defaultDepartments: Department[] = [
      {
        id: 'public_works',
        name: 'Public Works Department',
        code: 'PWD',
        description: 'Handles road maintenance, infrastructure repairs',
        contactInfo: {
          email: 'pwd@city.gov',
          phone: '+1-555-0101'
        },
        workingHours: {
          start: '08:00',
          end: '17:00',
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
        },
        responseTimeTarget: 24,
        isActive: true,
        jurisdiction: {
          areas: [],
          categories: ['Road Maintenance', 'Infrastructure']
        },
        officers: []
      },
      {
        id: 'electrical',
        name: 'Electrical Department',
        code: 'ELEC',
        description: 'Street lighting and electrical infrastructure',
        contactInfo: {
          email: 'electrical@city.gov',
          phone: '+1-555-0102'
        },
        workingHours: {
          start: '07:00',
          end: '19:00',
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
        },
        responseTimeTarget: 12,
        isActive: true,
        jurisdiction: {
          areas: [],
          categories: ['Street Lighting', 'Electrical']
        },
        officers: []
      }
    ];

    await AsyncStorage.setItem(this.STORAGE_KEYS.DEPARTMENTS, JSON.stringify(defaultDepartments));
  }

  private async initializeDefaultCategories(): Promise<void> {
    const defaultCategories: ReportCategory[] = [
      {
        id: 'road_maintenance',
        name: 'Road Maintenance',
        description: 'Road conditions and maintenance issues',
        keywords: ['pothole', 'road', 'pavement', 'crack'],
        aiClassifiers: {
          imageKeywords: ['road', 'pothole', 'asphalt'],
          textPatterns: ['road.*damage', 'pothole.*repair'],
          confidenceThreshold: 70
        },
        defaultPriority: 'medium',
        estimatedResolutionTime: 72,
        requiredFields: ['location', 'description', 'photos'],
        departmentMapping: {
          primary: 'public_works'
        }
      },
      {
        id: 'street_lighting',
        name: 'Street Lighting',
        description: 'Street light and electrical issues',
        keywords: ['light', 'lamp', 'electrical', 'dark'],
        aiClassifiers: {
          imageKeywords: ['streetlight', 'lamp', 'electrical'],
          textPatterns: ['street.*light', 'lamp.*not.*working'],
          confidenceThreshold: 75
        },
        defaultPriority: 'high',
        estimatedResolutionTime: 24,
        requiredFields: ['location', 'description'],
        departmentMapping: {
          primary: 'electrical'
        }
      }
    ];

    await AsyncStorage.setItem(this.STORAGE_KEYS.CATEGORIES, JSON.stringify(defaultCategories));
  }

  // Cleanup and maintenance
  async clearDatabase(): Promise<void> {
    try {
      const keys = Object.values(this.STORAGE_KEYS);
      await AsyncStorage.multiRemove(keys);
      this.isInitialized = false;
      console.log('Database cleared successfully');
    } catch (error) {
      console.error('Error clearing database:', error);
      throw error;
    }
  }

  async getDatabaseSize(): Promise<{ [key: string]: number }> {
    const sizes: { [key: string]: number } = {};
    
    for (const [name, key] of Object.entries(this.STORAGE_KEYS)) {
      try {
        const data = await AsyncStorage.getItem(key);
        sizes[name] = data ? data.length : 0;
      } catch (error) {
        sizes[name] = 0;
      }
    }
    
    return sizes;
  }
}

export default DatabaseService;
