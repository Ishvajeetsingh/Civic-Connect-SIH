import axios, { AxiosInstance, AxiosResponse } from 'axios';

// API Configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const API_TIMEOUT = 30000; // 30 seconds

// Types
export interface User {
  _id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  city: string;
  state: string;
  role: string;
  isEmailVerified: boolean;
  stats: {
    reportsSubmitted: number;
    reportsResolved: number;
    communityScore: number;
  };
}

export interface Report {
  _id: string;
  title: string;
  description: string;
  category: string;
  location: {
    type: string;
    coordinates: [number, number];
    address: string;
    city: string;
    state: string;
  };
  images: Array<{
    url: string;
    caption?: string;
  }>;
  status: string;
  priority: string;
  reportedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  _id: string;
  conversationId: string;
  sender: string;
  content: {
    text: string;
    type: string;
  };
  createdAt: string;
}

export interface Community {
  _id: string;
  name: string;
  description: string;
  type: string;
  category: string;
  location: {
    city: string;
    state: string;
  };
  memberCount: number;
  createdBy: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

class ApiService {
  private api: AxiosInstance;
  private token: string | null = null;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      timeout: API_TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      (config) => {
        if (this.token) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          this.clearToken();
          // Redirect to login or emit auth error event
          window.dispatchEvent(new CustomEvent('auth-error'));
        }
        return Promise.reject(error);
      }
    );

    // Load token from localStorage
    this.loadToken();
  }

  // Token management
  setToken(token: string): void {
    this.token = token;
    localStorage.setItem('authToken', token);
  }

  clearToken(): void {
    this.token = null;
    localStorage.removeItem('authToken');
  }

  private loadToken(): void {
    const token = localStorage.getItem('authToken');
    if (token) {
      this.token = token;
    }
  }

  // Authentication endpoints
  async register(userData: {
    fullName: string;
    email: string;
    password: string;
    phoneNumber: string;
    city: string;
    state: string;
  }): Promise<ApiResponse<{ user: User; token: string }>> {
    try {
      const response = await this.api.post('/auth/register', userData);
      if (response.data.token) {
        this.setToken(response.data.token);
      }
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Registration failed',
      };
    }
  }

  async login(email: string, password: string): Promise<ApiResponse<{ user: User; token: string }>> {
    try {
      const response = await this.api.post('/auth/login', { email, password });
      if (response.data.token) {
        this.setToken(response.data.token);
      }
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Login failed',
      };
    }
  }

  async logout(): Promise<ApiResponse<null>> {
    try {
      await this.api.post('/auth/logout');
      this.clearToken();
      return { success: true };
    } catch (error: any) {
      this.clearToken(); // Clear token even if request fails
      return { success: true };
    }
  }

  async getProfile(): Promise<ApiResponse<User>> {
    try {
      const response = await this.api.get('/auth/profile');
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get profile',
      };
    }
  }

  async updateProfile(userData: Partial<User>): Promise<ApiResponse<User>> {
    try {
      const response = await this.api.put('/auth/profile', userData);
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to update profile',
      };
    }
  }

  // Report endpoints
  async createReport(reportData: FormData): Promise<ApiResponse<Report>> {
    try {
      const response = await this.api.post('/reports', reportData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to create report',
      };
    }
  }

  async getReports(filters?: {
    category?: string;
    status?: string;
    city?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{ reports: Report[]; pagination: any }>> {
    try {
      const response = await this.api.get('/reports', { params: filters });
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get reports',
      };
    }
  }

  async getReport(id: string): Promise<ApiResponse<Report>> {
    try {
      const response = await this.api.get(`/reports/${id}`);
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get report',
      };
    }
  }

  async updateReport(id: string, updateData: Partial<Report>): Promise<ApiResponse<Report>> {
    try {
      const response = await this.api.put(`/reports/${id}`, updateData);
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to update report',
      };
    }
  }

  async deleteReport(id: string): Promise<ApiResponse<null>> {
    try {
      await this.api.delete(`/reports/${id}`);
      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to delete report',
      };
    }
  }

  // Chat endpoints
  async sendMessage(messageData: {
    conversationId: string;
    content: {
      text: string;
      type?: string;
    };
  }): Promise<ApiResponse<Message>> {
    try {
      const response = await this.api.post('/chat/message', messageData);
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to send message',
      };
    }
  }

  async getMessages(conversationId: string, page = 1, limit = 50): Promise<ApiResponse<Message[]>> {
    try {
      const response = await this.api.get(`/chat/messages/${conversationId}`, {
        params: { page, limit },
      });
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get messages',
      };
    }
  }

  async getChatResponse(message: string, context?: any): Promise<ApiResponse<{ response: string }>> {
    try {
      const response = await this.api.post('/chat/ai-response', { message, context });
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get AI response',
      };
    }
  }

  // Community endpoints
  async getCommunities(filters?: {
    type?: string;
    category?: string;
    city?: string;
  }): Promise<ApiResponse<Community[]>> {
    try {
      const response = await this.api.get('/communities', { params: filters });
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get communities',
      };
    }
  }

  async joinCommunity(communityId: string): Promise<ApiResponse<null>> {
    try {
      await this.api.post(`/communities/${communityId}/join`);
      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to join community',
      };
    }
  }

  // Health check
  async healthCheck(): Promise<ApiResponse<{ status: string; timestamp: string }>> {
    try {
      const response = await this.api.get('/health');
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: 'Backend server is not responding',
      };
    }
  }

  // File upload utility
  createFormData(data: Record<string, any>, files?: File[]): FormData {
    const formData = new FormData();
    
    Object.keys(data).forEach(key => {
      if (data[key] !== null && data[key] !== undefined) {
        if (typeof data[key] === 'object') {
          formData.append(key, JSON.stringify(data[key]));
        } else {
          formData.append(key, data[key]);
        }
      }
    });

    if (files) {
      files.forEach((file, index) => {
        formData.append('images', file);
      });
    }

    return formData;
  }
}

// Export singleton instance
export const apiService = new ApiService();
export default apiService;
