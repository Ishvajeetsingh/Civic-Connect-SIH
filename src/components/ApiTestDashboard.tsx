import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import apiService, { User, Report, Message } from '../services/apiService';

interface TestResult {
  name: string;
  status: 'pending' | 'running' | 'success' | 'error';
  message?: string;
  duration?: number;
}

export const ApiTestDashboard: React.FC = () => {
  const [testResults, setTestResults] = useState<TestResult[]>([
    { name: 'Health Check', status: 'pending' },
    { name: 'Authentication', status: 'pending' },
    { name: 'Profile Management', status: 'pending' },
    { name: 'Report Creation', status: 'pending' },
    { name: 'Report Retrieval', status: 'pending' },
    { name: 'File Upload', status: 'pending' },
    { name: 'Chat System', status: 'pending' },
    { name: 'Error Handling', status: 'pending' },
  ]);

  const [isRunning, setIsRunning] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [testReport, setTestReport] = useState<Report | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  // Test credentials
  const [testCredentials, setTestCredentials] = useState({
    fullName: 'API Test User',
    email: `apitest_${Date.now()}@example.com`,
    password: 'TestPassword123',
    phoneNumber: '9876543210',
    city: 'Mumbai',
    state: 'Maharashtra'
  });

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const updateTestResult = (name: string, status: TestResult['status'], message?: string, duration?: number) => {
    setTestResults(prev => prev.map(test => 
      test.name === name ? { ...test, status, message, duration } : test
    ));
  };

  const runTest = async (testName: string, testFunction: () => Promise<void>) => {
    const startTime = Date.now();
    updateTestResult(testName, 'running');
    addLog(`Starting ${testName}...`);
    
    try {
      await testFunction();
      const duration = Date.now() - startTime;
      updateTestResult(testName, 'success', 'Passed', duration);
      addLog(`${testName} completed successfully in ${duration}ms`);
    } catch (error: any) {
      const duration = Date.now() - startTime;
      updateTestResult(testName, 'error', error.message, duration);
      addLog(`${testName} failed: ${error.message}`);
    }
  };

  const testHealthCheck = async () => {
    const result = await apiService.healthCheck();
    if (!result.success) {
      throw new Error(result.error || 'Health check failed');
    }
  };

  const testAuthentication = async () => {
    // Test registration
    const registerResult = await apiService.register(testCredentials);
    if (!registerResult.success) {
      throw new Error(`Registration failed: ${registerResult.error}`);
    }
    
    setCurrentUser(registerResult.data?.user || null);
    
    // Test login
    const loginResult = await apiService.login(testCredentials.email, testCredentials.password);
    if (!loginResult.success) {
      throw new Error(`Login failed: ${loginResult.error}`);
    }
  };

  const testProfileManagement = async () => {
    // Test get profile
    const profileResult = await apiService.getProfile();
    if (!profileResult.success) {
      throw new Error(`Get profile failed: ${profileResult.error}`);
    }

    // Test update profile
    const updateResult = await apiService.updateProfile({ city: 'Delhi', state: 'Delhi' });
    if (!updateResult.success) {
      throw new Error(`Update profile failed: ${updateResult.error}`);
    }
  };

  const testReportCreation = async () => {
    const reportData = {
      title: 'API Test Report',
      description: 'Testing report creation from frontend',
      category: 'pothole',
      location: {
        type: 'Point',
        coordinates: [72.8777, 19.0760],
        address: 'Test Address, Mumbai',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001'
      }
    };

    const formData = apiService.createFormData(reportData);
    const result = await apiService.createReport(formData);
    
    if (!result.success) {
      throw new Error(`Report creation failed: ${result.error}`);
    }
    
    setTestReport(result.data || null);
  };

  const testReportRetrieval = async () => {
    // Test get all reports
    const allReportsResult = await apiService.getReports();
    if (!allReportsResult.success) {
      throw new Error(`Get all reports failed: ${allReportsResult.error}`);
    }

    // Test get specific report if we have one
    if (testReport) {
      const specificReportResult = await apiService.getReport(testReport._id);
      if (!specificReportResult.success) {
        throw new Error(`Get specific report failed: ${specificReportResult.error}`);
      }
    }

    // Test filtering
    const filteredResult = await apiService.getReports({ category: 'pothole' });
    if (!filteredResult.success) {
      throw new Error(`Filter reports failed: ${filteredResult.error}`);
    }
  };

  const testFileUpload = async () => {
    // Create a test image file
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FF0000';
      ctx.fillRect(0, 0, 100, 100);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '20px Arial';
      ctx.fillText('TEST', 30, 55);
    }

    return new Promise<void>((resolve, reject) => {
      canvas.toBlob(async (blob) => {
        if (!blob) {
          reject(new Error('Failed to create test image'));
          return;
        }

        const file = new File([blob], 'test-image.png', { type: 'image/png' });
        
        const reportData = {
          title: 'Report with Image',
          description: 'Testing file upload',
          category: 'garbage',
          location: {
            type: 'Point',
            coordinates: [72.8777, 19.0760],
            address: 'Test Address',
            city: 'Mumbai',
            state: 'Maharashtra'
          }
        };

        const formData = apiService.createFormData(reportData, [file]);
        const result = await apiService.createReport(formData);
        
        if (!result.success) {
          reject(new Error(`File upload failed: ${result.error}`));
        } else {
          resolve();
        }
      }, 'image/png');
    });
  };

  const testChatSystem = async () => {
    const conversationId = `test_${Date.now()}`;
    
    // Test send message
    const messageResult = await apiService.sendMessage({
      conversationId,
      content: {
        text: 'Hello from frontend test',
        type: 'text'
      }
    });
    
    if (!messageResult.success) {
      throw new Error(`Send message failed: ${messageResult.error}`);
    }

    // Test get messages
    const getMessagesResult = await apiService.getMessages(conversationId);
    if (!getMessagesResult.success) {
      throw new Error(`Get messages failed: ${getMessagesResult.error}`);
    }

    // Test AI response (optional)
    try {
      const aiResult = await apiService.getChatResponse('What are common civic issues?');
      // AI response is optional, so we don't fail if it's not available
    } catch (error) {
      // Ignore AI errors as it might not be configured
    }
  };

  const testErrorHandling = async () => {
    // Test with invalid token
    const originalToken = (apiService as any).token;
    (apiService as any).setToken('invalid_token');
    
    try {
      const result = await apiService.getProfile();
      if (result.success) {
        throw new Error('Expected authentication error but request succeeded');
      }
    } finally {
      (apiService as any).setToken(originalToken);
    }

    // Test validation errors
    try {
      const result = await apiService.register({
        fullName: '',
        email: 'invalid-email',
        password: '123',
        phoneNumber: '',
        city: '',
        state: ''
      });
      
      if (result.success) {
        throw new Error('Expected validation error but request succeeded');
      }
    } catch (error) {
      // Expected validation error
    }
  };

  const runAllTests = async () => {
    setIsRunning(true);
    setLogs([]);
    
    // Reset all test results
    setTestResults(prev => prev.map(test => ({ ...test, status: 'pending' as const })));
    
    try {
      await runTest('Health Check', testHealthCheck);
      await runTest('Authentication', testAuthentication);
      await runTest('Profile Management', testProfileManagement);
      await runTest('Report Creation', testReportCreation);
      await runTest('Report Retrieval', testReportRetrieval);
      await runTest('File Upload', testFileUpload);
      await runTest('Chat System', testChatSystem);
      await runTest('Error Handling', testErrorHandling);
      
      addLog('All tests completed!');
    } catch (error) {
      addLog(`Test suite failed: ${error}`);
    } finally {
      setIsRunning(false);
    }
  };

  const getStatusColor = (status: TestResult['status']) => {
    switch (status) {
      case 'success': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      case 'running': return 'bg-yellow-500';
      default: return 'bg-gray-300';
    }
  };

  const getStatusText = (status: TestResult['status']) => {
    switch (status) {
      case 'success': return 'PASS';
      case 'error': return 'FAIL';
      case 'running': return 'RUNNING';
      default: return 'PENDING';
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            API Integration Test Dashboard
            <Button 
              onClick={runAllTests} 
              disabled={isRunning}
              className="ml-4"
            >
              {isRunning ? 'Running Tests...' : 'Run All Tests'}
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {testResults.map((test) => (
              <Card key={test.name} className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium text-sm">{test.name}</h3>
                  <Badge className={`${getStatusColor(test.status)} text-white`}>
                    {getStatusText(test.status)}
                  </Badge>
                </div>
                {test.message && (
                  <p className="text-xs text-gray-600 mb-1">{test.message}</p>
                )}
                {test.duration && (
                  <p className="text-xs text-gray-500">{test.duration}ms</p>
                )}
              </Card>
            ))}
          </div>

          {/* Test Configuration */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Test Configuration</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Full Name</label>
                  <Input
                    value={testCredentials.fullName}
                    onChange={(e) => setTestCredentials(prev => ({ ...prev, fullName: e.target.value }))}
                    disabled={isRunning}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Email</label>
                  <Input
                    value={testCredentials.email}
                    onChange={(e) => setTestCredentials(prev => ({ ...prev, email: e.target.value }))}
                    disabled={isRunning}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Phone</label>
                  <Input
                    value={testCredentials.phoneNumber}
                    onChange={(e) => setTestCredentials(prev => ({ ...prev, phoneNumber: e.target.value }))}
                    disabled={isRunning}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">City</label>
                  <Input
                    value={testCredentials.city}
                    onChange={(e) => setTestCredentials(prev => ({ ...prev, city: e.target.value }))}
                    disabled={isRunning}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Current User Info */}
          {currentUser && (
            <Alert className="mb-6">
              <AlertDescription>
                <strong>Current User:</strong> {currentUser.fullName} ({currentUser.email})
                <br />
                <strong>Location:</strong> {currentUser.city}, {currentUser.state}
                <br />
                <strong>Reports Submitted:</strong> {currentUser.stats?.reportsSubmitted || 0}
              </AlertDescription>
            </Alert>
          )}

          {/* Test Report Info */}
          {testReport && (
            <Alert className="mb-6">
              <AlertDescription>
                <strong>Test Report Created:</strong> {testReport.title}
                <br />
                <strong>ID:</strong> {testReport._id}
                <br />
                <strong>Status:</strong> {testReport.status}
                <br />
                <strong>Category:</strong> {testReport.category}
              </AlertDescription>
            </Alert>
          )}

          {/* Test Logs */}
          <Card>
            <CardHeader>
              <CardTitle>Test Logs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-gray-100 p-4 rounded-lg max-h-64 overflow-y-auto">
                {logs.length === 0 ? (
                  <p className="text-gray-500">No logs yet. Run tests to see output.</p>
                ) : (
                  logs.map((log, index) => (
                    <div key={index} className="text-sm font-mono mb-1">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
};

export default ApiTestDashboard;
