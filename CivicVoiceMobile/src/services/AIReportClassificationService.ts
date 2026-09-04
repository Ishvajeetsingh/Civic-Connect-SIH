import { StandardizedReport } from './ReportTemplateService';
import { 
  AIAnalysisResult, 
  AIClassificationRule, 
  Department, 
  ReportCategory, 
  CivicReport 
} from '../database/models';
import { GeminiApiService } from './geminiApi';

export interface ClassificationResult {
  category: string;
  subcategory?: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  severity: 'minor' | 'moderate' | 'major' | 'severe';
  assignedDepartment: string;
  confidence: number;
  reasoning: string;
  aiAnalysis: AIAnalysisResult;
}

export interface DepartmentAssignment {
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
  estimatedResolutionTime: number; // in hours
  requiredResources: string[];
}

class AIReportClassificationService {
  private static instance: AIReportClassificationService;
  private geminiService: GeminiApiService | null = null;
  private classificationRules: AIClassificationRule[] = [];
  private departments: Department[] = [];
  private categories: ReportCategory[] = [];

  static getInstance(): AIReportClassificationService {
    if (!AIReportClassificationService.instance) {
      AIReportClassificationService.instance = new AIReportClassificationService();
    }
    return AIReportClassificationService.instance;
  }

  constructor() {
    this.initializeDefaultRules();
    this.initializeDefaultDepartments();
    this.initializeDefaultCategories();
  }

  setGeminiService(service: GeminiApiService): void {
    this.geminiService = service;
  }

  async classifyReport(report: StandardizedReport): Promise<ClassificationResult> {
    try {
      // Step 1: Generate comprehensive AI analysis
      const aiAnalysis = await this.generateAIAnalysis(report);
      
      // Step 2: Apply classification rules
      const ruleBasedClassification = this.applyClassificationRules(report, aiAnalysis);
      
      // Step 3: Determine department assignment
      const departmentAssignment = await this.assignDepartment(report, aiAnalysis, ruleBasedClassification);
      
      // Step 4: Calculate final priority and severity
      const finalClassification = this.calculateFinalClassification(
        aiAnalysis,
        ruleBasedClassification,
        departmentAssignment
      );

      return {
        category: finalClassification.category,
        subcategory: finalClassification.subcategory,
        priority: finalClassification.priority,
        severity: finalClassification.severity,
        assignedDepartment: departmentAssignment.primary.departmentId,
        confidence: aiAnalysis.classification.confidence,
        reasoning: this.generateClassificationReasoning(aiAnalysis, departmentAssignment),
        aiAnalysis,
      };
    } catch (error) {
      console.error('Error classifying report:', error);
      
      // Fallback classification
      return this.getFallbackClassification(report);
    }
  }

  private async generateAIAnalysis(report: StandardizedReport): Promise<AIAnalysisResult> {
    if (!this.geminiService) {
      throw new Error('Gemini service not initialized');
    }

    const analysisPrompt = `
Analyze this civic report comprehensively and provide detailed classification:

REPORT DETAILS:
Title: ${report.issue.title}
Description: ${report.issue.description}
Location: ${report.location.coordinates.latitude}, ${report.location.coordinates.longitude}
Current Category: ${report.issue.category}
Evidence: ${report.evidence.photos.length} photos attached

Provide analysis in this JSON format:
{
  "classification": {
    "category": "primary category",
    "subcategory": "specific subcategory",
    "confidence": 85,
    "alternativeCategories": [
      {"category": "alternative", "confidence": 15}
    ]
  },
  "priorityAssessment": {
    "suggested": "high",
    "confidence": 90,
    "factors": ["safety risk", "traffic impact"],
    "reasoning": "detailed explanation"
  },
  "severityAnalysis": {
    "level": "major",
    "confidence": 85,
    "impactAssessment": {
      "publicSafety": 80,
      "trafficImpact": 70,
      "environmentalImpact": 20,
      "economicImpact": 60,
      "estimatedAffectedPeople": 500
    }
  },
  "contentAnalysis": {
    "detectedIssues": ["pothole", "road damage"],
    "keywords": ["road", "damage", "safety"],
    "sentiment": "urgent",
    "language": "english",
    "readabilityScore": 85
  },
  "actionRecommendations": {
    "immediate": ["assess safety risk"],
    "shortTerm": ["repair road surface"],
    "longTerm": ["improve road maintenance"],
    "estimatedCost": "medium",
    "estimatedTimeframe": "3-5 days",
    "requiredResources": ["road crew", "asphalt"]
  },
  "qualityMetrics": {
    "completeness": 90,
    "clarity": 85,
    "evidenceQuality": 80,
    "locationAccuracy": 95,
    "overallScore": 87
  }
}`;

    const response = await this.geminiService.generateContent(analysisPrompt);
    
    try {
      const analysisData = JSON.parse(response);
      
      return {
        id: `ai_${Date.now()}`,
        reportId: report.reportId,
        timestamp: new Date(),
        version: '1.0',
        classification: analysisData.classification,
        priorityAssessment: analysisData.priorityAssessment,
        severityAnalysis: analysisData.severityAnalysis,
        contentAnalysis: analysisData.contentAnalysis,
        departmentRecommendation: {
          primary: {
            departmentId: 'to_be_determined',
            confidence: 0,
            reasoning: 'To be determined by department assignment logic'
          },
          secondary: []
        },
        actionRecommendations: analysisData.actionRecommendations,
        similarReports: [],
        qualityMetrics: analysisData.qualityMetrics,
      };
    } catch (parseError) {
      console.error('Error parsing AI response:', parseError);
      return this.getFallbackAIAnalysis(report);
    }
  }

  private applyClassificationRules(
    report: StandardizedReport, 
    aiAnalysis: AIAnalysisResult
  ): Partial<ClassificationResult> {
    const applicableRules = this.classificationRules
      .filter(rule => rule.isActive)
      .sort((a, b) => b.priority - a.priority);

    let classification: Partial<ClassificationResult> = {
      category: aiAnalysis.classification.category,
      priority: aiAnalysis.priorityAssessment.suggested,
      severity: aiAnalysis.severityAnalysis.level,
    };

    for (const rule of applicableRules) {
      if (this.ruleMatches(rule, report, aiAnalysis)) {
        // Apply rule actions
        if (rule.actions.assignCategory) {
          classification.category = rule.actions.assignCategory;
        }
        if (rule.actions.setPriority) {
          classification.priority = rule.actions.setPriority;
        }
        
        console.log(`Applied rule: ${rule.name} to report ${report.reportId}`);
        break; // Apply only the highest priority matching rule
      }
    }

    return classification;
  }

  private ruleMatches(
    rule: AIClassificationRule, 
    report: StandardizedReport, 
    aiAnalysis: AIAnalysisResult
  ): boolean {
    const { conditions } = rule;
    
    // Check keyword conditions
    if (conditions.keywords.length > 0) {
      const reportText = `${report.issue.title} ${report.issue.description}`.toLowerCase();
      const hasKeyword = conditions.keywords.some(keyword => 
        reportText.includes(keyword.toLowerCase())
      );
      if (!hasKeyword) return false;
    }

    // Check image feature conditions
    if (conditions.imageFeatures && aiAnalysis.imageAnalysis) {
      const hasImageFeature = conditions.imageFeatures.some(feature =>
        aiAnalysis.imageAnalysis!.objects.includes(feature) ||
        aiAnalysis.imageAnalysis!.scenes.includes(feature)
      );
      if (!hasImageFeature) return false;
    }

    // Check location-based conditions
    if (conditions.locationBased) {
      const reportArea = report.location.address.area?.toLowerCase();
      if (conditions.locationBased.areas.length > 0 && reportArea) {
        const inArea = conditions.locationBased.areas.some(area =>
          reportArea.includes(area.toLowerCase())
        );
        if (!inArea) return false;
      }
    }

    // Check time-based conditions
    if (conditions.timeBasedRules) {
      const currentHour = new Date().getHours();
      const isUrgentTime = conditions.timeBasedRules.urgentHours.includes(currentHour.toString());
      
      if (isUrgentTime && aiAnalysis.priorityAssessment.suggested !== 'critical') {
        // Upgrade priority during urgent hours
        return true;
      }
    }

    return true;
  }

  private async assignDepartment(
    report: StandardizedReport,
    aiAnalysis: AIAnalysisResult,
    classification: Partial<ClassificationResult>
  ): Promise<DepartmentAssignment> {
    // Find relevant departments based on category and location
    const relevantDepartments = this.departments.filter(dept => {
      // Check if department handles this category
      const handlesCategory = dept.jurisdiction.categories.includes(
        classification.category || 'general'
      );
      
      // Check if department covers this area
      const coversArea = dept.jurisdiction.areas.length === 0 || // covers all areas
        dept.jurisdiction.areas.some(area => 
          report.location.address.area?.toLowerCase().includes(area.toLowerCase())
        );
      
      return dept.isActive && handlesCategory && coversArea;
    });

    if (relevantDepartments.length === 0) {
      // Fallback to general municipal department
      const fallbackDept = this.departments.find(d => d.code === 'MUNICIPAL') || this.departments[0];
      return {
        primary: {
          departmentId: fallbackDept.id,
          confidence: 50,
          reasoning: 'No specific department found, assigned to general municipal department'
        },
        secondary: [],
        estimatedResolutionTime: 72, // 3 days default
        requiredResources: ['General municipal resources']
      };
    }

    // Score departments based on various factors
    const scoredDepartments = relevantDepartments.map(dept => {
      let score = 70; // base score
      
      // Adjust based on workload
      const avgWorkload = dept.officers.reduce((sum, officer) => sum + officer.workload, 0) / dept.officers.length;
      const workloadFactor = Math.max(0, 100 - avgWorkload) / 100;
      score += workloadFactor * 20;
      
      // Adjust based on response time target
      const responseTimeFactor = Math.max(0, 48 - dept.responseTimeTarget) / 48;
      score += responseTimeFactor * 10;
      
      // Adjust based on priority
      if (classification.priority === 'critical' || classification.priority === 'high') {
        score += 10;
      }

      return {
        department: dept,
        score: Math.min(100, score),
        reasoning: this.generateDepartmentReasoning(dept, score, workloadFactor)
      };
    }).sort((a, b) => b.score - a.score);

    const primary = scoredDepartments[0];
    const secondary = scoredDepartments.slice(1, 3);

    // Update AI analysis with department recommendation
    aiAnalysis.departmentRecommendation = {
      primary: {
        departmentId: primary.department.id,
        confidence: primary.score,
        reasoning: primary.reasoning
      },
      secondary: secondary.map(s => ({
        departmentId: s.department.id,
        confidence: s.score,
        reasoning: s.reasoning
      }))
    };

    return {
      primary: {
        departmentId: primary.department.id,
        confidence: primary.score,
        reasoning: primary.reasoning
      },
      secondary: secondary.map(s => ({
        departmentId: s.department.id,
        confidence: s.score,
        reasoning: s.reasoning
      })),
      estimatedResolutionTime: primary.department.responseTimeTarget,
      requiredResources: this.determineRequiredResources(classification.category || 'general')
    };
  }

  private calculateFinalClassification(
    aiAnalysis: AIAnalysisResult,
    ruleBasedClassification: Partial<ClassificationResult>,
    departmentAssignment: DepartmentAssignment
  ): {
    category: string;
    subcategory?: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
    severity: 'minor' | 'moderate' | 'major' | 'severe';
  } {
    // Combine AI analysis with rule-based classification
    const category = ruleBasedClassification.category || aiAnalysis.classification.category;
    const subcategory = aiAnalysis.classification.subcategory;
    
    // Priority can be upgraded by rules or department urgency
    let priority = ruleBasedClassification.priority || aiAnalysis.priorityAssessment.suggested;
    
    // Upgrade priority if department has high workload
    if (departmentAssignment.primary.confidence < 60 && priority !== 'critical') {
      priority = this.upgradePriority(priority);
    }
    
    const severity = ruleBasedClassification.severity || aiAnalysis.severityAnalysis.level;

    return { category, subcategory, priority, severity };
  }

  private upgradePriority(currentPriority: string): 'low' | 'medium' | 'high' | 'critical' {
    switch (currentPriority) {
      case 'low': return 'medium';
      case 'medium': return 'high';
      case 'high': return 'critical';
      default: return currentPriority as any;
    }
  }

  private generateClassificationReasoning(
    aiAnalysis: AIAnalysisResult,
    departmentAssignment: DepartmentAssignment
  ): string {
    const reasons = [
      `AI confidence: ${aiAnalysis.classification.confidence}%`,
      `Priority factors: ${aiAnalysis.priorityAssessment.factors.join(', ')}`,
      `Department assignment: ${departmentAssignment.primary.reasoning}`,
      `Quality score: ${aiAnalysis.qualityMetrics.overallScore}%`
    ];

    return reasons.join(' | ');
  }

  private generateDepartmentReasoning(
    department: Department,
    score: number,
    workloadFactor: number
  ): string {
    const factors = [];
    
    if (workloadFactor > 0.7) {
      factors.push('low workload');
    } else if (workloadFactor < 0.3) {
      factors.push('high workload');
    }
    
    if (department.responseTimeTarget <= 24) {
      factors.push('fast response time');
    }
    
    factors.push(`${department.officers.length} available officers`);
    
    return `Score: ${score.toFixed(0)}% (${factors.join(', ')})`;
  }

  private determineRequiredResources(category: string): string[] {
    const resourceMap: { [key: string]: string[] } = {
      'Road Maintenance': ['Road crew', 'Asphalt', 'Heavy machinery'],
      'Street Lighting': ['Electrician', 'Light fixtures', 'Safety equipment'],
      'Waste Management': ['Sanitation crew', 'Collection vehicle', 'Cleaning supplies'],
      'Water Supply': ['Plumber', 'Pipe materials', 'Water testing kit'],
      'general': ['General maintenance crew', 'Basic tools']
    };

    return resourceMap[category] || resourceMap['general'];
  }

  private getFallbackClassification(report: StandardizedReport): ClassificationResult {
    return {
      category: report.issue.category,
      priority: 'medium',
      severity: 'moderate',
      assignedDepartment: this.departments[0]?.id || 'municipal',
      confidence: 50,
      reasoning: 'Fallback classification due to AI analysis failure',
      aiAnalysis: this.getFallbackAIAnalysis(report)
    };
  }

  private getFallbackAIAnalysis(report: StandardizedReport): AIAnalysisResult {
    return {
      id: `fallback_${Date.now()}`,
      reportId: report.reportId,
      timestamp: new Date(),
      version: '1.0',
      classification: {
        category: report.issue.category,
        confidence: 50,
        alternativeCategories: []
      },
      priorityAssessment: {
        suggested: 'medium',
        confidence: 50,
        factors: ['fallback classification'],
        reasoning: 'AI analysis unavailable'
      },
      severityAnalysis: {
        level: 'moderate',
        confidence: 50,
        impactAssessment: {
          publicSafety: 50,
          trafficImpact: 50,
          environmentalImpact: 50,
          economicImpact: 50,
          estimatedAffectedPeople: 100
        }
      },
      contentAnalysis: {
        detectedIssues: ['general issue'],
        keywords: [],
        sentiment: 'neutral',
        language: 'english',
        readabilityScore: 70
      },
      departmentRecommendation: {
        primary: {
          departmentId: this.departments[0]?.id || 'municipal',
          confidence: 50,
          reasoning: 'Default assignment'
        },
        secondary: []
      },
      actionRecommendations: {
        immediate: ['Assess the issue'],
        shortTerm: ['Plan resolution'],
        longTerm: ['Implement solution'],
        estimatedCost: 'medium',
        estimatedTimeframe: '3-7 days',
        requiredResources: ['General resources']
      },
      similarReports: [],
      qualityMetrics: {
        completeness: 70,
        clarity: 70,
        evidenceQuality: 70,
        locationAccuracy: 80,
        overallScore: 72
      }
    };
  }

  private initializeDefaultRules(): void {
    this.classificationRules = [
      {
        id: 'emergency_keywords',
        name: 'Emergency Keywords Detection',
        description: 'Detects emergency situations based on keywords',
        isActive: true,
        priority: 100,
        conditions: {
          keywords: ['emergency', 'urgent', 'dangerous', 'accident', 'fire', 'flood', 'gas leak'],
        },
        actions: {
          setPriority: 'critical',
          requireApproval: false
        },
        createdBy: 'system',
        createdAt: new Date(),
        lastModified: new Date(),
        successRate: 95,
        usageCount: 0
      },
      {
        id: 'safety_hazards',
        name: 'Safety Hazards',
        description: 'Identifies safety hazards requiring immediate attention',
        isActive: true,
        priority: 90,
        conditions: {
          keywords: ['broken glass', 'exposed wire', 'deep pothole', 'fallen tree', 'blocked drain'],
        },
        actions: {
          setPriority: 'high',
          assignDepartment: 'public_works'
        },
        createdBy: 'system',
        createdAt: new Date(),
        lastModified: new Date(),
        successRate: 88,
        usageCount: 0
      },
      {
        id: 'night_time_urgency',
        name: 'Night Time Urgency',
        description: 'Upgrades priority for reports during night hours',
        isActive: true,
        priority: 80,
        conditions: {
          keywords: ['street light', 'lighting', 'dark'],
          timeBasedRules: {
            urgentHours: ['18', '19', '20', '21', '22', '23', '0', '1', '2', '3', '4', '5'],
            normalHours: ['6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17']
          }
        },
        actions: {
          setPriority: 'high',
          assignDepartment: 'electrical'
        },
        createdBy: 'system',
        createdAt: new Date(),
        lastModified: new Date(),
        successRate: 82,
        usageCount: 0
      }
    ];
  }

  private initializeDefaultDepartments(): void {
    this.departments = [
      {
        id: 'public_works',
        name: 'Public Works Department',
        code: 'PWD',
        description: 'Handles road maintenance, infrastructure repairs',
        contactInfo: {
          email: 'pwd@city.gov',
          phone: '+1-555-0101',
          address: 'City Hall, Public Works Division'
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
          categories: ['Road Maintenance', 'Infrastructure', 'Drainage']
        },
        officers: [
          {
            id: 'pwd_001',
            name: 'John Smith',
            designation: 'Senior Engineer',
            departmentId: 'public_works',
            contactInfo: { email: 'j.smith@city.gov' },
            isActive: true,
            workload: 5,
            maxWorkload: 10,
            specializations: ['Road Repair', 'Bridge Maintenance']
          }
        ]
      },
      {
        id: 'electrical',
        name: 'Electrical Department',
        code: 'ELEC',
        description: 'Manages street lighting and electrical infrastructure',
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
        officers: [
          {
            id: 'elec_001',
            name: 'Sarah Johnson',
            designation: 'Chief Electrician',
            departmentId: 'electrical',
            contactInfo: { email: 's.johnson@city.gov' },
            isActive: true,
            workload: 3,
            maxWorkload: 8,
            specializations: ['Street Lighting', 'Power Systems']
          }
        ]
      },
      {
        id: 'sanitation',
        name: 'Sanitation Department',
        code: 'SAN',
        description: 'Waste management and cleanliness',
        contactInfo: {
          email: 'sanitation@city.gov',
          phone: '+1-555-0103'
        },
        workingHours: {
          start: '06:00',
          end: '14:00',
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
        },
        responseTimeTarget: 48,
        isActive: true,
        jurisdiction: {
          areas: [],
          categories: ['Waste Management', 'Cleanliness']
        },
        officers: [
          {
            id: 'san_001',
            name: 'Mike Davis',
            designation: 'Sanitation Supervisor',
            departmentId: 'sanitation',
            contactInfo: { email: 'm.davis@city.gov' },
            isActive: true,
            workload: 7,
            maxWorkload: 12,
            specializations: ['Waste Collection', 'Street Cleaning']
          }
        ]
      }
    ];
  }

  private initializeDefaultCategories(): void {
    this.categories = [
      {
        id: 'road_maintenance',
        name: 'Road Maintenance',
        description: 'Issues related to road conditions and maintenance',
        keywords: ['pothole', 'road', 'pavement', 'asphalt', 'crack', 'damage'],
        aiClassifiers: {
          imageKeywords: ['road', 'pothole', 'crack', 'asphalt'],
          textPatterns: ['road.*damage', 'pothole.*repair', 'pavement.*issue'],
          confidenceThreshold: 70
        },
        defaultPriority: 'medium',
        estimatedResolutionTime: 72,
        requiredFields: ['location', 'description', 'photos'],
        departmentMapping: {
          primary: 'public_works',
          secondary: []
        }
      },
      {
        id: 'street_lighting',
        name: 'Street Lighting',
        description: 'Street light and electrical issues',
        keywords: ['light', 'lamp', 'electrical', 'power', 'dark', 'bulb'],
        aiClassifiers: {
          imageKeywords: ['streetlight', 'lamp', 'electrical', 'pole'],
          textPatterns: ['street.*light', 'lamp.*not.*working', 'electrical.*issue'],
          confidenceThreshold: 75
        },
        defaultPriority: 'high',
        estimatedResolutionTime: 24,
        requiredFields: ['location', 'description'],
        departmentMapping: {
          primary: 'electrical',
          secondary: []
        }
      }
    ];
  }

  // Public methods for managing rules and departments
  addClassificationRule(rule: Omit<AIClassificationRule, 'id' | 'createdAt' | 'lastModified' | 'successRate' | 'usageCount'>): void {
    const newRule: AIClassificationRule = {
      ...rule,
      id: `rule_${Date.now()}`,
      createdAt: new Date(),
      lastModified: new Date(),
      successRate: 0,
      usageCount: 0
    };
    
    this.classificationRules.push(newRule);
    this.classificationRules.sort((a, b) => b.priority - a.priority);
  }

  updateClassificationRule(ruleId: string, updates: Partial<AIClassificationRule>): void {
    const ruleIndex = this.classificationRules.findIndex(r => r.id === ruleId);
    if (ruleIndex !== -1) {
      this.classificationRules[ruleIndex] = {
        ...this.classificationRules[ruleIndex],
        ...updates,
        lastModified: new Date()
      };
    }
  }

  getClassificationRules(): AIClassificationRule[] {
    return [...this.classificationRules];
  }

  getDepartments(): Department[] {
    return [...this.departments];
  }

  getCategories(): ReportCategory[] {
    return [...this.categories];
  }
}

export default AIReportClassificationService;
