// js/avatar.js - Procedural 3D Roblox-style Avatars for MRI Radiography Simulation
class RobloxAvatar {
    constructor(isPlayer = false, profile = {}) {
        this.isPlayer = isPlayer;
        this.profile = Object.assign({
            name: isPlayer ? 'Student Radiographer' : 'Patient',
            skinColor: 0xffd5b3,
            shirtColor: isPlayer ? 0x1b4965 : 0x2b5876,
            pantsColor: isPlayer ? 0x2c3e50 : 0x333333,
            hairColor: isPlayer ? 0x2c1d11 : 0x3d2314,
            hairStyle: 'short',
            height: 1.0,
            gownColor: 0x5dade2
        }, profile);

        this.group = new THREE.Group();
        this.state = 'idle'; // 'idle', 'walking', 'sitting', 'lying'
        this.walkCycle = 0;
        this.isSpeaking = false;
        this.speechTimer = 0;
        this.mouthOpen = false;

        this.accessories = {
            earplugs: null,
            headphones: null,
            squeezeBall: null,
            coil: null
        };

        this.buildAvatar();
        this.buildOverheadUI();
    }

    createFaceTexture(isSpeaking = false) {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');

        // Base skin color
        const hex = '#' + this.profile.skinColor.toString(16).padStart(6, '0');
        ctx.fillStyle = hex;
        ctx.fillRect(0, 0, 256, 256);

        const isFemale = (this.profile.gender === 'Female');
        const age = Number(this.profile.age || 30);
        const isChild = (age <= 12);
        const isElderly = (age >= 65);

        // Eyes (larger & brighter for paediatric patients)
        ctx.fillStyle = '#111111';
        const eyeRX = isChild ? 16 : 14;
        const eyeRY = isChild ? 23 : 20;
        ctx.beginPath();
        ctx.ellipse(75, 110, eyeRX, eyeRY, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(181, 110, eyeRX, eyeRY, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eye highlights
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(71, 101, isChild ? 7 : 6, 0, Math.PI * 2);
        ctx.arc(177, 101, isChild ? 7 : 6, 0, Math.PI * 2);
        ctx.fill();

        // Subtle feminine eyelashes
        if (isFemale && !this.isPlayer) {
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(60, 96); ctx.lineTo(50, 88);
            ctx.moveTo(64, 92); ctx.lineTo(56, 82);
            ctx.moveTo(196, 96); ctx.lineTo(206, 88);
            ctx.moveTo(192, 92); ctx.lineTo(200, 82);
            ctx.stroke();
        }

        // Eyebrows (silver-grey for elderly, softer for females/children)
        ctx.strokeStyle = isElderly ? '#64748b' : '#2d1808';
        ctx.lineWidth = isFemale ? 4 : 5;
        ctx.beginPath();
        ctx.moveTo(60, 82);
        ctx.quadraticCurveTo(76, 76, 92, 82);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(164, 82);
        ctx.quadraticCurveTo(180, 76, 196, 82);
        ctx.stroke();

        // Gentle forehead/cheek age lines for elderly patients (65+)
        if (isElderly) {
            ctx.strokeStyle = 'rgba(120, 85, 65, 0.28)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(96, 56); ctx.lineTo(160, 56);
            ctx.moveTo(104, 64); ctx.lineTo(152, 64);
            ctx.moveTo(52, 118); ctx.lineTo(44, 124);
            ctx.moveTo(204, 118); ctx.lineTo(212, 124);
            ctx.stroke();
        }

        // Cheeks blush
        ctx.fillStyle = isChild ? 'rgba(255, 110, 140, 0.35)' : (isFemale ? 'rgba(255, 100, 120, 0.28)' : 'rgba(255, 100, 100, 0.18)');
        ctx.beginPath();
        ctx.arc(58, 142, isChild ? 20 : 17, 0, Math.PI * 2);
        ctx.arc(198, 142, isChild ? 20 : 17, 0, Math.PI * 2);
        ctx.fill();

        // Mouth (with visible metallic orthodontic dental braces if profile.hasBraces)
        if (isSpeaking) {
            ctx.fillStyle = '#6b1111';
            ctx.beginPath();
            ctx.ellipse(128, 175, 22, 16, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#e86a82';
            ctx.beginPath();
            ctx.arc(128, 184, 12, 0, Math.PI);
            ctx.fill();
        } else if (this.profile.hasBraces) {
            // Grinning smile showing teeth & metallic dental braces (Case 7 Adam, 12M)
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#331100';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(98, 160, 60, 22, 9);
            ctx.fill();
            ctx.stroke();
            // Metallic orthodontic archwire & silver brackets
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(100, 171);
            ctx.lineTo(156, 171);
            ctx.stroke();
            ctx.fillStyle = '#94a3b8';
            for (let bx = 106; bx <= 148; bx += 10) {
                ctx.fillRect(bx - 3, 167, 6, 8);
            }
        } else {
            // Friendly smile (soft rose lip tint for females)
            ctx.strokeStyle = isFemale ? '#b84a62' : '#331100';
            ctx.lineWidth = isFemale ? 5.5 : 5;
            ctx.beginPath();
            ctx.arc(128, 155, 24, 0.2 * Math.PI, 0.8 * Math.PI);
            ctx.stroke();
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        return texture;
    }

    createTorsoTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');

        if (this.isPlayer) {
            // Radiographer Scrubs & White Coat
            ctx.fillStyle = '#2b7a78'; // Teal scrubs
            ctx.fillRect(0, 0, 256, 256);

            // Lab coat lapels
            ctx.fillStyle = '#f8f9fa';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(80, 0);
            ctx.lineTo(50, 256);
            ctx.lineTo(0, 256);
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(256, 0);
            ctx.lineTo(176, 0);
            ctx.lineTo(206, 256);
            ctx.lineTo(256, 256);
            ctx.fill();

            // V-neck scrub opening
            ctx.fillStyle = '#17252a';
            ctx.beginPath();
            ctx.moveTo(90, 0);
            ctx.lineTo(128, 60);
            ctx.lineTo(166, 0);
            ctx.fill();

            // Stethoscope around neck
            ctx.strokeStyle = '#222222';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.arc(128, 70, 45, 0.2 * Math.PI, 0.8 * Math.PI);
            ctx.stroke();

            // Chest ID Badge
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(170, 70, 45, 60);
            ctx.strokeStyle = '#888888';
            ctx.lineWidth = 2;
            ctx.strokeRect(170, 70, 45, 60);

            // Photo on badge
            ctx.fillStyle = '#3aafa9';
            ctx.fillRect(175, 75, 35, 25);
            // Badge lines
            ctx.fillStyle = '#333333';
            ctx.fillRect(175, 108, 35, 4);
            ctx.fillRect(175, 116, 25, 4);

            // Pocket with pen
            ctx.fillStyle = '#222222';
            ctx.fillRect(60, 95, 4, 30);
            ctx.fillStyle = '#e74c3c'; // Red pen top
            ctx.fillRect(59, 90, 6, 8);
        } else {
            // Patient clothing (normal civilian or hospital gown)
            const colorHex = '#' + (this.isGown ? this.profile.gownColor : this.profile.shirtColor).toString(16).padStart(6, '0');
            ctx.fillStyle = colorHex;
            ctx.fillRect(0, 0, 256, 256);

            if (this.isGown) {
                // Hospital gown pattern / ties
                ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
                for (let y = 20; y < 256; y += 40) {
                    for (let x = 20; x < 256; x += 40) {
                        ctx.beginPath();
                        ctx.arc(x, y, 6, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
                // Gown neckline
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 6;
                ctx.beginPath();
                ctx.arc(128, 10, 50, 0, Math.PI);
                ctx.stroke();
            } else {
                // Civilian collar / buttons
                ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
                ctx.fillRect(124, 0, 8, 256);
                for (let y = 60; y < 240; y += 45) {
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.arc(128, y, 5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        return texture;
    }

    buildAvatar() {
        const skinMat = new THREE.MeshLambertMaterial({ color: this.profile.skinColor });
        this.faceTextureNormal = this.createFaceTexture(false);
        this.faceTextureSpeaking = this.createFaceTexture(true);

        // Top & back head materials: for player (wearing scrub cap), match cap color seamlessly
        const topHeadColor = this.isPlayer ? 0x2b7a78 : this.profile.hairColor;
        const backHeadColor = this.isPlayer ? 0x2b7a78 : this.profile.hairColor;

        // Materials for head cube: [right (+X), left (-X), top (+Y), bottom (-Y), front (+Z), back (-Z)]
        this.headMaterials = [
            skinMat,
            skinMat,
            new THREE.MeshLambertMaterial({ color: topHeadColor }),
            skinMat,
            new THREE.MeshLambertMaterial({ map: this.faceTextureNormal }),   // Front face
            new THREE.MeshLambertMaterial({ color: backHeadColor })
        ];

        // Head cube (0.55m)
        const headGeo = new THREE.BoxGeometry(0.55, 0.55, 0.55);
        this.head = new THREE.Mesh(headGeo, this.headMaterials);
        this.head.position.y = 1.6;
        this.head.castShadow = true;
        this.group.add(this.head);

        // Blocky Roblox Ears on the sides
        const earGeo = new THREE.BoxGeometry(0.04, 0.09, 0.07);
        const leftEar = new THREE.Mesh(earGeo, skinMat);
        leftEar.position.set(-0.28, 0.0, 0.0);
        const rightEar = new THREE.Mesh(earGeo, skinMat);
        rightEar.position.set(0.28, 0.0, 0.0);
        this.head.add(leftEar);
        this.head.add(rightEar);

        if (this.isPlayer) {
            // ==========================================
            // RADIOGRAPHY STUDENT: Medical Scrub Cap
            // (Completely eliminates glitching / Z-fighting)
            // ==========================================
            const capGroup = new THREE.Group();

            // 1. Cap Dome / Crown (smoothly covers top & upper head)
            const capCrownGeo = new THREE.BoxGeometry(0.574, 0.25, 0.574);
            const capCrownMat = new THREE.MeshLambertMaterial({ color: 0x2b7a78 });
            const capCrown = new THREE.Mesh(capCrownGeo, capCrownMat);
            capCrown.position.y = 0.165;
            capCrown.castShadow = true;
            capGroup.add(capCrown);

            // 2. Folded Elastic Brim / Headband
            const capBrimGeo = new THREE.BoxGeometry(0.588, 0.075, 0.588);
            const capBrimMat = new THREE.MeshLambertMaterial({ color: 0x205a58 });
            const capBrim = new THREE.Mesh(capBrimGeo, capBrimMat);
            capBrim.position.y = 0.055;
            capBrim.castShadow = true;
            capGroup.add(capBrim);

            // 3. Medical Cross Insignia on Front of Scrub Cap
            const crossMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
            const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.01), crossMat);
            crossH.position.set(0, 0.055, 0.298);
            const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.08, 0.01), crossMat);
            crossV.position.set(0, 0.055, 0.298);
            capGroup.add(crossH);
            capGroup.add(crossV);

            // 4. Surgical Cap Tie Knot & Straps at the Back
            const knotGeo = new THREE.BoxGeometry(0.10, 0.055, 0.05);
            const knot = new THREE.Mesh(knotGeo, capBrimMat);
            knot.position.set(0, 0.055, -0.298);
            capGroup.add(knot);

            const tailGeo = new THREE.BoxGeometry(0.032, 0.12, 0.018);
            const leftTail = new THREE.Mesh(tailGeo, capBrimMat);
            leftTail.position.set(-0.035, -0.01, -0.305);
            leftTail.rotation.z = 0.15;
            const rightTail = new THREE.Mesh(tailGeo, capBrimMat);
            rightTail.position.set(0.035, -0.01, -0.305);
            rightTail.rotation.z = -0.15;
            capGroup.add(leftTail);
            capGroup.add(rightTail);

            // 5. Hair Sideburns Peeking beside ears (clean & non-overlapping)
            const sbGeo = new THREE.BoxGeometry(0.015, 0.08, 0.05);
            const sbMat = new THREE.MeshLambertMaterial({ color: this.profile.hairColor });
            const leftSb = new THREE.Mesh(sbGeo, sbMat);
            leftSb.position.set(-0.282, 0.015, 0.04);
            const rightSb = new THREE.Mesh(sbGeo, sbMat);
            rightSb.position.set(0.282, 0.015, 0.04);
            capGroup.add(leftSb);
            capGroup.add(rightSb);

            this.head.add(capGroup);
            this.scrubCap = capGroup;
        } else {
            // PATIENT / GUARDIAN AVATAR: Dynamic Hair / Hijab / Glasses matching Gender & Age
            this.buildPatientHeadFeatures();
        }

        // Torso
        this.torsoTexture = this.createTorsoTexture();
        const torsoMatFront = new THREE.MeshLambertMaterial({ map: this.torsoTexture });
        const torsoMatSide = new THREE.MeshLambertMaterial({
            color: this.isPlayer ? 0x2b7a78 : (this.isGown ? this.profile.gownColor : this.profile.shirtColor)
        });
        const torsoMaterials = [torsoMatSide, torsoMatSide, torsoMatSide, torsoMatSide, torsoMatFront, torsoMatSide];

        const torsoGeo = new THREE.BoxGeometry(0.75, 0.85, 0.42);
        this.torso = new THREE.Mesh(torsoGeo, torsoMaterials);
        this.torso.position.y = 0.95;
        this.torso.castShadow = true;
        this.group.add(this.torso);

        // Limbs & Pivots (Roblox articulated joints)
        const armGeo = new THREE.BoxGeometry(0.32, 0.8, 0.32);
        armGeo.translate(0, -0.35, 0); // Center pivot at shoulder

        const legGeo = new THREE.BoxGeometry(0.34, 0.85, 0.34);
        legGeo.translate(0, -0.4, 0); // Center pivot at hip

        this.armMat = new THREE.MeshLambertMaterial({
            color: this.isPlayer ? 0xf8f9fa : (this.isGown ? this.profile.gownColor : this.profile.shirtColor)
        });
        this.pantsMat = new THREE.MeshLambertMaterial({
            color: this.isPlayer ? 0x2c3e50 : (this.isGown ? this.profile.gownColor : this.profile.pantsColor)
        });

        // Left Arm
        this.leftArmPivot = new THREE.Group();
        this.leftArmPivot.position.set(-0.55, 1.3, 0);
        this.leftArm = new THREE.Mesh(armGeo, this.armMat);
        this.leftArm.castShadow = true;
        this.leftArmPivot.add(this.leftArm);
        this.group.add(this.leftArmPivot);

        // Right Arm
        this.rightArmPivot = new THREE.Group();
        this.rightArmPivot.position.set(0.55, 1.3, 0);
        this.rightArm = new THREE.Mesh(armGeo, this.armMat);
        this.rightArm.castShadow = true;
        this.rightArmPivot.add(this.rightArm);
        this.group.add(this.rightArmPivot);

        // Left Leg
        this.leftLegPivot = new THREE.Group();
        this.leftLegPivot.position.set(-0.2, 0.52, 0);
        this.leftLeg = new THREE.Mesh(legGeo, this.pantsMat);
        this.leftLeg.castShadow = true;
        this.leftLegPivot.add(this.leftLeg);
        this.group.add(this.leftLegPivot);

        // Right Leg
        this.rightLegPivot = new THREE.Group();
        this.rightLegPivot.position.set(0.2, 0.52, 0);
        this.rightLeg = new THREE.Mesh(legGeo, this.pantsMat);
        this.rightLeg.castShadow = true;
        this.rightLegPivot.add(this.rightLeg);
        this.group.add(this.rightLegPivot);

        // Apply age/gender height scaling & optional arm tattoo
        this.buildArmTattooIfNeeded();
        if (!this.isPlayer) {
            const hScale = this.profile.height || 1.0;
            this.group.scale.setScalar(hScale);
        }
    }

    buildPatientHeadFeatures() {
        if (this.hair) {
            this.head.remove(this.hair);
            this.hair = null;
        }
        if (this.glassesGroup) {
            this.head.remove(this.glassesGroup);
            this.glassesGroup = null;
        }

        const hairGroup = new THREE.Group();
        const style = this.profile.hairStyle || 'short';
        const hairMat = new THREE.MeshLambertMaterial({ color: this.profile.hairColor || 0x2c1d11 });

        if (style === 'hijab') {
            // Modest Malay Hijab / Tudung draping smoothly around crown, sides, back, and chin/neck
            const hijabCol = this.profile.hijabColor || 0x4f7d78;
            const hijabMat = new THREE.MeshLambertMaterial({ color: hijabCol });
            const innerCapMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

            // Inner under-scarf hairline band
            const innerCap = new THREE.Mesh(new THREE.BoxGeometry(0.565, 0.08, 0.06), innerCapMat);
            innerCap.position.set(0, 0.21, 0.255);
            hairGroup.add(innerCap);

            // Outer hijab crown & rear drape
            const crown = new THREE.Mesh(new THREE.BoxGeometry(0.61, 0.22, 0.61), hijabMat);
            crown.position.set(0, 0.19, -0.02);
            crown.castShadow = true;
            hairGroup.add(crown);

            const backDrape = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.58, 0.16), hijabMat);
            backDrape.position.set(0, -0.04, -0.25);
            backDrape.castShadow = true;
            hairGroup.add(backDrape);

            // Left & right cheek/temple scarf panels framing face cleanly
            for (let side of [-1, 1]) {
                const sideDrape = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.44), hijabMat);
                sideDrape.position.set(side * 0.275, -0.02, -0.04);
                hairGroup.add(sideDrape);
            }

            // Modest chin / neck scarf wrap
            const neckWrap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.34), hijabMat);
            neckWrap.position.set(0, -0.26, 0.04);
            hairGroup.add(neckWrap);
        } else if (style === 'pigtails') {
            // Cute 5-year-old paediatric girl hair with bangs & twin pigtails + pink bows!
            const crown = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.20, 0.58), hairMat);
            crown.position.y = 0.19;
            hairGroup.add(crown);

            const back = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.26, 0.12), hairMat);
            back.position.set(0, 0.03, -0.24);
            hairGroup.add(back);

            const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.08), hairMat);
            bangs.position.set(0, 0.16, 0.25);
            hairGroup.add(bangs);

            const bowMat = new THREE.MeshLambertMaterial({ color: 0xf472b6 });
            for (let side of [-1, 1]) {
                const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.14), hairMat);
                tail.position.set(side * 0.34, 0.06, -0.06);
                tail.rotation.z = side * 0.28;
                hairGroup.add(tail);

                const bow = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), bowMat);
                bow.scale.set(1.2, 0.75, 0.8);
                bow.position.set(side * 0.31, 0.18, -0.04);
                hairGroup.add(bow);
            }
        } else if (style === 'bob') {
            // Sleek female bob framing cheeks & nape (Case 4 Mei Ling Wong, 31F)
            const crown = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.20, 0.59), hairMat);
            crown.position.y = 0.19;
            hairGroup.add(crown);

            const back = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.44, 0.14), hairMat);
            back.position.set(0, -0.04, -0.24);
            hairGroup.add(back);

            const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.08), hairMat);
            bangs.position.set(0, 0.15, 0.25);
            hairGroup.add(bangs);

            for (let side of [-1, 1]) {
                const sideLock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.40, 0.24), hairMat);
                sideLock.position.set(side * 0.275, -0.03, -0.08);
                hairGroup.add(sideLock);
            }
        } else if (style === 'elderly_bun') {
            // Soft silver-white elderly hair with neat rear bun (Case 8 Margaret, 72F)
            const crown = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.21, 0.59), hairMat);
            crown.position.y = 0.19;
            hairGroup.add(crown);

            const back = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.28, 0.13), hairMat);
            back.position.set(0, 0.02, -0.24);
            hairGroup.add(back);

            const bun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), hairMat);
            bun.position.set(0, 0.06, -0.34);
            hairGroup.add(bun);

            const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.08), hairMat);
            bangs.position.set(0, 0.15, 0.25);
            hairGroup.add(bangs);
        } else {
            // Standard short male / boy hair
            const crown = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.58), hairMat);
            crown.position.y = 0.18;
            crown.castShadow = true;
            hairGroup.add(crown);

            const back = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.20, 0.12), hairMat);
            back.position.set(0, 0.05, -0.23);
            hairGroup.add(back);

            const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 0.09), hairMat);
            bangs.position.set(0, 0.12, 0.245);
            hairGroup.add(bangs);

            const sbGeo = new THREE.BoxGeometry(0.02, 0.12, 0.08);
            const leftSb = new THREE.Mesh(sbGeo, hairMat);
            leftSb.position.set(-0.282, 0.03, 0.03);
            const rightSb = new THREE.Mesh(sbGeo, hairMat);
            rightSb.position.set(0.282, 0.03, 0.03);
            hairGroup.add(leftSb);
            hairGroup.add(rightSb);
        }

        this.head.add(hairGroup);
        this.hair = hairGroup;

        // Optional wireframe reading glasses (Case 8 Margaret, 72F — removed on gown change)
        if (this.profile.hasGlasses && !this.isGown) {
            const gGroup = new THREE.Group();
            const frameMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 });
            for (let sx of [-0.11, 0.11]) {
                const rim = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.008, 8, 18), frameMat);
                rim.position.set(sx, 0.02, 0.285);
                gGroup.add(rim);
            }
            const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.012), frameMat);
            bridge.position.set(0, 0.02, 0.285);
            gGroup.add(bridge);
            this.head.add(gGroup);
            this.glassesGroup = gGroup;
        }
    }

    buildArmTattooIfNeeded() {
        if (this.tattooMesh && this.rightArm) {
            this.rightArm.remove(this.tattooMesh);
            this.tattooMesh = null;
        }
        if (this.profile.hasArmTattoo && this.rightArm) {
            // Visible dark-ink forearm tattoo band on right arm (Case 4 Mei Ling Wong, 31F)
            const tattooMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
            const band = new THREE.Mesh(new THREE.BoxGeometry(0.328, 0.18, 0.328), tattooMat);
            band.position.set(0, -0.52, 0);
            this.rightArm.add(band);
            this.tattooMesh = band;
        }
    }

    rebuildAppearance(newProfile = {}) {
        this.isGown = false;
        this.profile = Object.assign({
            name: this.isPlayer ? 'Student Radiographer' : 'Patient',
            gender: 'Male',
            age: 30,
            skinColor: 0xffd5b3,
            shirtColor: 0x2b5876,
            pantsColor: 0x333333,
            hairColor: 0x3d2314,
            hairStyle: 'short',
            hijabColor: 0x4f7d78,
            hasArmTattoo: false,
            hasBraces: false,
            hasGlasses: false,
            height: 1.0,
            gownColor: 0x76b2c6
        }, newProfile);

        this.clearHearingProtection();
        if (this.accessories.squeezeBall && this.rightArmPivot) {
            this.rightArmPivot.remove(this.accessories.squeezeBall);
            this.accessories.squeezeBall = null;
        }

        // Update skin & facial features (gender, age, braces)
        this.faceTextureNormal = this.createFaceTexture(false);
        this.faceTextureSpeaking = this.createFaceTexture(true);
        if (this.headMaterials) {
            for (let i = 0; i < this.headMaterials.length; i++) {
                if (i === 4) {
                    this.headMaterials[i].map = this.faceTextureNormal;
                    this.headMaterials[i].color.setHex(0xffffff);
                    this.headMaterials[i].needsUpdate = true;
                } else {
                    this.headMaterials[i].color.setHex(this.profile.skinColor);
                }
            }
        }

        // Update clothing / torso / limb colors
        this.torsoTexture = this.createTorsoTexture();
        if (this.torso && Array.isArray(this.torso.material)) {
            this.torso.material[4].map = this.torsoTexture;
            this.torso.material[4].needsUpdate = true;
            for (let idx of [0, 1, 2, 3, 5]) {
                this.torso.material[idx].color.setHex(this.profile.shirtColor);
            }
        }
        if (this.armMat) this.armMat.color.setHex(this.profile.shirtColor);
        if (this.pantsMat) this.pantsMat.color.setHex(this.profile.pantsColor);

        // Rebuild hair / hijab / glasses & arm tattoo
        if (!this.isPlayer) {
            this.buildPatientHeadFeatures();
            this.buildArmTattooIfNeeded();
            const hScale = this.profile.height || 1.0;
            this.group.scale.setScalar(hScale);
        }
    }

    buildOverheadUI() {
        // Billboard container for Name Tag and Speech Bubble
        this.overheadGroup = new THREE.Group();
        this.overheadGroup.position.set(0, 2.15, 0);
        this.group.add(this.overheadGroup);

        // Name Tag Canvas
        const nameCanvas = document.createElement('canvas');
        nameCanvas.width = 512;
        nameCanvas.height = 128;
        this.nameCtx = nameCanvas.getContext('2d');
        this.nameTexture = new THREE.CanvasTexture(nameCanvas);

        this.updateNameTag(this.profile.name);

        const nameMat = new THREE.SpriteMaterial({ map: this.nameTexture, transparent: true });
        this.nameSprite = new THREE.Sprite(nameMat);
        this.nameSprite.scale.set(1.8, 0.45, 1);
        this.overheadGroup.add(this.nameSprite);

        // 3D Speech Bubble Canvas
        const speechCanvas = document.createElement('canvas');
        speechCanvas.width = 512;
        speechCanvas.height = 256;
        this.speechCtx = speechCanvas.getContext('2d');
        this.speechTexture = new THREE.CanvasTexture(speechCanvas);

        const speechMat = new THREE.SpriteMaterial({ map: this.speechTexture, transparent: true });
        this.speechSprite = new THREE.Sprite(speechMat);
        this.speechSprite.position.set(0, 0.65, 0);
        this.speechSprite.scale.set(3.0, 1.5, 1);
        this.speechSprite.visible = false;
        this.overheadGroup.add(this.speechSprite);
    }

    updateNameTag(text) {
        const ctx = this.nameCtx;
        ctx.clearRect(0, 0, 512, 128);

        // Rounded pill background
        ctx.fillStyle = this.isPlayer ? 'rgba(27, 73, 101, 0.9)' : 'rgba(20, 30, 45, 0.85)';
        ctx.strokeStyle = this.isPlayer ? '#48cae4' : '#e0e0e0';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(20, 20, 472, 88, 44);
        ctx.fill();
        ctx.stroke();

        // Text (auto-scaled to fit cleanly inside pill for long full names)
        ctx.fillStyle = '#ffffff';
        let fontSize = 32;
        ctx.font = `bold ${fontSize}px "Segoe UI", Inter, sans-serif`;
        while (ctx.measureText(text).width > 436 && fontSize > 18) {
            fontSize -= 2;
            ctx.font = `bold ${fontSize}px "Segoe UI", Inter, sans-serif`;
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 256, 64, 436);

        this.nameTexture.needsUpdate = true;
    }

    showSpeechBubble(text, durationMs = 5000) {
        const ctx = this.speechCtx;
        ctx.clearRect(0, 0, 512, 256);

        // Bubble rounded box
        ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 6;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(15, 15, 482, 185, 24);
        } else {
            const x = 15, y = 15, w = 482, h = 185, r = 24;
            ctx.moveTo(x + r, y);
            ctx.lineTo(x + w - r, y);
            ctx.quadraticCurveTo(x + w, y, x + w, y + r);
            ctx.lineTo(x + w, y + h - r);
            ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
            ctx.lineTo(x + r, y + h);
            ctx.quadraticCurveTo(x, y + h, x, y + h - r);
            ctx.lineTo(x, y + r);
            ctx.quadraticCurveTo(x, y, x + r, y);
        }
        ctx.fill();
        ctx.stroke();

        // Pointer triangle
        ctx.beginPath();
        ctx.moveTo(230, 198);
        ctx.lineTo(256, 246);
        ctx.lineTo(282, 198);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
        ctx.fill();
        ctx.stroke();

        // Text wrap inside bubble
        ctx.fillStyle = '#111827';
        ctx.font = '600 24px "Segoe UI", Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const words = text.split(' ');
        let lines = [];
        let currentLine = '';

        words.forEach(word => {
            const testLine = currentLine ? currentLine + ' ' + word : word;
            if (ctx.measureText(testLine).width > 440) {
                lines.push(currentLine);
                currentLine = word;
            } else {
                currentLine = testLine;
            }
        });
        if (currentLine) lines.push(currentLine);

        // Draw up to 4 lines
        const lineHeight = 32;
        const startY = 105 - ((lines.length - 1) * lineHeight) / 2;
        lines.slice(0, 4).forEach((line, idx) => {
            ctx.fillText(line, 256, startY + idx * lineHeight);
        });

        this.speechTexture.needsUpdate = true;
        this.speechSprite.visible = true;

        if (this.speechTimeout) clearTimeout(this.speechTimeout);
        this.speechTimeout = setTimeout(() => {
            this.speechSprite.visible = false;
        }, durationMs);
    }

    setSpeaking(speaking) {
        this.isSpeaking = speaking;
        if (!speaking) {
            this.headMaterials[4].map = this.faceTextureNormal;
            this.headMaterials[4].needsUpdate = true;
        }
    }

    changeToGown() {
        this.isGown = true;
        const gownCol = this.profile.gownColor;
        this.armMat.color.setHex(gownCol);
        this.pantsMat.color.setHex(gownCol);

        // Remove metal reading glasses when patient changes into MRI-safe gown
        if (this.glassesGroup) {
            this.head.remove(this.glassesGroup);
            this.glassesGroup = null;
        }

        // Update torso texture with hospital gown pattern
        this.torsoTexture = this.createTorsoTexture();
        this.torso.material[4].map = this.torsoTexture;
        this.torso.material[4].needsUpdate = true;
        this.torso.material[0].color.setHex(gownCol);
        this.torso.material[1].color.setHex(gownCol);
        this.torso.material[2].color.setHex(gownCol);
        this.torso.material[3].color.setHex(gownCol);
        this.torso.material[5].color.setHex(gownCol);
    }

    clearHearingProtection() {
        if (this.accessories.headphones) {
            this.head.remove(this.accessories.headphones);
            this.accessories.headphones = null;
        }
    }

    equipHearingProtection(optionKey = 'mri_pneumatic_dual') {
        // Always replace any previous hearing accessory so patient wears the exact option chosen by the student
        this.clearHearingProtection();

        const hpGroup = new THREE.Group();
        hpGroup.name = `hearing_${optionKey}`;

        if (optionKey === 'decorative_headband') {
            // Option B: Decorative Halloween Headband (purple curved headband, bat wings, metal springs, orange pumpkins & hair clips)
            const purpleMat = new THREE.MeshStandardMaterial({ color: 0x4c3f6e, roughness: 0.48 });
            const clipPurpleMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.35 });
            const springMetalMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.85, roughness: 0.25 });
            const pumpkinOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
            const stemGreenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });

            // Position headband right across the hairline/forehead (outside the cubic hair block)
            // so the purple band, bat wings, metal springs & orange pumpkins sit cleanly above the forehead!
            const bandGroup = new THREE.Group();
            bandGroup.position.set(0, 0.14, 0.04);
            bandGroup.rotation.x = Math.PI * 0.52;

            // Curved purple headband arching cleanly outside the 0.58m Roblox head cube
            const band = new THREE.Mesh(
                new THREE.TorusGeometry(0.325, 0.028, 10, 28, Math.PI),
                purpleMat
            );
            bandGroup.add(band);

            // Purple bat-wing toppers & coiled wire springs + mini orange pumpkins on both sides
            for (let side of [-1, 1]) {
                // Scalloped bat-wing ear cutout
                const wing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.024), purpleMat);
                wing.position.set(side * 0.25, 0.29, 0);
                wing.rotation.z = -side * 0.42;
                bandGroup.add(wing);

                const wingTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.10, 4), purpleMat);
                wingTip.position.set(side * 0.32, 0.33, 0);
                wingTip.rotation.z = -side * 0.85;
                bandGroup.add(wingTip);

                // Coiled metallic spring stalk rising above headband
                for (let k = 0; k < 4; k++) {
                    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0055, 6, 12), springMetalMat);
                    coil.rotation.x = Math.PI / 2;
                    coil.position.set(side * 0.115, 0.35 + k * 0.024, 0);
                    bandGroup.add(coil);
                }

                // Bright orange mini pumpkin topper on spring
                const pumpkin = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), pumpkinOrangeMat);
                pumpkin.scale.set(1.15, 0.88, 1.0);
                pumpkin.position.set(side * 0.115, 0.48, 0);
                bandGroup.add(pumpkin);

                const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.013, 0.034, 8), stemGreenMat);
                stem.position.set(side * 0.115, 0.535, 0);
                bandGroup.add(stem);

                // Decorative purple hair clip near temple
                const clip = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.032, 0.095), clipPurpleMat);
                clip.position.set(side * 0.295, 0.13, 0.12);
                hpGroup.add(clip);
            }
            hpGroup.add(bandGroup);
        } else if (optionKey === 'anc_headphones') {
            // Option C: Active Noise-Canceling (ANC) Wireless Headphones (Sony-style matte slate-grey over-ear Bluetooth)
            const slateMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.35, metalness: 0.25 });
            const cushionBlackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65 });
            const metalAccentMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 });
            const ledBlueMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

            // Sleek matte slate-grey headband arch over the crown
            const arch = new THREE.Mesh(
                new THREE.TorusGeometry(0.322, 0.032, 10, 28, Math.PI),
                slateMat
            );
            arch.position.set(0, 0.03, 0);
            hpGroup.add(arch);

            // Soft black inner headband cushion
            const crownPad = new THREE.Mesh(
                new THREE.TorusGeometry(0.296, 0.018, 8, 20, Math.PI * 0.55),
                cushionBlackMat
            );
            crownPad.position.set(0, 0.03, 0);
            crownPad.rotation.z = Math.PI * 0.225;
            hpGroup.add(crownPad);

            for (let side of [-1, 1]) {
                // Brushed metallic slider hinge
                const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.09, 0.045), metalAccentMat);
                hinge.position.set(side * 0.315, 0.125, 0);
                hpGroup.add(hinge);

                // Soft black oval leatherette ear cushion
                const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.055, 20), cushionBlackMat);
                cushion.rotation.z = Math.PI / 2;
                cushion.scale.set(1.22, 1.0, 0.92);
                cushion.position.set(side * 0.295, 0.0, 0);
                hpGroup.add(cushion);

                // Smooth oval wireless outer earcup shell
                const shell = new THREE.Mesh(new THREE.SphereGeometry(0.118, 18, 14), slateMat);
                shell.scale.set(0.55, 1.18, 0.92);
                shell.position.set(side * 0.335, 0.0, 0);
                hpGroup.add(shell);

                // Glowing blue Bluetooth power/ANC status LED on right cup
                if (side === 1) {
                    const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), ledBlueMat);
                    led.position.set(0.392, -0.055, 0.045);
                    hpGroup.add(led);
                }
            }
        } else if (optionKey === 'cotton_gauze') {
            // Option D: Cotton Balls or Gauze (fluffy white cotton wool tufts & folded white gauze tucked into both ears — no headband)
            const cottonMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.96, metalness: 0.0 });
            const gauzeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.92, metalness: 0.0 });

            const puffOffsets = [
                [0.0, 0.0, 0.0, 0.058],
                [0.015, 0.036, 0.028, 0.046],
                [0.012, -0.034, 0.025, 0.045],
                [0.018, 0.012, -0.036, 0.048],
                [0.025, -0.015, -0.022, 0.042]
            ];

            for (let side of [-1, 1]) {
                // Folded white gauze pad behind the cotton ball
                const gauzePad = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.13, 0.11), gauzeMat);
                gauzePad.position.set(side * 0.285, 0.0, -0.01);
                hpGroup.add(gauzePad);

                // Fluffy cluster of cotton wool puffs stuffed into ear
                puffOffsets.forEach(([dx, dy, dz, r]) => {
                    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cottonMat);
                    puff.position.set(side * (0.295 + dx), dy, dz);
                    hpGroup.add(puff);
                });
            }
        } else {
            // Option A (Default / Correct): Disposable Foam Earplugs & MR-Safe Pneumatic Earmuffs
            // Crisp white MR-safe polymer shells, black ear cushions, orange foam earplugs, and braided grey hollow air tubes
            const whitePolymerMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.30, metalness: 0.02 });
            const blackPadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
            const accentBlueMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 });
            const orangePlugMat = new THREE.MeshStandardMaterial({ color: 0xff6b00, roughness: 0.82 });
            const tubeGreyMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 });

            // White MR-safe polymer over-head band arching cleanly over the crown
            const arch = new THREE.Mesh(
                new THREE.TorusGeometry(0.328, 0.032, 10, 28, Math.PI),
                whitePolymerMat
            );
            arch.position.set(0, 0.03, 0);
            hpGroup.add(arch);

            // Soft black inner headband cushion
            const crownPad = new THREE.Mesh(
                new THREE.TorusGeometry(0.302, 0.018, 8, 20, Math.PI * 0.52),
                blackPadMat
            );
            crownPad.position.set(0, 0.03, 0);
            crownPad.rotation.z = Math.PI * 0.24;
            hpGroup.add(crownPad);

            for (let side of [-1, 1]) {
                // Soft black ear cushion pressed against ear
                const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.055, 20), blackPadMat);
                cushion.rotation.z = Math.PI / 2;
                cushion.position.set(side * 0.295, 0.0, 0);
                hpGroup.add(cushion);

                // White MR-safe acoustic dome shell
                const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.122, 0.075, 20), whitePolymerMat);
                shell.rotation.z = side * Math.PI / 2;
                shell.position.set(side * 0.345, 0.0, 0);
                hpGroup.add(shell);

                // Subtle sky-blue MR-Safe trim ring
                const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.010, 8, 20), accentBlueMat);
                trimRing.rotation.y = Math.PI / 2;
                trimRing.position.set(side * 0.382, 0.0, 0);
                hpGroup.add(trimRing);

                // Bright orange disposable foam earplug peeking at ear canal opening
                const earplug = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.06, 12), orangePlugMat);
                earplug.rotation.z = Math.PI / 2;
                earplug.position.set(side * 0.285, -0.02, 0.085);
                hpGroup.add(earplug);

                // Hollow grey pneumatic acoustic air tube descending from bottom of earmuff cup
                const tubeCurve = new THREE.CatmullRomCurve3([
                    new THREE.Vector3(side * 0.335, -0.105, 0.0),
                    new THREE.Vector3(side * 0.345, -0.19, 0.03),
                    new THREE.Vector3(side * 0.29, -0.27, 0.06)
                ]);
                const tubeMesh = new THREE.Mesh(new THREE.TubeGeometry(tubeCurve, 12, 0.015, 8, false), tubeGreyMat);
                hpGroup.add(tubeMesh);
            }
        }

        this.head.add(hpGroup);
        this.accessories.headphones = hpGroup;
    }

    equipSqueezeBall() {
        if (this.accessories.squeezeBall) return;

        // Emergency squeeze ball (red rubber bulb) in right hand
        const bulbGeo = new THREE.SphereGeometry(0.12, 16, 16);
        const bulbMat = new THREE.MeshStandardMaterial({ color: 0xeb3b5a, roughness: 0.7 });
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.set(0, -0.7, 0.15);

        // Small tube connector
        const tubeGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8);
        const tubeMat = new THREE.MeshStandardMaterial({ color: 0xdddddd });
        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        tube.position.set(0, -0.6, 0.15);
        tube.rotation.x = Math.PI / 4;

        const ballGroup = new THREE.Group();
        ballGroup.add(bulb);
        ballGroup.add(tube);
        this.rightArmPivot.add(ballGroup);
        this.accessories.squeezeBall = ballGroup;
    }

    setPose(pose, posture = 'supine') {
        this.state = pose;
        if (pose === 'sitting') {
            // Seated in chair (cubicle or waiting lounge)
            this.group.position.y = 0;
            this.torso.position.set(0, 0.7, 0);
            this.torso.rotation.set(0, 0, 0);
            this.head.position.set(0, 1.35, 0);
            this.head.rotation.set(0, 0, 0);
            this.overheadGroup.position.set(0, 1.85, 0);
            this.leftLegPivot.position.set(-0.2, 0.55, 0.2);
            this.leftLegPivot.rotation.set(-Math.PI / 2, 0, 0);
            this.rightLegPivot.position.set(0.2, 0.55, 0.2);
            this.rightLegPivot.rotation.set(-Math.PI / 2, 0, 0);
            this.leftArmPivot.position.set(-0.55, 1.3, 0);
            this.leftArmPivot.rotation.set(-Math.PI / 6, 0, 0);
            this.rightArmPivot.position.set(0.55, 1.3, 0);
            this.rightArmPivot.rotation.set(-Math.PI / 6, 0, 0);
        } else if (pose === 'lying') {
            // Lying flush on top of the MRI couch mattress pad
            this.overheadGroup.position.set(0, 0.95, 0.72);
            this.torso.position.set(0, 0.17, 0);
            this.head.position.set(0, 0.23, 0.72);

            if (posture === 'prone') {
                // Prone: Lying face down (face towards mattress, back towards ceiling)
                this.leftArmPivot.position.set(-0.45, 0.13, 0.35);
                this.rightArmPivot.position.set(0.45, 0.13, 0.35);
                this.leftLegPivot.position.set(-0.2, 0.14, -0.45);
                this.rightLegPivot.position.set(0.2, 0.14, -0.45);

                this.head.rotation.set(Math.PI / 2, 0, 0);
                this.torso.rotation.set(Math.PI / 2, 0, 0);
                this.leftArmPivot.rotation.set(Math.PI / 2, 0, 0);
                this.rightArmPivot.rotation.set(Math.PI / 2, 0, 0);
                this.leftLegPivot.rotation.set(Math.PI / 2, 0, 0);
                this.rightLegPivot.rotation.set(Math.PI / 2, 0, 0);
            } else {
                // Supine: Lying face up (face towards ceiling, top of head resting in headrest cradle towards bore +Z)
                this.leftArmPivot.position.set(0.45, 0.13, 0.35);
                this.rightArmPivot.position.set(-0.45, 0.13, 0.35);
                this.leftLegPivot.position.set(0.2, 0.14, -0.45);
                this.rightLegPivot.position.set(-0.2, 0.14, -0.45);

                this.head.rotation.set(Math.PI / 2, Math.PI, 0);
                this.torso.rotation.set(Math.PI / 2, Math.PI, 0);
                this.leftArmPivot.rotation.set(Math.PI / 2, Math.PI, 0);
                this.rightArmPivot.rotation.set(Math.PI / 2, Math.PI, 0);
                this.leftLegPivot.rotation.set(Math.PI / 2, Math.PI, 0);
                this.rightLegPivot.rotation.set(Math.PI / 2, Math.PI, 0);
            }
        } else {
            // Standing
            this.overheadGroup.position.set(0, 2.15, 0);
            this.torso.position.set(0, 0.95, 0);
            this.torso.rotation.set(0, 0, 0);
            this.head.position.set(0, 1.6, 0);
            this.head.rotation.set(0, 0, 0);
            this.leftLegPivot.position.set(-0.2, 0.52, 0);
            this.leftLegPivot.rotation.set(0, 0, 0);
            this.rightLegPivot.position.set(0.2, 0.52, 0);
            this.rightLegPivot.rotation.set(0, 0, 0);
            this.leftArmPivot.position.set(-0.55, 1.3, 0);
            this.leftArmPivot.rotation.set(0, 0, 0);
            this.rightArmPivot.position.set(0.55, 1.3, 0);
            this.rightArmPivot.rotation.set(0, 0, 0);
        }
    }

    update(delta, isMoving = false, speed = 1.0) {
        // Talking animation (mouth toggle & head bob)
        if (this.isSpeaking) {
            this.speechTimer += delta;
            if (this.speechTimer > 0.14) {
                this.speechTimer = 0;
                this.mouthOpen = !this.mouthOpen;
                this.headMaterials[4].map = this.mouthOpen ? this.faceTextureSpeaking : this.faceTextureNormal;
                this.headMaterials[4].needsUpdate = true;
            }
            if (this.state !== 'lying') {
                this.head.rotation.y = Math.sin(Date.now() * 0.008) * 0.08;
            }
        }

        // Lying state has steady breathing
        if (this.state === 'lying') {
            const breath = Math.sin(Date.now() * 0.003) * 0.012;
            this.torso.position.y = 0.17 + breath;
            return;
        }

        if (this.state === 'sitting') {
            return;
        }

        // Walking / Idle animation cycle
        if (isMoving) {
            this.state = 'walking';
            this.walkCycle += delta * 9.5 * speed;
            const swing = Math.sin(this.walkCycle) * 0.75;
            const bounce = Math.abs(Math.sin(this.walkCycle * 2)) * 0.08;

            this.leftLegPivot.rotation.x = swing;
            this.rightLegPivot.rotation.x = -swing;
            this.leftArmPivot.rotation.x = -swing * 0.9;
            this.rightArmPivot.rotation.x = swing * 0.9;
            this.torso.position.y = 0.95 + bounce;
            this.head.position.y = 1.6 + bounce;
        } else {
            this.state = 'idle';
            // Smoothly return limbs to neutral
            this.leftLegPivot.rotation.x *= 0.8;
            this.rightLegPivot.rotation.x *= 0.8;
            this.leftArmPivot.rotation.x *= 0.8;
            this.rightArmPivot.rotation.x *= 0.8;

            // Gentle idle breathing
            const breath = Math.sin(Date.now() * 0.0025) * 0.02;
            this.torso.position.y = 0.95 + breath;
            this.head.position.y = 1.6 + breath;
        }
    }
}

window.RobloxAvatar = RobloxAvatar;
