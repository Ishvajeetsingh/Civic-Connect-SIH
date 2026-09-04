// Database Models for CivicVoice App
export interface User {
  id: string;
  username: string;
  email?: string;
  phone?: string;
  isAnonymous: boolean;
  reputation: number;
  totalReports: number;
  resolvedReports: number;
  joinedDate: Date;
  lastActive: Date;
  location?: {
    latitude: number;
    longitude: number;
    area?: string;
    city?: string;
  };
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  contactInfo: {
    email?: string;
    phone?: string;
    address?: string;
  };
  workingHours: {
    start: string;
    end: string;
    days: string[];
  };
  responseTimeTarget: number; // in hours
  isActive: boolean;
  jurisdiction: {
    areas: string[];
    categories: string[];
  };
  officers: Officer[];
}

export interface Officer {
  id: string;
  name: string;
  designation: string;
  departmentId: string;
  contactInfo: {
    email?: string;
    phone?: string;
  };
  isActive: boolean;
  workload: number; // current number of assigned reports
  maxWorkload: number;
  specializations: string[];
}

export interface ReportCategory {
  id: string;
  name: string;
  parentId?: string; // for subcategories
  description: string;
  keywords: string[];
  aiClassifiers: {
    imageKeywords: string[];
    textPatterns: string[];
    confidenceThreshold: number;
  };
  defaultPriority: 'low' | 'medium' | 'high' | 'critical';
  estimatedResolutionTime: number; // in hours
  requiredFields: string[];
  departmentMapping: {
    primary: string;
    secondary?: string[];
  };
}

export interface CivicReport {
  id: string;
  reportId: string; // user-facing ID
  userId: string;
  timestamp: Date;
  lastUpdated: Date;
  
  // Classification
  category: string;
  subcategory?: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  severity: 'minor' | 'moderate' | 'major' | 'severe';
  status: 'submitted' | 'under_review' | 'assigned' | 'in_progress' | 'resolved' | 'closed' | 'rejected';
  
  // Content
  title: string;
  description: string;
  location: {
    coordinates: {
      latitude: number;
      longitude: number;
      accuracy?: number;
    };
    address: {
      street?: string;
      area?: string;
      city?: string;
      pincode?: string;
      landmark?: string;
    };
    ward?: string;
    constituency?: string;
  };
  
  // Evidence
  evidence: {
    photos: ReportPhoto[];
    videos?: ReportVideo[];
    audioNotes?: ReportAudio[];
  };
  
  // AI Analysis
  aiAnalysis: AIAnalysisResult;
  
  // Assignment
  assignment: {
    departmentId?: string;
    officerId?: string;
    assignedAt?: Date;
    assignedBy?: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
    estimatedResolution?: Date;
    actualResolution?: Date;
  };
  
  // Administrative
  administrative: {
    referenceNumber?: string;
    publicVisibility: boolean;
    followUpRequired: boolean;
    tags: string[];
    relatedReports: string[];
  };
  
  // Engagement
  engagement: {
    views: number;
    upvotes: number;
    comments: number;
    shares: number;
    communitySupport: number;
  };
  
  // Workflow
  workflow: ReportWorkflowStep[];
}

export interface ReportPhoto {
  id: string;
  uri: string;
  localPath?: string;
  timestamp: Date;
  description?: string;
  metadata: {
    size: number;
    dimensions: {
      width: number;
      height: number;
    };
    format: string;
  };
  aiAnalysis?: {
    objects: string[];
    confidence: number;
    tags: string[];
  };
}

export interface ReportVideo {
  id: string;
  uri: string;
  localPath?: string;
  timestamp: Date;
  duration: number;
  description?: string;
  metadata: {
    size: number;
    format: string;
    resolution: string;
  };
}

export interface ReportAudio {
  id: string;
  uri: string;
  localPath?: string;
  timestamp: Date;
  duration: number;
  transcription?: string;
  metadata: {
    size: number;
    format: string;
    quality: string;
  };
}

export interface AIAnalysisResult {
  id: string;
  reportId: string;
  timestamp: Date;
  version: string; // AI model version
  
  // Classification Results
  classification: {
    category: string;
    subcategory?: string;
    confidence: number;
    alternativeCategories: Array<{
      category: string;
      confidence: number;
    }>;
  };
  
  // Priority Assessment
  priorityAssessment: {
    suggested: 'low' | 'medium' | 'high' | 'critical';
    confidence: number;
    factors: string[];
    reasoning: string;
  };
  
  // Severity Analysis
  severityAnalysis: {
    level: 'minor' | 'moderate' | 'major' | 'severe';
    confidence: number;
    impactAssessment: {
      publicSafety: number; // 0-100
      trafficImpact: number;
      environmentalImpact: number;
      economicImpact: number;
      estimatedAffectedPeople: number;
    };
  };
  
  // Content Analysis
  contentAnalysis: {
    detectedIssues: string[];
    keywords: string[];
    sentiment: 'positive' | 'neutral' | 'negative' | 'urgent';
    language: string;
    readabilityScore: number;
  };
  
  // Image Analysis (if applicable)
  imageAnalysis?: {
    objects: string[];
    scenes: string[];
    conditions: string[];
    qualityScore: number;
    relevanceScore: number;
  };
  
  // Department Recommendation
  departmentRecommendation: {
    primary: {
      departmentId: string;
      confidence: number;
      reasoning: string;
    };
    secondary: Array<{
      departmentId: string;
      confidence: number;
      reasoning: string;
    }>;
  };
  
  // Action Recommendations
  actionRecommendations: {
    immediate: string[];
    shortTerm: string[];
    longTerm: string[];
    estimatedCost: 'low' | 'medium' | 'high';
    estimatedTimeframe: string;
    requiredResources: string[];
  };
  
  // Similar Reports
  similarReports: Array<{
    reportId: string;
    similarity: number;
    commonFactors: string[];
  }>;
  
  // Quality Metrics
  qualityMetrics: {
    completeness: number; // 0-100
    clarity: number;
    evidenceQuality: number;
    locationAccuracy: number;
    overallScore: number;
  };
}

export interface ReportWorkflowStep {
  id: string;
  reportId: string;
  step: string;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped' | 'failed';
  timestamp: Date;
  performedBy?: string;
  notes?: string;
  duration?: number; // in minutes
  attachments?: string[];
}

export interface ReportComment {
  id: string;
  reportId: string;
  userId: string;
  content: string;
  timestamp: Date;
  isOfficial: boolean;
  isPublic: boolean;
  attachments?: string[];
  reactions: {
    [emoji: string]: number;
  };
}

export interface ReportNotification {
  id: string;
  reportId: string;
  userId: string;
  type: 'status_update' | 'assignment' | 'comment' | 'resolution' | 'escalation';
  title: string;
  message: string;
  timestamp: Date;
  isRead: boolean;
  actionRequired: boolean;
  metadata?: {
    [key: string]: any;
  };
}

export interface AIClassificationRule {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  priority: number; // higher number = higher priority
  
  // Conditions
  conditions: {
    keywords: string[];
    imageFeatures?: string[];
    locationBased?: {
      areas: string[];
      radius?: number; // in meters
    };
    timeBasedRules?: {
      urgentHours: string[];
      normalHours: string[];
    };
  };
  
  // Actions
  actions: {
    assignCategory?: string;
    setPriority?: 'low' | 'medium' | 'high' | 'critical';
    assignDepartment?: string;
    addTags?: string[];
    setEstimatedResolution?: number; // in hours
    requireApproval?: boolean;
  };
  
  // Metadata
  createdBy: string;
  createdAt: Date;
  lastModified: Date;
  successRate: number; // 0-100
  usageCount: number;
}

export interface DepartmentWorkload {
  departmentId: string;
  date: Date;
  metrics: {
    totalReports: number;
    pendingReports: number;
    inProgressReports: number;
    resolvedReports: number;
    averageResolutionTime: number; // in hours
    workloadPercentage: number; // 0-100
  };
  officers: Array<{
    officerId: string;
    assignedReports: number;
    completedReports: number;
    averageResolutionTime: number;
    workloadPercentage: number;
  }>;
}

export interface ReportAnalytics {
  id: string;
  period: 'daily' | 'weekly' | 'monthly' | 'yearly';
  startDate: Date;
  endDate: Date;
  
  // Overall Statistics
  totalReports: number;
  resolvedReports: number;
  pendingReports: number;
  averageResolutionTime: number;
  
  // Category Breakdown
  categoryStats: Array<{
    category: string;
    count: number;
    percentage: number;
    averageResolutionTime: number;
  }>;
  
  // Priority Distribution
  priorityStats: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  
  // Geographic Distribution
  locationStats: Array<{
    area: string;
    count: number;
    percentage: number;
    topCategories: string[];
  }>;
  
  // Department Performance
  departmentStats: Array<{
    departmentId: string;
    assignedReports: number;
    resolvedReports: number;
    averageResolutionTime: number;
    satisfactionScore: number;
  }>;
  
  // AI Performance
  aiStats: {
    accuracyRate: number;
    averageConfidence: number;
    correctClassifications: number;
    incorrectClassifications: number;
    manualOverrides: number;
  };
}

// Database Configuration
export interface DatabaseConfig {
  name: string;
  version: number;
  tables: string[];
  migrations: DatabaseMigration[];
}

export interface DatabaseMigration {
  version: number;
  description: string;
  up: string[];
  down: string[];
  timestamp: Date;
}
