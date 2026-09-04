import * as SecureStore from 'expo-secure-store';

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  location?: {
    city: string;
    state: string;
  };
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupCredentials {
  name: string;
  email: string;
  password: string;
  phone?: string;
  city?: string;
  state?: string;
}

export interface AuthResponse {
  success: boolean;
  user?: User;
  token?: string;
  error?: string;
}

class AuthService {
  private static instance: AuthService;
  private currentUser: User | null = null;
  private authToken: string | null = null;

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      // Simulate API call - replace with actual API endpoint
      await this.delay(1000);

      // Mock validation
      if (!credentials.email || !credentials.password) {
        return {
          success: false,
          error: 'Email and password are required'
        };
      }

      if (!this.isValidEmail(credentials.email)) {
        return {
          success: false,
          error: 'Please enter a valid email address'
        };
      }

      if (credentials.password.length < 6) {
        return {
          success: false,
          error: 'Password must be at least 6 characters'
        };
      }

      // Mock successful login
      const user: User = {
        id: '1',
        email: credentials.email,
        name: 'CivicVoice User',
        location: {
          city: 'Mumbai',
          state: 'Maharashtra'
        }
      };

      const token = 'mock_jwt_token_' + Date.now();

      // Store credentials securely
      await SecureStore.setItemAsync('auth_token', token);
      await SecureStore.setItemAsync('user_data', JSON.stringify(user));

      this.currentUser = user;
      this.authToken = token;

      return {
        success: true,
        user,
        token
      };
    } catch (error) {
      return {
        success: false,
        error: 'Login failed. Please try again.'
      };
    }
  }

  async signup(credentials: SignupCredentials): Promise<AuthResponse> {
    try {
      // Simulate API call
      await this.delay(1500);

      // Validation
      if (!credentials.name || !credentials.email || !credentials.password) {
        return {
          success: false,
          error: 'Name, email, and password are required'
        };
      }

      if (!this.isValidEmail(credentials.email)) {
        return {
          success: false,
          error: 'Please enter a valid email address'
        };
      }

      if (credentials.password.length < 6) {
        return {
          success: false,
          error: 'Password must be at least 6 characters'
        };
      }

      if (credentials.phone && !this.isValidPhone(credentials.phone)) {
        return {
          success: false,
          error: 'Please enter a valid phone number'
        };
      }

      // Mock successful signup
      const user: User = {
        id: Date.now().toString(),
        email: credentials.email,
        name: credentials.name,
        phone: credentials.phone,
        location: credentials.city && credentials.state ? {
          city: credentials.city,
          state: credentials.state
        } : undefined
      };

      const token = 'mock_jwt_token_' + Date.now();

      // Store credentials securely
      await SecureStore.setItemAsync('auth_token', token);
      await SecureStore.setItemAsync('user_data', JSON.stringify(user));

      this.currentUser = user;
      this.authToken = token;

      return {
        success: true,
        user,
        token
      };
    } catch (error) {
      return {
        success: false,
        error: 'Signup failed. Please try again.'
      };
    }
  }

  async logout(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync('auth_token');
      await SecureStore.deleteItemAsync('user_data');
      this.currentUser = null;
      this.authToken = null;
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  async checkAuthStatus(): Promise<User | null> {
    try {
      const token = await SecureStore.getItemAsync('auth_token');
      const userData = await SecureStore.getItemAsync('user_data');

      if (token && userData) {
        this.authToken = token;
        this.currentUser = JSON.parse(userData);
        return this.currentUser;
      }
    } catch (error) {
      console.error('Auth check error:', error);
    }
    return null;
  }

  getCurrentUser(): User | null {
    return this.currentUser;
  }

  getAuthToken(): string | null {
    return this.authToken;
  }

  isAuthenticated(): boolean {
    return this.currentUser !== null && this.authToken !== null;
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private isValidPhone(phone: string): boolean {
    const phoneRegex = /^[+]?[\d\s-()]{10,}$/;
    return phoneRegex.test(phone);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default AuthService.getInstance();
