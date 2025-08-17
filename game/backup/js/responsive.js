/**
 * Responsive Canvas Module for Hoop Shot Master
 * Handles canvas scaling, device pixel ratio, and responsive design
 */

class ResponsiveCanvas {
    constructor(canvasElement, gameContainer) {
        this.canvas = canvasElement;
        this.ctx = this.canvas.getContext('2d');
        this.container = gameContainer;
        this.deviceDetector = window.deviceDetector;
        
        // Base game dimensions (design reference)
        this.baseWidth = 1200;
        this.baseHeight = 800;
        
        // Current scaled dimensions
        this.scaledWidth = 0;
        this.scaledHeight = 0;
        this.scale = 1;
        
        // Device pixel ratio handling
        this.dpr = this.deviceDetector.devicePixelRatio;
        this.maxDPR = this.deviceDetector.performanceTier === 'low' ? 2 : 3;
        this.effectiveDPR = Math.min(this.dpr, this.maxDPR);
        
        // Responsive breakpoints
        this.breakpoints = {
            mobile: 768,
            tablet: 1024,
            desktop: 1200
        };
        
        // Initialize canvas
        this.setupCanvas();
        this.resize();
        
        // Set up event listeners
        this.setupEventListeners();
    }

    /**
     * Sets up the canvas with proper settings
     */
    setupCanvas() {
        // Enable high DPI rendering
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = 'high';
        
        // Set text rendering
        this.ctx.textBaseline = 'middle';
        this.ctx.textAlign = 'center';
        
        // Optimize for performance on mobile
        if (this.deviceDetector.isMobile && this.deviceDetector.performanceTier === 'low') {
            this.ctx.imageSmoothingEnabled = false;
        }
    }

    /**
     * Sets up event listeners for responsive behavior
     */
    setupEventListeners() {
        // Listen for device orientation changes
        window.addEventListener('deviceOrientationChange', () => {
            setTimeout(() => this.resize(), 100);
        });

        // Listen for device resize events
        window.addEventListener('deviceResize', () => {
            this.resize();
        });

        // Listen for fullscreen changes
        document.addEventListener('fullscreenchange', () => {
            setTimeout(() => this.resize(), 100);
        });

        // Listen for window resize (for desktop)
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => this.resize(), 100);
        });
    }

    /**
     * Calculates the optimal canvas size based on container and device
     */
    calculateDimensions() {
        const containerWidth = this.container.clientWidth;
        const containerHeight = this.container.clientHeight;
        
        // Get viewport dimensions
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        // Use container or viewport, whichever is smaller
        const availableWidth = Math.min(containerWidth || viewportWidth, viewportWidth);
        const availableHeight = Math.min(containerHeight || viewportHeight, viewportHeight);
        
        // Calculate scale based on device type and orientation
        let targetWidth, targetHeight;
        
        if (this.deviceDetector.isMobile) {
            // Mobile: use full viewport
            if (this.deviceDetector.orientation === 'portrait') {
                targetWidth = availableWidth;
                targetHeight = availableHeight;
            } else {
                // Landscape mobile
                targetWidth = availableWidth;
                targetHeight = availableHeight;
            }
        } else if (this.deviceDetector.isTablet) {
            // Tablet: use most of viewport but leave some margin
            targetWidth = Math.min(availableWidth * 0.95, this.baseWidth * 1.2);
            targetHeight = Math.min(availableHeight * 0.95, this.baseHeight * 1.2);
        } else {
            // Desktop: use optimal size based on base dimensions
            const maxWidth = availableWidth * 0.9;
            const maxHeight = availableHeight * 0.8;
            
            targetWidth = Math.min(maxWidth, this.baseWidth);
            targetHeight = Math.min(maxHeight, this.baseHeight);
        }
        
        // Maintain aspect ratio
        const baseAspect = this.baseWidth / this.baseHeight;
        const targetAspect = targetWidth / targetHeight;
        
        if (targetAspect > baseAspect) {
            // Too wide, constrain by height
            targetWidth = targetHeight * baseAspect;
        } else {
            // Too tall, constrain by width
            targetHeight = targetWidth / baseAspect;
        }
        
        // Calculate scale factor
        const scaleX = targetWidth / this.baseWidth;
        const scaleY = targetHeight / this.baseHeight;
        this.scale = Math.min(scaleX, scaleY);
        
        // Set scaled dimensions
        this.scaledWidth = this.baseWidth * this.scale;
        this.scaledHeight = this.baseHeight * this.scale;
        
        return {
            width: this.scaledWidth,
            height: this.scaledHeight,
            scale: this.scale
        };
    }

    /**
     * Resizes the canvas to fit the current container
     */
    resize() {
        const dimensions = this.calculateDimensions();
        
        // Set CSS dimensions (what the user sees)
        this.canvas.style.width = `${dimensions.width}px`;
        this.canvas.style.height = `${dimensions.height}px`;
        
        // Set actual canvas resolution (accounting for device pixel ratio)
        this.canvas.width = dimensions.width * this.effectiveDPR;
        this.canvas.height = dimensions.height * this.effectiveDPR;
        
        // Scale the context to match device pixel ratio
        this.ctx.scale(this.effectiveDPR, this.effectiveDPR);
        
        // Update canvas settings after resize
        this.setupCanvas();
        
        // Trigger resize event for game objects
        this.triggerResizeEvent();
        
        console.log('Canvas resized:', {
            cssSize: `${dimensions.width}x${dimensions.height}`,
            actualSize: `${this.canvas.width}x${this.canvas.height}`,
            scale: this.scale,
            dpr: this.effectiveDPR
        });
    }

    /**
     * Triggers a resize event for game objects to respond to
     */
    triggerResizeEvent() {
        const event = new CustomEvent('canvasResize', {
            detail: {
                width: this.scaledWidth,
                height: this.scaledHeight,
                scale: this.scale,
                baseWidth: this.baseWidth,
                baseHeight: this.baseHeight
            }
        });
        window.dispatchEvent(event);
    }

    /**
     * Converts screen coordinates to canvas coordinates
     * @param {number} screenX Screen X coordinate
     * @param {number} screenY Screen Y coordinate
     * @returns {Object} Canvas coordinates
     */
    screenToCanvas(screenX, screenY) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.scaledWidth / rect.width;
        const scaleY = this.scaledHeight / rect.height;
        
        return {
            x: (screenX - rect.left) * scaleX,
            y: (screenY - rect.top) * scaleY
        };
    }

    /**
     * Converts canvas coordinates to screen coordinates
     * @param {number} canvasX Canvas X coordinate
     * @param {number} canvasY Canvas Y coordinate
     * @returns {Object} Screen coordinates
     */
    canvasToScreen(canvasX, canvasY) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = rect.width / this.scaledWidth;
        const scaleY = rect.height / this.scaledHeight;
        
        return {
            x: canvasX * scaleX + rect.left,
            y: canvasY * scaleY + rect.top
        };
    }

    /**
     * Scales a value from base dimensions to current dimensions
     * @param {number} value Value in base dimensions
     * @returns {number} Scaled value
     */
    scaleValue(value) {
        return value * this.scale;
    }

    /**
     * Scales a coordinate point from base dimensions to current dimensions
     * @param {Object} point Point with x and y properties
     * @returns {Object} Scaled point
     */
    scalePoint(point) {
        return {
            x: point.x * this.scale,
            y: point.y * this.scale
        };
    }

    /**
     * Gets the current responsive breakpoint
     * @returns {string} Current breakpoint (mobile, tablet, desktop)
     */
    getCurrentBreakpoint() {
        const width = window.innerWidth;
        
        if (width <= this.breakpoints.mobile) {
            return 'mobile';
        } else if (width <= this.breakpoints.tablet) {
            return 'tablet';
        } else {
            return 'desktop';
        }
    }

    /**
     * Clears the entire canvas
     */
    clear() {
        this.ctx.clearRect(0, 0, this.scaledWidth, this.scaledHeight);
    }

    /**
     * Sets up the canvas for drawing (should be called at the start of each frame)
     */
    beginFrame() {
        this.ctx.save();
        
        // Clear canvas
        this.clear();
        
        // Set default styles
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
    }

    /**
     * Finalizes the frame (should be called at the end of each frame)
     */
    endFrame() {
        this.ctx.restore();
    }

    /**
     * Enters fullscreen mode (mobile optimization)
     */
    async enterFullscreen() {
        if (this.canvas.requestFullscreen) {
            try {
                await this.canvas.requestFullscreen();
                return true;
            } catch (err) {
                console.warn('Failed to enter fullscreen:', err);
                return false;
            }
        }
        return false;
    }

    /**
     * Exits fullscreen mode
     */
    async exitFullscreen() {
        if (document.exitFullscreen) {
            try {
                await document.exitFullscreen();
                return true;
            } catch (err) {
                console.warn('Failed to exit fullscreen:', err);
                return false;
            }
        }
        return false;
    }

    /**
     * Gets performance-optimized drawing settings
     * @returns {Object} Drawing settings
     */
    getDrawingSettings() {
        const tier = this.deviceDetector.performanceTier;
        
        return {
            enableShadows: tier !== 'low',
            enableGradients: tier !== 'low',
            enableAntiAliasing: tier === 'high' || (tier === 'medium' && !this.deviceDetector.isMobile),
            maxParticles: tier === 'high' ? 100 : tier === 'medium' ? 50 : 25,
            enableBlur: tier === 'high',
            enableGlow: tier !== 'low'
        };
    }

    /**
     * Gets current canvas info for debugging
     * @returns {Object} Canvas information
     */
    getCanvasInfo() {
        return {
            cssSize: {
                width: this.canvas.style.width,
                height: this.canvas.style.height
            },
            actualSize: {
                width: this.canvas.width,
                height: this.canvas.height
            },
            scaledSize: {
                width: this.scaledWidth,
                height: this.scaledHeight
            },
            baseSize: {
                width: this.baseWidth,
                height: this.baseHeight
            },
            scale: this.scale,
            devicePixelRatio: this.effectiveDPR,
            breakpoint: this.getCurrentBreakpoint()
        };
    }
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ResponsiveCanvas;
}
