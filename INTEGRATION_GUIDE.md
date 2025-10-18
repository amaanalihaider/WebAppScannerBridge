# Integration Guide - Standalone Document Scanner

## Quick Start

### 1. Copy Required Files

To integrate this scanner component into your existing project, copy these essential files:

```
src/
├── components/
│   └── DocumentScanner.js          # Main scanner component
├── services/
│   └── ScannerService.js           # Scanner service wrapper
└── config/
    └── environment.js              # Configuration file
```

### 2. Install Dependencies

Add these dependencies to your project:

```bash
npm install dwt primereact primeicons tailwindcss
```

### 3. Configure Tailwind CSS

Add PrimeReact paths to your `tailwind.config.js`:

```javascript
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./node_modules/primereact/**/*.{js,ts,jsx,tsx}"
  ],
  // ... rest of config
}
```

### 4. Import Styles

Add to your main CSS file:

```css
@import 'primereact/resources/themes/lara-light-blue/theme.css';
@import 'primereact/resources/primereact.min.css';
@import 'primeicons/primeicons.css';
```

### 5. Copy Dynamsoft Resources

```bash
# Add to package.json scripts
"copy-dwt": "ncp node_modules/dwt/dist public/Resources"

# Run the script
npm run copy-dwt
```

### 6. Get License Key

1. Visit: https://www.dynamsoft.com/customer/license/trialLicense
2. Register for a free trial license
3. Update `src/config/environment.js` with your license key

## Basic Usage

```jsx
import React from 'react';
import DocumentScanner from './components/DocumentScanner';

function MyApp() {
  const handleScanComplete = (fileObject) => {
    // fileObject is a standard File object
    console.log('Scanned:', fileObject.name);
    
    // Upload to your server
    const formData = new FormData();
    formData.append('document', fileObject);
    
    fetch('/api/upload', {
      method: 'POST',
      body: formData
    });
  };

  return (
    <div className="p-4">
      <DocumentScanner onScanComplete={handleScanComplete} />
    </div>
  );
}
```

## Component API

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `onScanComplete` | `(file: File) => void` | Yes | Callback when scan completes |

### File Object Properties

The returned file object includes:

```javascript
{
  name: "scanned_document.png",     // File name with extension
  type: "image/png",                // MIME type
  size: 1234567,                    // File size in bytes
  lastModified: 1640995200000,      // Timestamp
  // ... standard File object methods
}
```

## Advanced Integration Examples

### 1. Form Integration

```jsx
const DocumentForm = () => {
  const [scannedFile, setScannedFile] = useState(null);
  
  const handleScanComplete = (file) => {
    setScannedFile(file);
  };
  
  const handleSubmit = async (formData) => {
    if (scannedFile) {
      formData.append('document', scannedFile);
    }
    
    await fetch('/api/submit', {
      method: 'POST',
      body: formData
    });
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <DocumentScanner onScanComplete={handleScanComplete} />
      {scannedFile && <p>Document ready: {scannedFile.name}</p>}
      <button type="submit">Submit Form</button>
    </form>
  );
};
```

### 2. Multiple Documents

```jsx
const MultiDocumentScanner = () => {
  const [documents, setDocuments] = useState([]);
  
  const handleScanComplete = (file) => {
    setDocuments(prev => [...prev, {
      id: Date.now(),
      file: file,
      name: file.name,
      size: file.size
    }]);
  };
  
  const uploadAll = async () => {
    const formData = new FormData();
    documents.forEach((doc, index) => {
      formData.append(`document_${index}`, doc.file);
    });
    
    await fetch('/api/upload-multiple', {
      method: 'POST',
      body: formData
    });
  };
  
  return (
    <div>
      <DocumentScanner onScanComplete={handleScanComplete} />
      <div className="mt-4">
        <h3>Scanned Documents ({documents.length})</h3>
        {documents.map(doc => (
          <div key={doc.id} className="p-2 border rounded mb-2">
            {doc.name} - {(doc.size / 1024).toFixed(1)} KB
          </div>
        ))}
        {documents.length > 0 && (
          <button onClick={uploadAll}>Upload All Documents</button>
        )}
      </div>
    </div>
  );
};
```

### 3. Preview and Edit

```jsx
const ScannerWithPreview = () => {
  const [scannedFile, setScannedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  
  const handleScanComplete = (file) => {
    setScannedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };
  
  const handleAccept = () => {
    // Process the accepted file
    console.log('Accepted:', scannedFile);
  };
  
  const handleRetry = () => {
    setScannedFile(null);
    setPreviewUrl(null);
  };
  
  return (
    <div>
      {!scannedFile ? (
        <DocumentScanner onScanComplete={handleScanComplete} />
      ) : (
        <div>
          <img src={previewUrl} alt="Scanned document" className="max-w-md" />
          <div className="mt-4 space-x-2">
            <button onClick={handleAccept}>Accept</button>
            <button onClick={handleRetry}>Scan Again</button>
          </div>
        </div>
      )}
    </div>
  );
};
```

## Customization

### Styling

The component uses Tailwind CSS classes. You can customize the appearance by:

1. Modifying the Tailwind classes in `DocumentScanner.js`
2. Adding custom CSS classes
3. Using PrimeReact theme customization

### Scanner Settings

Modify default settings in `ScannerService.js`:

```javascript
const scanConfig = {
  IfShowUI: false,           // Show scanner UI
  PixelType: pixelType,      // Gray (1) or Color (2)
  Resolution: 200,           // DPI (100, 150, 200, 300)
  IfFeederEnabled: false,    // Use document feeder
  IfAutoDiscardBlankpages: false, // Auto remove blank pages
  IfDuplexEnabled: false     // Two-sided scanning
};
```

## Troubleshooting

### Common Issues

1. **"Scanner not initialized"**
   - Check license key configuration
   - Ensure Resources folder is copied
   - Verify browser compatibility

2. **"No devices found"**
   - Install scanner drivers
   - Check scanner connection
   - Try Dynamsoft's sample TWAIN source

3. **License errors**
   - Verify license key is correct
   - Check license expiration
   - Ensure domain matches license

### Browser Requirements

- Chrome 57+
- Firefox 52+
- Safari 11+
- Edge 79+

### Scanner Requirements

- TWAIN-compatible scanner
- Proper driver installation
- Scanner not in use by other applications

## Support

For technical support:
- Dynamsoft Documentation: https://www.dynamsoft.com/web-twain/docs/
- License Issues: https://www.dynamsoft.com/customer/license/
- Community Forum: https://www.dynamsoft.com/forum/