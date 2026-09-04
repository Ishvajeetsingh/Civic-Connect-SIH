import * as Location from 'expo-location';

export interface StandardizedReport {
  // Report Header
  reportId: string;
  timestamp: Date;
  reportType: 'infrastructure' | 'utilities' | 'environment' | 'safety' | 'other';
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'submitted' | 'under_review' | 'in_progress' | 'resolved' | 'closed';

  // Location Information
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

  // Issue Details
  issue: {
    title: string;
    description: string;
    category: string;
    subcategory?: string;
    severity: 'minor' | 'moderate' | 'major' | 'severe';
    affectedArea: 'single_location' | 'street' | 'neighborhood' | 'ward' | 'citywide';
    estimatedImpact: number; // Number of people affected
  };

  // Evidence
  evidence: {
    photos: Array<{
      uri: string;
      timestamp: Date;
      description?: string;
    }>;
    videos?: Array<{
      uri: string;
      timestamp: Date;
      duration: number;
      description?: string;
    }>;
    audioNotes?: Array<{
      uri: string;
      timestamp: Date;
      duration: number;
      transcription?: string;
    }>;
  };

  // Reporter Information
  reporter: {
    userId: string;
    name?: string;
    contact?: {
      phone?: string;
      email?: string;
    };
    isAnonymous: boolean;
    reportingHistory: {
      totalReports: number;
      resolvedReports: number;
      reputation: number;
    };
  };

  // AI Analysis
  aiAnalysis: {
    confidence: number; // 0-100
    detectedIssues: string[];
    suggestedCategory: string;
    suggestedPriority: 'low' | 'medium' | 'high' | 'critical';
    similarReports: string[];
    recommendedActions: string[];
    estimatedResolutionTime: string;
    relevantDepartments: string[];
  };

  // Administrative Details
  administrative: {
    assignedDepartment?: string;
    assignedOfficer?: string;
    referenceNumber?: string;
    expectedResolutionDate?: Date;
    actualResolutionDate?: Date;
    resolutionNotes?: string;
    followUpRequired: boolean;
    publicVisibility: boolean;
  };

  // Engagement Metrics
  engagement: {
    views: number;
    upvotes: number;
    comments: number;
    shares: number;
    communitySupport: number;
  };
}

export interface ReportTemplate {
  type: string;
  category: string;
  requiredFields: string[];
  optionalFields: string[];
  validationRules: {
    [field: string]: {
      required: boolean;
      minLength?: number;
      maxLength?: number;
      pattern?: string;
    };
  };
  aiPromptTemplate: string;
  departmentMapping: string[];
}

class ReportTemplateService {
  private static instance: ReportTemplateService;
  private templates: Map<string, ReportTemplate> = new Map();

  static getInstance(): ReportTemplateService {
    if (!ReportTemplateService.instance) {
      ReportTemplateService.instance = new ReportTemplateService();
    }
    return ReportTemplateService.instance;
  }

  constructor() {
    this.initializeTemplates();
  }

  private initializeTemplates(): void {
    // Infrastructure Templates
    this.templates.set('pothole', {
      type: 'infrastructure',
      category: 'Road Maintenance',
      requiredFields: ['location', 'description', 'severity', 'photos'],
      optionalFields: ['affectedTraffic', 'weatherConditions'],
      validationRules: {
        description: { required: true, minLength: 20, maxLength: 500 },
        severity: { required: true },
      },
      aiPromptTemplate: `Analyze this pothole report image and provide a standardized assessment:

LOCATION: {{location}}
DESCRIPTION: {{description}}

Please provide analysis in this exact format:

**ISSUE CLASSIFICATION:**
- Category: Road Maintenance - Pothole
- Severity: [Minor/Moderate/Major/Severe]
- Priority: [Low/Medium/High/Critical]

**TECHNICAL ASSESSMENT:**
- Estimated size: [Length x Width x Depth in cm]
- Traffic impact: [None/Low/Medium/High]
- Safety risk: [Low/Medium/High/Critical]
- Weather vulnerability: [Yes/No]

**RECOMMENDED ACTIONS:**
1. [Immediate action if critical]
2. [Repair methodology]
3. [Timeline estimate]

**DEPARTMENT ASSIGNMENT:**
- Primary: Public Works Department
- Secondary: Traffic Management (if major road)

**ESTIMATED RESOLUTION:**
- Timeline: [1-7 days/1-2 weeks/2-4 weeks]
- Resources needed: [Equipment and materials]
- Cost estimate: [Low/Medium/High]

**SIMILAR REPORTS:**
- Check for related reports within 500m radius
- Pattern analysis for recurring issues`,
      departmentMapping: ['Public Works Department', 'Road Development Authority'],
    });

    this.templates.set('streetlight', {
      type: 'utilities',
      category: 'Street Lighting',
      requiredFields: ['location', 'description', 'issueType'],
      optionalFields: ['lightNumber', 'poleCondition'],
      validationRules: {
        description: { required: true, minLength: 15, maxLength: 300 },
        issueType: { required: true },
      },
      aiPromptTemplate: `Analyze this street lighting issue and provide standardized assessment:

LOCATION: {{location}}
ISSUE TYPE: {{issueType}}
DESCRIPTION: {{description}}

Provide analysis in this format:

**ISSUE CLASSIFICATION:**
- Category: Street Lighting - {{issueType}}
- Severity: [Minor/Moderate/Major/Severe]
- Priority: [Low/Medium/High/Critical]

**TECHNICAL ASSESSMENT:**
- Light type: [LED/CFL/Sodium/Mercury]
- Pole condition: [Good/Fair/Poor/Damaged]
- Electrical safety: [Safe/Caution/Hazardous]
- Area coverage affected: [Single light/Multiple lights/Entire street]

**SAFETY IMPACT:**
- Public safety risk: [Low/Medium/High/Critical]
- Crime vulnerability: [Increased/Normal]
- Traffic safety: [Not affected/Moderately affected/Severely affected]

**RECOMMENDED ACTIONS:**
1. [Immediate safety measures if needed]
2. [Repair/replacement procedure]
3. [Timeline and resources]

**DEPARTMENT ASSIGNMENT:**
- Primary: Electrical Department
- Secondary: Municipal Corporation

**ESTIMATED RESOLUTION:**
- Timeline: [Same day/2-3 days/1 week]
- Technician requirement: [Basic/Specialized]
- Parts needed: [Bulb/Fixture/Pole/Electrical work]`,
      departmentMapping: ['Electrical Department', 'Municipal Corporation'],
    });

    this.templates.set('garbage', {
      type: 'environment',
      category: 'Waste Management',
      requiredFields: ['location', 'description', 'wasteType'],
      optionalFields: ['volume', 'duration'],
      validationRules: {
        description: { required: true, minLength: 20, maxLength: 400 },
        wasteType: { required: true },
      },
      aiPromptTemplate: `Analyze this waste management issue and provide standardized assessment:

LOCATION: {{location}}
WASTE TYPE: {{wasteType}}
DESCRIPTION: {{description}}

Provide analysis in this format:

**ISSUE CLASSIFICATION:**
- Category: Waste Management - {{wasteType}}
- Severity: [Minor/Moderate/Major/Severe]
- Priority: [Low/Medium/High/Critical]

**WASTE ASSESSMENT:**
- Waste type: [Household/Commercial/Construction/Hazardous/Mixed]
- Estimated volume: [Small pile/Medium pile/Large pile/Overflowing]
- Duration: [Recent/Few days/Weeks/Chronic issue]
- Health risk: [Low/Medium/High/Critical]

**ENVIRONMENTAL IMPACT:**
- Odor level: [None/Mild/Strong/Severe]
- Pest attraction: [Low/Medium/High]
- Water contamination risk: [Low/Medium/High]
- Air quality impact: [None/Minor/Moderate/Severe]

**RECOMMENDED ACTIONS:**
1. [Immediate cleanup if health hazard]
2. [Collection schedule adjustment]
3. [Long-term prevention measures]

**DEPARTMENT ASSIGNMENT:**
- Primary: Waste Management Department
- Secondary: Health Department (if health risk)

**ESTIMATED RESOLUTION:**
- Cleanup timeline: [Same day/2-3 days/1 week]
- Equipment needed: [Manual/Mechanical/Specialized]
- Follow-up required: [Yes/No]`,
      departmentMapping: ['Waste Management Department', 'Health Department'],
    });

    this.templates.set('water_supply', {
      type: 'utilities',
      category: 'Water Supply',
      requiredFields: ['location', 'description', 'issueType'],
      optionalFields: ['affectedHouseholds', 'waterQuality'],
      validationRules: {
        description: { required: true, minLength: 20, maxLength: 400 },
        issueType: { required: true },
      },
      aiPromptTemplate: `Analyze this water supply issue and provide standardized assessment:

LOCATION: {{location}}
ISSUE TYPE: {{issueType}}
DESCRIPTION: {{description}}

Provide analysis in this format:

**ISSUE CLASSIFICATION:**
- Category: Water Supply - {{issueType}}
- Severity: [Minor/Moderate/Major/Severe]
- Priority: [Low/Medium/High/Critical]

**WATER SUPPLY ASSESSMENT:**
- Issue type: [No supply/Low pressure/Contamination/Leakage/Pipe burst]
- Affected area: [Single house/Multiple houses/Street/Area]
- Duration: [Hours/Days/Ongoing]
- Water quality: [Good/Poor/Contaminated/Unknown]

**IMPACT ANALYSIS:**
- Households affected: [Estimated number]
- Essential services impact: [Hospitals/Schools/Commercial]
- Health risk: [Low/Medium/High/Critical]
- Economic impact: [Low/Medium/High]

**RECOMMENDED ACTIONS:**
1. [Emergency water supply if critical]
2. [Repair methodology and timeline]
3. [Quality testing if contamination suspected]

**DEPARTMENT ASSIGNMENT:**
- Primary: Water Supply Department
- Secondary: Health Department (if contamination)

**ESTIMATED RESOLUTION:**
- Timeline: [Few hours/1-2 days/3-7 days]
- Resources: [Basic repair/Major excavation/Pipe replacement]
- Alternative supply: [Required/Not required]`,
      departmentMapping: ['Water Supply Department', 'Health Department'],
    });
  }

  generateStandardizedReport(
    imageAnalysis: string,
    location: Location.LocationObject | null,
    userDescription: string,
    photos: Array<{ uri: string; timestamp: Date }>,
    reportType?: string
  ): StandardizedReport {
    const reportId = this.generateReportId();
    const detectedType = this.detectReportType(imageAnalysis, userDescription);
    const template = this.templates.get(detectedType);

    const report: StandardizedReport = {
      reportId,
      timestamp: new Date(),
      reportType: template?.type as any || 'other',
      priority: this.determinePriority(imageAnalysis),
      status: 'submitted',

      location: {
        coordinates: {
          latitude: location?.coords.latitude || 0,
          longitude: location?.coords.longitude || 0,
          accuracy: location?.coords.accuracy || undefined,
        },
        address: {
          // These would be filled by reverse geocoding
          street: 'To be determined',
          area: 'To be determined',
          city: 'To be determined',
        },
      },

      issue: {
        title: this.generateTitle(imageAnalysis, detectedType),
        description: userDescription || imageAnalysis,
        category: template?.category || 'General Issue',
        severity: this.determineSeverity(imageAnalysis),
        affectedArea: this.determineAffectedArea(imageAnalysis),
        estimatedImpact: this.estimateImpact(imageAnalysis),
      },

      evidence: {
        photos: photos.map(photo => ({
          uri: photo.uri,
          timestamp: photo.timestamp,
          description: 'Photo evidence of reported issue',
        })),
      },

      reporter: {
        userId: 'current_user', // Would be actual user ID
        isAnonymous: false,
        reportingHistory: {
          totalReports: 1,
          resolvedReports: 0,
          reputation: 100,
        },
      },

      aiAnalysis: {
        confidence: this.calculateConfidence(imageAnalysis),
        detectedIssues: this.extractDetectedIssues(imageAnalysis),
        suggestedCategory: template?.category || 'General',
        suggestedPriority: this.determinePriority(imageAnalysis),
        similarReports: [],
        recommendedActions: this.generateRecommendedActions(imageAnalysis, detectedType),
        estimatedResolutionTime: this.estimateResolutionTime(detectedType),
        relevantDepartments: template?.departmentMapping || ['Municipal Corporation'],
      },

      administrative: {
        followUpRequired: true,
        publicVisibility: true,
      },

      engagement: {
        views: 0,
        upvotes: 0,
        comments: 0,
        shares: 0,
        communitySupport: 0,
      },
    };

    return report;
  }

  private generateReportId(): string {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `CV-${timestamp}-${random}`;
  }

  private detectReportType(analysis: string, description: string): string {
    const text = (analysis + ' ' + description).toLowerCase();
    
    if (text.includes('pothole') || text.includes('road damage') || text.includes('crack')) {
      return 'pothole';
    }
    if (text.includes('street light') || text.includes('lamp') || text.includes('lighting')) {
      return 'streetlight';
    }
    if (text.includes('garbage') || text.includes('waste') || text.includes('trash')) {
      return 'garbage';
    }
    if (text.includes('water') || text.includes('pipe') || text.includes('leak')) {
      return 'water_supply';
    }
    
    return 'pothole'; // Default template
  }

  private determinePriority(analysis: string): 'low' | 'medium' | 'high' | 'critical' {
    const text = analysis.toLowerCase();
    
    if (text.includes('critical') || text.includes('dangerous') || text.includes('emergency')) {
      return 'critical';
    }
    if (text.includes('major') || text.includes('severe') || text.includes('urgent')) {
      return 'high';
    }
    if (text.includes('moderate') || text.includes('significant')) {
      return 'medium';
    }
    
    return 'low';
  }

  private determineSeverity(analysis: string): 'minor' | 'moderate' | 'major' | 'severe' {
    const text = analysis.toLowerCase();
    
    if (text.includes('severe') || text.includes('critical') || text.includes('dangerous')) {
      return 'severe';
    }
    if (text.includes('major') || text.includes('significant damage')) {
      return 'major';
    }
    if (text.includes('moderate') || text.includes('noticeable')) {
      return 'moderate';
    }
    
    return 'minor';
  }

  private determineAffectedArea(analysis: string): 'single_location' | 'street' | 'neighborhood' | 'ward' | 'citywide' {
    const text = analysis.toLowerCase();
    
    if (text.includes('citywide') || text.includes('entire city')) {
      return 'citywide';
    }
    if (text.includes('ward') || text.includes('area') || text.includes('district')) {
      return 'ward';
    }
    if (text.includes('neighborhood') || text.includes('locality')) {
      return 'neighborhood';
    }
    if (text.includes('street') || text.includes('road')) {
      return 'street';
    }
    
    return 'single_location';
  }

  private estimateImpact(analysis: string): number {
    const text = analysis.toLowerCase();
    
    if (text.includes('thousands') || text.includes('citywide')) {
      return 10000;
    }
    if (text.includes('hundreds') || text.includes('area')) {
      return 500;
    }
    if (text.includes('street') || text.includes('road')) {
      return 100;
    }
    
    return 10; // Default for single location
  }

  private calculateConfidence(analysis: string): number {
    // Simple confidence calculation based on analysis detail
    const words = analysis.split(' ').length;
    const detailScore = Math.min(words / 50, 1); // More words = higher confidence
    return Math.floor(detailScore * 100);
  }

  private extractDetectedIssues(analysis: string): string[] {
    const issues: string[] = [];
    const text = analysis.toLowerCase();
    
    if (text.includes('pothole')) issues.push('Road surface damage');
    if (text.includes('crack')) issues.push('Pavement cracking');
    if (text.includes('water')) issues.push('Water-related issue');
    if (text.includes('light')) issues.push('Lighting problem');
    if (text.includes('garbage') || text.includes('waste')) issues.push('Waste accumulation');
    
    return issues.length > 0 ? issues : ['General civic issue'];
  }

  private generateRecommendedActions(analysis: string, type: string): string[] {
    const template = this.templates.get(type);
    const actions: string[] = [];
    
    switch (type) {
      case 'pothole':
        actions.push('Assess road surface damage extent');
        actions.push('Coordinate with traffic management if needed');
        actions.push('Schedule asphalt repair work');
        break;
      case 'streetlight':
        actions.push('Check electrical connections');
        actions.push('Replace bulb or fixture as needed');
        actions.push('Ensure area safety during repair');
        break;
      case 'garbage':
        actions.push('Schedule immediate cleanup');
        actions.push('Review collection schedule for area');
        actions.push('Check for illegal dumping patterns');
        break;
      case 'water_supply':
        actions.push('Assess water supply infrastructure');
        actions.push('Test water quality if contamination suspected');
        actions.push('Coordinate repair with minimal service disruption');
        break;
      default:
        actions.push('Assess reported issue');
        actions.push('Coordinate with relevant department');
        actions.push('Schedule appropriate resolution');
    }
    
    return actions;
  }

  private estimateResolutionTime(type: string): string {
    switch (type) {
      case 'pothole':
        return '3-7 business days';
      case 'streetlight':
        return '1-2 business days';
      case 'garbage':
        return '1-3 business days';
      case 'water_supply':
        return '2-5 business days';
      default:
        return '3-7 business days';
    }
  }

  private generateTitle(analysis: string, type: string): string {
    const template = this.templates.get(type);
    const category = template?.category || 'Civic Issue';
    
    // Extract key details for title
    const text = analysis.toLowerCase();
    let severity = 'reported';
    
    if (text.includes('severe') || text.includes('major')) {
      severity = 'severe';
    } else if (text.includes('moderate')) {
      severity = 'moderate';
    }
    
    return `${severity.charAt(0).toUpperCase() + severity.slice(1)} ${category} Issue`;
  }

  getTemplate(type: string): ReportTemplate | undefined {
    return this.templates.get(type);
  }

  validateReport(report: Partial<StandardizedReport>, templateType: string): { isValid: boolean; errors: string[] } {
    const template = this.templates.get(templateType);
    if (!template) {
      return { isValid: false, errors: ['Unknown report template'] };
    }

    const errors: string[] = [];

    // Check required fields
    for (const field of template.requiredFields) {
      if (!this.hasField(report, field)) {
        errors.push(`Required field missing: ${field}`);
      }
    }

    // Validate field rules
    Object.entries(template.validationRules).forEach(([field, rules]) => {
      const value = this.getFieldValue(report, field);
      
      if (rules.required && !value) {
        errors.push(`Required field empty: ${field}`);
      }
      
      if (value && typeof value === 'string') {
        if (rules.minLength && value.length < rules.minLength) {
          errors.push(`${field} too short (minimum ${rules.minLength} characters)`);
        }
        if (rules.maxLength && value.length > rules.maxLength) {
          errors.push(`${field} too long (maximum ${rules.maxLength} characters)`);
        }
      }
    });

    return { isValid: errors.length === 0, errors };
  }

  private hasField(report: any, field: string): boolean {
    const parts = field.split('.');
    let current = report;
    
    for (const part of parts) {
      if (!current || !current.hasOwnProperty(part)) {
        return false;
      }
      current = current[part];
    }
    
    return current !== null && current !== undefined;
  }

  private getFieldValue(report: any, field: string): any {
    const parts = field.split('.');
    let current = report;
    
    for (const part of parts) {
      if (!current || !current.hasOwnProperty(part)) {
        return null;
      }
      current = current[part];
    }
    
    return current;
  }
}

export default ReportTemplateService;
