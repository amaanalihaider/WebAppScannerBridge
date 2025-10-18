import React, { useState, useEffect } from 'react';
import { ScannerService } from '../services/ScannerService';

const DocumentScanner = ({ onScanComplete }) => {
  const [scannerService] = useState(new ScannerService());
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [pixelType, setPixelType] = useState('gray');
  const [format, setFormat] = useState('png');
  const [resolution] = useState(200);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedImage, setScannedImage] = useState(null);
  const [message, setMessage] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    initializeScanner();
    return () => {
      scannerService.destroy();
    };
  }, []);

  const initializeScanner = async () => {
    try {
      // Check if Dynamsoft is loaded
      if (typeof window.Dynamsoft === 'undefined') {
        throw new Error('Dynamsoft Web TWAIN library not loaded. Please check if the Resources folder is properly copied.');
      }
      
      setMessage({ type: 'info', text: 'Initializing scanner...' });
      
      await scannerService.initialize('scanner-container');
      const deviceList = await scannerService.getDevices();
      setDevices(deviceList);
      
      if (deviceList.length > 0) {
        setSelectedDevice(deviceList[0].name);
        await scannerService.selectDevice(deviceList[0].name);
        setMessage({ type: 'success', text: `Scanner initialized successfully. Found ${deviceList.length} device(s).` });
      } else {
        setMessage({ type: 'warning', text: 'Scanner initialized but no devices found. Please check if your scanner is connected and drivers are installed.' });
      }
      
      setIsInitialized(true);
    } catch (error) {
      console.error('Scanner initialization failed:', error);
      let errorText = 'Failed to initialize scanner';
      
      if (error && error.message) {
        errorText += ': ' + error.message;
      } else if (typeof error === 'string') {
        errorText += ': ' + error;
      } else {
        errorText += ': Unknown error occurred';
      }
      
      setMessage({ type: 'error', text: errorText });
    }
  };

  const handleDeviceChange = async (deviceName) => {
    try {
      setSelectedDevice(deviceName);
      await scannerService.selectDevice(deviceName);
      setMessage({ type: 'info', text: `Selected device: ${deviceName}` });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to select device: ' + error.message });
    }
  };

  const handleScan = async () => {
    if (!selectedDevice) {
      setMessage({ type: 'warning', text: 'Please select a scanner device' });
      return;
    }

    setIsScanning(true);
    setMessage({ type: 'info', text: 'Scanning...' });

    try {
      const scanOptions = {
        PixelType: pixelType === 'gray' ? 1 : 2,
        Resolution: resolution,
        IfShowUI: false,
        IfFeederEnabled: false,
        IfAutoDiscardBlankpages: false,
        IfDuplexEnabled: false
      };

      await scannerService.scan(scanOptions);
      
      const imageType = format === 'png' ? 'PNG' : 'JPEG';
      const blob = await scannerService.getImageAsBlob(imageType);
      
      if (blob) {
        const file = new File([blob], `scanned_document.${format}`, { 
          type: `image/${format === 'png' ? 'png' : 'jpeg'}` 
        });
        
        const previewUrl = URL.createObjectURL(blob);
        setScannedImage(previewUrl);
        
        setMessage({ type: 'success', text: 'Scan completed successfully' });
        
        if (onScanComplete) {
          onScanComplete(file);
        }
      }
    } catch (error) {
      console.error('Scan failed:', error);
      setMessage({ type: 'error', text: 'Scan failed: ' + error.message });
    } finally {
      setIsScanning(false);
    }
  };

  const handleSaveLocal = () => {
    if (scannedImage) {
      const link = document.createElement('a');
      link.href = scannedImage;
      link.download = `scanned_document.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setMessage({ type: 'success', text: 'Image saved to downloads' });
    }
  };

  const MessageComponent = ({ message }) => {
    if (!message) return null;
    
    const bgColor = {
      success: 'bg-green-100 border-green-400 text-green-700',
      error: 'bg-red-100 border-red-400 text-red-700',
      warning: 'bg-yellow-100 border-yellow-400 text-yellow-700',
      info: 'bg-blue-100 border-blue-400 text-blue-700'
    };

    return (
      <div className={`border-l-4 p-4 rounded ${bgColor[message.type]}`}>
        <p className="text-sm">{message.text}</p>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Scanner Controls Card */}
      <div className="bg-white rounded-lg shadow-md p-6 h-fit">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">Scanner Controls</h3>
        <div className="space-y-4">
          
          {/* Device Selection */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Scanner Device:</label>
            <select
              value={selectedDevice}
              onChange={(e) => handleDeviceChange(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={!isInitialized || devices.length === 0}
            >
              <option value="">Select a scanner</option>
              {devices.map(device => (
                <option key={device.name} value={device.name}>
                  {device.label}
                </option>
              ))}
            </select>
          </div>

          {/* Pixel Type */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Scan Mode:</label>
            <div className="flex gap-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="pixelType"
                  value="gray"
                  checked={pixelType === 'gray'}
                  onChange={(e) => setPixelType(e.target.value)}
                  className="mr-2"
                />
                Gray
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="pixelType"
                  value="color"
                  checked={pixelType === 'color'}
                  onChange={(e) => setPixelType(e.target.value)}
                  className="mr-2"
                />
                Color
              </label>
            </div>
          </div>

          {/* Format Selection */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Output Format:</label>
            <div className="flex gap-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="format"
                  value="png"
                  checked={format === 'png'}
                  onChange={(e) => setFormat(e.target.value)}
                  className="mr-2"
                />
                PNG
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="format"
                  value="jpeg"
                  checked={format === 'jpeg'}
                  onChange={(e) => setFormat(e.target.value)}
                  className="mr-2"
                />
                JPEG
              </label>
            </div>
          </div>

          {/* Resolution Display */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Resolution:</label>
            <div className="text-gray-600">200 DPI (Default)</div>
          </div>

          {/* Scan Button */}
          <button
            onClick={handleScan}
            disabled={!isInitialized || isScanning || !selectedDevice}
            className={`w-full py-3 px-4 rounded-lg font-medium flex items-center justify-center gap-2 ${
              !isInitialized || isScanning || !selectedDevice
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-green-500 hover:bg-green-600 text-white'
            }`}
          >
            {isScanning ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                Scanning...
              </>
            ) : (
              <>
                <i className="fas fa-camera"></i>
                Scan
              </>
            )}
          </button>

          {/* Save Button */}
          {scannedImage && (
            <button
              onClick={handleSaveLocal}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2"
            >
              <i className="fas fa-download"></i>
              Save to Local
            </button>
          )}

          {/* Message Display */}
          <MessageComponent message={message} />
        </div>
      </div>
      
      {/* Preview Card */}
      <div className="bg-white rounded-lg shadow-md p-6 h-fit">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">Preview</h3>
        <div className="min-h-[400px] flex items-center justify-center bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg">
          {isScanning ? (
            <div className="text-center">
              <i className="fas fa-spinner fa-spin text-4xl text-blue-500 mb-2"></i>
              <p className="mt-2 text-gray-600">Scanning in progress...</p>
            </div>
          ) : scannedImage ? (
            <div className="max-w-full max-h-[400px] overflow-hidden">
              <img
                src={scannedImage}
                alt="Scanned document"
                className="max-w-full max-h-full object-contain"
              />
            </div>
          ) : (
            <div className="text-center text-gray-500">
              <i className="fas fa-image text-4xl mb-2"></i>
              <p>Scanned document will appear here</p>
            </div>
          )}
        </div>
        
        {/* Hidden scanner container */}
        <div id="scanner-container" className="hidden"></div>
      </div>
    </div>
  );
};

export default DocumentScanner;