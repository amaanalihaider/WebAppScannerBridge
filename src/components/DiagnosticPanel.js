import React, { useState, useEffect } from 'react';
import { Card } from 'primereact/card';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';

const DiagnosticPanel = ({ onClose }) => {
  const [diagnostics, setDiagnostics] = useState({});
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    runDiagnostics();
  }, []);

  const runDiagnostics = async () => {
    setIsRunning(true);
    const results = {};

    try {
      // Check if Dynamsoft is loaded
      results.dynamsoft_loaded = typeof window.Dynamsoft !== 'undefined';
      
      if (results.dynamsoft_loaded) {
        results.dwt_available = !!window.Dynamsoft.DWT;
        results.version = window.Dynamsoft.DWT ? window.Dynamsoft.DWT.ProductVersion : 'Unknown';
        
        // Check service connection
        try {
          const testPromise = new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
              reject(new Error('Service connection timeout'));
            }, 5000);

            try {
              // Try to get service info
              if (window.Dynamsoft.DWT.GetWebTwainEx) {
                clearTimeout(timeout);
                resolve('Service responsive');
              } else {
                clearTimeout(timeout);
                reject(new Error('Service methods not available'));
              }
            } catch (e) {
              clearTimeout(timeout);
              reject(e);
            }
          });

          results.service_status = await testPromise;
        } catch (serviceError) {
          results.service_status = 'Error: ' + serviceError.message;
        }

        // Check resources
        results.resources_path = window.Dynamsoft.DWT.ResourcesPath || 'Not set';
        results.product_key = window.Dynamsoft.DWT.ProductKey ? 'Set' : 'Not set';
      }

      // Check if service is installed (Windows)
      results.platform = navigator.platform;
      results.user_agent = navigator.userAgent;

    } catch (error) {
      results.error = error.message;
    }

    setDiagnostics(results);
    setIsRunning(false);
  };

  const getStatusIcon = (status) => {
    if (typeof status === 'boolean') {
      return status ? '✅' : '❌';
    }
    if (typeof status === 'string') {
      if (status.includes('Error') || status.includes('timeout')) {
        return '❌';
      }
      return '✅';
    }
    return '❓';
  };

  const getStatusColor = (status) => {
    if (typeof status === 'boolean') {
      return status ? 'text-green-600' : 'text-red-600';
    }
    if (typeof status === 'string') {
      if (status.includes('Error') || status.includes('timeout')) {
        return 'text-red-600';
      }
      return 'text-green-600';
    }
    return 'text-yellow-600';
  };

  return (
    <Card className="w-full max-w-2xl">
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold">Scanner Diagnostics</h3>
          <Button
            icon="pi pi-times"
            className="p-button-text"
            onClick={onClose}
          />
        </div>

        {isRunning ? (
          <div className="text-center py-4">
            <i className="pi pi-spin pi-spinner text-2xl"></i>
            <p className="mt-2">Running diagnostics...</p>
          </div>
        ) : (
          <div className="space-y-3">
            {Object.entries(diagnostics).map(([key, value]) => (
              <div key={key} className="flex justify-between items-center p-2 border rounded">
                <span className="font-medium capitalize">
                  {key.replace(/_/g, ' ')}:
                </span>
                <span className={`flex items-center gap-2 ${getStatusColor(value)}`}>
                  {getStatusIcon(value)}
                  {typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)}
                </span>
              </div>
            ))}
          </div>
        )}

        {!isRunning && diagnostics.service_status && diagnostics.service_status.includes('Error') && (
          <Message
            severity="error"
            text="Dynamsoft Web TWAIN service is not responding. Please check if the service is installed and running."
          />
        )}

        {!isRunning && !diagnostics.dynamsoft_loaded && (
          <Message
            severity="error"
            text="Dynamsoft Web TWAIN library is not loaded. Please check if the Resources folder is properly copied."
          />
        )}

        <div className="flex gap-2 justify-center">
          <Button
            label="Refresh Diagnostics"
            icon="pi pi-refresh"
            onClick={runDiagnostics}
            disabled={isRunning}
          />
          <Button
            label="Download Service"
            icon="pi pi-download"
            severity="info"
            onClick={() => window.open('https://www.dynamsoft.com/web-twain/downloads', '_blank')}
          />
        </div>

        <div className="text-sm text-gray-600 space-y-2">
          <p><strong>Common Solutions:</strong></p>
          <ul className="list-disc list-inside space-y-1">
            <li>Close all browser windows and reopen</li>
            <li>Restart the Dynamsoft Web TWAIN service</li>
            <li>Reinstall Dynamsoft Web TWAIN from the download link above</li>
            <li>Check if antivirus is blocking the service</li>
            <li>Run browser as administrator (Windows)</li>
          </ul>
        </div>
      </div>
    </Card>
  );
};

export default DiagnosticPanel;