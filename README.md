# Standalone Document Scanner Component

A minimal, standalone document scanning component built with React, PrimeReact, and Tailwind CSS.

## Features

- **Simplified Interface**: Only essential scanning controls
- **Two Scan Modes**: Gray and Color
- **Two Output Formats**: PNG and JPEG
- **Fixed Resolution**: 200 DPI (optimal for documents)
- **Live Preview**: See scanned documents immediately
- **File Object Return**: Returns a proper File object for integration
- **Local Save**: Option to save scanned documents locally

## Installation

1. Install dependencies:
```bash
npm install
```

2. Copy Dynamsoft Web TWAIN resources:
```bash
npm run copy-dwt
```

3. **Important**: Get a license key from [Dynamsoft](https://www.dynamsoft.com/customer/license/trialLicense) and update it in `src/services/ScannerService.js`:
```javascript
Dynamsoft.DWT.ProductKey = 'YOUR_LICENSE_KEY_HERE';
```

## Usage

### Basic Integration

```jsx
import DocumentScanner from './components/DocumentScanner';

function App() {
  const handleScanComplete = (fileObject) => {
    console.log('Scanned file:', fileObject);
    // Use the file object in your application
    // fileObject is a standard File object with:
    // - name: 'scanned_document.png' or 'scanned_document.jpeg'
    // - type: 'image/png' or 'image/jpeg'
    // - size: file size in bytes
  };

  return (
    <DocumentScanner onScanComplete={handleScanComplete} />
  );
}
```

### Component Props

| Prop | Type | Description |
|------|------|-------------|
| `onScanComplete` | `(file: File) => void` | Callback function called when scanning is complete |

### File Object Structure

The component returns a standard JavaScript File object:

```javascript
{
  name: "scanned_document.png", // or .jpeg
  type: "image/png", // or image/jpeg
  size: 1234567, // file size in bytes
  lastModified: 1640995200000,
  // ... other File properties
}
```

## Development

Start the development server:
```bash
npm start
```

Build for production:
```bash
npm run build
```

## Requirements

- Modern web browser with TWAIN support
- Scanner device with TWAIN drivers installed
- Dynamsoft Web TWAIN license (trial available)

## Browser Compatibility

- Chrome 57+
- Firefox 52+
- Safari 11+
- Edge 79+

## License Requirements

This component uses Dynamsoft Web TWAIN SDK which requires a license:
- **Trial License**: Free 30-day trial available
- **Production License**: Required for commercial use

Get your license at: https://www.dynamsoft.com/customer/license/trialLicense

## Troubleshooting

### No Scanners Detected
- Ensure scanner drivers are properly installed
- Check if scanner is connected and powered on
- Try installing Dynamsoft's sample TWAIN source for testing

### License Errors
- Verify your license key is correctly set in `ScannerService.js`
- Check if your license is still valid
- Ensure the domain matches your license registration

### Scanning Fails
- Check browser console for detailed error messages
- Verify scanner is not being used by another application
- Try different scan settings (resolution, format)