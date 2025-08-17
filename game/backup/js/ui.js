/**
 * UI Module for Hoop Shot Master
 * Manages user interface elements, menus, and game HUD
 */

class UIManager {
    constructor() {
        console.log('UIManager: Constructor called');
        
        try {
            this.deviceDetector = window.deviceDetector;
            if (!this.deviceDetector) {
                console.error('UIManager: DeviceDetector not found');
                return;
            }
            console.log('UIManager: DeviceDetector found');
        } catch (error) {
            console.error('UIManager: Error accessing DeviceDetector:', error);
            return;
        }
        
        // UI elements
        this.elements = {
            loadingScreen: document.getElementById('loadingScreen'),
            loadingBar: document.getElementById('loadingBar'),
            mainMenu: document.getElementById('mainMenu'),
            instructionsScreen: document.getElementById('instructionsScreen'),
            settingsScreen: document.getElementById('settingsScreen'),
            gameCanvas: document.getElementById('gameCanvas'),
            gameUI: document.getElementById('gameUI'),
            pauseMenu: document.getElementById('pauseMenu'),
            gameOverScreen: document.getElementById('gameOverScreen'),
            
            // Menu buttons
            playBtn: document.getElementById('playBtn'),
            instructionsBtn: document.getElementById('instructionsBtn'),
            settingsBtn: document.getElementById('settingsBtn'),
            backFromInstructions: document.getElementById('backFromInstructions'),
            backFromSettings: document.getElementById('backFromSettings'),
            
            // Game UI
            scoreValue: document.getElementById('scoreValue'),
            levelValue: document.getElementById('levelValue'),
            pauseBtn: document.getElementById('pauseBtn'),
            powerMeter: document.getElementById('powerMeter'),
            powerFill: document.getElementById('powerFill'),
            
            // Pause menu buttons
            resumeBtn: document.getElementById('resumeBtn'),
            restartBtn: document.getElementById('restartBtn'),
            mainMenuBtn: document.getElementById('mainMenuBtn'),
            
            // Game over screen
            finalScore: document.getElementById('finalScore'),
            finalLevel: document.getElementById('finalLevel'),
            playAgainBtn: document.getElementById('playAgainBtn'),
            backToMenuBtn: document.getElementById('backToMenuBtn'),
            
            // Settings
            soundToggle: document.getElementById('soundToggle'),
            vibrationToggle: document.getElementById('vibrationToggle'),
            qualitySelect: document.getElementById('qualitySelect')
        };
        
        console.log('UIManager: Element check results:');
        Object.entries(this.elements).forEach(([name, element]) => {
            console.log(`  ${name}: ${element ? 'FOUND' : 'MISSING'}`);
        });
        
        // UI state
        this.currentScreen = 'loading';
        this.isTransitioning = false;
        this.gameData = {
            score: 0,
            level: 1,
            isPlaying: false,
            isPaused: false
        };
        
        // Settings
        this.settings = {
            sound: true,
            vibration: true,
            quality: 'medium'
        };
        
        // Animation timers
        this.animationTimers = new Map();
        
        // Initialize UI
        this.init();
    }

    /**
     * Initializes the UI system
     */
    init() {
        console.log('UI: Initializing...');
        console.log('UI: Elements check:', {
            loadingScreen: !!this.elements.loadingScreen,
            mainMenu: !!this.elements.mainMenu,
            gameCanvas: !!this.elements.gameCanvas,
            playBtn: !!this.elements.playBtn
        });
        
        this.setupEventListeners();
        this.loadSettings();
        this.updateSettingsUI();
        this.startLoadingAnimation();
        
        // Hide all screens except loading
        this.showScreen('loading');
        
        // Simulate loading
        this.simulateLoading();
        console.log('UI: Initialization complete');
    }

    /**
     * Sets up event listeners for UI elements
     */
    setupEventListeners() {
        // Menu navigation
        this.elements.playBtn?.addEventListener('click', () => this.onPlayClick());
        this.elements.instructionsBtn?.addEventListener('click', () => this.showScreen('instructions'));
        this.elements.settingsBtn?.addEventListener('click', () => this.showScreen('settings'));
        this.elements.backFromInstructions?.addEventListener('click', () => this.showScreen('mainMenu'));
        this.elements.backFromSettings?.addEventListener('click', () => this.showScreen('mainMenu'));
        
        // Game controls
        this.elements.pauseBtn?.addEventListener('click', () => this.onPauseClick());
        this.elements.resumeBtn?.addEventListener('click', () => this.onResumeClick());
        this.elements.restartBtn?.addEventListener('click', () => this.onRestartClick());
        this.elements.mainMenuBtn?.addEventListener('click', () => this.onMainMenuClick());
        
        // Game over screen
        this.elements.playAgainBtn?.addEventListener('click', () => this.onPlayAgainClick());
        this.elements.backToMenuBtn?.addEventListener('click', () => this.onBackToMenuClick());
        
        // Settings
        this.elements.soundToggle?.addEventListener('change', (e) => this.onSoundToggle(e.target.checked));
        this.elements.vibrationToggle?.addEventListener('change', (e) => this.onVibrationToggle(e.target.checked));
        this.elements.qualitySelect?.addEventListener('change', (e) => this.onQualityChange(e.target.value));
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
        
        // Touch-specific adjustments
        if (this.deviceDetector.isMobile) {
            this.setupMobileInteractions();
        }
    }

    /**
     * Sets up mobile-specific interactions
     */
    setupMobileInteractions() {
        // Add touch feedback to buttons
        const buttons = document.querySelectorAll('.menu-btn, .pause-btn');
        buttons.forEach(button => {
            button.addEventListener('touchstart', () => {
                button.style.transform = 'scale(0.95)';
            });
            
            button.addEventListener('touchend', () => {
                setTimeout(() => {
                    button.style.transform = '';
                }, 100);
            });
        });
        
        // Hide vibration setting on devices that don't support it
        if (!this.deviceDetector.capabilities.vibration) {
            const vibrationSetting = this.elements.vibrationToggle?.closest('.setting-item');
            if (vibrationSetting) {
                vibrationSetting.style.display = 'none';
            }
        }
    }

    /**
     * Handles keyboard shortcuts
     * @param {KeyboardEvent} e Keyboard event
     */
    handleKeyboardShortcuts(e) {
        switch (e.code) {
            case 'Escape':
                if (this.currentScreen === 'game' && this.gameData.isPlaying) {
                    this.onPauseClick();
                } else if (this.currentScreen === 'pause') {
                    this.onResumeClick();
                } else if (this.currentScreen !== 'mainMenu' && this.currentScreen !== 'loading') {
                    this.showScreen('mainMenu');
                }
                break;
                
            case 'Space':
                if (this.currentScreen === 'mainMenu') {
                    this.onPlayClick();
                } else if (this.currentScreen === 'gameOver') {
                    this.onPlayAgainClick();
                }
                break;
                
            case 'KeyR':
                if (this.currentScreen === 'game' || this.currentScreen === 'pause') {
                    this.onRestartClick();
                }
                break;
        }
    }

    /**
     * Shows a specific screen
     * @param {string} screenName Screen to show
     */
    showScreen(screenName) {
        console.log('UI: Showing screen:', screenName);
        if (this.isTransitioning) return;
        
        this.isTransitioning = true;
        
        // Hide current screen
        this.hideCurrentScreen();
        
        // Show new screen after a brief delay
        setTimeout(() => {
            this.currentScreen = screenName;
            
            // Hide all screens
            Object.values(this.elements).forEach(element => {
                if (element && element.classList.contains('menu-screen')) {
                    element.classList.add('hidden');
                }
            });
            
            // Show game canvas and UI for game screen
            if (screenName === 'game') {
                this.elements.gameCanvas?.classList.remove('hidden');
                this.elements.gameUI?.classList.remove('hidden');
            } else {
                this.elements.gameCanvas?.classList.add('hidden');
                this.elements.gameUI?.classList.add('hidden');
            }
            
            // Show the target screen
            switch (screenName) {
                case 'loading':
                    console.log('UI: Showing loading screen, element exists:', !!this.elements.loadingScreen);
                    this.elements.loadingScreen?.classList.remove('hidden');
                    break;
                case 'mainMenu':
                    console.log('UI: Showing main menu, element exists:', !!this.elements.mainMenu);
                    this.elements.mainMenu?.classList.remove('hidden');
                    this.elements.mainMenu?.classList.add('fade-in');
                    break;
                case 'instructions':
                    console.log('UI: Showing instructions, element exists:', !!this.elements.instructionsScreen);
                    this.elements.instructionsScreen?.classList.remove('hidden');
                    this.elements.instructionsScreen?.classList.add('fade-in');
                    break;
                case 'settings':
                    console.log('UI: Showing settings, element exists:', !!this.elements.settingsScreen);
                    this.elements.settingsScreen?.classList.remove('hidden');
                    this.elements.settingsScreen?.classList.add('fade-in');
                    break;
                case 'pause':
                    console.log('UI: Showing pause menu, element exists:', !!this.elements.pauseMenu);
                    this.elements.pauseMenu?.classList.remove('hidden');
                    this.elements.pauseMenu?.classList.add('fade-in');
                    break;
                case 'gameOver':
                    console.log('UI: Showing game over, element exists:', !!this.elements.gameOverScreen);
                    this.elements.gameOverScreen?.classList.remove('hidden');
                    this.elements.gameOverScreen?.classList.add('fade-in');
                    break;
                default:
                    console.warn('UI: Unknown screen name:', screenName);
            }
            
            this.isTransitioning = false;
            
            // Trigger screen change event
            this.triggerUIEvent('screenChanged', { screen: screenName });
        }, 150);
    }

    /**
     * Hides the current screen
     */
    hideCurrentScreen() {
        const currentElement = this.getCurrentScreenElement();
        if (currentElement) {
            currentElement.classList.add('fade-out');
            currentElement.classList.remove('fade-in');
        }
    }

    /**
     * Gets the current screen element
     * @returns {HTMLElement|null} Current screen element
     */
    getCurrentScreenElement() {
        switch (this.currentScreen) {
            case 'loading':
                return this.elements.loadingScreen;
            case 'mainMenu':
                return this.elements.mainMenu;
            case 'instructions':
                return this.elements.instructionsScreen;
            case 'settings':
                return this.elements.settingsScreen;
            case 'pause':
                return this.elements.pauseMenu;
            case 'gameOver':
                return this.elements.gameOverScreen;
            default:
                return null;
        }
    }

    /**
     * Starts the loading animation
     */
    startLoadingAnimation() {
        let progress = 0;
        const loadingInterval = setInterval(() => {
            progress += Math.random() * 15 + 5;
            if (progress >= 100) {
                progress = 100;
                clearInterval(loadingInterval);
            }
            
            if (this.elements.loadingBar) {
                this.elements.loadingBar.style.width = `${progress}%`;
            }
        }, 200);
        
        this.animationTimers.set('loading', loadingInterval);
    }

    /**
     * Simulates loading process
     */
    simulateLoading() {
        console.log('UI: Starting loading simulation...');
        // Simulate actual loading time (reduced for testing)
        setTimeout(() => {
            console.log('UI: Loading complete, transitioning to main menu...');
            this.showScreen('mainMenu');
        }, 1000);
    }

    /**
     * Updates the power meter
     * @param {number} power Power value (0-1)
     */
    updatePowerMeter(power) {
        if (!this.elements.powerFill) return;
        
        const percentage = Math.max(0, Math.min(100, power * 100));
        this.elements.powerFill.style.width = `${percentage}%`;
        
        // Show power meter when aiming
        if (power > 0) {
            this.elements.powerMeter?.classList.remove('hidden');
        } else {
            this.elements.powerMeter?.classList.add('hidden');
        }
    }

    /**
     * Updates the score display
     * @param {number} score Current score
     */
    updateScore(score) {
        this.gameData.score = score;
        if (this.elements.scoreValue) {
            this.elements.scoreValue.textContent = score.toString();
        }
    }

    /**
     * Updates the level display
     * @param {number} level Current level
     */
    updateLevel(level) {
        this.gameData.level = level;
        if (this.elements.levelValue) {
            this.elements.levelValue.textContent = level.toString();
        }
    }

    /**
     * Shows game over screen with final stats
     * @param {Object} stats Final game statistics
     */
    showGameOver(stats) {
        if (this.elements.finalScore) {
            this.elements.finalScore.textContent = stats.score.toString();
        }
        
        if (this.elements.finalLevel) {
            this.elements.finalLevel.textContent = stats.level.toString();
        }
        
        this.gameData.isPlaying = false;
        this.showScreen('gameOver');
    }

    /**
     * Play button click handler
     */
    onPlayClick() {
        this.gameData.isPlaying = true;
        this.gameData.isPaused = false;
        this.showScreen('game');
        this.triggerUIEvent('startGame');
    }

    /**
     * Pause button click handler
     */
    onPauseClick() {
        this.gameData.isPaused = true;
        this.showScreen('pause');
        this.triggerUIEvent('pauseGame');
    }

    /**
     * Resume button click handler
     */
    onResumeClick() {
        this.gameData.isPaused = false;
        this.showScreen('game');
        this.triggerUIEvent('resumeGame');
    }

    /**
     * Restart button click handler
     */
    onRestartClick() {
        this.gameData.isPlaying = true;
        this.gameData.isPaused = false;
        this.gameData.score = 0;
        this.gameData.level = 1;
        this.updateScore(0);
        this.updateLevel(1);
        this.showScreen('game');
        this.triggerUIEvent('restartGame');
    }

    /**
     * Main menu button click handler
     */
    onMainMenuClick() {
        this.gameData.isPlaying = false;
        this.gameData.isPaused = false;
        this.showScreen('mainMenu');
        this.triggerUIEvent('mainMenu');
    }

    /**
     * Play again button click handler
     */
    onPlayAgainClick() {
        this.onRestartClick();
    }

    /**
     * Back to menu button click handler
     */
    onBackToMenuClick() {
        this.onMainMenuClick();
    }

    /**
     * Sound toggle handler
     * @param {boolean} enabled Sound enabled state
     */
    onSoundToggle(enabled) {
        this.settings.sound = enabled;
        this.saveSettings();
        this.triggerUIEvent('soundToggle', { enabled });
    }

    /**
     * Vibration toggle handler
     * @param {boolean} enabled Vibration enabled state
     */
    onVibrationToggle(enabled) {
        this.settings.vibration = enabled;
        this.saveSettings();
        this.triggerUIEvent('vibrationToggle', { enabled });
    }

    /**
     * Quality setting change handler
     * @param {string} quality Quality setting
     */
    onQualityChange(quality) {
        this.settings.quality = quality;
        this.saveSettings();
        this.triggerUIEvent('qualityChange', { quality });
    }

    /**
     * Updates settings UI elements
     */
    updateSettingsUI() {
        if (this.elements.soundToggle) {
            this.elements.soundToggle.checked = this.settings.sound;
        }
        
        if (this.elements.vibrationToggle) {
            this.elements.vibrationToggle.checked = this.settings.vibration;
        }
        
        if (this.elements.qualitySelect) {
            this.elements.qualitySelect.value = this.settings.quality;
        }
    }

    /**
     * Shows a notification message
     * @param {string} message Message to show
     * @param {string} type Message type ('info', 'success', 'warning', 'error')
     * @param {number} duration Duration in milliseconds
     */
    showNotification(message, type = 'info', duration = 3000) {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Style the notification
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '15px 20px',
            backgroundColor: type === 'error' ? '#f44336' : 
                           type === 'warning' ? '#ff9800' :
                           type === 'success' ? '#4caf50' : '#2196f3',
            color: 'white',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 'bold',
            zIndex: '10000',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            transform: 'translateX(400px)',
            transition: 'transform 0.3s ease',
            maxWidth: '300px'
        });
        
        // Add to DOM
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 10);
        
        // Remove after duration
        setTimeout(() => {
            notification.style.transform = 'translateX(400px)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, duration);
    }

    /**
     * Triggers a UI event
     * @param {string} eventType Event type
     * @param {Object} data Event data
     */
    triggerUIEvent(eventType, data = {}) {
        const event = new CustomEvent(`ui${eventType.charAt(0).toUpperCase() + eventType.slice(1)}`, {
            detail: {
                ...data,
                ui: this,
                timestamp: Date.now()
            }
        });
        window.dispatchEvent(event);
    }

    /**
     * Saves settings to localStorage
     */
    saveSettings() {
        if (this.deviceDetector.capabilities.localStorage) {
            try {
                localStorage.setItem('hoopshot_ui_settings', JSON.stringify(this.settings));
            } catch (e) {
                console.warn('Could not save UI settings:', e);
            }
        }
    }

    /**
     * Loads settings from localStorage
     */
    loadSettings() {
        if (this.deviceDetector.capabilities.localStorage) {
            try {
                const savedSettings = localStorage.getItem('hoopshot_ui_settings');
                if (savedSettings) {
                    const parsed = JSON.parse(savedSettings);
                    this.settings = { ...this.settings, ...parsed };
                }
            } catch (e) {
                console.warn('Could not load UI settings:', e);
            }
        }
    }

    /**
     * Gets current game state
     * @returns {Object} Current game state
     */
    getGameState() {
        return { ...this.gameData };
    }

    /**
     * Gets current settings
     * @returns {Object} Current settings
     */
    getSettings() {
        return { ...this.settings };
    }

    /**
     * Destroys the UI manager and cleans up
     */
    destroy() {
        // Clear animation timers
        this.animationTimers.forEach(timer => clearInterval(timer));
        this.animationTimers.clear();
        
        // Remove event listeners would go here if needed
        // (In this case, they're mostly inline and will be cleaned up with the DOM)
    }
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UIManager;
}
