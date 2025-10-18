import React, { useState } from 'react';
import { Button } from 'primereact/button';
import ProfessionalDocumentScanner from './components/ProfessionalDocumentScanner';

function App() {
  const [showScanner, setShowScanner] = useState(false);
  const [scannedFiles, setScannedFiles] = useState([]);

  const handleDocumentCapture = (fileObject) => {
    console.log('=== APP RECEIVED FILE OBJECT ===');
    console.log('Received File Object:', fileObject);
    console.log('File Details:');
    console.log('  - Name:', fileObject.name);
    console.log('  - Type:', fileObject.type);
    console.log('  - Size:', fileObject.size, 'bytes');
    console.log('  - Size (KB):', (fileObject.size / 1024).toFixed(2), 'KB');
    console.log('  - Size (MB):', (fileObject.size / 1024 / 1024).toFixed(2), 'MB');
    console.log('  - Last Modified:', new Date(fileObject.lastModified).toLocaleString());
    console.log('  - Can be used in FormData:', fileObject instanceof File);
    console.log('  - Can be uploaded:', fileObject instanceof Blob);
    
    // Test FormData integration
    const formData = new FormData();
    formData.append('scannedDocument', fileObject);
    console.log('  - Added to FormData successfully:', formData.has('scannedDocument'));
    
    // Test FileReader integration
    const reader = new FileReader();
    reader.onload = (e) => {
      console.log('  - FileReader can read file, data URL length:', e.target.result.length);
    };
    reader.readAsDataURL(fileObject);
    
    console.log('=== END APP FILE OBJECT INFO ===');
    
    // Add to scanned files list
    const fileInfo = {
      id: Date.now(),
      name: fileObject.name,
      size: fileObject.size,
      type: fileObject.type,
      timestamp: new Date().toLocaleString(),
      file: fileObject
    };
    
    setScannedFiles(prev => [...prev, fileInfo]);
    setShowScanner(false);
    
    // Show success message
    alert(`Document scanned successfully: ${fileObject.name} (${(fileObject.size / 1024).toFixed(1)} KB)`);
  };

  const handleClose = () => {
    setShowScanner(false);
  };

  const downloadFile = (fileInfo) => {
    const url = URL.createObjectURL(fileInfo.file);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileInfo.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8">Professional Document Scanner</h1>
        
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Scanned Documents</h2>
            <Button
              label="Scan Document"
              icon="pi pi-camera"
              onClick={() => setShowScanner(true)}
              severity="success"
            />
          </div>

          {scannedFiles.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <i className="pi pi-file text-4xl mb-4"></i>
              <p>No documents scanned yet. Click "Scan Document" to get started.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {scannedFiles.map((file) => (
                <div key={file.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="font-medium">{file.name}</div>
                    <div className="text-sm text-gray-500">
                      {(file.size / 1024).toFixed(1)} KB • {file.timestamp}
                    </div>
                  </div>
                  <Button
                    icon="pi pi-download"
                    onClick={() => downloadFile(file)}
                    size="small"
                    outlined
                    tooltip="Download"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Scanner Dialog */}
        {showScanner && (
          <ProfessionalDocumentScanner
            onDocumentCapture={handleDocumentCapture}
            onClose={handleClose}
          />
        )}
      </div>
    </div>
  );
}

export default App;