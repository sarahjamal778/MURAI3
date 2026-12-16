// js/controls.js - Roblox-Style Third-Person Character & Camera Controller
class PlayerController {
    constructor(camera, avatar, scene, colliders = []) {
        this.camera = camera;
        this.avatar = avatar;
        this.scene = scene;
        this.colliders = colliders;

        // Player physics & state
        this.velocity = new THREE.Vector3();
        this.moveSpeed = 4.8;
        this.sprintSpeed = 7.2;
        this.isSprinting = false;
        this.isGrounded = true;
        this.verticalVelocity = 0;
        this.gravity = -18.0;
        this.jumpForce = 6.5;

        // Camera Orbit relative to avatar
        this.cameraDistance = 4.8;
        this.cameraYaw = 0;
        this.cameraPitch = 0.35; // radians above horizontal
        this.minPitch = -0.15;
        this.maxPitch = 1.25;
        this.isDraggingMouse = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;

        // Input state
        this.keys = {
            forward: false,
            backward: false,
            left: false,
            right: false,
            jump: false,
            interact: false
        };

        // Touch virtual joystick
        this.touchMove = { x: 0, y: 0 };
        this.touchActive = false;

        // Proximity detection target
        this.proximityTarget = null;
        this.proximityDistance = 2.8;

        this.initInputListeners();
    }

    initInputListeners() {
        // Keyboard inputs
        window.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            switch (e.code) {
                case 'KeyW':
                case 'ArrowUp':
                    this.keys.forward = true; break;
                case 'KeyS':
                case 'ArrowDown':
                    this.keys.backward = true; break;
                case 'KeyA':
                case 'ArrowLeft':
                    this.keys.left = true; break;
                case 'KeyD':
                case 'ArrowRight':
                    this.keys.right = true; break;
                case 'Space':
                    if (this.isGrounded) {
                        this.verticalVelocity = this.jumpForce;
                        this.isGrounded = false;
                    }
                    this.keys.jump = true;
                    break;
                case 'ShiftLeft':
                case 'ShiftRight':
                    this.isSprinting = true; break;
                case 'KeyE':
                    this.triggerInteraction(); break;
            }
        });

        window.addEventListener('keyup', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            switch (e.code) {
                case 'KeyW':
                case 'ArrowUp':
                    this.keys.forward = false; break;
                case 'KeyS':
                case 'ArrowDown':
                    this.keys.backward = false; break;
                case 'KeyA':
                case 'ArrowLeft':
                    this.keys.left = false; break;
                case 'KeyD':
                case 'ArrowRight':
                    this.keys.right = false; break;
                case 'Space':
                    this.keys.jump = false; break;
                case 'ShiftLeft':
                case 'ShiftRight':
                    this.isSprinting = false; break;
            }
        });

        // Mouse Drag Orbit Controls
        const canvas = document.getElementById('webgl-canvas') || window;
        window.addEventListener('mousedown', (e) => {
            // Drag camera on right click or left click on 3D view
            if (e.target.tagName === 'CANVAS') {
                this.isDraggingMouse = true;
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
            }
        });

        window.addEventListener('mousemove', (e) => {
            if (!this.isDraggingMouse) return;
            const deltaX = e.clientX - this.lastMouseX;
            const deltaY = e.clientY - this.lastMouseY;
            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;

            this.cameraYaw -= deltaX * 0.007;
            this.cameraPitch = Math.max(this.minPitch, Math.min(this.maxPitch, this.cameraPitch + deltaY * 0.006));
        });

        window.addEventListener('mouseup', () => {
            this.isDraggingMouse = false;
        });

        // Mouse Wheel Zoom
        window.addEventListener('wheel', (e) => {
            this.cameraDistance = Math.max(2.2, Math.min(8.5, this.cameraDistance + e.deltaY * 0.004));
        }, { passive: true });
    }

    triggerInteraction() {
        if (this.proximityTarget && window.onProximityInteract) {
            window.onProximityInteract(this.proximityTarget);
        }
    }

    setProximityTarget(targetMesh, label = 'Patient', onInteract = null) {
        this.proximityTarget = { mesh: targetMesh, label: label, callback: onInteract };
    }

    update(delta) {
        const avatarGroup = this.avatar.group;

        // Calculate movement direction relative to camera yaw
        let moveX = 0;
        let moveZ = 0;

        if (this.keys.forward) moveZ += 1;
        if (this.keys.backward) moveZ -= 1;
        if (this.keys.left) moveX -= 1;
        if (this.keys.right) moveX += 1;

        if (this.touchActive) {
            moveX = this.touchMove.x;
            moveZ = -this.touchMove.y;
        }

        const isMoving = Math.abs(moveX) > 0.05 || Math.abs(moveZ) > 0.05;
        const currentSpeed = this.isSprinting ? this.sprintSpeed : this.moveSpeed;

        if (isMoving) {
            // Calculate movement vector in world space aligned with camera forward view
            // Camera looks towards (-sin(yaw), -cos(yaw)), so forward is away from camera
            const worldMoveX = -moveZ * Math.sin(this.cameraYaw) - moveX * Math.cos(this.cameraYaw);
            const worldMoveZ = -moveZ * Math.cos(this.cameraYaw) + moveX * Math.sin(this.cameraYaw);

            // Normalize diagonal movement speed
            const len = Math.hypot(worldMoveX, worldMoveZ);
            const normX = len > 0 ? worldMoveX / len : 0;
            const normZ = len > 0 ? worldMoveZ / len : 0;

            const dx = normX * currentSpeed * delta;
            const dz = normZ * currentSpeed * delta;

            const nextX = avatarGroup.position.x + dx;
            const nextZ = avatarGroup.position.z + dz;

            // Simple boundary wall collision check
            if (nextX > -17.5 && nextX < 21.5 && nextZ > -14.5 && nextZ < 18.5) {
                avatarGroup.position.x = nextX;
                avatarGroup.position.z = nextZ;
            }

            // Smoothly rotate avatar mesh to face movement direction
            const targetRotation = Math.atan2(normX, normZ);
            let currentRotation = avatarGroup.rotation.y;
            // Shortest angle difference
            let diff = targetRotation - currentRotation;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;
            avatarGroup.rotation.y += diff * Math.min(1.0, delta * 12);
        }

        // Vertical Gravity & Jump
        if (!this.isGrounded) {
            this.verticalVelocity += this.gravity * delta;
            avatarGroup.position.y += this.verticalVelocity * delta;

            if (avatarGroup.position.y <= 0) {
                avatarGroup.position.y = 0;
                this.verticalVelocity = 0;
                this.isGrounded = true;
            }
        }

        // Update Avatar Walking / Idle procedural animation
        this.avatar.update(delta, isMoving, this.isSprinting ? 1.4 : 1.0);

        // Update Camera Position to follow avatar smoothly
        const targetPos = avatarGroup.position.clone().add(new THREE.Vector3(0, 1.4, 0));

        // Spherical offset from target based on yaw and pitch
        const camX = targetPos.x + this.cameraDistance * Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch);
        const camY = targetPos.y + this.cameraDistance * Math.sin(this.cameraPitch);
        const camZ = targetPos.z + this.cameraDistance * Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch);

        this.camera.position.set(camX, camY, camZ);
        this.camera.lookAt(targetPos);

        // Check Proximity to Patient or equipment
        this.checkProximity(avatarGroup.position);
    }

    checkProximity(playerPos) {
        if (!this.proximityTarget || !this.proximityTarget.mesh) {
            this.updatePromptUI(false);
            return;
        }

        const targetPos = new THREE.Vector3();
        this.proximityTarget.mesh.getWorldPosition(targetPos);
        const dist = playerPos.distanceTo(targetPos);

        if (dist <= this.proximityDistance) {
            this.updatePromptUI(true, this.proximityTarget.label);
        } else {
            this.updatePromptUI(false);
        }
    }

    updatePromptUI(visible, label = 'Patient') {
        const promptEl = document.getElementById('interaction-prompt');
        if (!promptEl) return;
        if (visible) {
            promptEl.classList.remove('hidden');
            const labelEl = document.getElementById('prompt-label');
            if (labelEl) labelEl.textContent = `Press [E] or Click to speak with ${label}`;
        } else {
            promptEl.classList.add('hidden');
        }
    }
}

window.PlayerController = PlayerController;
