/**
 * Touch Handler Module for Hoop Shot Master
 * Manages touch input, gestures, and mobile-specific interactions
 */

class TouchHandler {
    constructor(canvas, responsiveCanvas) {
        this.canvas = canvas;
        this.responsiveCanvas = responsiveCanvas;
        this.deviceDetector = window.deviceDetector;
        
        // Touch state
        this.touches = new Map(); // Active touches
        this.isAiming = false;
        this.aimStartPos = null;
        this.currentAimPos = null;
        this.gestureInProgress = false;
        
        // Touch settings
        this.settings = {
            tapTimeout: 300,        // Max time for tap gesture
            longPressTimeout: 500,  // Time for long press
            dragThreshold: 10,      // Min distance to start drag
            maxTouchPoints: 1,      // Only single touch for gameplay
            enableVibration: true,  // Haptic feedback
            touchSensitivity: 1.0   // Touch sensitivity multiplier
        };
        
        // Gesture recognition
        this.gestureState = {
            startTime: 0,
            startPos: null,
            lastPos: null,
            velocity: { x: 0, y: 0 },
            distance: 0,
            direction: null
        };
        
        // Event handlers
        this.boundHandlers = {
            touchStart: this.handleTouchStart.bind(this),
            touchMove: this.handleTouchMove.bind(this),
            touchEnd: this.handleTouchEnd.bind(this),
            touchCancel: this.handleTouchCancel.bind(this),
            gestureStart: this.handleGestureStart.bind(this),
            gestureChange: this.handleGestureChange.bind(this),
            gestureEnd: this.handleGestureEnd.bind(this)
        };
        
        // Initialize touch events
        this.setupTouchEvents();
        
        // Load settings from localStorage
        this.loadSettings();
    }

    /**
     * Sets up touch event listeners
     */
    setupTouchEvents() {
        // Touch events
        this.canvas.addEventListener('touchstart', this.boundHandlers.touchStart, { passive: false });
        this.canvas.addEventListener('touchmove', this.boundHandlers.touchMove, { passive: false });
        this.canvas.addEventListener('touchend', this.boundHandlers.touchEnd, { passive: false });
        this.canvas.addEventListener('touchcancel', this.boundHandlers.touchCancel, { passive: false });
        
        // Gesture events (iOS Safari)
        if ('ongesturestart' in window) {
            this.canvas.addEventListener('gesturestart', this.boundHandlers.gestureStart, { passive: false });
            this.canvas.addEventListener('gesturechange', this.boundHandlers.gestureChange, { passive: false });
            this.canvas.addEventListener('gestureend', this.boundHandlers.gestureEnd, { passive: false });
        }
        
        // Prevent default touch behaviors
        this.canvas.addEventListener('touchstart', this.preventDefaultTouch, { passive: false });
        this.canvas.addEventListener('touchmove', this.preventDefaultTouch, { passive: false });
        this.canvas.addEventListener('touchend', this.preventDefaultTouch, { passive: false });
        
        // Prevent context menu on long press
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // Prevent text selection
        this.canvas.addEventListener('selectstart', (e) => e.preventDefault());
    }

    /**
     * Prevents default touch behaviors
     * @param {TouchEvent} e Touch event
     */
    preventDefaultTouch(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    /**
     * Handles touch start events
     * @param {TouchEvent} e Touch event
     */
    handleTouchStart(e) {
        e.preventDefault();
        
        // Only allow specified number of touch points
        if (e.touches.length > this.settings.maxTouchPoints) {
            return;
        }
        
        const touch = e.touches[0];
        const canvasPos = this.responsiveCanvas.screenToCanvas(touch.clientX, touch.clientY);
        
        // Store touch information
        this.touches.set(touch.identifier, {
            id: touch.identifier,
            startPos: canvasPos,
            currentPos: canvasPos,
            startTime: Date.now(),
            moved: false
        });
        
        // Initialize gesture state
        this.gestureState = {
            startTime: Date.now(),
            startPos: canvasPos,
            lastPos: canvasPos,
            velocity: { x: 0, y: 0 },
            distance: 0,
            direction: null
        };
        
        // Start aiming
        this.startAiming(canvasPos);
        
        // Provide haptic feedback
        this.vibrate(10);
        
        // Trigger touch start event
        this.triggerTouchEvent('touchStart', {
            position: canvasPos,
            originalEvent: e
        });
    }

    /**
     * Handles touch move events
     * @param {TouchEvent} e Touch event
     */
    handleTouchMove(e) {
        e.preventDefault();
        
        if (e.touches.length > this.settings.maxTouchPoints) {
            return;
        }
        
        const touch = e.touches[0];
        const touchInfo = this.touches.get(touch.identifier);
        
        if (!touchInfo) return;
        
        const canvasPos = this.responsiveCanvas.screenToCanvas(touch.clientX, touch.clientY);
        
        // Calculate movement
        const deltaX = canvasPos.x - touchInfo.currentPos.x;
        const deltaY = canvasPos.y - touchInfo.currentPos.y;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        
        // Check if touch has moved significantly
        if (!touchInfo.moved && distance > this.settings.dragThreshold) {
            touchInfo.moved = true;
        }
        
        // Update touch info
        touchInfo.currentPos = canvasPos;
        
        // Update gesture state
        this.updateGestureState(canvasPos);
        
        // Update aiming
        if (this.isAiming) {
            this.updateAiming(canvasPos);
        }
        
        // Trigger touch move event
        this.triggerTouchEvent('touchMove', {
            position: canvasPos,
            delta: { x: deltaX, y: deltaY },
            distance: distance,
            velocity: this.gestureState.velocity,
            originalEvent: e
        });
    }

    /**
     * Handles touch end events
     * @param {TouchEvent} e Touch event
     */
    handleTouchEnd(e) {
        e.preventDefault();
        
        const touch = e.changedTouches[0];
        const touchInfo = this.touches.get(touch.identifier);
        
        if (!touchInfo) return;
        
        const canvasPos = this.responsiveCanvas.screenToCanvas(touch.clientX, touch.clientY);
        const touchDuration = Date.now() - touchInfo.startTime;
        
        // Determine gesture type
        const gestureType = this.classifyGesture(touchInfo, touchDuration);
        
        // Handle shooting
        if (this.isAiming) {
            this.endAiming(canvasPos);
        }
        
        // Provide haptic feedback
        if (gestureType === 'shoot') {
            this.vibrate(50); // Stronger vibration for shooting
        } else {
            this.vibrate(10);
        }
        
        // Clean up touch
        this.touches.delete(touch.identifier);
        
        // Trigger touch end event
        this.triggerTouchEvent('touchEnd', {
            position: canvasPos,
            gestureType: gestureType,
            duration: touchDuration,
            velocity: this.gestureState.velocity,
            originalEvent: e
        });
    }

    /**
     * Handles touch cancel events
     * @param {TouchEvent} e Touch event
     */
    handleTouchCancel(e) {
        e.preventDefault();
        
        // Cancel any ongoing gestures
        this.cancelAiming();
        
        // Clear all touches
        this.touches.clear();
        
        // Trigger touch cancel event
        this.triggerTouchEvent('touchCancel', {
            originalEvent: e
        });
    }

    /**
     * Handles gesture start events (iOS Safari)
     * @param {GestureEvent} e Gesture event
     */
    handleGestureStart(e) {
        e.preventDefault();
        this.gestureInProgress = true;
    }

    /**
     * Handles gesture change events (iOS Safari)
     * @param {GestureEvent} e Gesture event
     */
    handleGestureChange(e) {
        e.preventDefault();
        // Prevent zoom gestures during gameplay
    }

    /**
     * Handles gesture end events (iOS Safari)
     * @param {GestureEvent} e Gesture event
     */
    handleGestureEnd(e) {
        e.preventDefault();
        this.gestureInProgress = false;
    }

    /**
     * Updates gesture state with velocity calculation
     * @param {Object} currentPos Current position
     */
    updateGestureState(currentPos) {
        const now = Date.now();
        const dt = now - this.gestureState.startTime;
        
        if (dt > 0) {
            // Calculate velocity
            const dx = currentPos.x - this.gestureState.lastPos.x;
            const dy = currentPos.y - this.gestureState.lastPos.y;
            
            this.gestureState.velocity.x = dx / dt * 1000; // pixels per second
            this.gestureState.velocity.y = dy / dt * 1000;
            
            // Calculate total distance
            const distance = Math.sqrt(
                Math.pow(currentPos.x - this.gestureState.startPos.x, 2) +
                Math.pow(currentPos.y - this.gestureState.startPos.y, 2)
            );
            this.gestureState.distance = distance;
            
            // Calculate direction
            const angle = Math.atan2(
                currentPos.y - this.gestureState.startPos.y,
                currentPos.x - this.gestureState.startPos.x
            );
            this.gestureState.direction = angle;
        }
        
        this.gestureState.lastPos = currentPos;
    }

    /**
     * Classifies the gesture type based on touch information
     * @param {Object} touchInfo Touch information
     * @param {number} duration Touch duration
     * @returns {string} Gesture type
     */
    classifyGesture(touchInfo, duration) {
        const distance = Math.sqrt(
            Math.pow(touchInfo.currentPos.x - touchInfo.startPos.x, 2) +
            Math.pow(touchInfo.currentPos.y - touchInfo.startPos.y, 2)
        );
        
        // Quick tap
        if (!touchInfo.moved && duration < this.settings.tapTimeout) {
            return 'tap';
        }
        
        // Long press
        if (!touchInfo.moved && duration >= this.settings.longPressTimeout) {
            return 'longPress';
        }
        
        // Drag/swipe for shooting
        if (touchInfo.moved && distance > this.settings.dragThreshold) {
            return 'shoot';
        }
        
        return 'unknown';
    }

    /**
     * Starts the aiming process
     * @param {Object} position Starting position
     */
    startAiming(position) {
        this.isAiming = true;
        this.aimStartPos = position;
        this.currentAimPos = position;
        
        // Trigger aiming start event
        this.triggerTouchEvent('aimStart', {
            position: position
        });
    }

    /**
     * Updates the aiming process
     * @param {Object} position Current position
     */
    updateAiming(position) {
        if (!this.isAiming) return;
        
        this.currentAimPos = position;
        
        // Calculate aim vector
        const aimVector = {
            x: position.x - this.aimStartPos.x,
            y: position.y - this.aimStartPos.y
        };
        
        // Calculate power based on distance
        const distance = Math.sqrt(aimVector.x * aimVector.x + aimVector.y * aimVector.y);
        const power = Math.min(distance / 100, 1) * this.settings.touchSensitivity; // Normalize to 0-1
        
        // Calculate angle
        const angle = Math.atan2(aimVector.y, aimVector.x);
        
        // Trigger aiming update event
        this.triggerTouchEvent('aimUpdate', {
            startPos: this.aimStartPos,
            currentPos: position,
            aimVector: aimVector,
            power: power,
            angle: angle,
            distance: distance
        });
    }

    /**
     * Ends the aiming process and triggers shot
     * @param {Object} position End position
     */
    endAiming(position) {
        if (!this.isAiming) return;
        
        this.isAiming = false;
        
        // Calculate final aim parameters
        const aimVector = {
            x: position.x - this.aimStartPos.x,
            y: position.y - this.aimStartPos.y
        };
        
        const distance = Math.sqrt(aimVector.x * aimVector.x + aimVector.y * aimVector.y);
        const power = Math.min(distance / 100, 1) * this.settings.touchSensitivity;
        const angle = Math.atan2(aimVector.y, aimVector.x);
        
        // Trigger shot event
        this.triggerTouchEvent('shoot', {
            startPos: this.aimStartPos,
            endPos: position,
            aimVector: aimVector,
            power: power,
            angle: angle,
            distance: distance,
            velocity: this.gestureState.velocity
        });
        
        // Reset aiming state
        this.aimStartPos = null;
        this.currentAimPos = null;
    }

    /**
     * Cancels the aiming process
     */
    cancelAiming() {
        if (!this.isAiming) return;
        
        this.isAiming = false;
        this.aimStartPos = null;
        this.currentAimPos = null;
        
        // Trigger aiming cancel event
        this.triggerTouchEvent('aimCancel');
    }

    /**
     * Provides haptic feedback if available
     * @param {number} duration Vibration duration in milliseconds
     */
    vibrate(duration = 10) {
        if (!this.settings.enableVibration || !this.deviceDetector.capabilities.vibration) {
            return;
        }
        
        try {
            navigator.vibrate(duration);
        } catch (e) {
            console.warn('Vibration not available:', e);
        }
    }

    /**
     * Triggers a touch event
     * @param {string} eventType Event type
     * @param {Object} data Event data
     */
    triggerTouchEvent(eventType, data = {}) {
        const event = new CustomEvent(`touch${eventType.charAt(0).toUpperCase() + eventType.slice(1)}`, {
            detail: {
                ...data,
                touchHandler: this
            }
        });
        window.dispatchEvent(event);
    }

    /**
     * Updates touch settings
     * @param {Object} newSettings New settings
     */
    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        this.saveSettings();
    }

    /**
     * Saves settings to localStorage
     */
    saveSettings() {
        if (this.deviceDetector.capabilities.localStorage) {
            try {
                localStorage.setItem('hoopshot_touch_settings', JSON.stringify(this.settings));
            } catch (e) {
                console.warn('Could not save touch settings:', e);
            }
        }
    }

    /**
     * Loads settings from localStorage
     */
    loadSettings() {
        if (this.deviceDetector.capabilities.localStorage) {
            try {
                const savedSettings = localStorage.getItem('hoopshot_touch_settings');
                if (savedSettings) {
                    const parsed = JSON.parse(savedSettings);
                    this.settings = { ...this.settings, ...parsed };
                }
            } catch (e) {
                console.warn('Could not load touch settings:', e);
            }
        }
    }

    /**
     * Gets current aim data
     * @returns {Object|null} Current aim data or null if not aiming
     */
    getAimData() {
        if (!this.isAiming || !this.aimStartPos || !this.currentAimPos) {
            return null;
        }
        
        const aimVector = {
            x: this.currentAimPos.x - this.aimStartPos.x,
            y: this.currentAimPos.y - this.aimStartPos.y
        };
        
        const distance = Math.sqrt(aimVector.x * aimVector.x + aimVector.y * aimVector.y);
        const power = Math.min(distance / 100, 1) * this.settings.touchSensitivity;
        const angle = Math.atan2(aimVector.y, aimVector.x);
        
        return {
            startPos: this.aimStartPos,
            currentPos: this.currentAimPos,
            aimVector: aimVector,
            power: power,
            angle: angle,
            distance: distance
        };
    }

    /**
     * Destroys the touch handler and removes event listeners
     */
    destroy() {
        // Remove event listeners
        this.canvas.removeEventListener('touchstart', this.boundHandlers.touchStart);
        this.canvas.removeEventListener('touchmove', this.boundHandlers.touchMove);
        this.canvas.removeEventListener('touchend', this.boundHandlers.touchEnd);
        this.canvas.removeEventListener('touchcancel', this.boundHandlers.touchCancel);
        
        if ('ongesturestart' in window) {
            this.canvas.removeEventListener('gesturestart', this.boundHandlers.gestureStart);
            this.canvas.removeEventListener('gesturechange', this.boundHandlers.gestureChange);
            this.canvas.removeEventListener('gestureend', this.boundHandlers.gestureEnd);
        }
        
        // Clear touch state
        this.touches.clear();
        this.cancelAiming();
    }
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TouchHandler;
}
