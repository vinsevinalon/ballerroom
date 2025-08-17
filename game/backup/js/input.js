/**
 * Input Handler Module for Hoop Shot Master
 * Manages both mouse and touch input for cross-platform compatibility
 */

class InputHandler {
    constructor(canvas, responsiveCanvas, touchHandler) {
        this.canvas = canvas;
        this.responsiveCanvas = responsiveCanvas;
        this.touchHandler = touchHandler;
        this.deviceDetector = window.deviceDetector;
        
        // Input state
        this.isMouseDown = false;
        this.isAiming = false;
        this.aimStartPos = null;
        this.currentAimPos = null;
        this.mousePos = { x: 0, y: 0 };
        
        // Input settings
        this.settings = {
            mouseSensitivity: 1.0,
            enableKeyboard: true,
            enableMouse: !this.deviceDetector.hasTouch, // Disable mouse on touch devices
            enableTouch: this.deviceDetector.hasTouch,
            dragThreshold: 5 // Minimum distance to start aiming
        };
        
        // Keyboard state
        this.keys = new Set();
        
        // Event handlers
        this.boundHandlers = {
            mouseDown: this.handleMouseDown.bind(this),
            mouseMove: this.handleMouseMove.bind(this),
            mouseUp: this.handleMouseUp.bind(this),
            mouseLeave: this.handleMouseLeave.bind(this),
            contextMenu: this.handleContextMenu.bind(this),
            keyDown: this.handleKeyDown.bind(this),
            keyUp: this.handleKeyUp.bind(this),
            wheel: this.handleWheel.bind(this),
            touchStart: this.handleTouchStart.bind(this),
            touchMove: this.handleTouchMove.bind(this),
            touchEnd: this.handleTouchEnd.bind(this),
            aimStart: this.handleAimStart.bind(this),
            aimUpdate: this.handleAimUpdate.bind(this),
            shoot: this.handleShoot.bind(this),
            aimCancel: this.handleAimCancel.bind(this)
        };
        
        // Initialize input events
        this.setupEventListeners();
        
        // Load settings
        this.loadSettings();
    }

    /**
     * Sets up event listeners based on device capabilities
     */
    setupEventListeners() {
        // Mouse events (desktop)
        if (this.settings.enableMouse && !this.deviceDetector.isMobile) {
            this.canvas.addEventListener('mousedown', this.boundHandlers.mouseDown);
            this.canvas.addEventListener('mousemove', this.boundHandlers.mouseMove);
            this.canvas.addEventListener('mouseup', this.boundHandlers.mouseUp);
            this.canvas.addEventListener('mouseleave', this.boundHandlers.mouseLeave);
            this.canvas.addEventListener('contextmenu', this.boundHandlers.contextMenu);
            this.canvas.addEventListener('wheel', this.boundHandlers.wheel, { passive: false });
        }
        
        // Keyboard events (desktop)
        if (this.settings.enableKeyboard && !this.deviceDetector.isMobile) {
            document.addEventListener('keydown', this.boundHandlers.keyDown);
            document.addEventListener('keyup', this.boundHandlers.keyUp);
        }
        
        // Touch events (mobile/tablet)
        if (this.settings.enableTouch && this.touchHandler) {
            window.addEventListener('touchAimStart', this.boundHandlers.aimStart);
            window.addEventListener('touchAimUpdate', this.boundHandlers.aimUpdate);
            window.addEventListener('touchShoot', this.boundHandlers.shoot);
            window.addEventListener('touchAimCancel', this.boundHandlers.aimCancel);
        }
        
        // Prevent default behaviors
        this.canvas.addEventListener('dragstart', (e) => e.preventDefault());
        this.canvas.addEventListener('selectstart', (e) => e.preventDefault());
    }

    /**
     * Handles mouse down events
     * @param {MouseEvent} e Mouse event
     */
    handleMouseDown(e) {
        e.preventDefault();
        
        // Only handle left mouse button
        if (e.button !== 0) return;
        
        this.isMouseDown = true;
        
        const canvasPos = this.responsiveCanvas.screenToCanvas(e.clientX, e.clientY);
        this.updateMousePosition(canvasPos);
        
        // Start aiming
        this.startAiming(canvasPos);
        
        // Trigger mouse down event
        this.triggerInputEvent('mouseDown', {
            position: canvasPos,
            button: e.button,
            originalEvent: e
        });
    }

    /**
     * Handles mouse move events
     * @param {MouseEvent} e Mouse event
     */
    handleMouseMove(e) {
        const canvasPos = this.responsiveCanvas.screenToCanvas(e.clientX, e.clientY);
        this.updateMousePosition(canvasPos);
        
        // Update aiming if mouse is down
        if (this.isMouseDown && this.isAiming) {
            this.updateAiming(canvasPos);
        }
        
        // Trigger mouse move event
        this.triggerInputEvent('mouseMove', {
            position: canvasPos,
            isDown: this.isMouseDown,
            originalEvent: e
        });
    }

    /**
     * Handles mouse up events
     * @param {MouseEvent} e Mouse event
     */
    handleMouseUp(e) {
        e.preventDefault();
        
        // Only handle left mouse button
        if (e.button !== 0) return;
        
        const canvasPos = this.responsiveCanvas.screenToCanvas(e.clientX, e.clientY);
        
        // End aiming and shoot if we were aiming
        if (this.isAiming) {
            this.endAiming(canvasPos);
        }
        
        this.isMouseDown = false;
        
        // Trigger mouse up event
        this.triggerInputEvent('mouseUp', {
            position: canvasPos,
            button: e.button,
            originalEvent: e
        });
    }

    /**
     * Handles mouse leave events
     * @param {MouseEvent} e Mouse event
     */
    handleMouseLeave(e) {
        // Cancel aiming if mouse leaves canvas
        if (this.isAiming) {
            this.cancelAiming();
        }
        
        this.isMouseDown = false;
        
        // Trigger mouse leave event
        this.triggerInputEvent('mouseLeave', {
            originalEvent: e
        });
    }

    /**
     * Handles context menu events
     * @param {MouseEvent} e Mouse event
     */
    handleContextMenu(e) {
        e.preventDefault(); // Prevent right-click menu
    }

    /**
     * Handles wheel events
     * @param {WheelEvent} e Wheel event
     */
    handleWheel(e) {
        e.preventDefault();
        
        // Trigger wheel event for potential future features (zoom, etc.)
        this.triggerInputEvent('wheel', {
            deltaX: e.deltaX,
            deltaY: e.deltaY,
            deltaZ: e.deltaZ,
            originalEvent: e
        });
    }

    /**
     * Handles key down events
     * @param {KeyboardEvent} e Keyboard event
     */
    handleKeyDown(e) {
        this.keys.add(e.code);
        
        // Handle specific keys
        switch (e.code) {
            case 'Space':
                e.preventDefault();
                this.triggerInputEvent('spacebar', { pressed: true });
                break;
            case 'Escape':
                e.preventDefault();
                this.triggerInputEvent('escape', { pressed: true });
                if (this.isAiming) {
                    this.cancelAiming();
                }
                break;
            case 'Enter':
                e.preventDefault();
                this.triggerInputEvent('enter', { pressed: true });
                break;
            case 'KeyR':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault(); // Prevent page reload
                }
                this.triggerInputEvent('restart', { pressed: true });
                break;
            case 'KeyP':
                e.preventDefault();
                this.triggerInputEvent('pause', { pressed: true });
                break;
        }
        
        // Trigger general key down event
        this.triggerInputEvent('keyDown', {
            key: e.key,
            code: e.code,
            ctrlKey: e.ctrlKey,
            shiftKey: e.shiftKey,
            altKey: e.altKey,
            metaKey: e.metaKey,
            originalEvent: e
        });
    }

    /**
     * Handles key up events
     * @param {KeyboardEvent} e Keyboard event
     */
    handleKeyUp(e) {
        this.keys.delete(e.code);
        
        // Trigger key up event
        this.triggerInputEvent('keyUp', {
            key: e.key,
            code: e.code,
            ctrlKey: e.ctrlKey,
            shiftKey: e.shiftKey,
            altKey: e.altKey,
            metaKey: e.metaKey,
            originalEvent: e
        });
    }

    /**
     * Handles touch aim start events
     * @param {CustomEvent} e Touch event
     */
    handleAimStart(e) {
        const { position } = e.detail;
        this.startAiming(position);
    }

    /**
     * Handles touch aim update events
     * @param {CustomEvent} e Touch event
     */
    handleAimUpdate(e) {
        const { currentPos } = e.detail;
        this.updateAiming(currentPos);
    }

    /**
     * Handles touch shoot events
     * @param {CustomEvent} e Touch event
     */
    handleShoot(e) {
        const { endPos } = e.detail;
        this.endAiming(endPos);
    }

    /**
     * Handles touch aim cancel events
     * @param {CustomEvent} e Touch event
     */
    handleAimCancel(e) {
        this.cancelAiming();
    }

    /**
     * Updates mouse position
     * @param {Object} position Canvas position
     */
    updateMousePosition(position) {
        this.mousePos = position;
    }

    /**
     * Starts the aiming process
     * @param {Object} position Starting position
     */
    startAiming(position) {
        this.isAiming = true;
        this.aimStartPos = position;
        this.currentAimPos = position;
        
        // Trigger aim start event
        this.triggerInputEvent('aimStart', {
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
        
        // Check if we've moved enough to start showing aim
        const distance = Math.sqrt(aimVector.x * aimVector.x + aimVector.y * aimVector.y);
        if (distance < this.settings.dragThreshold) {
            return;
        }
        
        // Calculate power based on distance (normalize to 0-1)
        const maxDistance = 150; // Maximum aim distance for full power
        const power = Math.min(distance / maxDistance, 1) * this.settings.mouseSensitivity;
        
        // Calculate angle
        const angle = Math.atan2(aimVector.y, aimVector.x);
        
        // Trigger aim update event
        this.triggerInputEvent('aimUpdate', {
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
        
        // Only shoot if we've moved enough
        if (distance >= this.settings.dragThreshold) {
            const maxDistance = 150;
            const power = Math.min(distance / maxDistance, 1) * this.settings.mouseSensitivity;
            const angle = Math.atan2(aimVector.y, aimVector.x);
            
            // Trigger shoot event
            this.triggerInputEvent('shoot', {
                startPos: this.aimStartPos,
                endPos: position,
                aimVector: aimVector,
                power: power,
                angle: angle,
                distance: distance,
                deviceType: this.deviceDetector.isMobile ? 'mobile' : 'desktop'
            });
        }
        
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
        
        // Trigger aim cancel event
        this.triggerInputEvent('aimCancel');
    }

    /**
     * Checks if a key is currently pressed
     * @param {string} keyCode Key code to check
     * @returns {boolean} True if key is pressed
     */
    isKeyPressed(keyCode) {
        return this.keys.has(keyCode);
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
        const maxDistance = 150;
        const power = Math.min(distance / maxDistance, 1) * this.settings.mouseSensitivity;
        const angle = Math.atan2(aimVector.y, aimVector.x);
        
        return {
            startPos: this.aimStartPos,
            currentPos: this.currentAimPos,
            aimVector: aimVector,
            power: power,
            angle: angle,
            distance: distance,
            isAiming: this.isAiming
        };
    }

    /**
     * Gets current mouse position
     * @returns {Object} Mouse position
     */
    getMousePosition() {
        return this.mousePos;
    }

    /**
     * Triggers an input event
     * @param {string} eventType Event type
     * @param {Object} data Event data
     */
    triggerInputEvent(eventType, data = {}) {
        const event = new CustomEvent(`input${eventType.charAt(0).toUpperCase() + eventType.slice(1)}`, {
            detail: {
                ...data,
                inputHandler: this,
                timestamp: Date.now()
            }
        });
        window.dispatchEvent(event);
    }

    /**
     * Updates input settings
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
                localStorage.setItem('hoopshot_input_settings', JSON.stringify(this.settings));
            } catch (e) {
                console.warn('Could not save input settings:', e);
            }
        }
    }

    /**
     * Loads settings from localStorage
     */
    loadSettings() {
        if (this.deviceDetector.capabilities.localStorage) {
            try {
                const savedSettings = localStorage.getItem('hoopshot_input_settings');
                if (savedSettings) {
                    const parsed = JSON.parse(savedSettings);
                    this.settings = { ...this.settings, ...parsed };
                }
            } catch (e) {
                console.warn('Could not load input settings:', e);
            }
        }
    }

    /**
     * Enables or disables specific input types
     * @param {Object} inputTypes Input types to enable/disable
     */
    setInputEnabled(inputTypes) {
        const { mouse, keyboard, touch } = inputTypes;
        
        if (mouse !== undefined) {
            this.settings.enableMouse = mouse && !this.deviceDetector.isMobile;
        }
        
        if (keyboard !== undefined) {
            this.settings.enableKeyboard = keyboard && !this.deviceDetector.isMobile;
        }
        
        if (touch !== undefined) {
            this.settings.enableTouch = touch && this.deviceDetector.hasTouch;
        }
        
        this.saveSettings();
    }

    /**
     * Gets input capabilities
     * @returns {Object} Input capabilities
     */
    getCapabilities() {
        return {
            mouse: this.settings.enableMouse,
            keyboard: this.settings.enableKeyboard,
            touch: this.settings.enableTouch,
            hasTouch: this.deviceDetector.hasTouch,
            isMobile: this.deviceDetector.isMobile,
            isDesktop: this.deviceDetector.isDesktop
        };
    }

    /**
     * Destroys the input handler and removes event listeners
     */
    destroy() {
        // Remove mouse event listeners
        this.canvas.removeEventListener('mousedown', this.boundHandlers.mouseDown);
        this.canvas.removeEventListener('mousemove', this.boundHandlers.mouseMove);
        this.canvas.removeEventListener('mouseup', this.boundHandlers.mouseUp);
        this.canvas.removeEventListener('mouseleave', this.boundHandlers.mouseLeave);
        this.canvas.removeEventListener('contextmenu', this.boundHandlers.contextMenu);
        this.canvas.removeEventListener('wheel', this.boundHandlers.wheel);
        
        // Remove keyboard event listeners
        document.removeEventListener('keydown', this.boundHandlers.keyDown);
        document.removeEventListener('keyup', this.boundHandlers.keyUp);
        
        // Remove touch event listeners
        window.removeEventListener('touchAimStart', this.boundHandlers.aimStart);
        window.removeEventListener('touchAimUpdate', this.boundHandlers.aimUpdate);
        window.removeEventListener('touchShoot', this.boundHandlers.shoot);
        window.removeEventListener('touchAimCancel', this.boundHandlers.aimCancel);
        
        // Clear input state
        this.keys.clear();
        this.cancelAiming();
    }
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = InputHandler;
}
