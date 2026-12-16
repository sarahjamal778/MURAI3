// js/coils.js - Custom High-Density MRI RF Coils & Articulation Controller
// Contains 7 detailed procedural 3.0T RF Coil assets with interactive mechanisms

(function(window) {
    'use strict';

    // =========================================================
    // 1. SMART FIT KNEE COIL 3.0T
    // =========================================================
    function buildSmartFitKneeCoil() {
        const root = new THREE.Group();
        root.name = 'mri_coil_knee';

        const whiteShellMat = new THREE.MeshStandardMaterial({
            color: 0xf4f6f8,
            roughness: 0.26,
            metalness: 0.04
        });
        const innerGreyMat = new THREE.MeshStandardMaterial({
            color: 0x94a3b8,
            roughness: 0.55,
            side: THREE.DoubleSide
        });
        const latchGreyMat = new THREE.MeshStandardMaterial({
            color: 0x64748b,
            roughness: 0.4
        });
        const trackRecessMat = new THREE.MeshStandardMaterial({
            color: 0xdbe2ea,
            roughness: 0.65
        });
        const darkHoleMat = new THREE.MeshBasicMaterial({
            color: 0x334155
        });

        // Lateral Sliding Base Plate
        const basePlate = new THREE.Mesh(
            new THREE.BoxGeometry(1.75, 0.08, 1.18),
            whiteShellMat
        );
        basePlate.position.y = 0.04;
        basePlate.castShadow = true;
        basePlate.receiveShadow = true;
        root.add(basePlate);

        const trackMesh = new THREE.Mesh(
            new THREE.BoxGeometry(1.42, 0.02, 0.78),
            trackRecessMat
        );
        trackMesh.position.set(0, 0.082, 0);
        root.add(trackMesh);

        // Ruler alignment ticks
        const rulerMat = new THREE.MeshBasicMaterial({ color: 0x64748b });
        for (let i = -6; i <= 6; i++) {
            const tick = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.01, 0.08), rulerMat);
            tick.position.set(i * 0.1, 0.085, 0.48);
            root.add(tick);
        }

        // Sliding Knee Coil Pod
        const coilPodGroup = new THREE.Group();
        coilPodGroup.position.set(-0.36, 0.46, 0);

        const outerR = 0.46;
        const innerR = 0.36;
        const coilLen = 0.86;

        // Pedestal Neck
        const neckMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.56, 0.26, 0.80),
            whiteShellMat
        );
        neckMesh.position.set(0, -0.27, 0);
        neckMesh.castShadow = true;
        coilPodGroup.add(neckMesh);

        // Lower Half Cylinder Shell
        const botOuter = new THREE.Mesh(
            new THREE.CylinderGeometry(outerR, outerR, coilLen, 32, 1, true, Math.PI * 0.5, Math.PI),
            whiteShellMat
        );
        botOuter.rotation.x = Math.PI / 2;
        botOuter.rotation.y = Math.PI / 2;
        botOuter.castShadow = true;
        coilPodGroup.add(botOuter);

        const botInner = new THREE.Mesh(
            new THREE.CylinderGeometry(innerR, innerR, coilLen + 0.006, 32, 1, true, Math.PI * 0.5, Math.PI),
            innerGreyMat
        );
        botInner.rotation.x = Math.PI / 2;
        botInner.rotation.y = Math.PI / 2;
        coilPodGroup.add(botInner);

        // Lower Front & Back Rims
        const botRimGeo = new THREE.RingGeometry(innerR, outerR, 32, 1, Math.PI, Math.PI);
        const botFrontRim = new THREE.Mesh(botRimGeo, whiteShellMat);
        botFrontRim.position.z = coilLen / 2;
        coilPodGroup.add(botFrontRim);

        const botBackRim = new THREE.Mesh(botRimGeo, whiteShellMat);
        botBackRim.position.z = -coilLen / 2;
        botBackRim.rotation.y = Math.PI;
        coilPodGroup.add(botBackRim);

        // Hinged Top Clamshell Group
        const topShellGroup = new THREE.Group();
        topShellGroup.position.set(-outerR, 0, 0);

        const topContainer = new THREE.Group();
        topContainer.position.set(outerR, 0, 0);

        const topOuter = new THREE.Mesh(
            new THREE.CylinderGeometry(outerR, outerR, coilLen, 32, 1, true, -Math.PI * 0.5, Math.PI),
            whiteShellMat
        );
        topOuter.rotation.x = Math.PI / 2;
        topOuter.rotation.y = Math.PI / 2;
        topOuter.castShadow = true;
        topContainer.add(topOuter);

        const topInner = new THREE.Mesh(
            new THREE.CylinderGeometry(innerR, innerR, coilLen + 0.006, 32, 1, true, -Math.PI * 0.5, Math.PI),
            innerGreyMat
        );
        topInner.rotation.x = Math.PI / 2;
        topInner.rotation.y = Math.PI / 2;
        topContainer.add(topInner);

        const topRimGeo = new THREE.RingGeometry(innerR, outerR, 32, 1, 0, Math.PI);
        const topFrontRim = new THREE.Mesh(topRimGeo, whiteShellMat);
        topFrontRim.position.z = coilLen / 2;
        topContainer.add(topFrontRim);

        const topBackRim = new THREE.Mesh(topRimGeo, whiteShellMat);
        topBackRim.position.z = -coilLen / 2;
        topBackRim.rotation.y = Math.PI;
        topContainer.add(topBackRim);

        // Patella Inspection Hole & Alignment Crosshairs
        const holeRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.11, 0.032, 16, 32),
            whiteShellMat
        );
        holeRing.rotation.x = Math.PI / 2;
        holeRing.position.set(0, outerR - 0.008, 0);
        topContainer.add(holeRing);

        const holeInner = new THREE.Mesh(
            new THREE.CircleGeometry(0.092, 24),
            darkHoleMat
        );
        holeInner.rotation.x = -Math.PI / 2;
        holeInner.position.set(0, outerR + 0.006, 0);
        topContainer.add(holeInner);

        for (let zTick of [-0.24, 0.24]) {
            const tick = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.01, 0.1), rulerMat);
            tick.position.set(0, outerR + 0.003, zTick);
            topContainer.add(tick);
        }

        // Side Release Latches
        const rightLatch = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.36), latchGreyMat);
        rightLatch.position.set(outerR + 0.01, 0.04, 0);
        rightLatch.rotation.z = -0.15;
        topContainer.add(rightLatch);

        topShellGroup.add(topContainer);
        coilPodGroup.add(topShellGroup);

        // Left Hinge Latch
        const leftLatch = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.36), latchGreyMat);
        leftLatch.position.set(-outerR - 0.01, 0.02, 0);
        leftLatch.rotation.z = 0.15;
        coilPodGroup.add(leftLatch);

        // Front Strain-Relief Boot & Coiled Cable
        const bootMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.045, 0.03, 0.18, 16),
            latchGreyMat
        );
        bootMesh.rotation.x = Math.PI / 2.3;
        bootMesh.position.set(0, -0.32, coilLen / 2 + 0.08);
        coilPodGroup.add(bootMesh);

        const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, -0.35, coilLen / 2 + 0.15),
            new THREE.Vector3(0.15, -0.40, coilLen / 2 + 0.45),
            new THREE.Vector3(0.55, -0.42, coilLen / 2 + 0.35),
            new THREE.Vector3(0.68, -0.45, 0.1)
        ]);
        const cableMesh = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 20, 0.022, 8, false),
            latchGreyMat
        );
        coilPodGroup.add(cableMesh);

        root.add(coilPodGroup);

        // Articulation Controller State
        root.userData = {
            type: 'knee',
            open: false,
            angle: 0,
            side: -1,
            toggleShell: function() { this.open = !this.open; return this.open; },
            slideSide: function() { this.side *= -1; return this.side; },
            update: function() {
                const targetAngle = this.open ? 1.15 : 0;
                this.angle += (targetAngle - this.angle) * 0.09;
                topShellGroup.rotation.z = this.angle;
                const targetX = this.side * 0.36;
                coilPodGroup.position.x += (targetX - coilPodGroup.position.x) * 0.09;
            }
        };

        return root;
    }

    // =========================================================
    // 2. dSTREAM HEADNECK SPINE COIL
    // =========================================================
    function buildHeadNeckSpineCoil() {
        const root = new THREE.Group();
        root.name = 'mri_coil_head';

        const whiteShellMat = new THREE.MeshStandardMaterial({
            color: 0xf6f7f9,
            roughness: 0.26,
            metalness: 0.04
        });
        const spineBlueMat = new THREE.MeshStandardMaterial({
            color: 0x8cc8eb,
            roughness: 0.55,
            metalness: 0.02
        });
        const bezelGreyMat = new THREE.MeshStandardMaterial({
            color: 0x9ea4ac,
            roughness: 0.42
        });
        const latchGreyMat = new THREE.MeshStandardMaterial({
            color: 0x8d939b,
            roughness: 0.38
        });
        const innerPaddingMat = new THREE.MeshStandardMaterial({
            color: 0xd1d5db,
            roughness: 0.65,
            side: THREE.DoubleSide
        });
        const darkSlotMat = new THREE.MeshStandardMaterial({
            color: 0x374151,
            roughness: 0.75
        });

        // PART A: SKY-BLUE POSTERIOR SPINE BASE LAYER
        const posteriorGroup = new THREE.Group();

        // 1. Sculpted White Lower Housing (with smooth curved front-side apron skirt & vertical rib recesses)
        const baseW = 1.18, baseD = 0.86, baseH = 0.28;
        const lowerGeo = new THREE.BoxGeometry(baseW, baseH, baseD, 28, 8, 28);
        const lPos = lowerGeo.attributes.position;
        for (let i = 0; i < lPos.count; i++) {
            let x = lPos.getX(i);
            let y = lPos.getY(i) + baseH / 2; // 0 to baseH
            let z = lPos.getZ(i);
            const tY = y / baseH;

            // Subtle upward taper
            x *= (1.0 - tY * 0.03);
            z *= (1.0 - tY * 0.025);

            // Curve the front bottom edge smoothly forward to cradle the blue neck slope
            if (z > baseD * 0.22) {
                const frontT = (z - baseD * 0.22) / (baseD * 0.28);
                z += Math.pow(frontT, 1.3) * (1 - tY * 0.65) * 0.17;
            }

            // Vertical molded rib channels on the white side walls
            if (Math.abs(x) > baseW * 0.45 && y < baseH * 0.72) {
                for (let zRib of [-0.24, -0.04, 0.16]) {
                    if (Math.abs(z - zRib) < 0.03) {
                        x -= Math.sign(x) * 0.018;
                    }
                }
            }

            lPos.setXYZ(i, x, y, z);
        }
        lowerGeo.computeVertexNormals();
        const lowerBase = new THREE.Mesh(lowerGeo, whiteShellMat);
        lowerBase.position.set(0, 0.01, -0.20);
        lowerBase.castShadow = true;
        lowerBase.receiveShadow = true;
        posteriorGroup.add(lowerBase);

        // 2. White Side Docking Plates with Center Rectangular Latch Notches
        for (let side of [-1, 1]) {
            // Main white docking plate sitting flush along the outer upper rail
            const dockPlate = new THREE.Mesh(
                new THREE.BoxGeometry(0.11, 0.085, 0.56),
                whiteShellMat
            );
            dockPlate.position.set(side * 0.535, 0.295, -0.18);
            dockPlate.castShadow = true;
            posteriorGroup.add(dockPlate);

            // Inner white locking rail strip
            const innerTrackBar = new THREE.Mesh(
                new THREE.BoxGeometry(0.04, 0.035, 0.52),
                whiteShellMat
            );
            innerTrackBar.position.set(side * 0.485, 0.34, -0.18);
            posteriorGroup.add(innerTrackBar);

            // Dark longitudinal channel groove between outer docking plate and inner rail
            const channelGroove = new THREE.Mesh(
                new THREE.BoxGeometry(0.022, 0.03, 0.53),
                darkSlotMat
            );
            channelGroove.position.set(side * 0.515, 0.336, -0.18);
            posteriorGroup.add(channelGroove);

            // Center rectangular latch slot notch on top of the outer white plate
            const centerNotch = new THREE.Mesh(
                new THREE.BoxGeometry(0.042, 0.032, 0.085),
                darkSlotMat
            );
            centerNotch.position.set(side * 0.548, 0.338, -0.18);
            posteriorGroup.add(centerNotch);
        }

        // 3. Single Seamless High-Resolution Sculpted Sky-Blue Posterior Spine Shell
        // Replaces blocky bolsters/rings with one smooth continuous parametric surface
        const blueW = 1.18;
        const blueZMin = -0.64;
        const blueZMax = 0.94;
        const blueD = blueZMax - blueZMin; // 1.58
        const blueThick = 0.044;

        const smoothBlueGeo = new THREE.BoxGeometry(blueW, blueThick, blueD, 72, 2, 96);
        const sbPos = smoothBlueGeo.attributes.position;

        // Smoothstep helper for organic C2-continuous transitions
        const smoothstep = (edge0, edge1, x) => {
            const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
            return t * t * (3 - 2 * t);
        };

        for (let i = 0; i < sbPos.count; i++) {
            let x = sbPos.getX(i);
            const rawY = sbPos.getY(i); // -blueThick/2 to +blueThick/2
            let z = sbPos.getZ(i) + (blueZMin + blueZMax) / 2; // -0.64 to +0.94

            const absX = Math.abs(x);
            const normX = x / (blueW / 2); // -1 to +1

            // Softly round the four outer corners & bow the front spine apron lip
            const rearCornerFactor = smoothstep(-0.42, -0.64, z) * smoothstep(0.42, 0.59, absX);
            z += rearCornerFactor * 0.05;
            x -= Math.sign(x) * rearCornerFactor * 0.04;

            const frontLipCurve = smoothstep(0.25, 0.94, z);
            z -= Math.pow(normX, 2) * 0.068 * frontLipCurve;

            // Region A: Head & Neck Elevated Deck (z from -0.64 to +0.16)
            // Smoothly drops along a graceful ski-jump curve into the Spine Apron (z > +0.08)
            const neckDropT = smoothstep(-0.02, 0.44, z);
            const deckHeight = 0.365 * (1 - neckDropT) + 0.042 * neckDropT;

            // Region B: Deep Smooth Oval Head Basin (centered at x = 0, z = -0.22)
            const rx = x / 0.39;
            const rz = (z + 0.22) / 0.38;
            const radialDist = Math.sqrt(rx * rx + rz * rz);
            const basinBlend = 1 - smoothstep(0.48, 1.05, radialDist);

            // Region C: Smooth Rear Crown U-Notch (at z < -0.38, |x| < 0.22)
            const notchX = 1 - smoothstep(0.11, 0.23, absX);
            const notchZ = smoothstep(-0.34, -0.58, z);
            const rearNotchDrop = notchX * notchZ * 0.115;

            // Region D: Gentle Concave Spine Apron Cupping (across X for z > 0.05)
            const apronCup = Math.pow(normX, 2) * (0.045 + (1 - neckDropT) * 0.035) * smoothstep(-0.10, 0.25, z);

            // Combine heights into one continuous, crease-free surface
            let surfaceY = deckHeight - rearNotchDrop + apronCup;
            const basinFloorY = 0.125;
            surfaceY = surfaceY * (1 - basinBlend) + basinFloorY * basinBlend;

            // Gently taper shell thickness at outer edges for a soft molded cushion rim
            const edgeBevel = 1 - 0.35 * smoothstep(0.52, 0.59, absX) * smoothstep(0.84, 0.94, z);

            sbPos.setXYZ(i, x, surfaceY + rawY * edgeBevel, z);
        }

        smoothBlueGeo.computeVertexNormals();
        const smoothBlueShell = new THREE.Mesh(smoothBlueGeo, spineBlueMat);
        smoothBlueShell.castShadow = true;
        smoothBlueShell.receiveShadow = true;
        posteriorGroup.add(smoothBlueShell);

        root.add(posteriorGroup);

        // PART B: DETACHABLE SCULPTED WHITE ANTERIOR HEAD DOME & NECK/CHEST BRIDGE
        const anteriorHeadGroup = new THREE.Group();

        // 1. Main Sculpted White Anterior Dome Shell (Hollow vaulted hood with REAL open top face cutout)
        const hoodW = 1.08, hoodD = 0.80, hoodH = 0.45;
        const outerDomeGeo = new THREE.BoxGeometry(hoodW, hoodH, hoodD, 44, 16, 36);
        const odPos = outerDomeGeo.attributes.position;
        for (let i = 0; i < odPos.count; i++) {
            let x = odPos.getX(i);
            let y = odPos.getY(i) + hoodH / 2; // 0 to hoodH
            let z = odPos.getZ(i);
            const nx = x / (hoodW / 2); // -1 to +1
            const nz = z / (hoodD / 2); // -1 to +1
            const ny = y / hoodH;       // 0 to 1

            // Smoothly vault the upper crown into an ergonomic rounded arch
            const archDrop = Math.pow(Math.abs(nx), 2.15) * 0.22;
            const rearSlope = nz < -0.25 ? Math.pow((-nz - 0.25) / 0.75, 1.7) * 0.08 : 0;
            const frontSlope = nz > 0.35 ? Math.pow((nz - 0.35) / 0.65, 1.6) * 0.045 : 0;

            if (y > hoodH * 0.35) {
                y -= (archDrop + rearSlope + frontSlope) * Math.pow((y - hoodH * 0.35) / (hoodH * 0.65), 0.85);
            }

            // Taper upper width inward while flaring the lower docking skirts outward
            const widthScale = 1.04 - Math.pow(ny, 1.35) * 0.13;
            x *= widthScale;

            // Softly round the rear corners
            if (nz < -0.45) {
                const backPull = Math.pow((-nz - 0.45) / 0.55, 2) * Math.pow(Math.abs(nx), 2) * 0.08;
                z += backPull;
                x -= Math.sign(x) * backPull * 0.7;
            }

            odPos.setXYZ(i, x, y, z);
        }

        // Remove bottom sealing face AND cut a true see-through face window in the top crown
        // so the patient's actual face (eyes, nose bridge/glabella, mouth) is clearly visible inside the coil!
        if (outerDomeGeo.index) {
            const oldIdx = outerDomeGeo.index.array;
            const keptIdx = [];
            for (let i = 0; i < oldIdx.length; i += 3) {
                const a = oldIdx[i], b = oldIdx[i + 1], c = oldIdx[i + 2];
                const cx = (odPos.getX(a) + odPos.getX(b) + odPos.getX(c)) / 3;
                const cy = (odPos.getY(a) + odPos.getY(b) + odPos.getY(c)) / 3;
                const cz = (odPos.getZ(a) + odPos.getZ(b) + odPos.getZ(c)) / 3;
                const zCoil = cz - 0.18; // dome mesh sits at z = -0.18

                // Hollow out the flat underside of the BoxGeometry
                if (cy < 0.015) continue;

                // Cut open the rounded rectangular face window centered at zCoil = -0.12 (winW=0.54, winD=0.48)
                const dxWin = Math.max(0, Math.abs(cx) - 0.17);
                const dzWin = Math.max(0, Math.abs(zCoil + 0.12) - 0.14);
                const inRoundedFaceWindow = (dxWin * dxWin + dzWin * dzWin) < (0.105 * 0.105);
                if (cy > 0.18 && inRoundedFaceWindow) continue;

                keptIdx.push(a, b, c);
            }
            outerDomeGeo.setIndex(keptIdx);
        }
        outerDomeGeo.computeVertexNormals();

        const whiteDomeMat = whiteShellMat.clone();
        whiteDomeMat.side = THREE.DoubleSide;
        const anteriorDomeMesh = new THREE.Mesh(outerDomeGeo, whiteDomeMat);
        anteriorDomeMesh.position.set(0, 0.34, -0.18);
        anteriorDomeMesh.castShadow = false;
        anteriorDomeMesh.receiveShadow = true;
        anteriorHeadGroup.add(anteriorDomeMesh);

        // Inner grey padded dome side-wall liners (left & right temple arcs only — leaves top face window completely open!)
        // Under Euler XYZ Rx(PI/2)*Ry(PI/2), cylinder angle t maps to (R*cos(t), R*sin(t), y), so top crown is t=PI/2.
        for (let sideArc of [{ start: 0, len: Math.PI * 0.24 }, { start: Math.PI * 0.76, len: Math.PI * 0.24 }]) {
            const sideLiner = new THREE.Mesh(
                new THREE.CylinderGeometry(0.42, 0.44, 0.72, 14, 1, true, sideArc.start, sideArc.len),
                innerPaddingMat
            );
            sideLiner.rotation.x = Math.PI / 2;
            sideLiner.rotation.y = Math.PI / 2;
            sideLiner.position.set(0, 0.35, -0.18);
            anteriorHeadGroup.add(sideLiner);
        }

        // 2. Side Release Latches & Recessed Pivot Pockets along Lower Docking Seam
        for (let side of [-1, 1]) {
            // Prominent rectangular grey release latch on the lower side skirt
            const releaseLatch = new THREE.Mesh(
                new THREE.BoxGeometry(0.065, 0.095, 0.35),
                latchGreyMat
            );
            releaseLatch.position.set(side * 0.562, 0.39, -0.20);
            releaseLatch.rotation.z = -side * 0.06;
            releaseLatch.castShadow = true;
            anteriorHeadGroup.add(releaseLatch);

            // Subtle white stepped docking trim frame surrounding the grey latch
            const latchTrim = new THREE.Mesh(
                new THREE.BoxGeometry(0.03, 0.125, 0.42),
                whiteShellMat
            );
            latchTrim.position.set(side * 0.545, 0.39, -0.20);
            anteriorHeadGroup.add(latchTrim);

            // Dark recessed pivot slot on the front-side cheek where the U-shaped bridge arm emerges
            const pivotPocket = new THREE.Mesh(
                new THREE.BoxGeometry(0.045, 0.135, 0.078),
                darkSlotMat
            );
            pivotPocket.position.set(side * 0.525, 0.455, 0.19);
            anteriorHeadGroup.add(pivotPocket);
        }

        // 3. Sculpted Grey Top Vision Window Surround (Flush curved bezel framing the open top face window)
        const bezelOuterW = 0.72, bezelOuterD = 0.64, bezelR = 0.14;
        const bezelShape = new THREE.Shape();
        bezelShape.moveTo(-bezelOuterW / 2 + bezelR, -bezelOuterD / 2);
        bezelShape.lineTo(bezelOuterW / 2 - bezelR, -bezelOuterD / 2);
        bezelShape.quadraticCurveTo(bezelOuterW / 2, -bezelOuterD / 2, bezelOuterW / 2, -bezelOuterD / 2 + bezelR);
        bezelShape.lineTo(bezelOuterW / 2, bezelOuterD / 2 - bezelR);
        bezelShape.quadraticCurveTo(bezelOuterW / 2, bezelOuterD / 2, bezelOuterW / 2 - bezelR, bezelOuterD / 2);
        bezelShape.lineTo(-bezelOuterW / 2 + bezelR, bezelOuterD / 2);
        bezelShape.quadraticCurveTo(-bezelOuterW / 2, bezelOuterD / 2, -bezelOuterW / 2, bezelOuterD / 2 - bezelR);
        bezelShape.lineTo(-bezelOuterW / 2, -bezelOuterD / 2 + bezelR);
        bezelShape.quadraticCurveTo(-bezelOuterW / 2, -bezelOuterD / 2, -bezelOuterW / 2 + bezelR, -bezelOuterD / 2);

        const winW = 0.54, winD = 0.48, winR = 0.10;
        const winHole = new THREE.Path();
        winHole.moveTo(-winW / 2 + winR, -winD / 2);
        winHole.lineTo(winW / 2 - winR, -winD / 2);
        winHole.quadraticCurveTo(winW / 2, -winD / 2, winW / 2, -winD / 2 + winR);
        winHole.lineTo(winW / 2, winD / 2 - winR);
        winHole.quadraticCurveTo(winW / 2, winD / 2, winW / 2 - winR, winD / 2);
        winHole.lineTo(-winW / 2 + winR, winD / 2);
        winHole.quadraticCurveTo(-winW / 2, winD / 2, -winW / 2, winD / 2 - winR);
        winHole.lineTo(-winW / 2, -winD / 2 + winR);
        winHole.quadraticCurveTo(-winW / 2, -winD / 2, -winW / 2 + winR, -winD / 2);
        bezelShape.holes.push(winHole);

        const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
            depth: 0.042,
            bevelEnabled: true,
            bevelSegments: 5,
            steps: 1,
            bevelSize: 0.022,
            bevelThickness: 0.018
        });
        bezelGeo.rotateX(Math.PI / 2);
        const bPos = bezelGeo.attributes.position;
        for (let i = 0; i < bPos.count; i++) {
            const bx = bPos.getX(i);
            const by = bPos.getY(i);
            const bz = bPos.getZ(i);
            const curveDrop = Math.pow(bx / 0.38, 2) * 0.095 + (bz < -0.14 ? Math.pow((-bz - 0.14) / 0.22, 1.6) * 0.02 : 0);
            bPos.setY(i, by - curveDrop);
        }
        bezelGeo.computeVertexNormals();

        const greyCrownSurround = new THREE.Mesh(bezelGeo, bezelGreyMat);
        greyCrownSurround.position.set(0, 0.785, -0.12);
        greyCrownSurround.castShadow = false;
        anteriorHeadGroup.add(greyCrownSurround);

        // White contoured front visor brow wrapping ahead of the grey crown surround
        const frontBrowCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.46, 0.56, 0.18),
            new THREE.Vector3(-0.30, 0.72, 0.14),
            new THREE.Vector3(0.0, 0.77, 0.11),
            new THREE.Vector3(0.30, 0.72, 0.14),
            new THREE.Vector3(0.46, 0.56, 0.18)
        ]);
        const frontBrowGeo = new THREE.TubeGeometry(frontBrowCurve, 32, 0.038, 12, false);
        frontBrowGeo.scale(1.0, 0.85, 1.25);
        const frontBrowMesh = new THREE.Mesh(frontBrowGeo, whiteShellMat);
        frontBrowMesh.castShadow = true;
        anteriorHeadGroup.add(frontBrowMesh);

        // 4. Articulated Sweeping U-Shaped Chin/Neck Arch & Sculpted White Chest Pad
        const neckFlapPivotGroup = new THREE.Group();
        neckFlapPivotGroup.position.set(0, 0.45, 0.19);

        // Smooth U-shaped white bridge arm emerging from left & right side pockets and arching over the neck
        const archCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.525, 0.01, 0.0),
            new THREE.Vector3(-0.495, -0.05, 0.17),
            new THREE.Vector3(-0.36, 0.16, 0.30),
            new THREE.Vector3(0.0, 0.25, 0.36),
            new THREE.Vector3(0.36, 0.16, 0.30),
            new THREE.Vector3(0.495, -0.05, 0.17),
            new THREE.Vector3(0.525, 0.01, 0.0)
        ]);
        const bridgeArmGeo = new THREE.TubeGeometry(archCurve, 44, 0.036, 14, false);
        bridgeArmGeo.scale(1.0, 1.20, 0.88);
        const bridgeArmMesh = new THREE.Mesh(bridgeArmGeo, whiteShellMat);
        bridgeArmMesh.castShadow = true;
        neckFlapPivotGroup.add(bridgeArmMesh);

        // Two recessed inner screw/hinge bosses connecting the upper bridge arch to the chest pad
        for (let side of [-1, 1]) {
            const hangerStrut = new THREE.Mesh(
                new THREE.BoxGeometry(0.038, 0.11, 0.055),
                whiteShellMat
            );
            hangerStrut.position.set(side * 0.23, 0.11, 0.33);
            hangerStrut.rotation.z = side * 0.14;
            neckFlapPivotGroup.add(hangerStrut);

            const pivotBolt = new THREE.Mesh(
                new THREE.CylinderGeometry(0.012, 0.012, 0.045, 12),
                darkSlotMat
            );
            pivotBolt.rotation.z = Math.PI / 2;
            pivotBolt.position.set(side * 0.23, 0.14, 0.33);
            neckFlapPivotGroup.add(pivotBolt);
        }

        // Anatomically Sculpted White Chest Pad with double-layered bevel edge
        const padW = 0.64, padD = 0.48, padH = 0.048;
        const chestPadGeo = new THREE.BoxGeometry(padW, padH, padD, 32, 4, 24);
        const cpPos = chestPadGeo.attributes.position;
        for (let i = 0; i < cpPos.count; i++) {
            let cx = cpPos.getX(i);
            let cy = cpPos.getY(i);
            let cz = cpPos.getZ(i);
            const nx = cx / (padW / 2);
            const nz = cz / (padD / 2);

            // Gentle sternum arch across X & slight upward flare at the front lip (+Z)
            const archX = Math.cos(nx * (Math.PI / 2)) * 0.046;
            const lipCurveZ = nz > 0.35 ? Math.pow((nz - 0.35) / 0.65, 1.8) * 0.032 : 0;

            // Softly round the four outer corners of the chest pad
            const cornerPull = Math.pow(Math.abs(nx), 3) * Math.pow(Math.abs(nz), 3) * 0.055;
            cx -= Math.sign(cx) * cornerPull;
            cz -= Math.sign(cz) * cornerPull;

            cpPos.setXYZ(i, cx, cy + archX + lipCurveZ, cz);
        }
        chestPadGeo.computeVertexNormals();

        const chestPadMesh = new THREE.Mesh(chestPadGeo, whiteShellMat);
        chestPadMesh.position.set(0, 0.035, 0.50);
        chestPadMesh.rotation.x = 0.05;
        chestPadMesh.castShadow = true;
        chestPadMesh.receiveShadow = true;
        neckFlapPivotGroup.add(chestPadMesh);

        // Subtle lower contoured sub-plate under the chest pad (seen in profile)
        const subPlateMesh = new THREE.Mesh(
            new THREE.BoxGeometry(padW * 0.88, 0.024, padD * 0.80),
            innerPaddingMat
        );
        subPlateMesh.position.set(0, 0.012, 0.47);
        subPlateMesh.rotation.x = 0.05;
        neckFlapPivotGroup.add(subPlateMesh);

        // Start in the lowered scanning position matching the reference image
        neckFlapPivotGroup.rotation.x = 0;

        anteriorHeadGroup.add(neckFlapPivotGroup);
        root.add(anteriorHeadGroup);

        // Articulation Controller State
        root.userData = {
            type: 'head',
            catalogId: 'head_matrix',
            title: 'dStream HeadNeck Spine Coil',
            detached: false,
            headProgress: 0,
            neckRaised: false,
            neckProgress: 0,
            toggleAnterior: function() {
                this.detached = !this.detached;
                return this.detached;
            },
            toggleNeckFlap: function() {
                this.neckRaised = !this.neckRaised;
                return this.neckRaised;
            },
            update: function(delta) {
                const targetDetach = this.detached ? 1 : 0;
                this.headProgress += (targetDetach - this.headProgress) * 0.08;
                anteriorHeadGroup.position.y = this.headProgress * 0.55;
                anteriorHeadGroup.position.z = -this.headProgress * 0.12;
                anteriorHeadGroup.rotation.x = -this.headProgress * 0.14;

                const targetNeck = this.neckRaised ? 1 : 0;
                this.neckProgress += (targetNeck - this.neckProgress) * 0.08;
                neckFlapPivotGroup.rotation.x = -this.neckProgress * 0.34;
            }
        };

        return root;
    }

    // =========================================================
    // 3. dSTREAM FOOTANKLE 8CH COIL
    // =========================================================
    function buildFootAnkleCoil() {
        const root = new THREE.Group();
        root.name = 'mri_coil_ankle';

        const cushionGreyMat = new THREE.MeshStandardMaterial({ color: 0xbec3ca, roughness: 0.72 });
        const whiteBootMat = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.28, metalness: 0.04 });
        const handleGreyMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.42 });
        const innerLinerMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65, side: THREE.DoubleSide });
        const darkInteriorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, side: THREE.DoubleSide });

        const baseUnderFrame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.09, 1.08), whiteBootMat);
        baseUnderFrame.position.set(0, 0.045, 0);
        baseUnderFrame.castShadow = true;
        root.add(baseUnderFrame);

        // Grey Base Cushion with Left Leg Trough
        const padGeo = new THREE.BoxGeometry(1.66, 0.09, 1.24, 32, 2, 18);
        const pPos = padGeo.attributes.position;
        for (let i = 0; i < pPos.count; i++) {
            const x = pPos.getX(i);
            const z = pPos.getZ(i);
            let yOffset = Math.pow(x / 0.83, 2) * 0.04;
            const distFromTrough = Math.abs(x + 0.36);
            if (distFromTrough < 0.28) {
                yOffset -= Math.cos((distFromTrough / 0.28) * (Math.PI / 2)) * 0.055;
            } else if (distFromTrough < 0.42) {
                yOffset += Math.sin(((distFromTrough - 0.28) / 0.14) * Math.PI) * 0.045;
            }
            if (z > 0.48) yOffset -= ((z - 0.48) / 0.14) * 0.025;
            pPos.setY(i, pPos.getY(i) + 0.11 + yOffset);
        }
        padGeo.computeVertexNormals();
        const greyPadMesh = new THREE.Mesh(padGeo, cushionGreyMat);
        greyPadMesh.castShadow = true;
        root.add(greyPadMesh);

        // Ski-Boot Housing
        const bootX = 0.28;
        const ankleBootHousing = new THREE.Group();
        ankleBootHousing.position.set(bootX, 0.15, -0.05);

        const bootW = 0.56, bootD = 0.68, bootH = 0.78, portalW = 0.34, portalH = 0.27, wallThick = 0.11;

        for (let side of [-1, 1]) {
            const sidePillar = new THREE.Mesh(new THREE.BoxGeometry(wallThick, portalH + 0.04, bootD), whiteBootMat);
            sidePillar.position.set(side * (bootW / 2 - wallThick / 2), (portalH + 0.04) / 2, 0);
            sidePillar.castShadow = true;
            ankleBootHousing.add(sidePillar);
        }

        // Arched Front Portal Frame
        const archFrameShape = new THREE.Shape();
        archFrameShape.moveTo(-bootW / 2, 0);
        archFrameShape.lineTo(-bootW / 2, portalH + 0.06);
        archFrameShape.lineTo(bootW / 2, portalH + 0.06);
        archFrameShape.lineTo(bootW / 2, 0);
        archFrameShape.lineTo(portalW / 2, 0);
        archFrameShape.lineTo(portalW / 2, portalH - 0.14);
        archFrameShape.absarc(0, portalH - 0.14, portalW / 2, 0, Math.PI, false);
        archFrameShape.lineTo(-portalW / 2, 0);
        archFrameShape.closePath();

        const archFrameGeo = new THREE.ExtrudeGeometry(archFrameShape, { depth: 0.24, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.015, bevelThickness: 0.015 });
        const archFrameMesh = new THREE.Mesh(archFrameGeo, whiteBootMat);
        archFrameMesh.position.set(0, 0, bootD / 2 - 0.24);
        archFrameMesh.castShadow = true;
        ankleBootHousing.add(archFrameMesh);

        const archCeiling = new THREE.Mesh(new THREE.CylinderGeometry(portalW / 2, portalW / 2, 0.26, 16, 1, true, -Math.PI / 2, Math.PI), innerLinerMat);
        archCeiling.rotation.x = Math.PI / 2;
        archCeiling.rotation.y = Math.PI / 2;
        archCeiling.position.set(0, portalH - 0.14, bootD / 2 - 0.12);
        ankleBootHousing.add(archCeiling);

        const rearWall = new THREE.Mesh(new THREE.BoxGeometry(bootW, portalH + 0.06, 0.16), whiteBootMat);
        rearWall.position.set(0, (portalH + 0.06) / 2, -bootD / 2 + 0.08);
        ankleBootHousing.add(rearWall);

        // Upper Tower
        const towerBaseY = portalH + 0.04, towerH = bootH - towerBaseY;
        const towerGeo = new THREE.BoxGeometry(bootW, towerH, bootD - 0.08, 16, 10, 16);
        const tp = towerGeo.attributes.position;
        for (let i = 0; i < tp.count; i++) {
            let x = tp.getX(i);
            let y = tp.getY(i) + towerH / 2;
            let z = tp.getZ(i);
            const t = y / towerH;
            x *= (1.0 - t * 0.26);
            z = z * (1.0 - t * 0.24) - t * 0.06;
            tp.setXYZ(i, x, y, z);
        }
        towerGeo.computeVertexNormals();
        const upperTowerMesh = new THREE.Mesh(towerGeo, whiteBootMat);
        upperTowerMesh.position.set(0, towerBaseY, -0.04);
        upperTowerMesh.castShadow = true;
        ankleBootHousing.add(upperTowerMesh);

        // Carry Handle
        const handleCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.70, 0.20),
            new THREE.Vector3(0, 0.52, 0.34),
            new THREE.Vector3(0, 0.30, 0.33)
        ]);
        const handleMesh = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 20, 0.04, 12, false), handleGreyMat);
        handleMesh.castShadow = true;
        ankleBootHousing.add(handleMesh);

        root.add(ankleBootHousing);

        // Dummy Leg/Foot for Insertion Preview
        const ankleDummyFootGroup = new THREE.Group();
        ankleDummyFootGroup.position.set(bootX, 0.32, 0.92);
        ankleDummyFootGroup.visible = false;

        const skinMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d, roughness: 0.5 });
        const sockMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 });
        const calfMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.90), skinMat);
        calfMesh.position.set(0, 0, 0.38);
        ankleDummyFootGroup.add(calfMesh);

        const footMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.22), sockMat);
        footMesh.position.set(0, 0.15, -0.05);
        ankleDummyFootGroup.add(footMesh);
        root.add(ankleDummyFootGroup);

        root.userData = {
            type: 'ankle',
            inserted: false,
            progress: 0,
            leftSide: false,
            toggleInsert: function() { this.inserted = !this.inserted; return this.inserted; },
            swapSide: function() { this.leftSide = !this.leftSide; return this.leftSide; },
            update: function() {
                const targetSlide = this.inserted ? 1 : 0;
                this.progress += (targetSlide - this.progress) * 0.09;
                ankleDummyFootGroup.visible = this.progress > 0.02;
                ankleDummyFootGroup.position.z = 0.92 - this.progress * 0.96;
                const baseSX = this.baseScaleX || Math.abs(root.scale.x) || 1;
                const targetScaleX = (this.leftSide ? -1 : 1) * baseSX;
                root.scale.x += (targetScaleX - root.scale.x) * 0.12;
            }
        };

        return root;
    }

    // =========================================================
    // 4. dSTREAM FLEX EXTREMITY / ELBOW COIL
    // =========================================================
    function buildElbowFlexCoil() {
        const root = new THREE.Group();
        root.name = 'mri_coil_elbow';

        const wedgeGreyMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.62 });
        const sleeveCreamMat = new THREE.MeshStandardMaterial({ color: 0xf3f2ed, roughness: 0.38 });
        const innerPadGreyMat = new THREE.MeshStandardMaterial({ color: 0xbec3ca, roughness: 0.72 });
        const strapWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
        const buckleBlackMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.35 });

        const wedgeW = 1.65, wedgeD = 1.18;
        const wedgeGeo = new THREE.BoxGeometry(wedgeW, 0.26, wedgeD, 24, 3, 14);
        const wPos = wedgeGeo.attributes.position;
        const channelCenterX = 0.36, channelHalfW = 0.24;

        for (let i = 0; i < wPos.count; i++) {
            const x = wPos.getX(i);
            const y = wPos.getY(i);
            const normX = x / (wedgeW / 2);
            let newY = y + 0.14 + (1 - normX * normX) * 0.12;
            if (y > 0 && Math.abs(x - channelCenterX) < channelHalfW) newY -= 0.085;
            wPos.setY(i, newY);
        }
        wedgeGeo.computeVertexNormals();
        const wedgeMesh = new THREE.Mesh(wedgeGeo, wedgeGreyMat);
        wedgeMesh.castShadow = true;
        wedgeMesh.receiveShadow = true;
        root.add(wedgeMesh);

        const sleeveGroup = new THREE.Group();
        sleeveGroup.position.set(channelCenterX, 0.19, -0.05);

        const outerR = 0.25, innerR = 0.21, sleeveLen = 0.86, cylCenterY = 0.26;
        const basePedestal = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, sleeveLen), sleeveCreamMat);
        basePedestal.position.set(0, 0.055, 0);
        sleeveGroup.add(basePedestal);

        const botArcOuter = new THREE.Mesh(new THREE.CylinderGeometry(outerR, outerR, sleeveLen, 20, 1, true, Math.PI * 0.67, Math.PI * 0.66), sleeveCreamMat);
        botArcOuter.rotation.x = Math.PI / 2;
        botArcOuter.rotation.y = Math.PI / 2;
        botArcOuter.position.set(0, cylCenterY, 0);
        sleeveGroup.add(botArcOuter);

        const tongueBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.34), sleeveCreamMat);
        tongueBase.position.set(0, 0.045, sleeveLen / 2 + 0.14);
        sleeveGroup.add(tongueBase);

        const tonguePad = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.035, 0.34), innerPadGreyMat);
        tonguePad.position.set(0, 0.088, sleeveLen / 2 + 0.14);
        sleeveGroup.add(tonguePad);

        const elbowLeftSegments = [];
        const elbowRightSegments = [];

        function buildArticulatedFlexWing(sideSign) {
            const segCount = 6;
            const totalArc = sideSign === -1 ? 2.26 : 2.02;
            const segArc = totalArc / segCount;
            const radiusOffset = sideSign === -1 ? outerR + 0.012 : outerR;
            const segLen = segArc * radiusOffset;
            const wallThick = 0.032;
            const baseAngle = sideSign * 0.54;
            let parentNode = sleeveGroup;
            const segmentsList = [];

            for (let idx = 0; idx < segCount; idx++) {
                const segPivot = new THREE.Group();
                if (idx === 0) {
                    segPivot.position.set(Math.sin(baseAngle) * radiusOffset, cylCenterY - Math.cos(baseAngle) * radiusOffset, 0);
                    segPivot.rotation.z = sideSign * 0.54;
                } else {
                    segPivot.position.set(0, segLen, 0);
                }

                const outerSeg = new THREE.Mesh(new THREE.BoxGeometry(wallThick, segLen + 0.014, sleeveLen), sleeveCreamMat);
                outerSeg.position.set(sideSign * (wallThick * 0.5), segLen * 0.5, 0);
                outerSeg.castShadow = true;
                segPivot.add(outerSeg);

                const innerSeg = new THREE.Mesh(new THREE.BoxGeometry(0.018, segLen + 0.012, sleeveLen - 0.012), innerPadGreyMat);
                innerSeg.position.set(-sideSign * 0.008, segLen * 0.5, 0);
                segPivot.add(innerSeg);

                if (idx >= 2) {
                    for (let zStrap of [-0.22, 0.22]) {
                        const strapSeg = new THREE.Mesh(new THREE.BoxGeometry(0.014, segLen + 0.014, 0.135), strapWhiteMat);
                        strapSeg.position.set(sideSign * (wallThick + 0.007), segLen * 0.5, zStrap);
                        segPivot.add(strapSeg);
                    }
                }

                if (idx === segCount - 1) {
                    for (let zStrap of [-0.22, 0.22]) {
                        const buckleBox = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.088, 0.15), buckleBlackMat);
                        buckleBox.position.set(sideSign * (wallThick + 0.015), segLen * 0.78, zStrap);
                        segPivot.add(buckleBox);
                    }
                }

                parentNode.add(segPivot);
                segmentsList.push({ node: segPivot, index: idx, closedBend: sideSign * segArc });
                parentNode = segPivot;
            }
            return segmentsList;
        }

        elbowLeftSegments.push(...buildArticulatedFlexWing(-1));
        elbowRightSegments.push(...buildArticulatedFlexWing(1));
        root.add(sleeveGroup);

        root.userData = {
            type: 'elbow',
            unwrapped: false,
            progress: 0,
            leftSide: false,
            toggleWrap: function() { this.unwrapped = !this.unwrapped; return this.unwrapped; },
            swapSide: function() { this.leftSide = !this.leftSide; return this.leftSide; },
            update: function() {
                const targetUnwrap = this.unwrapped ? 1 : 0;
                this.progress += (targetUnwrap - this.progress) * 0.09;
                elbowLeftSegments.forEach(seg => {
                    seg.node.rotation.z = seg.index === 0 ? -0.54 + this.progress * 0.90 : seg.closedBend * (1 - this.progress);
                });
                elbowRightSegments.forEach(seg => {
                    seg.node.rotation.z = seg.index === 0 ? 0.54 - this.progress * 0.90 : seg.closedBend * (1 - this.progress);
                });
                const baseSX = this.baseScaleX || Math.abs(root.scale.x) || 1;
                const targetScaleX = (this.leftSide ? -1 : 1) * baseSX;
                root.scale.x += (targetScaleX - root.scale.x) * 0.12;
                if (this.couchElbowShiftX) {
                    const targetPosX = (this.leftSide ? 1 : -1) * this.couchElbowShiftX;
                    root.position.x += (targetPosX - root.position.x) * 0.12;
                }
            }
        };

        return root;
    }

    // =========================================================
    // 5. ANTERIOR BODY ARRAY COIL
    // =========================================================
    function buildBodyArrayCoil() {
        const root = new THREE.Group();
        root.name = 'mri_coil_body';

        const matDarkGrey = new THREE.MeshStandardMaterial({ color: 0x6c7075, roughness: 0.78, metalness: 0.03 });
        const creamFoamMat = new THREE.MeshStandardMaterial({ color: 0xeae8df, roughness: 0.82 });
        const whitePodMat = new THREE.MeshStandardMaterial({ color: 0xf7f8fa, roughness: 0.28, metalness: 0.04 });
        const loopGreyMat = new THREE.MeshStandardMaterial({ color: 0xc2c5c8, roughness: 0.45 });
        const strapCreamMat = new THREE.MeshStandardMaterial({ color: 0xedece4, roughness: 0.65, side: THREE.DoubleSide });
        const velcroDarkMat = new THREE.MeshStandardMaterial({ color: 0x4b4442, roughness: 0.92 });
        const connectorPinMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.4 });
        const brassPinMat = new THREE.MeshStandardMaterial({ color: 0x927848, roughness: 0.3, metalness: 0.8 });

        function createNotchedMatShape(inset = 0) {
            const hw = 0.98 - inset, hd = 0.60 - inset, chamfer = 0.14, notchW = 0.13, notchD = 0.05;
            const s = new THREE.Shape();
            s.moveTo(-hw + chamfer, -hd);
            s.lineTo(-notchW, -hd);
            s.lineTo(-notchW + 0.03, -hd + notchD);
            s.lineTo(notchW - 0.03, -hd + notchD);
            s.lineTo(notchW, -hd);
            s.lineTo(hw - chamfer, -hd);
            s.lineTo(hw, -hd + chamfer);
            s.lineTo(hw, -0.09);
            s.lineTo(hw - 0.045, 0);
            s.lineTo(hw, 0.09);
            s.lineTo(hw, hd - chamfer);
            s.lineTo(hw - chamfer, hd);
            s.lineTo(notchW, hd);
            s.lineTo(notchW - 0.03, hd - notchD);
            s.lineTo(-notchW + 0.03, hd - notchD);
            s.lineTo(-notchW, hd);
            s.lineTo(-hw + chamfer, hd);
            s.lineTo(-hw, hd - chamfer);
            s.lineTo(-hw, 0.09);
            s.lineTo(-hw + 0.045, 0);
            s.lineTo(-hw, -0.09);
            s.lineTo(-hw, -hd + chamfer);
            s.closePath();

            function addHole(cx, cy, w, h, r) {
                const hole = new THREE.Path();
                const x0 = cx - w / 2, y0 = cy - h / 2;
                hole.moveTo(x0 + r, y0);
                hole.lineTo(x0 + w - r, y0);
                hole.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
                hole.lineTo(x0 + w, y0 + h - r);
                hole.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
                hole.lineTo(x0 + r, y0 + h);
                hole.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
                hole.lineTo(x0, y0 + r);
                hole.quadraticCurveTo(x0, y0, x0 + r, y0);
                s.holes.push(hole);
            }

            addHole(-0.66, -0.31, 0.34, 0.32, 0.055);
            addHole(0.66, -0.31, 0.34, 0.32, 0.055);
            addHole(-0.66, 0.31, 0.34, 0.32, 0.055);
            addHole(0.66, 0.31, 0.34, 0.32, 0.055);

            addHole(0, -0.25, 0.14, 0.055, 0.02);
            addHole(0, -0.14, 0.14, 0.055, 0.02);
            addHole(0, 0.14, 0.14, 0.055, 0.02);
            addHole(0, 0.25, 0.14, 0.055, 0.02);
            return s;
        }

        const underGeo = new THREE.ExtrudeGeometry(createNotchedMatShape(0.012), { depth: 0.026, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.008, bevelThickness: 0.008 });
        underGeo.rotateX(Math.PI / 2);
        const bodyUnderMesh = new THREE.Mesh(underGeo, creamFoamMat);
        bodyUnderMesh.position.y = 0.032;
        bodyUnderMesh.castShadow = true;
        root.add(bodyUnderMesh);
        const bodyUnderOrigPos = Float32Array.from(bodyUnderMesh.geometry.attributes.position.array);

        const matGeo = new THREE.ExtrudeGeometry(createNotchedMatShape(0), { depth: 0.034, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.012, bevelThickness: 0.010 });
        matGeo.rotateX(Math.PI / 2);
        const bodyMatMesh = new THREE.Mesh(matGeo, matDarkGrey);
        bodyMatMesh.position.y = 0.068;
        bodyMatMesh.castShadow = true;
        root.add(bodyMatMesh);
        const bodyMatOrigPos = Float32Array.from(bodyMatMesh.geometry.attributes.position.array);

        const bodyMountedItems = [];
        const bodyFoldedStraps = [];
        const bodyExtendedStraps = [];

        function createHexPodMesh() {
            const pw = 0.30, pd = 0.33, cut = 0.075;
            const ps = new THREE.Shape();
            ps.moveTo(-pw / 2 + cut, -pd / 2);
            ps.lineTo(pw / 2 - cut, -pd / 2);
            ps.lineTo(pw / 2, -pd / 2 + cut * 0.85);
            ps.lineTo(pw / 2, pd / 2 - cut * 0.85);
            ps.lineTo(pw / 2 - cut, pd / 2);
            ps.lineTo(-pw / 2 + cut, pd / 2);
            ps.lineTo(-pw / 2, pd / 2 - cut * 0.85);
            ps.lineTo(-pw / 2, -pd / 2 + cut * 0.85);
            ps.closePath();

            const podGeo = new THREE.ExtrudeGeometry(ps, { depth: 0.056, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.014, bevelThickness: 0.012 });
            podGeo.rotateX(Math.PI / 2);
            return new THREE.Mesh(podGeo, whitePodMat);
        }

        const podConfigs = [
            { x: -0.32, z: -0.25, side: -1, hasStrap: true },
            { x:  0.32, z: -0.25, side:  1, hasStrap: false },
            { x: -0.32, z:  0.25, side: -1, hasStrap: false },
            { x:  0.32, z:  0.25, side:  1, hasStrap: true }
        ];

        podConfigs.forEach(cfg => {
            const podGroup = new THREE.Group();
            podGroup.position.set(cfg.x, 0.132, cfg.z);

            const podMesh = createHexPodMesh();
            podMesh.castShadow = true;
            podGroup.add(podMesh);

            if (cfg.hasStrap) {
                const foldedBundle = new THREE.Group();
                foldedBundle.position.set(cfg.side * 0.28, -0.022, 0);
                const roll1 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.175, 12), strapCreamMat);
                roll1.rotation.x = Math.PI / 2;
                foldedBundle.add(roll1);
                podGroup.add(foldedBundle);
                bodyFoldedStraps.push(foldedBundle);

                const extendedStrap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.012, 0.175), strapCreamMat);
                extendedStrap.position.set(cfg.side * 0.46, -0.032, 0);
                extendedStrap.visible = false;
                podGroup.add(extendedStrap);
                bodyExtendedStraps.push({ mesh: extendedStrap, side: cfg.side });
            }

            root.add(podGroup);
            bodyMountedItems.push({ node: podGroup, baseX: cfg.x, baseY: 0.132, baseZ: cfg.z, tilt: true });
        });

        // Coaxial RF Cable Loop & Gantry Connector
        const loopAssembly = new THREE.Group();
        const loopPoints = [
            new THREE.Vector3(0.51, 0.15, 0.40),
            new THREE.Vector3(0.53, 0.13, 0.56),
            new THREE.Vector3(0.28, 0.11, 0.68),
            new THREE.Vector3(-0.08, 0.11, 0.70),
            new THREE.Vector3(-0.46, 0.11, 0.66),
            new THREE.Vector3(-0.82, 0.12, 0.50),
            new THREE.Vector3(-0.92, 0.13, 0.16),
            new THREE.Vector3(-0.88, 0.13, -0.22),
            new THREE.Vector3(-0.70, 0.12, -0.52),
            new THREE.Vector3(-0.34, 0.11, -0.64),
            new THREE.Vector3(0.06, 0.11, -0.63),
            new THREE.Vector3(0.42, 0.12, -0.54),
            new THREE.Vector3(0.72, 0.14, -0.34),
            new THREE.Vector3(0.92, 0.16, -0.10)
        ];
        const mainLoopCurve = new THREE.CatmullRomCurve3(loopPoints);
        const mainLoopTube = new THREE.Mesh(new THREE.TubeGeometry(mainLoopCurve, 64, 0.025, 12, false), loopGreyMat);
        loopAssembly.add(mainLoopTube);

        // Connector Plug
        const connectorGroup = new THREE.Group();
        connectorGroup.position.set(0.95, 0.175, -0.06);
        connectorGroup.rotation.y = -0.45;
        const plugHousing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.085, 0.22), whitePodMat);
        connectorGroup.add(plugHousing);
        loopAssembly.add(connectorGroup);

        root.add(loopAssembly);
        bodyMountedItems.push({ node: loopAssembly, baseX: 0, baseY: 0, baseZ: 0, tilt: false, isLoop: true });

        root.userData = {
            type: 'body',
            arched: false,
            archProgress: 0,
            strapsOut: false,
            strapProgress: 0,
            toggleArch: function() { this.arched = !this.arched; return this.arched; },
            toggleStraps: function() { this.strapsOut = !this.strapsOut; return this.strapsOut; },
            update: function() {
                const targetArch = this.arched ? 1 : 0;
                this.archProgress += (targetArch - this.archProgress) * 0.09;

                const applyArch = (mesh, orig) => {
                    const pos = mesh.geometry.attributes.position;
                    for (let i = 0; i < pos.count; i++) {
                        const ox = orig[i * 3], oy = orig[i * 3 + 1], oz = orig[i * 3 + 2];
                        const normX = ox / 0.98;
                        const lift = Math.cos(normX * (Math.PI / 2)) * 0.28 * this.archProgress;
                        pos.setXYZ(i, ox, oy + lift, oz);
                    }
                    pos.needsUpdate = true;
                    mesh.geometry.computeVertexNormals();
                };
                applyArch(bodyMatMesh, bodyMatOrigPos);
                applyArch(bodyUnderMesh, bodyUnderOrigPos);

                bodyMountedItems.forEach(item => {
                    const normX = item.baseX / 0.98;
                    item.node.position.y = item.baseY + Math.cos(normX * (Math.PI / 2)) * 0.28 * this.archProgress;
                    if (item.tilt) item.node.rotation.z = -Math.sin(normX * (Math.PI / 2)) * (Math.PI / 2) * (0.28 / 0.98) * this.archProgress;
                    if (item.isLoop) item.node.scale.y = 1 + this.archProgress * 0.45;
                });

                const targetStrap = this.strapsOut ? 1 : 0;
                this.strapProgress += (targetStrap - this.strapProgress) * 0.12;
                bodyFoldedStraps.forEach(f => f.visible = this.strapProgress < 0.5);
                bodyExtendedStraps.forEach(e => {
                    e.mesh.visible = this.strapProgress > 0.08;
                    e.mesh.scale.x = Math.max(0.05, this.strapProgress);
                    e.mesh.position.x = e.side * (0.20 + 0.26 * this.strapProgress);
                });
            }
        };

        return root;
    }

    // =========================================================
    // 6. dSTREAM WRIST 8CH CLAMSHELL COIL
    // =========================================================
    function buildWristCoil() {
        const root = new THREE.Group();
        root.name = 'mri_coil_wrist';

        const creamShellMat = new THREE.MeshStandardMaterial({ color: 0xf2f1ec, roughness: 0.30, metalness: 0.04 });
        const trayGreyMat = new THREE.MeshStandardMaterial({ color: 0xbcc0c6, roughness: 0.72 });
        const linerGreyMat = new THREE.MeshStandardMaterial({ color: 0xa6abb2, roughness: 0.65, side: THREE.DoubleSide });
        const latchGreyMat = new THREE.MeshStandardMaterial({ color: 0xa8acb2, roughness: 0.40 });
        const seamLineMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.8 });
        const goldPinMat = new THREE.MeshStandardMaterial({ color: 0xc59b38, roughness: 0.28, metalness: 0.85 });
        const darkSocketMat = new THREE.MeshStandardMaterial({ color: 0x3b2f28, roughness: 0.75 });

        // Base Tray
        const baseW = 1.62, baseD = 0.96;
        const baseGeo = new THREE.BoxGeometry(baseW, 0.055, baseD, 28, 2, 14);
        const bPos = baseGeo.attributes.position;
        for (let i = 0; i < bPos.count; i++) {
            const x = bPos.getX(i);
            const y = bPos.getY(i);
            const normX = (x + 0.15) / 0.96;
            bPos.setY(i, y + 0.045 + Math.pow(Math.max(-0.4, normX), 2) * 0.14);
        }
        baseGeo.computeVertexNormals();
        const creamBaseTray = new THREE.Mesh(baseGeo, creamShellMat);
        creamBaseTray.castShadow = true;
        root.add(creamBaseTray);

        const housingGroup = new THREE.Group();
        housingGroup.position.set(-0.46, 0.12, 0);

        const halfW = 0.21, boxH = 0.56, boxD = 0.78;

        for (let side of [-1, 1]) {
            for (let hy of [0.05, boxH - 0.03]) {
                const hingeBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.075, 16), creamShellMat);
                hingeBarrel.position.set(side * (halfW * 0.72), hy, -boxD / 2 - 0.01);
                housingGroup.add(hingeBarrel);
            }
        }

        // Right Door
        const wristRightDoorPivot = new THREE.Group();
        wristRightDoorPivot.position.set(halfW * 0.72, 0, -boxD / 2 - 0.01);
        const rightDoorLocal = new THREE.Group();
        rightDoorLocal.position.set(-halfW * 0.72, 0, boxD / 2 + 0.01);

        const rightShell = new THREE.Mesh(new THREE.BoxGeometry(halfW, boxH, boxD), creamShellMat);
        rightShell.position.set(halfW / 2 + 0.002, boxH / 2, 0);
        rightShell.castShadow = true;
        rightDoorLocal.add(rightShell);

        const thumbBulge = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, boxD * 0.82, 16, 1, false, 0, Math.PI), creamShellMat);
        thumbBulge.rotation.x = Math.PI / 2;
        thumbBulge.position.set(halfW - 0.02, boxH * 0.44, 0);
        rightDoorLocal.add(thumbBulge);

        // Push Buttons
        for (let bz of [-0.14, 0.22]) {
            const btnCap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.024, 16), creamShellMat);
            btnCap.position.set(halfW * 0.48, boxH + 0.026, bz);
            rightDoorLocal.add(btnCap);
        }

        // Right Liner
        const rightCavityWall = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, boxD + 0.006, 18, 1, true, 0, Math.PI), linerGreyMat);
        rightCavityWall.rotation.x = Math.PI / 2;
        rightCavityWall.position.set(0.005, boxH * 0.44, 0);
        rightDoorLocal.add(rightCavityWall);

        // Gold Pins
        for (let py of [boxH - 0.045, 0.055]) {
            for (let pz of [-0.22, 0.04, 0.28]) {
                const goldPin = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.032, 8), goldPinMat);
                goldPin.rotation.z = Math.PI / 2;
                goldPin.position.set(-0.012, py, pz);
                rightDoorLocal.add(goldPin);
            }
        }
        wristRightDoorPivot.add(rightDoorLocal);
        housingGroup.add(wristRightDoorPivot);

        // Left Door
        const wristLeftDoorPivot = new THREE.Group();
        wristLeftDoorPivot.position.set(-halfW * 0.72, 0, -boxD / 2 - 0.01);
        const leftDoorLocal = new THREE.Group();
        leftDoorLocal.position.set(halfW * 0.72, 0, boxD / 2 + 0.01);

        const leftShell = new THREE.Mesh(new THREE.BoxGeometry(halfW, boxH, boxD), creamShellMat);
        leftShell.position.set(-halfW / 2 - 0.002, boxH / 2, 0);
        leftShell.castShadow = true;
        leftDoorLocal.add(leftShell);

        const leftCavityWall = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, boxD + 0.006, 18, 1, true, Math.PI, Math.PI), linerGreyMat);
        leftCavityWall.rotation.x = Math.PI / 2;
        leftCavityWall.position.set(-0.005, boxH * 0.44, 0);
        leftDoorLocal.add(leftCavityWall);

        const latchBase = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.115, 0.065), latchGreyMat);
        latchBase.position.set(-halfW - 0.012, boxH * 0.34, boxD / 2 - 0.03);
        leftDoorLocal.add(latchBase);

        wristLeftDoorPivot.add(leftDoorLocal);
        housingGroup.add(wristLeftDoorPivot);

        // Hand Model Preview
        const wristDummyHandGroup = new THREE.Group();
        wristDummyHandGroup.position.set(0, boxH * 0.44, 0.85);
        wristDummyHandGroup.visible = false;
        const skinMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d, roughness: 0.5 });
        const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 });
        const forearmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.55), sleeveMat);
        forearmMesh.position.set(0, -0.02, 0.34);
        wristDummyHandGroup.add(forearmMesh);
        const handPalmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.32), skinMat);
        handPalmMesh.position.set(0, 0.01, -0.22);
        wristDummyHandGroup.add(handPalmMesh);
        housingGroup.add(wristDummyHandGroup);

        root.add(housingGroup);

        root.userData = {
            type: 'wrist',
            open: false,
            angle: 0,
            leftSide: false,
            handIn: false,
            handProgress: 0,
            toggleHinge: function() { this.open = !this.open; return this.open; },
            toggleHand: function() { this.handIn = !this.handIn; return this.handIn; },
            swapSide: function() { this.leftSide = !this.leftSide; return this.leftSide; },
            update: function() {
                const targetAngle = this.open ? 0.42 : 0;
                this.angle += (targetAngle - this.angle) * 0.09;
                wristLeftDoorPivot.rotation.y = -this.angle;
                wristRightDoorPivot.rotation.y = this.angle;
                if (wristDummyHandGroup) {
                    const targetSlide = this.handIn ? 1 : 0;
                    this.handProgress += (targetSlide - this.handProgress) * 0.09;
                    wristDummyHandGroup.visible = this.handProgress > 0.02;
                    wristDummyHandGroup.position.z = 0.85 - this.handProgress * 0.78;
                }
                const baseSX = this.baseScaleX || Math.abs(root.scale.x) || 1;
                const targetScaleX = (this.leftSide ? -1 : 1) * baseSX;
                root.scale.x += (targetScaleX - root.scale.x) * 0.12;
            }
        };

        return root;
    }

    // =========================================================
    // 7. dSTREAM SHOULDER 16CH COIL
    // =========================================================
    function buildShoulderCoil() {
        const root = new THREE.Group();
        root.name = 'mri_coil_shoulder';

        const whiteCoilMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f6, roughness: 0.28, metalness: 0.03 });
        const innerCupMat = new THREE.MeshStandardMaterial({ color: 0xe6e7eb, roughness: 0.42, side: THREE.DoubleSide });
        const slotRecessMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.75 });
        const seamGreyMat = new THREE.MeshStandardMaterial({ color: 0xbec3ca, roughness: 0.55 });

        // Slotted Base Plate
        const plateW = 1.66, plateD = 0.88, plateH = 0.052;
        const slotHalfW = 0.46, slotHalfD = 0.032, centerNotchR = 0.072;
        const plateShape = new THREE.Shape();
        const r = 0.035;
        plateShape.moveTo(-plateW / 2 + r, -plateD / 2);
        plateShape.lineTo(plateW / 2 - r, -plateD / 2);
        plateShape.quadraticCurveTo(plateW / 2, -plateD / 2, plateW / 2, -plateD / 2 + r);
        plateShape.lineTo(plateW / 2, plateD / 2 - r);
        plateShape.quadraticCurveTo(plateW / 2, plateD / 2, plateW / 2 - r, plateD / 2);
        plateShape.lineTo(-plateW / 2 + r, plateD / 2);
        plateShape.quadraticCurveTo(-plateW / 2, plateD / 2, -plateW / 2, plateD / 2 - r);
        plateShape.lineTo(-plateW / 2, -plateD / 2 + r);
        plateShape.quadraticCurveTo(-plateW / 2, -plateD / 2, -plateW / 2 + r, -plateD / 2);

        const slotHole = new THREE.Path();
        slotHole.moveTo(-slotHalfW, -slotHalfD);
        slotHole.lineTo(-centerNotchR, -slotHalfD);
        slotHole.absarc(0, 0, centerNotchR, -Math.PI + 0.46, -0.46, false);
        slotHole.lineTo(slotHalfW, -slotHalfD);
        slotHole.lineTo(slotHalfW, slotHalfD);
        slotHole.lineTo(centerNotchR, slotHalfD);
        slotHole.absarc(0, 0, centerNotchR, 0.46, Math.PI - 0.46, false);
        slotHole.lineTo(-slotHalfW, slotHalfD);
        slotHole.closePath();
        plateShape.holes.push(slotHole);

        const plateGeo = new THREE.ExtrudeGeometry(plateShape, { depth: plateH, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.01, bevelThickness: 0.008 });
        plateGeo.rotateX(Math.PI / 2);
        const basePlateMesh = new THREE.Mesh(plateGeo, whiteCoilMat);
        basePlateMesh.position.set(0, 0.068, 0);
        basePlateMesh.castShadow = true;
        root.add(basePlateMesh);

        // Shoulder Pod
        const shoulderPodGroup = new THREE.Group();
        shoulderPodGroup.position.set(0.36, 0.076, -0.02);

        const discRadius = 0.285;
        const turntableDisc = new THREE.Mesh(new THREE.CylinderGeometry(discRadius, discRadius + 0.012, 0.032, 28), whiteCoilMat);
        turntableDisc.position.set(0, 0.016, 0);
        turntableDisc.castShadow = true;
        shoulderPodGroup.add(turntableDisc);

        const shoulderCupSwivelGroup = new THREE.Group();
        shoulderCupSwivelGroup.position.set(0, 0.032, 0);

        // C-Shaped Cup Shell
        const cupHeight = 0.56, cupDepth = 0.54, shellThick = 0.046;
        const cShellGeo = new THREE.BoxGeometry(shellThick, cupHeight, cupDepth, 3, 24, 20);
        const csPos = cShellGeo.attributes.position;
        for (let i = 0; i < csPos.count; i++) {
            const rawX = csPos.getX(i);
            const rawY = csPos.getY(i);
            const rawZ = csPos.getZ(i);
            const tY = (rawY + cupHeight / 2) / cupHeight;
            const normZ = rawZ / (cupDepth / 2);

            const arcAngle = (tY - 0.46) * Math.PI * 0.92;
            const archRadiusX = 0.30;
            const archCenterX = -0.01;
            const archCenterY = 0.285;

            const zRoundPull = Math.pow(Math.abs(normZ), 2.6) * 0.055;
            const curveX = archCenterX + Math.cos(arcAngle) * (archRadiusX - zRoundPull);
            const curveY = archCenterY + Math.sin(arcAngle) * 0.285;
            const nx = Math.cos(arcAngle);
            const ny = Math.sin(arcAngle);

            const topCrownTaper = tY > 0.72 ? Math.pow((tY - 0.72) / 0.28, 1.5) * 0.045 : 0;
            csPos.setXYZ(i, curveX + nx * rawX, curveY + ny * rawX, rawZ * (1 - topCrownTaper));
        }
        cShellGeo.computeVertexNormals();
        const cShellMesh = new THREE.Mesh(cShellGeo, whiteCoilMat);
        cShellMesh.castShadow = true;
        shoulderCupSwivelGroup.add(cShellMesh);

        // Inner Pad
        const innerPadWall = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 0.44, 20, 1, true, -Math.PI * 0.42, Math.PI * 0.84), innerCupMat);
        innerPadWall.rotation.y = Math.PI / 2;
        innerPadWall.position.set(0.02, 0.28, 0);
        shoulderCupSwivelGroup.add(innerPadWall);

        // T-Bar Locking Knob
        const knobGroup = new THREE.Group();
        knobGroup.position.set(-0.05, 0.596, 0.02);
        knobGroup.rotation.z = 0.08;
        const knobBase = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.022, 16), whiteCoilMat);
        knobGroup.add(knobBase);
        const knobCrossA = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, 0.048), whiteCoilMat);
        knobCrossA.position.y = 0.018;
        knobGroup.add(knobCrossA);
        shoulderCupSwivelGroup.add(knobGroup);

        shoulderPodGroup.add(shoulderCupSwivelGroup);
        root.add(shoulderPodGroup);

        root.userData = {
            type: 'shoulder',
            side: 1,
            swiveled: false,
            swivelAngle: 0,
            slideSide: function() { this.side *= -1; return this.side; },
            toggleSwivel: function() { this.swiveled = !this.swiveled; return this.swiveled; },
            update: function() {
                const slideRange = this.slideRange || 0.36;
                const targetX = this.side * slideRange;
                shoulderPodGroup.position.x += (targetX - shoulderPodGroup.position.x) * 0.09;
                const targetFlipY = this.side === 1 ? 0 : Math.PI;
                const targetSwivelY = targetFlipY + (this.swiveled ? (this.side * 0.38) : 0);
                this.swivelAngle += (targetSwivelY - this.swivelAngle) * 0.09;
                shoulderCupSwivelGroup.rotation.y = this.swivelAngle;
            }
        };

        return root;
    }

    // =========================================================
    // COIL CATALOG & METADATA
    // =========================================================
    const COIL_CATALOG = {
        'head_matrix': {
            id: 'head_matrix',
            title: 'dStream HeadNeck Spine Coil',
            shortName: 'Head & Neck',
            badgeName: 'Head/Neck Spine',
            icon: '🧠',
            category: 'neuro',
            stationNum: 1,
            desc: 'Neurovascular coil system for MRI Brain & C-Spine: sky-blue contoured posterior base with detachable anterior head dome and articulated neck flap.',
            channels: '16-32 ch',
            builder: buildHeadNeckSpineCoil,
            tableScale: 0.54,
            couchScale: 0.54,
            couchOffset: { x: 0, y: 0.18, z: 1.05 },
            couchRotation: { x: 0, y: 0, z: 0 },
            actions: [
                { id: 'toggle_anterior', label: 'Detach Anterior Dome', getActiveLabel: c => c.userData.detached ? 'Dock Anterior Dome' : 'Detach Anterior Dome', toggle: c => c.userData.toggleAnterior(), trigger: c => c.userData.toggleAnterior() },
                { id: 'toggle_neck', label: 'Raise Neck Flap', getActiveLabel: c => c.userData.neckRaised ? 'Lower Neck Flap' : 'Raise Neck Flap', toggle: c => c.userData.toggleNeckFlap(), trigger: c => c.userData.toggleNeckFlap() }
            ]
        },
        'body_array': {
            id: 'body_array',
            title: 'Anterior Body Array Coil',
            shortName: 'Body Array',
            badgeName: 'Body Array (16ch)',
            icon: '🫁',
            category: 'torso',
            stationNum: 1,
            desc: 'Multi-channel torso & pelvis array featuring sculpted foam carrier pad, 4 hexagonal RF modules, coaxial loop ring with baluns, and Velcro straps.',
            channels: '16 ch',
            builder: buildBodyArrayCoil,
            tableScale: 0.54,
            couchScale: 0.62,
            couchOffset: { x: 0, y: 0.22, z: 0.15 },
            couchRotation: { x: 0, y: 0, z: 0 },
            actions: [
                { id: 'toggle_arch', label: 'Drape Over Patient', getActiveLabel: c => c.userData.arched ? 'Lay Flat on Couch' : 'Drape Over Patient', trigger: c => c.userData.toggleArch() },
                { id: 'toggle_straps', label: 'Extend Straps', getActiveLabel: c => c.userData.strapsOut ? 'Fold Straps' : 'Extend Straps', trigger: c => c.userData.toggleStraps() }
            ]
        },
        'shoulder_coil': {
            id: 'shoulder_coil',
            title: 'dStream Shoulder 16ch Coil',
            shortName: 'Shoulder Coil',
            badgeName: 'Shoulder (16ch)',
            icon: '💪',
            category: 'extremity',
            stationNum: 1,
            desc: 'Contoured C-shaped wrap-around shoulder dome mounted on a circular turntable disc and lateral sliding base plate with T-bar locking knob.',
            channels: '16 ch',
            builder: buildShoulderCoil,
            tableScale: 0.52,
            couchScale: 0.54,
            couchOffset: { x: 0.30, y: 0.24, z: 0.65 },
            couchRotation: { x: 0, y: 0, z: 0 },
            actions: [
                { id: 'slide_shoulder', label: 'Slide L / R Side', getActiveLabel: c => c.userData.side === 1 ? 'Slide to Left' : 'Slide to Right', trigger: c => c.userData.slideSide() },
                { id: 'swivel_shoulder', label: 'Swivel Cup Angle', getActiveLabel: c => c.userData.swiveled ? 'Straighten Cup' : 'Swivel Cup Angle', trigger: c => c.userData.toggleSwivel() }
            ]
        },
        'knee_coil': {
            id: 'knee_coil',
            title: 'Smart Fit Knee Coil 3.0T',
            shortName: 'Knee Coil',
            badgeName: 'Knee Coil (3.0T)',
            icon: '🦵',
            category: 'extremity',
            stationNum: 2,
            desc: 'High-density split-shell extremity coil mounted on a lateral sliding base plate with patella inspection opening, side latches, and connector cable.',
            channels: '8-16 ch',
            builder: buildSmartFitKneeCoil,
            tableScale: 0.52,
            couchScale: 0.54,
            couchOffset: { x: 0, y: 0.24, z: -0.45 },
            couchRotation: { x: 0, y: 0, z: 0 },
            actions: [
                { id: 'toggle_shell', label: 'Open Clamshell', getActiveLabel: c => c.userData.open ? 'Close Clamshell' : 'Open Clamshell', trigger: c => c.userData.toggleShell() },
                { id: 'slide_knee', label: 'Slide L / R Knee', getActiveLabel: c => c.userData.side === 1 ? 'Slide Left Knee' : 'Slide Right Knee', trigger: c => c.userData.slideSide() }
            ]
        },
        'ankle_coil': {
            id: 'ankle_coil',
            title: 'dStream Foot / Ankle 8ch Coil',
            shortName: 'Foot & Ankle',
            badgeName: 'Foot/Ankle (8ch)',
            icon: '🦶',
            category: 'extremity',
            stationNum: 2,
            desc: 'One-piece rigid ski-boot housing with open front tunnel entry, wide grey cushion base with contralateral leg-rest trough, and carry handle.',
            channels: '8 ch',
            builder: buildFootAnkleCoil,
            tableScale: 0.52,
            couchScale: 0.54,
            couchOffset: { x: 0.12, y: 0.20, z: -0.95 },
            couchRotation: { x: 0, y: 0, z: 0 },
            actions: [
                { id: 'swap_ankle', label: 'Slide Right / Left Foot', getActiveLabel: c => c.userData.leftSide ? 'Slide to Right Foot' : 'Slide to Left Foot', trigger: c => c.userData.swapSide() }
            ]
        },
        'wrist_coil': {
            id: 'wrist_coil',
            title: 'dStream Wrist 8ch Clamshell Coil',
            shortName: 'Wrist Coil',
            badgeName: 'Wrist Clamshell (8ch)',
            icon: '✋',
            category: 'extremity',
            stationNum: 2,
            desc: 'High-resolution hinged split-shell wrist/hand coil on curved table tray with slotted guide rails, grey lining, gold RF pins, and locking buttons.',
            channels: '8 ch',
            builder: buildWristCoil,
            tableScale: 0.50,
            couchScale: 0.52,
            couchOffset: { x: 0.40, y: 0.20, z: 0.08 },
            couchRotation: { x: 0, y: 0, z: 0 },
            actions: [
                { id: 'toggle_wrist', label: 'Open Clamshell', getActiveLabel: c => c.userData.open ? 'Close Clamshell' : 'Open Clamshell', trigger: c => c.userData.toggleHinge() },
                { id: 'swap_wrist', label: 'Slide Right / Left Wrist', getActiveLabel: c => c.userData.leftSide ? 'Slide to Left Wrist' : 'Slide to Right Wrist', trigger: c => c.userData.swapSide() }
            ]
        },
        'elbow_coil': {
            id: 'elbow_coil',
            title: 'dStream Flex Extremity / Elbow Coil',
            shortName: 'Elbow Coil',
            badgeName: 'Flex Elbow Coil',
            icon: '🦾',
            category: 'extremity',
            stationNum: 2,
            desc: 'Contoured patient support wedge with recessed cradle, extended forearm tongue, 6-segment ribbed wrap-around sleeve, and dual buckle straps.',
            channels: '8 ch',
            builder: buildElbowFlexCoil,
            tableScale: 0.50,
            couchScale: 0.52,
            couchOffset: { x: 0.42, y: 0.20, z: 0.25 },
            couchRotation: { x: 0, y: 0, z: 0 },
            actions: [
                { id: 'toggle_elbow', label: 'Unbuckle & Open', getActiveLabel: c => c.userData.unwrapped ? 'Buckle & Wrap' : 'Unbuckle & Open', trigger: c => c.userData.toggleWrap() },
                { id: 'swap_elbow', label: 'Swap L / R Arm', getActiveLabel: c => c.userData.leftSide ? 'Set Right Arm' : 'Set Left Arm', trigger: c => c.userData.swapSide() }
            ]
        }
    };

    // Alias spine_array to body_array for backwards compatibility with clinical cases
    COIL_CATALOG['spine_array'] = COIL_CATALOG['body_array'];

    window.MRICoilFactory = {
        buildSmartFitKneeCoil,
        buildHeadNeckSpineCoil,
        buildFootAnkleCoil,
        buildElbowFlexCoil,
        buildBodyArrayCoil,
        buildWristCoil,
        buildShoulderCoil,
        catalog: COIL_CATALOG,
        _thumbnails: {},
        create: function(coilId) {
            return this.createCoil(coilId);
        },
        createCoil: function(coilId) {
            const def = COIL_CATALOG[coilId] || COIL_CATALOG['head_matrix'];
            const mesh = def.builder();
            mesh.userData.catalogId = def.id;
            mesh.userData.title = def.title;
            return mesh;
        },
        getCoilThumbnail: function(coilId) {
            if (this._thumbnails && this._thumbnails[coilId]) {
                return this._thumbnails[coilId];
            }
            if (!this._thumbnails) this._thumbnails = {};

            try {
                const width = 400;
                const height = 280;
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;

                const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
                renderer.setSize(width, height);
                renderer.setPixelRatio(1);

                const scene = new THREE.Scene();
                // Dark slate background matching clinical theme
                scene.background = new THREE.Color(0x0f172a);

                const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);

                const hemi = new THREE.HemisphereLight(0xffffff, 0x475569, 0.85);
                scene.add(hemi);

                const key = new THREE.DirectionalLight(0xffffff, 0.95);
                key.position.set(3, 5, 4);
                scene.add(key);

                const fill = new THREE.DirectionalLight(0x00adb5, 0.45);
                fill.position.set(-4, 2, -3);
                scene.add(fill);

                const coilMesh = this.createCoil(coilId);
                scene.add(coilMesh);

                const angles = {
                    'head_matrix': { pos: [1.7, 1.35, 1.9], look: [0, 0.35, 0] },
                    'knee_coil': { pos: [1.6, 1.3, 1.8], look: [0, 0.38, 0] },
                    'body_array': { pos: [1.65, 1.5, 1.85], look: [0, 0.28, 0] },
                    'spine_array': { pos: [1.65, 1.5, 1.85], look: [0, 0.28, 0] },
                    'shoulder_coil': { pos: [1.5, 1.35, 1.7], look: [0, 0.34, 0] },
                    'ankle_coil': { pos: [1.6, 1.35, 1.9], look: [0, 0.38, 0] },
                    'wrist_coil': { pos: [1.45, 1.25, 1.65], look: [0, 0.30, 0] },
                    'elbow_coil': { pos: [1.55, 1.35, 1.75], look: [0, 0.32, 0] }
                };

                const cfg = angles[coilId] || angles['head_matrix'];
                camera.position.set(...cfg.pos);
                camera.lookAt(...cfg.look);

                renderer.render(scene, camera);
                const dataUrl = canvas.toDataURL('image/png');

                renderer.dispose();
                this._thumbnails[coilId] = dataUrl;
                return dataUrl;
            } catch (err) {
                console.warn('[MRICoilFactory] Failed to render thumbnail for ' + coilId, err);
                return '';
            }
        }
    };

})(window);