/**
 * Physics Engine for Hoop Shot Master
 * Handles ball physics, collision detection, and realistic basketball mechanics
 */

class PhysicsEngine {
    constructor(canvasWidth, canvasHeight) {
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.deviceDetector = window.deviceDetector;
        
        // Physics constants (adjustable for different performance tiers)
        this.constants = this.getPhysicsConstants();
        
        // World settings
        this.gravity = this.constants.gravity;
        this.airResistance = this.constants.airResistance;
        this.bounceDamping = this.constants.bounceDamping;
        this.friction = this.constants.friction;
        
        // Ball properties
        this.ball = {
            x: 0,
            y: 0,
            velocityX: 0,
            velocityY: 0,
            radius: 25,
            mass: 1,
            isActive: false,
            rotation: 0,
            rotationSpeed: 0,
            trail: [], // For visual trail effect
            bounceCount: 0
        };
        
        // Hoop properties (will be set by game)
        this.hoop = {
            x: 0,
            y: 0,
            width: 100,
            height: 20,
            rimThickness: 5,
            netLength: 80,
            backboardX: 0,
            backboardY: 0,
            backboardWidth: 20,
            backboardHeight: 120
        };
        
        // Collision detection properties
        this.collisionPoints = [];
        this.lastCollisionTime = 0;
        
        // Performance optimization
        this.updateInterval = this.getUpdateInterval();
        this.lastUpdateTime = 0;
    }

    /**
     * Gets physics constants based on device performance
     * @returns {Object} Physics constants
     */
    getPhysicsConstants() {
        const tier = this.deviceDetector.performanceTier;
        
        const baseConstants = {
            gravity: 0.4,           // Gravity strength
            airResistance: 0.99,    // Air resistance multiplier
            bounceDamping: 0.7,     // Energy loss on bounce
            friction: 0.95,         // Surface friction
            maxVelocity: 20,        // Maximum velocity
            minVelocity: 0.1,       // Minimum velocity (below this, ball stops)
            trailLength: 10         // Number of trail points
        };
        
        // Adjust for performance
        switch (tier) {
            case 'low':
                return {
                    ...baseConstants,
                    trailLength: 5,
                    airResistance: 0.98 // Simplified physics
                };
            case 'medium':
                return {
                    ...baseConstants,
                    trailLength: 8
                };
            case 'high':
            default:
                return {
                    ...baseConstants,
                    trailLength: 15
                };
        }
    }

    /**
     * Gets update interval based on device performance
     * @returns {number} Update interval in milliseconds
     */
    getUpdateInterval() {
        const frameRate = this.deviceDetector.getOptimalFrameRate();
        return 1000 / frameRate;
    }

    /**
     * Updates canvas dimensions
     * @param {number} width Canvas width
     * @param {number} height Canvas height
     */
    updateCanvasDimensions(width, height) {
        this.canvasWidth = width;
        this.canvasHeight = height;
    }

    /**
     * Sets hoop properties
     * @param {Object} hoopData Hoop configuration
     */
    setHoop(hoopData) {
        this.hoop = { ...this.hoop, ...hoopData };
    }

    /**
     * Shoots the ball with given parameters
     * @param {Object} shotData Shot parameters
     */
    shoot(shotData) {
        const { startX, startY, angle, power, deviceType } = shotData;
        
        // Calculate initial velocity based on angle and power
        const maxPower = deviceType === 'mobile' ? 15 : 18;
        const velocityMagnitude = power * maxPower;
        
        // Set ball properties
        this.ball.x = startX;
        this.ball.y = startY;
        this.ball.velocityX = Math.cos(angle) * velocityMagnitude;
        this.ball.velocityY = Math.sin(angle) * velocityMagnitude;
        this.ball.isActive = true;
        this.ball.rotation = 0;
        this.ball.rotationSpeed = velocityMagnitude * 0.1;
        this.ball.bounceCount = 0;
        this.ball.trail = [];
        
        // Add initial trail point
        this.addTrailPoint();
        
        // Reset collision tracking
        this.collisionPoints = [];
        this.lastCollisionTime = 0;
    }

    /**
     * Updates physics simulation
     * @param {number} deltaTime Time since last update
     */
    update(deltaTime) {
        if (!this.ball.isActive) return;
        
        // Performance throttling
        const now = Date.now();
        if (now - this.lastUpdateTime < this.updateInterval) {
            return;
        }
        this.lastUpdateTime = now;
        
        // Apply gravity
        this.ball.velocityY += this.gravity * deltaTime;
        
        // Apply air resistance
        this.ball.velocityX *= this.airResistance;
        this.ball.velocityY *= this.airResistance;
        
        // Update position
        this.ball.x += this.ball.velocityX * deltaTime;
        this.ball.y += this.ball.velocityY * deltaTime;
        
        // Update rotation
        this.ball.rotation += this.ball.rotationSpeed * deltaTime;
        
        // Add trail point
        this.addTrailPoint();
        
        // Check collisions
        this.checkCollisions();
        
        // Check if ball is out of bounds or too slow
        this.checkBallState();
    }

    /**
     * Adds a point to the ball's trail
     */
    addTrailPoint() {
        this.ball.trail.push({
            x: this.ball.x,
            y: this.ball.y,
            time: Date.now()
        });
        
        // Limit trail length
        if (this.ball.trail.length > this.constants.trailLength) {
            this.ball.trail.shift();
        }
    }

    /**
     * Checks for collisions with hoop and boundaries
     */
    checkCollisions() {
        // Check boundary collisions
        this.checkBoundaryCollisions();
        
        // Check hoop collisions
        this.checkHoopCollisions();
        
        // Check backboard collision
        this.checkBackboardCollision();
    }

    /**
     * Checks for boundary collisions
     */
    checkBoundaryCollisions() {
        const { x, y, radius } = this.ball;
        
        // Left and right boundaries
        if (x - radius <= 0) {
            this.ball.x = radius;
            this.ball.velocityX = -this.ball.velocityX * this.bounceDamping;
            this.onBounce('left-wall');
        } else if (x + radius >= this.canvasWidth) {
            this.ball.x = this.canvasWidth - radius;
            this.ball.velocityX = -this.ball.velocityX * this.bounceDamping;
            this.onBounce('right-wall');
        }
        
        // Bottom boundary (ground)
        if (y + radius >= this.canvasHeight) {
            this.ball.y = this.canvasHeight - radius;
            this.ball.velocityY = -this.ball.velocityY * this.bounceDamping;
            this.ball.velocityX *= this.friction; // Apply friction on ground
            this.onBounce('ground');
        }
        
        // Top boundary (ceiling)
        if (y - radius <= 0) {
            this.ball.y = radius;
            this.ball.velocityY = -this.ball.velocityY * this.bounceDamping;
            this.onBounce('ceiling');
        }
    }

    /**
     * Checks for collisions with the hoop
     */
    checkHoopCollisions() {
        const { x, y, radius } = this.ball;
        const { x: hoopX, y: hoopY, width, height, rimThickness } = this.hoop;
        
        // Check rim collision (top edge)
        if (this.isCollidingWithRim(x, y, radius, hoopX, hoopY, width, rimThickness)) {
            this.handleRimCollision();
            return;
        }
        
        // Check if ball passes through hoop (scoring)
        if (this.isPassingThroughHoop(x, y, radius, hoopX, hoopY, width)) {
            this.onScore();
            return;
        }
    }

    /**
     * Checks if ball is colliding with the rim
     * @param {number} ballX Ball X position
     * @param {number} ballY Ball Y position
     * @param {number} ballRadius Ball radius
     * @param {number} hoopX Hoop X position
     * @param {number} hoopY Hoop Y position
     * @param {number} hoopWidth Hoop width
     * @param {number} rimThickness Rim thickness
     * @returns {boolean} True if colliding with rim
     */
    isCollidingWithRim(ballX, ballY, ballRadius, hoopX, hoopY, hoopWidth, rimThickness) {
        // Check collision with left rim edge
        const leftRimX = hoopX - hoopWidth / 2;
        const leftRimY = hoopY;
        if (this.circleRectCollision(ballX, ballY, ballRadius, leftRimX, leftRimY, rimThickness, rimThickness)) {
            return true;
        }
        
        // Check collision with right rim edge
        const rightRimX = hoopX + hoopWidth / 2 - rimThickness;
        const rightRimY = hoopY;
        if (this.circleRectCollision(ballX, ballY, ballRadius, rightRimX, rightRimY, rimThickness, rimThickness)) {
            return true;
        }
        
        return false;
    }

    /**
     * Checks if ball is passing through the hoop (scoring)
     * @param {number} ballX Ball X position
     * @param {number} ballY Ball Y position
     * @param {number} ballRadius Ball radius
     * @param {number} hoopX Hoop X position
     * @param {number} hoopY Hoop Y position
     * @param {number} hoopWidth Hoop width
     * @returns {boolean} True if passing through hoop
     */
    isPassingThroughHoop(ballX, ballY, ballRadius, hoopX, hoopY, hoopWidth) {
        // Ball must be moving downward and within hoop boundaries
        if (this.ball.velocityY > 0 && 
            ballX > hoopX - hoopWidth / 2 + ballRadius && 
            ballX < hoopX + hoopWidth / 2 - ballRadius &&
            ballY > hoopY && 
            ballY < hoopY + 50) { // Give some leeway below rim
            return true;
        }
        
        return false;
    }

    /**
     * Handles rim collision
     */
    handleRimCollision() {
        // Determine which side of rim was hit
        const hoopCenterX = this.hoop.x;
        const ballCenterX = this.ball.x;
        
        if (ballCenterX < hoopCenterX) {
            // Hit left rim
            this.ball.velocityX = Math.abs(this.ball.velocityX) * -0.8;
            this.ball.velocityY *= 0.6;
        } else {
            // Hit right rim
            this.ball.velocityX = Math.abs(this.ball.velocityX) * 0.8;
            this.ball.velocityY *= 0.6;
        }
        
        this.onBounce('rim');
    }

    /**
     * Checks for backboard collision
     */
    checkBackboardCollision() {
        const { x, y, radius } = this.ball;
        const { backboardX, backboardY, backboardWidth, backboardHeight } = this.hoop;
        
        if (this.circleRectCollision(x, y, radius, backboardX, backboardY, backboardWidth, backboardHeight)) {
            // Bounce off backboard
            this.ball.velocityX = -this.ball.velocityX * this.bounceDamping;
            this.ball.velocityY *= 0.9;
            
            // Adjust position to prevent sticking
            if (this.ball.velocityX > 0) {
                this.ball.x = backboardX - radius - 1;
            } else {
                this.ball.x = backboardX + backboardWidth + radius + 1;
            }
            
            this.onBounce('backboard');
        }
    }

    /**
     * Checks collision between circle and rectangle
     * @param {number} circleX Circle X position
     * @param {number} circleY Circle Y position
     * @param {number} radius Circle radius
     * @param {number} rectX Rectangle X position
     * @param {number} rectY Rectangle Y position
     * @param {number} rectWidth Rectangle width
     * @param {number} rectHeight Rectangle height
     * @returns {boolean} True if collision detected
     */
    circleRectCollision(circleX, circleY, radius, rectX, rectY, rectWidth, rectHeight) {
        // Find closest point on rectangle to circle center
        const closestX = Math.max(rectX, Math.min(circleX, rectX + rectWidth));
        const closestY = Math.max(rectY, Math.min(circleY, rectY + rectHeight));
        
        // Calculate distance between circle center and closest point
        const distanceX = circleX - closestX;
        const distanceY = circleY - closestY;
        const distanceSquared = distanceX * distanceX + distanceY * distanceY;
        
        return distanceSquared < (radius * radius);
    }

    /**
     * Checks ball state and determines if it should stop
     */
    checkBallState() {
        const speed = Math.sqrt(this.ball.velocityX * this.ball.velocityX + this.ball.velocityY * this.ball.velocityY);
        
        // Stop ball if moving too slowly
        if (speed < this.constants.minVelocity) {
            this.stopBall();
            return;
        }
        
        // Stop ball if it's been out of bounds too long
        if (this.ball.y > this.canvasHeight + 100) {
            this.stopBall();
            return;
        }
        
        // Stop ball if it's been active too long (prevent infinite bouncing)
        if (this.ball.bounceCount > 10) {
            this.stopBall();
            return;
        }
    }

    /**
     * Stops the ball and marks it as inactive
     */
    stopBall() {
        this.ball.isActive = false;
        this.ball.velocityX = 0;
        this.ball.velocityY = 0;
        this.ball.rotationSpeed = 0;
        
        this.onBallStop();
    }

    /**
     * Called when ball bounces
     * @param {string} surface Surface that was hit
     */
    onBounce(surface) {
        this.ball.bounceCount++;
        this.lastCollisionTime = Date.now();
        
        // Add collision point for visual effects
        this.collisionPoints.push({
            x: this.ball.x,
            y: this.ball.y,
            surface: surface,
            time: Date.now()
        });
        
        // Trigger bounce event
        const event = new CustomEvent('ballBounce', {
            detail: {
                surface: surface,
                position: { x: this.ball.x, y: this.ball.y },
                velocity: { x: this.ball.velocityX, y: this.ball.velocityY },
                bounceCount: this.ball.bounceCount
            }
        });
        window.dispatchEvent(event);
    }

    /**
     * Called when ball scores
     */
    onScore() {
        this.ball.isActive = false;
        
        // Trigger score event
        const event = new CustomEvent('ballScore', {
            detail: {
                position: { x: this.ball.x, y: this.ball.y },
                velocity: { x: this.ball.velocityX, y: this.ball.velocityY }
            }
        });
        window.dispatchEvent(event);
    }

    /**
     * Called when ball stops moving
     */
    onBallStop() {
        // Trigger ball stop event
        const event = new CustomEvent('ballStop', {
            detail: {
                position: { x: this.ball.x, y: this.ball.y },
                bounceCount: this.ball.bounceCount
            }
        });
        window.dispatchEvent(event);
    }

    /**
     * Gets current ball state
     * @returns {Object} Ball state
     */
    getBallState() {
        return {
            ...this.ball,
            speed: Math.sqrt(this.ball.velocityX * this.ball.velocityX + this.ball.velocityY * this.ball.velocityY)
        };
    }

    /**
     * Gets collision points for visual effects
     * @returns {Array} Array of collision points
     */
    getCollisionPoints() {
        // Remove old collision points
        const now = Date.now();
        this.collisionPoints = this.collisionPoints.filter(point => now - point.time < 1000);
        
        return this.collisionPoints;
    }

    /**
     * Resets the physics engine
     */
    reset() {
        this.ball.isActive = false;
        this.ball.x = 0;
        this.ball.y = 0;
        this.ball.velocityX = 0;
        this.ball.velocityY = 0;
        this.ball.rotation = 0;
        this.ball.rotationSpeed = 0;
        this.ball.bounceCount = 0;
        this.ball.trail = [];
        this.collisionPoints = [];
        this.lastCollisionTime = 0;
    }
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PhysicsEngine;
}
