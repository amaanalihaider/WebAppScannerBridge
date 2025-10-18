import Dynamsoft from 'dwt';
import { environment } from '../config/environment';

export class ScannerService {
    constructor() {
        this.dwtObject = null;
        this.devices = [];
        this.selectedDevice = '';
        this.containerId = '';
    }

    async initialize(containerId) {
        this.containerId = containerId;

        try {
            // Check if Dynamsoft is loaded
            if (typeof window.Dynamsoft === 'undefined') {
                throw new Error('Dynamsoft Web TWAIN library not loaded');
            }

            console.log('=== DYNAMSOFT DIAGNOSTICS ===');
            console.log('Dynamsoft object:', window.Dynamsoft);
            console.log('DWT available:', !!window.Dynamsoft.DWT);
            console.log('Environment:', environment.Dynamsoft);

            // Set configuration
            Dynamsoft.DWT.ResourcesPath = environment.Dynamsoft.resourcesPath;
            Dynamsoft.DWT.ProductKey = environment.Dynamsoft.dwtProductKey;
            
            // Try simpler initialization without service installer location
            console.log('Attempting simple initialization...');

            // Use a very simple container ID
            const simpleContainerId = `dwt_${Math.random().toString(36).substr(2, 9)}`;
            this.containerId = simpleContainerId;

            return new Promise((resolve, reject) => {
                // Set a timeout to avoid hanging
                const timeout = setTimeout(() => {
                    reject(new Error('Initialization timeout - service may not be running'));
                }, 15000);

                try {
                    Dynamsoft.DWT.CreateDWTObjectEx(
                        { 
                            WebTwainId: simpleContainerId,
                            Width: 0,
                            Height: 0
                        },
                        (dwtInstance) => {
                            clearTimeout(timeout);
                            console.log('✅ DWT Object created successfully');
                            this.dwtObject = dwtInstance;

                            try {
                                // Skip complex configuration for now
                                console.log('Scanner ready for use');
                                resolve(dwtInstance);
                            } catch (setupError) {
                                console.error('Setup error:', setupError);
                                reject(new Error('Scanner setup failed: ' + setupError.message));
                            }
                        },
                        (error) => {
                            clearTimeout(timeout);
                            console.error('❌ DWT Object creation failed:', error);
                            
                            // Provide specific error messages
                            let errorMessage = 'Unknown error';
                            if (typeof error === 'string') {
                                errorMessage = error;
                            } else if (error && error.message) {
                                errorMessage = error.message;
                            }

                            // Check for common issues
                            if (errorMessage.includes('busy') || errorMessage.includes('not completed')) {
                                reject(new Error('Dynamsoft service is busy. This usually means:\n1. Another scanner app is running\n2. The Dynamsoft service needs to be restarted\n3. Try closing all browser windows and reopening'));
                            } else if (errorMessage.includes('license') || errorMessage.includes('key')) {
                                reject(new Error('License issue: ' + errorMessage));
                            } else if (errorMessage.includes('service') || errorMessage.includes('connection')) {
                                reject(new Error('Dynamsoft service not running. Please install or restart the Dynamsoft Web TWAIN service.'));
                            } else {
                                reject(new Error(errorMessage));
                            }
                        }
                    );
                } catch (createError) {
                    clearTimeout(timeout);
                    console.error('Exception during creation:', createError);
                    reject(new Error('Failed to create scanner: ' + createError.message));
                }
            });

        } catch (configError) {
            console.error('Configuration error:', configError);
            throw new Error('Scanner configuration failed: ' + configError.message);
        }
    }

    // Helper method to add delays
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Helper method to retry operations
    async retryOperation(operation, maxRetries = 3, delayMs = 1000) {
        let lastError;

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`Attempt ${attempt}/${maxRetries} to initialize scanner...`);
                return await operation();
            } catch (error) {
                lastError = error;
                console.log(`Attempt ${attempt} failed:`, error.message);

                if (attempt < maxRetries) {
                    if (error.message.includes('busy') || error.message.includes('not completed')) {
                        console.log(`System busy, waiting ${delayMs}ms before retry...`);
                        await this.delay(delayMs);
                        // Increase delay for next attempt
                        delayMs *= 1.5;
                    } else {
                        // For non-busy errors, don't retry
                        throw error;
                    }
                }
            }
        }

        throw lastError;
    }

    async getDevices() {
        if (!this.dwtObject) {
            throw new Error('Scanner not initialized');
        }

        console.log('Attempting to get devices...');

        return new Promise((resolve, reject) => {
            // Set a timeout for device enumeration
            const timeout = setTimeout(() => {
                console.log('Device enumeration timeout, returning mock device');
                // Return a mock device if enumeration times out
                this.devices = [{
                    deviceId: '0',
                    name: 'Default Scanner',
                    label: 'Default Scanner (Auto-detect)',
                    deviceInfo: { displayName: 'Default Scanner' }
                }];
                resolve(this.devices);
            }, 5000);

            try {
                this.dwtObject.GetDevicesAsync()
                    .then((devicesList) => {
                        clearTimeout(timeout);
                        console.log('Found devices:', devicesList);
                        
                        if (devicesList && devicesList.length > 0) {
                            this.devices = devicesList.map((device, index) => ({
                                deviceId: index.toString(),
                                name: device.displayName,
                                label: device.displayName,
                                deviceInfo: device
                            }));
                        } else {
                            // No devices found, provide a default option
                            this.devices = [{
                                deviceId: '0',
                                name: 'Default Scanner',
                                label: 'Default Scanner (No devices detected)',
                                deviceInfo: { displayName: 'Default Scanner' }
                            }];
                        }
                        resolve(this.devices);
                    })
                    .catch((error) => {
                        clearTimeout(timeout);
                        console.log('Device enumeration failed:', error);
                        
                        // Instead of failing completely, provide a default scanner option
                        console.log('Providing default scanner option due to enumeration failure');
                        this.devices = [{
                            deviceId: '0',
                            name: 'Default Scanner',
                            label: 'Default Scanner (Enumeration failed - will auto-detect)',
                            deviceInfo: { displayName: 'Default Scanner' }
                        }];
                        resolve(this.devices);
                    });
            } catch (syncError) {
                clearTimeout(timeout);
                console.log('Synchronous error during device enumeration:', syncError);
                
                // Provide default scanner option
                this.devices = [{
                    deviceId: '0',
                    name: 'Default Scanner',
                    label: 'Default Scanner (Error during enumeration)',
                    deviceInfo: { displayName: 'Default Scanner' }
                }];
                resolve(this.devices);
            }
        });
    }

    async selectDevice(deviceName) {
        if (!this.dwtObject) {
            throw new Error('Scanner not initialized');
        }

        const device = this.devices.find(d => d.name === deviceName);
        if (!device) {
            throw new Error('Device not found');
        }

        // Handle default scanner case (when device enumeration failed)
        if (deviceName === 'Default Scanner') {
            console.log('Using default scanner - will auto-detect during scan');
            this.selectedDevice = deviceName;
            return Promise.resolve(true);
        }

        return new Promise((resolve, reject) => {
            this.dwtObject.SelectDeviceAsync(device.deviceInfo)
                .then(() => {
                    this.selectedDevice = deviceName;
                    console.log('Device selected successfully:', deviceName);
                    resolve(true);
                })
                .catch((error) => {
                    console.log('Device selection failed, using default:', error);
                    // If device selection fails, fall back to default
                    this.selectedDevice = deviceName;
                    resolve(true);
                });
        });
    }

    async scan(options = {}) {
        if (!this.dwtObject) {
            throw new Error('Scanner not initialized');
        }

        if (!this.selectedDevice) {
            throw new Error('No device selected');
        }

        console.log('Starting scan with device:', this.selectedDevice);

        const scanConfig = {
            IfShowUI: options.IfShowUI || false,
            PixelType: options.PixelType || Dynamsoft.DWT.EnumDWT_PixelType.TWPT_GRAY,
            Resolution: options.Resolution || 200,
            IfFeederEnabled: options.IfFeederEnabled || false,
            IfAutoDiscardBlankpages: options.IfAutoDiscardBlankpages || false,
            IfDuplexEnabled: options.IfDuplexEnabled || false
        };

        return new Promise((resolve, reject) => {
            // For default scanner, let Dynamsoft auto-detect the first available scanner
            if (this.selectedDevice === 'Default Scanner') {
                console.log('Using auto-detection for default scanner');
            }

            this.dwtObject.AcquireImageAsync(scanConfig)
                .then(() => {
                    console.log('Image acquired successfully');
                    return this.dwtObject.CloseSourceAsync();
                })
                .then(() => {
                    console.log('Source closed successfully');
                    this.dwtObject.CloseWorkingProcess();
                    resolve(true);
                })
                .catch((error) => {
                    console.error('Scan failed:', error);
                    reject(new Error(error.message));
                });
        });
    }

    async getImageAsBlob(imageType = 'PNG') {
        if (!this.dwtObject) {
            throw new Error('Scanner not initialized');
        }

        if (this.dwtObject.HowManyImagesInBuffer === 0) {
            throw new Error('No images in buffer');
        }

        const enumImageType = this.getImageTypeEnum(imageType);
        const currentIndex = this.dwtObject.CurrentImageIndexInBuffer;

        return new Promise((resolve, reject) => {
            this.dwtObject.ConvertToBlob(
                [currentIndex],
                enumImageType,
                (result) => {
                    resolve(result);
                },
                (errorCode, errorString) => {
                    reject(new Error(errorString));
                }
            );
        });
    }

    async getImageAsBase64(imageType = 'PNG') {
        if (!this.dwtObject) {
            throw new Error('Scanner not initialized');
        }

        if (this.dwtObject.HowManyImagesInBuffer === 0) {
            throw new Error('No images in buffer');
        }

        const enumImageType = this.getImageTypeEnum(imageType);
        const currentIndex = this.dwtObject.CurrentImageIndexInBuffer;

        return new Promise((resolve, reject) => {
            this.dwtObject.ConvertToBase64(
                [currentIndex],
                enumImageType,
                (result) => {
                    const base64Data = result.getData(0, result.getLength());
                    const mimeType = this.getMimeType(imageType);
                    resolve(`data:${mimeType};base64,${base64Data}`);
                },
                (errorCode, errorString) => {
                    reject(new Error(errorString));
                }
            );
        });
    }

    getImageTypeEnum(imageType) {
        switch (imageType.toUpperCase()) {
            case 'PNG':
                return Dynamsoft.DWT.EnumDWT_ImageType.IT_PNG;
            case 'JPEG':
            case 'JPG':
                return Dynamsoft.DWT.EnumDWT_ImageType.IT_JPG;
            case 'BMP':
                return Dynamsoft.DWT.EnumDWT_ImageType.IT_BMP;
            case 'TIFF':
            case 'TIF':
                return Dynamsoft.DWT.EnumDWT_ImageType.IT_TIF;
            case 'PDF':
                return Dynamsoft.DWT.EnumDWT_ImageType.IT_PDF;
            default:
                return Dynamsoft.DWT.EnumDWT_ImageType.IT_PNG;
        }
    }

    getMimeType(imageType) {
        switch (imageType.toUpperCase()) {
            case 'PNG':
                return 'image/png';
            case 'JPEG':
            case 'JPG':
                return 'image/jpeg';
            case 'BMP':
                return 'image/bmp';
            case 'TIFF':
            case 'TIF':
                return 'image/tiff';
            case 'PDF':
                return 'application/pdf';
            default:
                return 'image/png';
        }
    }

    getImageCount() {
        return this.dwtObject ? this.dwtObject.HowManyImagesInBuffer : 0;
    }

    removeAllImages() {
        if (this.dwtObject) {
            this.dwtObject.RemoveAllImages();
        }
    }

    async destroy() {
        if (this.dwtObject) {
            try {
                console.log('Destroying DWT object...');

                // First try to stop any ongoing operations
                try {
                    if (this.dwtObject.IfShowUI) {
                        this.dwtObject.CloseSource();
                    }
                } catch (e) {
                    // Ignore errors when closing source
                }

                // Dispose the object
                this.dwtObject.dispose();
                this.dwtObject = null;

                // Clean up the container element if we created it
                if (this.containerId) {
                    const container = document.getElementById(this.containerId);
                    if (container && container.parentNode) {
                        container.parentNode.removeChild(container);
                    }
                }

                console.log('DWT object destroyed successfully');

                // Wait a bit for cleanup to complete
                await this.delay(500);

            } catch (error) {
                console.error('Error during DWT cleanup:', error);
            }
        }
    }
}