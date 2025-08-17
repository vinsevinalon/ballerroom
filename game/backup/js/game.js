/**
 * Main Game Module for Hoop Shot Master
 * Coordinates all game systems and manages the game loop
 */

class Game {
    constructor() {
        console.log('Game: Constructor called');
        
        try {
            this.deviceDetector = window.deviceDetector;
            if (!this.deviceDetector) {
                console.error('Game: DeviceDetector not found on window object');
                return;
            }
            console.log('Game: DeviceDetector found');
        } catch (error) {
            console.error('Game: Error accessing DeviceDetector:', error);
            return;
        }
        
        // Game state
        this.state = {
            isRunning: false,
            isPaused: false,
            isLoading: true,
            currentLevel: 1,
            score: 0,
            shots: 0,
            hits: 0,
            gameMode: 'normal' // normal, practice, challenge
        };
        
        // Game objects
        this.ball = null;
        this.hoop = null;
        this.background = null;
        
        // Core systems
        this.canvas = null;
        this.responsiveCanvas = null;
        this.touchHandler = null;
        this.physics = null;
        this.input = null;
        this.ui = null;
        this.audio = null;
        
        // Game timing
        this.lastFrameTime = 0;
        this.deltaTime = 0;
        this.targetFPS = this.deviceDetector.getOptimalFrameRate();
        this.frameInterval = 1000 / this.targetFPS;
        
        // Game settings
        this.settings = {
            sound: true,
            vibration: true,
            quality: 'medium',
            showTrajectory: true,
            showFPS: false
        };
        
        // Performance tracking
        this.performance = {
            frameCount: 0,
            fpsHistory: [],
            lastFPSUpdate: 0
        };
        
        // Initialize game
        try {
            console.log('Game: Calling init...');
            this.init();
        } catch (error) {
            console.error('Game: Error during initialization:', error);
        }
    }

    /**
     * Initializes the game
     */
    async init() {
        try {
            console.log('Game: Starting initialization...');
            console.log('Game: Initializing Hoop Shot Master...');
            this.deviceDetector.logDeviceInfo();
            
            // Initialize canvas and responsive system
            this.canvas = document.getElementById('gameCanvas');
            this.responsiveCanvas = new ResponsiveCanvas(this.canvas, document.getElementById('gameContainer'));
            
            // Initialize touch handler for mobile devices
            if (this.deviceDetector.hasTouch) {
                this.touchHandler = new TouchHandler(this.canvas, this.responsiveCanvas);
            }
            
            // Initialize input system
            this.input = new InputHandler(this.canvas, this.responsiveCanvas, this.touchHandler);
            
            // Initialize UI system
            this.ui = new UIManager();
            console.log('Game: Initializing UI...');
            this.ui.init();
            
            // Initialize physics
            this.physics = new PhysicsEngine(
                this.responsiveCanvas.scaledWidth,
                this.responsiveCanvas.scaledHeight
            );
            
            // Initialize audio system
            await this.initAudio();
            
            // Load settings
            this.loadSettings();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Initialize game objects
            this.initGameObjects();
            
            // Start game loop
            this.startGameLoop();
            
            console.log('Game initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize game:', error);
            this.ui?.showNotification('Failed to initialize game', 'error');
        }
    }

    /**
     * Initializes the audio system
     */
    async initAudio() {
        this.audio = {
            context: null,
            sounds: {},
            enabled: this.settings.sound
        };
        
        // Initialize Web Audio API if available
        if (this.deviceDetector.capabilities.webAudio) {
            try {
                this.audio.context = new (window.AudioContext || window.webkitAudioContext)();
            } catch (e) {
                console.warn('Web Audio API not available:', e);
            }
        }
        
        // Load sound effects (placeholder - would load actual audio files in a real implementation)
        this.audio.sounds = {
            shoot: { loaded: false },
            bounce: { loaded: false },
            score: { loaded: false },
            miss: { loaded: false }
        };
    }

    /**
     * Sets up event listeners
     */
    setupEventListeners() {
        // UI events
        window.addEventListener('uiStartGame', () => this.startGame());
        window.addEventListener('uiPauseGame', () => this.pauseGame());
        window.addEventListener('uiResumeGame', () => this.resumeGame());
        window.addEventListener('uiRestartGame', () => this.restartGame());
        window.addEventListener('uiMainMenu', () => this.goToMainMenu());
        window.addEventListener('uiSoundToggle', (e) => this.toggleSound(e.detail.enabled));
        window.addEventListener('uiVibrationToggle', (e) => this.toggleVibration(e.detail.enabled));
        window.addEventListener('uiQualityChange', (e) => this.changeQuality(e.detail.quality));
        
        // Input events
        window.addEventListener('inputAimStart', (e) => this.onAimStart(e.detail));
        window.addEventListener('inputAimUpdate', (e) => this.onAimUpdate(e.detail));
        window.addEventListener('inputShoot', (e) => this.onShoot(e.detail));
        window.addEventListener('inputAimCancel', () => this.onAimCancel());
        
        // Physics events
        window.addEventListener('ballBounce', (e) => this.onBallBounce(e.detail));
        window.addEventListener('ballScore', (e) => this.onBallScore(e.detail));
        window.addEventListener('ballStop', (e) => this.onBallStop(e.detail));
        
        // Canvas resize events
        window.addEventListener('canvasResize', (e) => this.onCanvasResize(e.detail));
        
        // Page visibility events
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.state.isRunning) {
                this.pauseGame();
            }
        });
        
        // Window focus events
        window.addEventListener('blur', () => {
            if (this.state.isRunning) {
                this.pauseGame();
            }
        });
    }

    /**
     * Initializes game objects
     */
    initGameObjects() {
        const canvasWidth = this.responsiveCanvas.scaledWidth;
        const canvasHeight = this.responsiveCanvas.scaledHeight;
        
        // Initialize hoop
        this.hoop = {
            x: canvasWidth * 0.8,
            y: canvasHeight * 0.3,
            width: this.responsiveCanvas.scaleValue(100),
            height: this.responsiveCanvas.scaleValue(20),
            rimThickness: this.responsiveCanvas.scaleValue(5),
            netLength: this.responsiveCanvas.scaleValue(80),
            backboardX: canvasWidth * 0.8 + this.responsiveCanvas.scaleValue(50),
            backboardY: canvasHeight * 0.2,
            backboardWidth: this.responsiveCanvas.scaleValue(20),
            backboardHeight: this.responsiveCanvas.scaleValue(120)
        };
        
        // Initialize ball starting position
        this.ball = {
            startX: canvasWidth * 0.2,
            startY: canvasHeight * 0.8,
            radius: this.responsiveCanvas.scaleValue(25)
        };
        
        // Configure physics
        this.physics.setHoop(this.hoop);
    }

    /**
     * Starts the game loop
     */
    startGameLoop() {
        const gameLoop = (currentTime) => {
            if (!this.state.isRunning) {
                this.deltaTime = currentTime - this.lastFrameTime;
                this.lastFrameTime = currentTime;
                
                // Continue loop even when not running for UI animations
                requestAnimationFrame(gameLoop);
                return;
            }
            
            // Calculate delta time
            this.deltaTime = currentTime - this.lastFrameTime;
            this.lastFrameTime = currentTime;
            
            // Skip frame if too little time has passed (framerate limiting)
            if (this.deltaTime < this.frameInterval) {
                requestAnimationFrame(gameLoop);
                return;
            }
            
            // Update game
            this.update(this.deltaTime);
            
            // Render game
            this.render();
            
            // Update performance tracking
            this.updatePerformanceTracking();
            
            // Continue loop
            requestAnimationFrame(gameLoop);
        };
        
        requestAnimationFrame(gameLoop);
    }

    /**
     * Updates the game state
     * @param {number} deltaTime Time since last update
     */
    update(deltaTime) {
        if (this.state.isPaused) return;
        
        // Update physics
        this.physics.update(deltaTime);
        
        // Update aim visualization
        this.updateAimVisualization();
        
        // Check level progression
        this.checkLevelProgression();
    }

    /**
     * Renders the game
     */
    render() {
        const ctx = this.responsiveCanvas.ctx;
        
        // Begin frame
        this.responsiveCanvas.beginFrame();
        
        // Draw background
        this.drawBackground(ctx);
        
        // Draw hoop
        this.drawHoop(ctx);
        
        // Draw ball
        this.drawBall(ctx);
        
        // Draw trajectory if aiming
        this.drawTrajectory(ctx);
        
        // Draw effects
        this.drawEffects(ctx);
        
        // Draw debug info if enabled
        if (this.settings.showFPS) {
            this.drawDebugInfo(ctx);
        }
        
        // End frame
        this.responsiveCanvas.endFrame();
    }

    /**
     * Draws the background
     * @param {CanvasRenderingContext2D} ctx Canvas context
     */
    drawBackground(ctx) {
        const width = this.responsiveCanvas.scaledWidth;
        const height = this.responsiveCanvas.scaledHeight;
        
        // Sky gradient
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, '#87CEEB');
        gradient.addColorStop(0.7, '#98D8E8');
        gradient.addColorStop(1, '#90EE90');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        
        // Ground
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(0, height * 0.9, width, height * 0.1);
        
        // Court lines (simplified)
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = this.responsiveCanvas.scaleValue(2);
        ctx.beginPath();
        ctx.moveTo(0, height * 0.9);
        ctx.lineTo(width, height * 0.9);
        ctx.stroke();
    }

    /**
     * Draws the basketball hoop
     * @param {CanvasRenderingContext2D} ctx Canvas context
     */
    drawHoop(ctx) {
        const hoop = this.hoop;
        
        // Draw backboard
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(hoop.backboardX, hoop.backboardY, hoop.backboardWidth, hoop.backboardHeight);
        
        // Draw backboard outline
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = this.responsiveCanvas.scaleValue(2);
        ctx.strokeRect(hoop.backboardX, hoop.backboardY, hoop.backboardWidth, hoop.backboardHeight);
        
        // Draw rim
        ctx.strokeStyle = '#FF6600';
        ctx.lineWidth = hoop.rimThickness;
        ctx.beginPath();
        ctx.moveTo(hoop.x - hoop.width / 2, hoop.y);
        ctx.lineTo(hoop.x + hoop.width / 2, hoop.y);
        ctx.stroke();
        
        // Draw rim edges
        ctx.fillStyle = '#FF6600';
        ctx.fillRect(hoop.x - hoop.width / 2 - hoop.rimThickness/2, hoop.y - hoop.rimThickness/2, hoop.rimThickness, hoop.rimThickness);
        ctx.fillRect(hoop.x + hoop.width / 2 - hoop.rimThickness/2, hoop.y - hoop.rimThickness/2, hoop.rimThickness, hoop.rimThickness);
        
        // Draw net (simplified)
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = this.responsiveCanvas.scaleValue(1);
        const netSegments = 8;
        for (let i = 0; i <= netSegments; i++) {
            const x = hoop.x - hoop.width / 2 + (i / netSegments) * hoop.width;
            ctx.beginPath();
            ctx.moveTo(x, hoop.y);
            ctx.lineTo(x + Math.sin(i) * 5, hoop.y + hoop.netLength);
            ctx.stroke();
        }
    }

    /**
     * Draws the basketball
     * @param {CanvasRenderingContext2D} ctx Canvas context
     */
    drawBall(ctx) {
        const ballState = this.physics.getBallState();
        
        if (!ballState.isActive) {
            // Draw ball at starting position
            const x = this.ball.startX;
            const y = this.ball.startY;
            const radius = this.ball.radius;
            
            this.drawBallSprite(ctx, x, y, radius, 0);
        } else {
            // Draw active ball
            this.drawBallSprite(ctx, ballState.x, ballState.y, ballState.radius, ballState.rotation);
            
            // Draw trail if enabled
            if (this.settings.quality !== 'low') {
                this.drawBallTrail(ctx, ballState.trail);
            }
        }
    }

    /**
     * Draws the ball sprite
     * @param {CanvasRenderingContext2D} ctx Canvas context
     * @param {number} x X position
     * @param {number} y Y position
     * @param {number} radius Ball radius
     * @param {number} rotation Ball rotation
     */
    drawBallSprite(ctx, x, y, radius, rotation) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        
        // Ball body
        ctx.fillStyle = '#FF6600';
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Ball lines
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = this.responsiveCanvas.scaleValue(2);
        
        // Curved lines
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.8, -Math.PI / 4, Math.PI / 4);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.8, Math.PI * 3/4, Math.PI * 5/4);
        ctx.stroke();
        
        // Horizontal line
        ctx.beginPath();
        ctx.moveTo(-radius * 0.8, 0);
        ctx.lineTo(radius * 0.8, 0);
        ctx.stroke();
        
        ctx.restore();
    }

    /**
     * Draws the ball trail
     * @param {CanvasRenderingContext2D} ctx Canvas context
     * @param {Array} trail Trail points
     */
    drawBallTrail(ctx, trail) {
        if (!trail || trail.length < 2) return;
        
        ctx.strokeStyle = 'rgba(255, 102, 0, 0.3)';
        ctx.lineWidth = this.responsiveCanvas.scaleValue(3);
        ctx.lineCap = 'round';
        
        ctx.beginPath();
        for (let i = 0; i < trail.length - 1; i++) {
            const alpha = i / trail.length;
            ctx.globalAlpha = alpha * 0.5;
            
            if (i === 0) {
                ctx.moveTo(trail[i].x, trail[i].y);
            } else {
                ctx.lineTo(trail[i].x, trail[i].y);
            }
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
    }

    /**
     * Draws the trajectory line when aiming
     * @param {CanvasRenderingContext2D} ctx Canvas context
     */
    drawTrajectory(ctx) {
        if (!this.settings.showTrajectory) return;
        
        const aimData = this.input.getAimData() || this.touchHandler?.getAimData();
        if (!aimData || aimData.distance < 10) return;
        
        const { startPos, currentPos, power } = aimData;
        
        // Calculate trajectory line
        const lineLength = power * 100;
        const dx = currentPos.x - startPos.x;
        const dy = currentPos.y - startPos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 0) {
            const dirX = dx / distance;
            const dirY = dy / distance;
            
            // Draw trajectory line
            ctx.strokeStyle = `rgba(255, 140, 66, ${Math.min(power, 0.8)})`;
            ctx.lineWidth = this.responsiveCanvas.scaleValue(3);
            ctx.lineCap = 'round';
            
            ctx.beginPath();
            ctx.moveTo(startPos.x, startPos.y);
            ctx.lineTo(startPos.x + dirX * lineLength, startPos.y + dirY * lineLength);
            ctx.stroke();
            
            // Draw trajectory dots
            const dotCount = Math.floor(lineLength / 20);
            for (let i = 1; i <= dotCount; i++) {
                const t = i / dotCount;
                const dotX = startPos.x + dirX * lineLength * t;
                const dotY = startPos.y + dirY * lineLength * t;
                
                ctx.fillStyle = `rgba(255, 140, 66, ${(1 - t) * power})`;
                ctx.beginPath();
                ctx.arc(dotX, dotY, this.responsiveCanvas.scaleValue(2), 0, Math.PI * 2);
                ctx.fill();
            }
        }
        
        // Update power meter
        this.ui.updatePowerMeter(power);
    }

    /**
     * Draws visual effects
     * @param {CanvasRenderingContext2D} ctx Canvas context
     */
    drawEffects(ctx) {
        // Draw collision effects
        const collisionPoints = this.physics.getCollisionPoints();
        collisionPoints.forEach(point => {
            const age = Date.now() - point.time;
            const maxAge = 500;
            const alpha = Math.max(0, 1 - age / maxAge);
            
            if (alpha > 0) {
                ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
                ctx.beginPath();
                ctx.arc(point.x, point.y, this.responsiveCanvas.scaleValue(10) * alpha, 0, Math.PI * 2);
                ctx.fill();
            }
        });
    }

    /**
     * Draws debug information
     * @param {CanvasRenderingContext2D} ctx Canvas context
     */
    drawDebugInfo(ctx) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(10, 10, 200, 100);
        
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `${this.responsiveCanvas.scaleValue(12)}px Arial`;
        ctx.textAlign = 'left';
        
        const fps = this.getCurrentFPS();
        const ballState = this.physics.getBallState();
        
        ctx.fillText(`FPS: ${fps}`, 20, 30);
        ctx.fillText(`Ball Active: ${ballState.isActive}`, 20, 50);
        ctx.fillText(`Ball Speed: ${ballState.speed.toFixed(2)}`, 20, 70);
        ctx.fillText(`Performance: ${this.deviceDetector.performanceTier}`, 20, 90);
    }

    /**
     * Updates aim visualization
     */
    updateAimVisualization() {
        const aimData = this.input.getAimData() || this.touchHandler?.getAimData();
        
        if (!aimData) {
            this.ui.updatePowerMeter(0);
        }
    }

    /**
     * Checks for level progression
     */
    checkLevelProgression() {
        // Simple level progression based on score
        const newLevel = Math.floor(this.state.score / 100) + 1;
        if (newLevel > this.state.currentLevel) {
            this.state.currentLevel = newLevel;
            this.ui.updateLevel(this.state.currentLevel);
            this.ui.showNotification(`Level ${this.state.currentLevel}!`, 'success');
        }
    }

    /**
     * Updates performance tracking
     */
    updatePerformanceTracking() {
        this.performance.frameCount++;
        
        const now = Date.now();
        if (now - this.performance.lastFPSUpdate >= 1000) {
            const fps = this.performance.frameCount;
            this.performance.fpsHistory.push(fps);
            
            if (this.performance.fpsHistory.length > 60) {
                this.performance.fpsHistory.shift();
            }
            
            this.performance.frameCount = 0;
            this.performance.lastFPSUpdate = now;
        }
    }

    /**
     * Gets current FPS
     * @returns {number} Current FPS
     */
    getCurrentFPS() {
        if (this.performance.fpsHistory.length === 0) return 0;
        return this.performance.fpsHistory[this.performance.fpsHistory.length - 1];
    }

    /**
     * Event handlers
     */
    onAimStart(data) {
        // Aiming started
    }

    onAimUpdate(data) {
        // Aiming updated
    }

    onShoot(data) {
        const { startPos, power, angle, deviceType } = data;
        
        // Shoot the ball
        this.physics.shoot({
            startX: startPos.x,
            startY: startPos.y,
            angle: angle,
            power: power,
            deviceType: deviceType
        });
        
        this.state.shots++;
        
        // Play shoot sound
        this.playSound('shoot');
        
        // Vibrate on mobile
        if (this.settings.vibration && this.deviceDetector.isMobile) {
            navigator.vibrate?.(50);
        }
    }

    onAimCancel() {
        this.ui.updatePowerMeter(0);
    }

    onBallBounce(data) {
        this.playSound('bounce');
        
        // Light vibration on bounce
        if (this.settings.vibration && this.deviceDetector.isMobile) {
            navigator.vibrate?.(20);
        }
    }

    onBallScore(data) {
        this.state.score += 10;
        this.state.hits++;
        this.ui.updateScore(this.state.score);
        this.ui.showNotification('+10 Points!', 'success', 1500);
        
        this.playSound('score');
        
        // Strong vibration on score
        if (this.settings.vibration && this.deviceDetector.isMobile) {
            navigator.vibrate?.([100, 50, 100]);
        }
    }

    onBallStop(data) {
        if (this.state.shots > 0 && this.state.hits / this.state.shots < 1) {
            this.playSound('miss');
        }
    }

    onCanvasResize(data) {
        // Update physics dimensions
        this.physics.updateCanvasDimensions(data.width, data.height);
        
        // Reinitialize game objects with new scale
        this.initGameObjects();
    }

    /**
     * Game control methods
     */
    startGame() {
        this.state.isRunning = true;
        this.state.isPaused = false;
        this.state.score = 0;
        this.state.shots = 0;
        this.state.hits = 0;
        this.state.currentLevel = 1;
        
        this.ui.updateScore(0);
        this.ui.updateLevel(1);
        
        this.physics.reset();
    }

    pauseGame() {
        this.state.isPaused = true;
    }

    resumeGame() {
        this.state.isPaused = false;
    }

    restartGame() {
        this.startGame();
    }

    goToMainMenu() {
        this.state.isRunning = false;
        this.state.isPaused = false;
        this.physics.reset();
    }

    /**
     * Settings methods
     */
    toggleSound(enabled) {
        this.settings.sound = enabled;
        this.audio.enabled = enabled;
        this.saveSettings();
    }

    toggleVibration(enabled) {
        this.settings.vibration = enabled;
        this.saveSettings();
    }

    changeQuality(quality) {
        this.settings.quality = quality;
        
        // Apply quality settings
        const qualitySettings = this.deviceDetector.getOptimalQuality();
        // Apply settings based on quality level
        
        this.saveSettings();
    }

    /**
     * Audio methods
     */
    playSound(soundName) {
        if (!this.audio.enabled || !this.audio.sounds[soundName]) return;
        
        // Placeholder for actual sound playback
        // In a real implementation, this would play the actual sound file
        console.log(`Playing sound: ${soundName}`);
    }

    /**
     * Settings persistence
     */
    saveSettings() {
        if (this.deviceDetector.capabilities.localStorage) {
            try {
                localStorage.setItem('hoopshot_game_settings', JSON.stringify(this.settings));
            } catch (e) {
                console.warn('Could not save game settings:', e);
            }
        }
    }

    loadSettings() {
        if (this.deviceDetector.capabilities.localStorage) {
            try {
                const savedSettings = localStorage.getItem('hoopshot_game_settings');
                if (savedSettings) {
                    const parsed = JSON.parse(savedSettings);
                    this.settings = { ...this.settings, ...parsed };
                }
            } catch (e) {
                console.warn('Could not load game settings:', e);
            }
        }
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, creating game instance...');
    try {
        window.game = new Game();
        console.log('Game instance created successfully:', window.game);
    } catch (error) {
        console.error('Failed to create game instance:', error);
    }
});

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Game;
}
