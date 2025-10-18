import React, { useState, useEffect, useRef } from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { Message } from 'primereact/message';
import { ProgressSpinner } from 'primereact/progressspinner';
import { Dropdown } from 'primereact/dropdown';
import { RadioButton } from 'primereact/radiobutton';
import { ScannerService } from '../services/ScannerService';
import DiagnosticPanel from './DiagnosticPanel';

/**
 * ProfessionalDocumentScanner React Component
 * 
 * Similar styling to FingerprintScanner but for document scanning
 * Uses Dynamsoft Web TWAIN for professional scanner integration
 */
const ProfessionalDocumentScanner = ({
  onDocumentCapture,
  onClose,
  className = ''
}) => {
  const [scannerService] = useState(new ScannerService());
  const [deviceStatus, setDeviceStatus] = useState('');
  const [deviceStatusType, setDeviceStatusType] = useState('info');
  const [scannedImage, setScannedImage] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [pixelType, setPixelType] = useState('color');
  const [format, setFormat] = useState('png');
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  // Initialize Scanner SDK
  useEffect(() => {
    initializeScanner();
    return () => {
      scannerService.destroy();
    };
  }, []);

  const initializeScanner = async () => {
    try {
      // Check if Dynamsoft Web TWAIN is loaded
      if (typeof window.Dynamsoft === 'undefined') {
        setError('Scanner SDK not loaded. Please ensure Dynamsoft Web TWAIN is properly installed.');
        setIsLoading(false);
        return;
      }

      setDeviceStatus('Initializing scanner...');
      setDeviceStatusType('info');

      await scannerService.initialize('scanner-container');
      const deviceList = await scannerService.getDevices();

      setDevices(deviceList);
      if (deviceList.length > 0) {
        setSelectedDevice(deviceList[0].name);
        await scannerService.selectDevice(deviceList[0].name);
        setDeviceStatus(`Scanner ready: ${deviceList[0].label}`);
        setDeviceStatusType('success');
      } else {
        setDeviceStatus('No scanners detected. Please connect your scanner.');
        setDeviceStatusType('error');
      }
      setIsLoading(false);
    } catch (error) {
      console.error('Scanner initialization failed:', error);

      // Handle specific errors
      if (error.message.includes('Duplicate WebTwainId')) {
        setError('Scanner is already in use. Please close any other scanner windows and try again.');
      } else if (error.message.includes('busy') || error.message.includes('not completed')) {
        setError('Scanner service is busy. Please wait a moment and try again, or restart your browser if the issue persists.');
      } else {
        setError('Failed to initialize scanner: ' + error.message);
      }
      setIsLoading(false);
    }
  };

  const handleDeviceChange = async (deviceName) => {
    try {
      setSelectedDevice(deviceName);
      await scannerService.selectDevice(deviceName);
      const device = devices.find(d => d.name === deviceName);
      setDeviceStatus(`Selected: ${device?.label || deviceName}`);
      setDeviceStatusType('success');
    } catch (error) {
      setDeviceStatus('Failed to select device');
      setDeviceStatusType('error');
    }
  };

  const startScan = async () => {
    if (!selectedDevice) {
      setDeviceStatus('Please select a scanner device');
      setDeviceStatusType('error');
      return;
    }

    if (isScanning) {
      return; // Already scanning
    }

    try {
      setIsScanning(true);
      setDeviceStatus('Scanning document...');
      setDeviceStatusType('info');

      const scanOptions = {
        PixelType: pixelType === 'gray' ? 1 : 2, // 1 = Gray, 2 = Color
        Resolution: 200, // Fixed at 200 DPI for optimal quality
        IfShowUI: false,
        IfFeederEnabled: false,
        IfAutoDiscardBlankpages: false,
        IfDuplexEnabled: false
      };

      await scannerService.scan(scanOptions);

      // Get the scanned image as blob
      const imageType = format === 'png' ? 'PNG' : 'JPEG';
      const blob = await scannerService.getImageAsBlob(imageType);

      if (blob) {
        console.log('=== SCAN PROCESS ===');
        console.log('Scan completed successfully');
        console.log('Blob created:', blob);
        console.log('Blob size:', blob.size, 'bytes');
        console.log('Blob type:', blob.type);
        console.log('Image format:', imageType);
        console.log('Pixel type:', pixelType);
        console.log('=== END SCAN PROCESS ===');

        // Create preview URL
        const previewUrl = URL.createObjectURL(blob);
        setScannedImage(previewUrl);

        setDeviceStatus('Document scanned successfully');
        setDeviceStatusType('success');
      }
    } catch (error) {
      console.error('Scan failed:', error);
      setDeviceStatus('Scan failed: ' + error.message);
      setDeviceStatusType('error');
    } finally {
      setIsScanning(false);
    }
  };

  const saveDocument = () => {
    if (!scannedImage) {
      return;
    }

    // Convert blob URL back to File object
    fetch(scannedImage)
      .then(res => res.blob())
      .then(blob => {
        const file = new File([blob], `scanned_document_${Date.now()}.${format}`, {
          type: `image/${format === 'png' ? 'png' : 'jpeg'}`,
          lastModified: Date.now()
        });

        // Detailed console logging
        console.log('=== DOCUMENT SCANNER - FILE OBJECT CREATED ===');
        console.log('File Object:', file);
        console.log('File Properties:');
        console.log('  - Name:', file.name);
        console.log('  - Type:', file.type);
        console.log('  - Size:', file.size, 'bytes');
        console.log('  - Size (KB):', (file.size / 1024).toFixed(2), 'KB');
        console.log('  - Last Modified:', new Date(file.lastModified).toLocaleString());
        console.log('  - Constructor:', file.constructor.name);
        console.log('  - Is File instance:', file instanceof File);
        console.log('  - Is Blob instance:', file instanceof Blob);
        console.log('Available methods:', Object.getOwnPropertyNames(File.prototype));
        console.log('=== END FILE OBJECT INFO ===');

        // Send to parent component
        if (onDocumentCapture) {
          onDocumentCapture(file);
        }
      });
  };

  const retakeScan = () => {
    setScannedImage(null);
    setDeviceStatus('Ready to scan');
    setDeviceStatusType('info');
  };

  const handleClose = async () => {
    try {
      await scannerService.destroy();
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
    if (onClose) {
      onClose();
    }
  };

  const deviceOptions = devices.map(device => ({
    label: device.label,
    value: device.name
  }));

  return (
    <Dialog
      visible={true}
      onHide={handleClose}
      header="Professional Document Scanner"
      style={{ width: '600px' }}
      modal
      closable
    >
      {isLoading && (
        <div className="text-center p-6">
          <ProgressSpinner style={{ width: '50px', height: '50px' }} />
          <p className="mt-3">Initializing document scanner...</p>
        </div>
      )}

      {error && !showDiagnostics && (
        <Card className="text-center">
          <Message severity="error" text={error} />
          <div className="mt-3 flex gap-2 justify-center flex-wrap">
            <Button label="Retry" onClick={initializeScanner} />
            <Button
              label="Diagnostics"
              icon="pi pi-cog"
              severity="info"
              onClick={() => setShowDiagnostics(true)}
            />
            {(error.includes('busy') || error.includes('not completed')) && (
              <Button
                label="Force Restart"
                severity="warning"
                onClick={() => {
                  window.location.reload();
                }}
              />
            )}
            <Button label="Close" severity="secondary" onClick={handleClose} />
          </div>
        </Card>
      )}

      {showDiagnostics && (
        <DiagnosticPanel onClose={() => setShowDiagnostics(false)} />
      )}

      {!isLoading && !error && (
        <>
          {!scannedImage ? (
            // Scanner View
            <div className="space-y-4">
              {/* Device Status Message */}
              {deviceStatus && (
                <Message
                  severity={deviceStatusType === 'success' ? 'success' : deviceStatusType === 'error' ? 'error' : 'info'}
                  text={deviceStatus}
                />
              )}

              {/* Scanner Controls */}
              <Card>
                <div className="space-y-4">
                  {/* Device Selection */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Scanner Device:</label>
                    <Dropdown
                      value={selectedDevice}
                      options={deviceOptions}
                      onChange={(e) => handleDeviceChange(e.value)}
                      placeholder="Select a scanner"
                      className="w-full"
                      disabled={devices.length === 0}
                    />
                  </div>

                  {/* Scan Mode */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Scan Mode:</label>
                    <div className="flex gap-4">
                      <div className="flex items-center">
                        <RadioButton
                          inputId="gray"
                          name="pixelType"
                          value="gray"
                          onChange={(e) => setPixelType(e.value)}
                          checked={pixelType === 'gray'}
                        />
                        <label htmlFor="gray" className="ml-2">Grayscale</label>
                      </div>
                      <div className="flex items-center">
                        <RadioButton
                          inputId="color"
                          name="pixelType"
                          value="color"
                          onChange={(e) => setPixelType(e.value)}
                          checked={pixelType === 'color'}
                        />
                        <label htmlFor="color" className="ml-2">Color</label>
                      </div>
                    </div>
                  </div>

                  {/* Output Format */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Output Format:</label>
                    <div className="flex gap-4">
                      <div className="flex items-center">
                        <RadioButton
                          inputId="png"
                          name="format"
                          value="png"
                          onChange={(e) => setFormat(e.value)}
                          checked={format === 'png'}
                        />
                        <label htmlFor="png" className="ml-2">PNG (Lossless)</label>
                      </div>
                      <div className="flex items-center">
                        <RadioButton
                          inputId="jpeg"
                          name="format"
                          value="jpeg"
                          onChange={(e) => setFormat(e.value)}
                          checked={format === 'jpeg'}
                        />
                        <label htmlFor="jpeg" className="ml-2">JPEG (Smaller)</label>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Scan Area */}
              <Card>
                <div className="flex flex-col items-center justify-center p-8">
                  <i className="pi pi-file text-6xl text-blue-500 mb-3"></i>
                  <div className="text-lg font-semibold text-blue-600 mb-2">Place document on scanner</div>
                  <div className="text-sm text-gray-600">Resolution: 200 DPI</div>
                </div>
              </Card>

              {/* Action Buttons */}
              <div className="flex gap-2 justify-center">
                <Button
                  label={isScanning ? 'Scanning...' : 'Scan Document'}
                  icon="pi pi-camera"
                  onClick={startScan}
                  disabled={isScanning || !selectedDevice}
                  loading={isScanning}
                  severity="success"
                />
                <Button
                  label="Cancel"
                  severity="secondary"
                  onClick={handleClose}
                />
              </div>
            </div>
          ) : (
            // Preview View
            <div className="text-center space-y-4">
              <Card>
                <div className="flex justify-center">
                  <img
                    src={scannedImage}
                    alt="Scanned Document"
                    style={{
                      maxWidth: '400px',
                      maxHeight: '300px',
                      borderRadius: '8px',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    }}
                  />
                </div>
              </Card>

              <div className="flex gap-2 justify-center">
                <Button
                  label="Save Document"
                  icon="pi pi-check"
                  severity="success"
                  onClick={saveDocument}
                />
                <Button
                  label="Rescan"
                  icon="pi pi-refresh"
                  severity="warning"
                  onClick={retakeScan}
                />
                <Button
                  label="Cancel"
                  severity="secondary"
                  onClick={handleClose}
                />
              </div>
            </div>
          )}
        </>
      )}


    </Dialog>
  );
};

export default ProfessionalDocumentScanner;