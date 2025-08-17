/**
 * Device Detection Module for Hoop Shot Master
 * Detects device capabilities and optimizes game performance accordingly
 */

class DeviceDetector {
    constructor() {
        this.isMobile = this.detectMobile();
        this.isTablet = this.detectTablet();
        this.isDesktop = !this.isMobile && !this.isTablet;
        this.hasTouch = this.detectTouch();
        this.devicePixelRatio = window.devicePixelRatio || 1;
        this.orientation = this.getOrientation();
        this.platform = this.detectPlatform();
        this.browser = this.detectBrowser();
        this.capabilities = this.detectCapabilities();
        
        // Performance tier based on device
        this.performanceTier = this.determinePerformanceTier();
        
        // Set up orientation change listener
        this.setupOrientationListener();
        
        // Set up resize listener for responsive design
        this.setupResizeListener();
    }

    /**
     * Detects if the device is mobile
     * @returns {boolean} True if mobile device
     */
    detectMobile() {
        const userAgent = navigator.userAgent.toLowerCase();
        const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
        const screenWidth = window.screen.width;
        const screenHeight = window.screen.height;
        
        // Check user agent
        if (mobileRegex.test(userAgent)) {
            return true;
        }
        
        // Check screen size (considering both orientations)
        const minDimension = Math.min(screenWidth, screenHeight);
        const maxDimension = Math.max(screenWidth, screenHeight);
        
        // Mobile: smaller dimension < 768px
        if (minDimension < 768) {
            return true;
        }
        
        return false;
    }

    /**
     * Detects if the device is a tablet
     * @returns {boolean} True if tablet device
     */
    detectTablet() {
        const userAgent = navigator.userAgent.toLowerCase();
        const screenWidth = window.screen.width;
        const screenHeight = window.screen.height;
        const minDimension = Math.min(screenWidth, screenHeight);
        const maxDimension = Math.max(screenWidth, screenHeight);
        
        // iPad detection
        if (/ipad/i.test(userAgent) || 
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
            return true;
        }
        
        // Android tablet detection
        if (/android/i.test(userAgent) && !/mobile/i.test(userAgent)) {
            return true;
        }
        
        // Screen size based detection
        if (minDimension >= 768 && maxDimension >= 1024 && this.hasTouch) {
            return true;
        }
        
        return false;
    }

    /**
     * Detects touch capability
     * @returns {boolean} True if device has touch capability
     */
    detectTouch() {
        return 'ontouchstart' in window || 
               navigator.maxTouchPoints > 0 || 
               navigator.msMaxTouchPoints > 0;
    }

    /**
     * Gets current device orientation
     * @returns {string} 'portrait' or 'landscape'
     */
    getOrientation() {
        if (window.innerHeight > window.innerWidth) {
            return 'portrait';
        }
        return 'landscape';
    }

    /**
     * Detects device platform
     * @returns {string} Platform identifier
     */
    detectPlatform() {
        const userAgent = navigator.userAgent.toLowerCase();
        
        if (/iphone|ipad|ipod/i.test(userAgent)) {
            return 'ios';
        }
        
        if (/android/i.test(userAgent)) {
            return 'android';
        }
        
        if (/windows/i.test(userAgent)) {
            return 'windows';
        }
        
        if (/macintosh|mac os x/i.test(userAgent)) {
            return 'macos';
        }
        
        if (/linux/i.test(userAgent)) {
            return 'linux';
        }
        
        return 'unknown';
    }

    /**
     * Detects browser type
     * @returns {string} Browser identifier
     */
    detectBrowser() {
        const userAgent = navigator.userAgent.toLowerCase();
        
        if (userAgent.includes('chrome') && !userAgent.includes('edg')) {
            return 'chrome';
        }
        
        if (userAgent.includes('firefox')) {
            return 'firefox';
        }
        
        if (userAgent.includes('safari') && !userAgent.includes('chrome')) {
            return 'safari';
        }
        
        if (userAgent.includes('edg')) {
            return 'edge';
        }
        
        return 'unknown';
    }

    /**
     * Detects device capabilities
     * @returns {Object} Capabilities object
     */
    detectCapabilities() {
        return {
            // Audio capabilities
            webAudio: !!(window.AudioContext || window.webkitAudioContext),
            audioFormats: this.detectAudioFormats(),
            
            // Graphics capabilities
            canvas: !!document.createElement('canvas').getContext,
            webgl: this.detectWebGL(),
            
            // Input capabilities
            vibration: 'vibrate' in navigator,
            gamepad: 'getGamepads' in navigator,
            
            // Network capabilities
            onLine: navigator.onLine,
            connection: navigator.connection || navigator.mozConnection || navigator.webkitConnection,
            
            // Storage capabilities
            localStorage: this.detectLocalStorage(),
            sessionStorage: this.detectSessionStorage(),
            indexedDB: 'indexedDB' in window,
            
            // API capabilities
            serviceWorker: 'serviceWorker' in navigator,
            notifications: 'Notification' in window,
            geolocation: 'geolocation' in navigator,
            
            // Performance APIs
            performanceObserver: 'PerformanceObserver' in window,
            requestAnimationFrame: 'requestAnimationFrame' in window,
            
            // Mobile specific
            deviceOrientation: 'DeviceOrientationEvent' in window,
            deviceMotion: 'DeviceMotionEvent' in window,
            screenWakeLock: 'wakeLock' in navigator
        };
    }

    /**
     * Detects supported audio formats
     * @returns {Object} Supported audio formats
     */
    detectAudioFormats() {
        const audio = document.createElement('audio');
        return {
            mp3: !!(audio.canPlayType && audio.canPlayType('audio/mpeg;').replace(/no/, '')),
            ogg: !!(audio.canPlayType && audio.canPlayType('audio/ogg; codecs="vorbis"').replace(/no/, '')),
            wav: !!(audio.canPlayType && audio.canPlayType('audio/wav; codecs="1"').replace(/no/, '')),
            m4a: !!(audio.canPlayType && audio.canPlayType('audio/x-m4a;').replace(/no/, ''))
        };
    }

    /**
     * Detects WebGL support
     * @returns {boolean} True if WebGL is supported
     */
    detectWebGL() {
        try {
            const canvas = document.createElement('canvas');
            return !!(window.WebGLRenderingContext && 
                     (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
        } catch (e) {
            return false;
        }
    }

    /**
     * Detects localStorage support
     * @returns {boolean} True if localStorage is supported
     */
    detectLocalStorage() {
        try {
            const test = 'test';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (e) {
            return false;
        }
    }

    /**
     * Detects sessionStorage support
     * @returns {boolean} True if sessionStorage is supported
     */
    detectSessionStorage() {
        try {
            const test = 'test';
            sessionStorage.setItem(test, test);
            sessionStorage.removeItem(test);
            return true;
        } catch (e) {
            return false;
        }
    }

    /**
     * Determines performance tier based on device characteristics
     * @returns {string} 'high', 'medium', or 'low'
     */
    determinePerformanceTier() {
        let score = 0;
        
        // Base score by device type
        if (this.isDesktop) score += 3;
        else if (this.isTablet) score += 2;
        else if (this.isMobile) score += 1;
        
        // Device pixel ratio bonus/penalty
        if (this.devicePixelRatio >= 3) score -= 1;
        else if (this.devicePixelRatio >= 2) score += 0;
        else score += 1;
        
        // Browser performance characteristics
        if (this.browser === 'chrome') score += 1;
        else if (this.browser === 'firefox') score += 0;
        else if (this.browser === 'safari') score += 0;
        else score -= 1;
        
        // WebGL support
        if (this.capabilities.webgl) score += 1;
        
        // Hardware concurrency (if available)
        if (navigator.hardwareConcurrency) {
            if (navigator.hardwareConcurrency >= 8) score += 2;
            else if (navigator.hardwareConcurrency >= 4) score += 1;
            else if (navigator.hardwareConcurrency >= 2) score += 0;
            else score -= 1;
        }
        
        // Memory (if available)
        if (navigator.deviceMemory) {
            if (navigator.deviceMemory >= 8) score += 2;
            else if (navigator.deviceMemory >= 4) score += 1;
            else if (navigator.deviceMemory >= 2) score += 0;
            else score -= 1;
        }
        
        // Determine tier
        if (score >= 6) return 'high';
        if (score >= 3) return 'medium';
        return 'low';
    }

    /**
     * Sets up orientation change listener
     */
    setupOrientationListener() {
        const orientationHandler = () => {
            const newOrientation = this.getOrientation();
            if (newOrientation !== this.orientation) {
                this.orientation = newOrientation;
                this.triggerOrientationChange(newOrientation);
            }
        };

        // Modern browsers
        if (screen && screen.orientation) {
            screen.orientation.addEventListener('change', orientationHandler);
        }
        
        // Fallback for older browsers
        window.addEventListener('orientationchange', orientationHandler);
        window.addEventListener('resize', orientationHandler);
    }

    /**
     * Sets up resize listener for responsive design
     */
    setupResizeListener() {
        let resizeTimeout;
        
        const resizeHandler = () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                this.triggerResize();
            }, 250); // Debounce resize events
        };

        window.addEventListener('resize', resizeHandler);
    }

    /**
     * Triggers orientation change event
     * @param {string} newOrientation The new orientation
     */
    triggerOrientationChange(newOrientation) {
        const event = new CustomEvent('deviceOrientationChange', {
            detail: {
                orientation: newOrientation,
                device: this
            }
        });
        window.dispatchEvent(event);
    }

    /**
     * Triggers resize event
     */
    triggerResize() {
        const event = new CustomEvent('deviceResize', {
            detail: {
                device: this
            }
        });
        window.dispatchEvent(event);
    }

    /**
     * Gets optimal frame rate for device
     * @returns {number} Target frame rate
     */
    getOptimalFrameRate() {
        switch (this.performanceTier) {
            case 'high':
                return 60;
            case 'medium':
                return this.isMobile ? 45 : 60;
            case 'low':
                return this.isMobile ? 30 : 45;
            default:
                return 30;
        }
    }

    /**
     * Gets optimal graphics quality settings
     * @returns {Object} Graphics quality settings
     */
    getOptimalQuality() {
        const quality = {
            particleCount: 100,
            shadowQuality: 'high',
            textureQuality: 'high',
            effectsEnabled: true,
            antiAliasing: true
        };

        switch (this.performanceTier) {
            case 'low':
                quality.particleCount = 25;
                quality.shadowQuality = 'low';
                quality.textureQuality = 'medium';
                quality.effectsEnabled = false;
                quality.antiAliasing = false;
                break;
            case 'medium':
                quality.particleCount = 50;
                quality.shadowQuality = 'medium';
                quality.textureQuality = 'high';
                quality.effectsEnabled = true;
                quality.antiAliasing = this.isDesktop;
                break;
        }

        return quality;
    }

    /**
     * Logs device information for debugging
     */
    logDeviceInfo() {
        console.group('Device Information');
        console.log('Device Type:', this.isMobile ? 'Mobile' : this.isTablet ? 'Tablet' : 'Desktop');
        console.log('Platform:', this.platform);
        console.log('Browser:', this.browser);
        console.log('Has Touch:', this.hasTouch);
        console.log('Orientation:', this.orientation);
        console.log('Device Pixel Ratio:', this.devicePixelRatio);
        console.log('Performance Tier:', this.performanceTier);
        console.log('Optimal Frame Rate:', this.getOptimalFrameRate());
        console.log('Screen Size:', `${window.screen.width}x${window.screen.height}`);
        console.log('Viewport Size:', `${window.innerWidth}x${window.innerHeight}`);
        console.log('Capabilities:', this.capabilities);
        console.groupEnd();
    }
}

// Create global device detector instance
window.deviceDetector = new DeviceDetector();

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DeviceDetector;
}
