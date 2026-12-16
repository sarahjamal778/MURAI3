// js/world.js - 3D Radiology Department & MRI Suite Environment
class RadiologyDepartment {
    constructor(scene) {
        this.scene = scene;
        this.colliders = [];
        this.interactiveObjects = [];
        this.laserActive = false;
        this.laserLandmark = 'glabella';

        // Interactive Stage 3 MRI Components
        this.scanner = {
            gantry: null,
            couchBase: null,
            couchTable: null,
            tableHeight: 0.85,
            tableZ: 0,
            laserCrosshair: null,
            boreLight: null
        };

        this.coils = {
            head_matrix: null,
            knee_coil: null,
            spine_array: null
        };
        this.displayCoils = {};
        this.interactiveCoils = [];
        this.coilTables = [];

        this.installedCoil = null;
        this.installedCoilId = null;

        this.buildDepartment();
    }

    buildDepartment() {
        // Floor
        this.buildFloors();

        // Architectural Walls & Partitions
        this.buildWalls();

        // Zone 1: Consultation / Screening Cubicle (Stage 1)
        this.buildZone1();

        // Zone 2: Waiting Lounge, Lockers & Changing Area (Stage 2)
        this.buildZone2();

        // Zone 3: Control Console Room
        this.buildZone3();

        // Zone 4: MRI Scanner Room (Stage 3)
        this.buildZone4();

        // Lighting
        this.setupLighting();
    }

    buildFloors() {
        // Main clinic floor (polished medical vinyl)
        const floorGeo = new THREE.PlaneGeometry(44, 34);
        const floorMat = new THREE.MeshStandardMaterial({
            color: 0xebf2fa,
            roughness: 0.3,
            metalness: 0.1
        });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(2, 0, 2);
        floor.receiveShadow = true;
        this.scene.add(floor);

        // Zone 4 Magnet Room RF Floor (Distinct copper/anti-static tile)
        const rfFloorGeo = new THREE.PlaneGeometry(16, 16);
        const rfFloorMat = new THREE.MeshStandardMaterial({
            color: 0xd6e4e5,
            roughness: 0.4,
            metalness: 0.2
        });
        const rfFloor = new THREE.Mesh(rfFloorGeo, rfFloorMat);
        rfFloor.rotation.x = -Math.PI / 2;
        rfFloor.position.set(14, 0.01, 9);
        rfFloor.receiveShadow = true;
        this.scene.add(rfFloor);

        // 5-Gauss line perimeter marker on floor (Safety line)
        const gaussLineGeo = new THREE.RingGeometry(5.2, 5.35, 32);
        const gaussLineMat = new THREE.MeshBasicMaterial({ color: 0xe74c3c, side: THREE.DoubleSide });
        const gaussLine = new THREE.Mesh(gaussLineGeo, gaussLineMat);
        gaussLine.rotation.x = -Math.PI / 2;
        gaussLine.position.set(14, 0.02, 11);
        this.scene.add(gaussLine);

        // Safety line text / stripes
        this.createFloorBanner('ZONE IV - 5 GAUSS DANGER LINE', 14, 0.03, 5.7, 0xe74c3c);
    }

    createFloorBanner(text, x, y, z, color) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#111111';
        ctx.fillRect(0, 0, 512, 64);
        ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚠️ ' + text + ' ⚠️', 256, 32);

        const tex = new THREE.CanvasTexture(canvas);
        const mat = new THREE.MeshBasicMaterial({ map: tex });
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.75), mat);
        plane.rotation.x = -Math.PI / 2;
        plane.position.set(x, y, z);
        this.scene.add(plane);
    }

    buildWalls() {
        const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4f7f6, roughness: 0.6 });
        const accentMat = new THREE.MeshStandardMaterial({ color: 0x1b4965, roughness: 0.5 }); // Deep medical blue
        const rfWallMat = new THREE.MeshStandardMaterial({ color: 0xc8d6e5, metalness: 0.3, roughness: 0.4 }); // Shielded

        // Outer boundary walls
        this.createWall(-18, 2.5, 2, 0.4, 5, 34, wallMat);  // West
        this.createWall(22, 2.5, 2, 0.4, 5, 34, wallMat);   // East
        this.createWall(2, 2.5, -15, 40, 5, 0.4, wallMat);  // North
        this.createWall(2, 2.5, 19, 40, 5, 0.4, wallMat);   // South

        // Interior divider between Zone 1 (Cubicle) and Zone 2 (Waiting)
        this.createWall(-3, 2.5, -7, 0.3, 5, 16, wallMat);

        // Wall between Zone 2 and Zone 3 (Console)
        this.createWall(8, 2.5, -7, 0.3, 5, 16, wallMat);

        // Wall dividing corridor from Zone 4 (MRI Magnet room)
        // With doorway at x=10 to x=12
        this.createWall(7.5, 2.5, 1, 3, 5, 0.4, rfWallMat);
        this.createWall(17, 2.5, 1, 8, 5, 0.4, rfWallMat);

        // MRI Heavy RF Shielded Door (Ajar)
        const doorGeo = new THREE.BoxGeometry(1.8, 3.8, 0.15);
        const doorMat = new THREE.MeshStandardMaterial({ color: 0x4a69bd, metalness: 0.6, roughness: 0.3 });
        const door = new THREE.Mesh(doorGeo, doorMat);
        door.position.set(10.6, 1.9, 1);
        door.rotation.y = -Math.PI / 3.5;
        this.scene.add(door);

        // Warning sign above MRI door
        this.createSign('RESTRICTED ACCESS - MRI ZONE IV', 12, 4.2, 1.25, 0xe74c3c);

        // Observation Window between Zone 3 (Console) and Zone 4 (Magnet)
        const windowFrameGeo = new THREE.BoxGeometry(4.2, 2.2, 0.3);
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
        const frame = new THREE.Mesh(windowFrameGeo, frameMat);
        frame.position.set(14, 2.5, 1);
        this.scene.add(frame);

        const glassGeo = new THREE.PlaneGeometry(3.8, 1.8);
        const glassMat = new THREE.MeshPhysicalMaterial({
            color: 0x88ccff,
            transparent: true,
            opacity: 0.4,
            roughness: 0.1,
            transmission: 0.9,
            reflectivity: 0.8
        });
        const glass = new THREE.Mesh(glassGeo, glassMat);
        glass.position.set(14, 2.5, 1);
        this.scene.add(glass);
    }

    createWall(x, y, z, w, h, d, mat) {
        const geo = new THREE.BoxGeometry(w, h, d);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(x, y, z);
        mesh.receiveShadow = true;
        this.scene.add(mesh);
        this.colliders.push(mesh);
        return mesh;
    }

    createSign(text, x, y, z, bgColor = 0x1b4965, width = 3, height = 0.8) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#' + bgColor.toString(16).padStart(6, '0');
        ctx.fillRect(0, 0, 512, 128);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.strokeRect(6, 6, 500, 116);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px "Segoe UI", Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 256, 64);

        const tex = new THREE.CanvasTexture(canvas);
        const mat = new THREE.MeshBasicMaterial({ map: tex });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
        mesh.position.set(x, y, z);
        this.scene.add(mesh);
        return mesh;
    }

    buildZone1() {
        // Stage 1: Appointment & Consultation Cubicle
        this.createSign('STAGE 1: APPOINTMENT ROOM', -10, 4.2, -14.7, 0x0984e3, 4, 0.9);

        // Consultation Desk
        const deskGroup = new THREE.Group();
        const topGeo = new THREE.BoxGeometry(2.4, 0.08, 1.2);
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x8c6239, roughness: 0.5 });
        const deskTop = new THREE.Mesh(topGeo, woodMat);
        deskTop.position.set(0, 1.0, 0);
        deskTop.castShadow = true;
        deskGroup.add(deskTop);

        // Desk legs / frame
        const legMat = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.5 });
        const legGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.0, 12);
        const l1 = new THREE.Mesh(legGeo, legMat); l1.position.set(-1.1, 0.5, -0.5); deskGroup.add(l1);
        const l2 = new THREE.Mesh(legGeo, legMat); l2.position.set(1.1, 0.5, -0.5); deskGroup.add(l2);
        const l3 = new THREE.Mesh(legGeo, legMat); l3.position.set(-1.1, 0.5, 0.5); deskGroup.add(l3);
        const l4 = new THREE.Mesh(legGeo, legMat); l4.position.set(1.1, 0.5, 0.5); deskGroup.add(l4);

        // Computer on desk
        const compGroup = new THREE.Group();
        const screenGeo = new THREE.BoxGeometry(0.8, 0.5, 0.04);
        const screenMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
        const screen = new THREE.Mesh(screenGeo, screenMat);
        screen.position.set(0, 1.35, -0.2);
        compGroup.add(screen);

        // Screen display texture
        const scrCanv = document.createElement('canvas');
        scrCanv.width = 256; scrCanv.height = 128;
        const scrCtx = scrCanv.getContext('2d');
        scrCtx.fillStyle = '#0f2027'; scrCtx.fillRect(0, 0, 256, 128);
        scrCtx.fillStyle = '#00f2fe'; scrCtx.font = 'bold 16px sans-serif';
        scrCtx.fillText('MRI PATIENT SAFETY PORTAL', 15, 30);
        scrCtx.fillStyle = '#ffffff'; scrCtx.font = '12px sans-serif';
        scrCtx.fillText('• PACEMAKER: PENDING', 15, 60);
        scrCtx.fillText('• ORBIT METALS: CHECK', 15, 80);
        scrCtx.fillText('• IMPLANTS: VERIFYING', 15, 100);
        const scrTex = new THREE.CanvasTexture(scrCanv);
        const scrDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.44), new THREE.MeshBasicMaterial({ map: scrTex }));
        scrDisplay.position.set(0, 1.35, -0.175);
        compGroup.add(scrDisplay);

        const compStand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.08), legMat);
        compStand.position.set(0, 1.15, -0.2);
        compGroup.add(compStand);

        deskGroup.add(compGroup);
        deskGroup.position.set(-10, 0, -8);
        this.scene.add(deskGroup);

        // Patient Chair (in front of desk)
        const patientChair = this.createChair(-10, 0, -6.5, 0); // facing north
        this.scene.add(patientChair);

        // Radiographer Chair (behind desk)
        const radiographerChair = this.createChair(-10, 0, -9.4, Math.PI); // facing south
        this.scene.add(radiographerChair);

        // Educational posters on cubicle wall
        this.createPoster('MRI SAFETY GUIDELINES (ACR / RANZCR)', -14, 2.8, -14.7, 0x16a085, [
            '1. Screen for active cardiac implants',
            '2. Check orbital foreign body history',
            '3. Confirm renal status for GFR',
            '4. Reassure anxious / claustrophobic patients'
        ]);

        this.createPoster('FERROMAGNETIC HAZARDS', -6.5, 2.8, -14.7, 0xc0392b, [
            'NEVER bring ferromagnetic items into Zone IV!',
            'Missile effect can accelerate metallic items up to 40 mph.',
            'Always verify MR Conditional implant documentation.'
        ]);
    }

    createChair(x, y, z, rotationY) {
        const chair = new THREE.Group();
        const seatGeo = new THREE.BoxGeometry(0.6, 0.08, 0.6);
        const seatMat = new THREE.MeshStandardMaterial({ color: 0x34495e, roughness: 0.6 });
        const seat = new THREE.Mesh(seatGeo, seatMat);
        seat.position.y = 0.5;
        chair.add(seat);

        const backGeo = new THREE.BoxGeometry(0.6, 0.6, 0.08);
        const back = new THREE.Mesh(backGeo, seatMat);
        back.position.set(0, 0.8, -0.26);
        chair.add(back);

        const legGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8);
        const legMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
        const l1 = new THREE.Mesh(legGeo, legMat); l1.position.set(-0.25, 0.25, -0.25); chair.add(l1);
        const l2 = new THREE.Mesh(legGeo, legMat); l2.position.set(0.25, 0.25, -0.25); chair.add(l2);
        const l3 = new THREE.Mesh(legGeo, legMat); l3.position.set(-0.25, 0.25, 0.25); chair.add(l3);
        const l4 = new THREE.Mesh(legGeo, legMat); l4.position.set(0.25, 0.25, 0.25); chair.add(l4);

        chair.position.set(x, y, z);
        chair.rotation.y = rotationY;
        return chair;
    }

    createPoster(title, x, y, z, color, bullets) {
        const canvas = document.createElement('canvas');
        canvas.width = 512; canvas.height = 512;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 512, 512);

        // Header bar
        ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
        ctx.fillRect(0, 0, 512, 80);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title, 256, 50);

        // Bullets
        ctx.fillStyle = '#222222';
        ctx.font = '20px "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        bullets.forEach((b, idx) => {
            ctx.fillText('• ' + b, 30, 130 + idx * 60);
        });

        // Frame border
        ctx.strokeStyle = '#333333'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, 502, 502);

        const tex = new THREE.CanvasTexture(canvas);
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: tex }));
        mesh.position.set(x, y, z);
        this.scene.add(mesh);
    }

    buildZone2() {
        // Stage 2: MRI Zone II Screening, Lockers & Changing Cubicle
        this.createSign('STAGE 2: MRI ZONE II SCREENING', 2.5, 4.2, -14.7, 0xf39c12, 4.5, 0.9);

        // Lockers row (numbered 1 to 4)
        const lockerGroup = new THREE.Group();
        for (let i = 0; i < 4; i++) {
            const lockerGeo = new THREE.BoxGeometry(0.75, 2.4, 0.6);
            const lockerMat = new THREE.MeshStandardMaterial({ color: 0x7f8c8d, metalness: 0.6, roughness: 0.4 });
            const locker = new THREE.Mesh(lockerGeo, lockerMat);
            locker.position.set(-1.2 + i * 0.8, 1.2, 0);

            // Door handle & slot
            const handleGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.2, 8);
            const handleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.9 });
            const handle = new THREE.Mesh(handleGeo, handleMat);
            handle.position.set(-1.2 + i * 0.8 + 0.25, 1.2, 0.32);
            lockerGroup.add(handle);

            lockerGroup.add(locker);
        }
        lockerGroup.position.set(2.5, 0, -14.2);
        this.scene.add(lockerGroup);

        // Locker Sign
        this.createSign('SECURE VALUABLES LOCKERS', 2.5, 2.7, -13.85, 0x2c3e50, 2.6, 0.4);

        // Changing Cubicle (Curtained privacy booth)
        const cubicleGroup = new THREE.Group();
        const railGeo = new THREE.CylinderGeometry(0.03, 0.03, 2.2, 12);
        const railMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.8 });
        const post = new THREE.Mesh(railGeo, railMat);
        post.position.set(6.5, 1.1, -11);
        cubicleGroup.add(post);

        // Curtain
        const curtainGeo = new THREE.BoxGeometry(2.0, 2.4, 0.05);
        const curtainMat = new THREE.MeshStandardMaterial({ color: 0x2980b9, roughness: 0.8 });
        const curtain = new THREE.Mesh(curtainGeo, curtainMat);
        curtain.position.set(5.5, 1.2, -11);
        cubicleGroup.add(curtain);

        // Hospital gown stack on shelf
        const shelfGeo = new THREE.BoxGeometry(1.0, 0.06, 0.5);
        const shelf = new THREE.Mesh(shelfGeo, railMat);
        shelf.position.set(6.5, 1.3, -13);
        cubicleGroup.add(shelf);

        // Blue hospital gowns
        const gownStackGeo = new THREE.BoxGeometry(0.6, 0.3, 0.4);
        const gownStackMat = new THREE.MeshStandardMaterial({ color: 0x5dade2 });
        const gownStack = new THREE.Mesh(gownStackGeo, gownStackMat);
        gownStack.position.set(6.5, 1.5, -13);
        cubicleGroup.add(gownStack);

        this.scene.add(cubicleGroup);

        // Screening table with hand-held ferromagnetic wand / metal detection
        const screenTable = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.8), new THREE.MeshStandardMaterial({ color: 0xbdc3c7 }));
        screenTable.position.set(0, 0.45, -7);
        this.scene.add(screenTable);

        // Detection wand on table
        const wandGeo = new THREE.CylinderGeometry(0.03, 0.04, 0.45, 12);
        const wandMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
        const wand = new THREE.Mesh(wandGeo, wandMat);
        wand.rotation.z = Math.PI / 2;
        wand.position.set(0, 0.93, -7);
        this.scene.add(wand);

        // Waiting Bench
        const benchGeo = new THREE.BoxGeometry(2.2, 0.45, 0.7);
        const benchMat = new THREE.MeshStandardMaterial({ color: 0x34495e });
        const bench = new THREE.Mesh(benchGeo, benchMat);
        bench.position.set(2.5, 0.22, -7);
        this.scene.add(bench);
    }

    buildZone3() {
        // Zone 3: Control Room Console
        this.createSign('ZONE III: CONTROL CONSOLE', 14, 4.2, -14.7, 0x16a085, 3.5, 0.8);

        // Operator desk overlooking Zone 4
        const opDesk = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.85, 1.2), new THREE.MeshStandardMaterial({ color: 0x2c3e50 }));
        opDesk.position.set(14, 0.42, -0.2);
        this.scene.add(opDesk);

        // 3 Diagnostic screens on console
        for (let i = -1; i <= 1; i++) {
            const monGeo = new THREE.BoxGeometry(0.9, 0.6, 0.05);
            const monMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
            const mon = new THREE.Mesh(monGeo, monMat);
            mon.position.set(14 + i * 1.05, 1.2, -0.2);
            this.scene.add(mon);

            // Screen glow
            const monScr = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.55), new THREE.MeshBasicMaterial({ color: 0x00d2d3 }));
            monScr.position.set(14 + i * 1.05, 1.2, -0.17);
            this.scene.add(monScr);
        }

        // Intercom microphone
        const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0x222222 }));
        micBase.position.set(14, 0.87, -0.2);
        this.scene.add(micBase);

        const micStem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.25, 8), new THREE.MeshStandardMaterial({ color: 0x888888 }));
        micStem.position.set(14, 0.99, -0.2);
        this.scene.add(micStem);
    }

    buildZone4() {
        // Stage 3: MRI Magnet Room (Zone IV)
        this.createSign('STAGE 3: MRI ZONE IV (3.0 TESLA MAGNET ROOM)', 14, 4.2, 18.6, 0xc0392b, 5.5, 0.9);

        // High-Tech 3D MRI Scanner Assembly
        this.buildMRIScanner(14, 0, 11);

        // Two dedicated MRI RF Coil Display Stations with individual labeled nameplates
        this.buildCoilStationTables();

        // Hearing protection & accessories cart
        this.buildAccessoryCart(19, 0, 14);
    }

    buildMRIScanner(x, y, z) {
        const scannerGroup = new THREE.Group();

        // Outer Gantry Cylinder (The big round MRI machine)
        // Outer radius 1.8m, inner bore radius 0.65m, depth 2.2m
        const gantryMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.25,
            metalness: 0.1
        });

        // Procedural cylindrical shell with bore hole
        const outerGantryGeo = new THREE.CylinderGeometry(1.85, 1.85, 2.2, 36);
        const outerGantry = new THREE.Mesh(outerGantryGeo, gantryMat);
        outerGantry.rotation.x = Math.PI / 2;
        outerGantry.position.set(0, 1.85, 0);
        outerGantry.castShadow = true;
        scannerGroup.add(outerGantry);

        // Bore interior tunnel (illuminated white/cool cyan interior)
        const boreGeo = new THREE.CylinderGeometry(0.65, 0.65, 2.22, 32, 1, true);
        const boreMat = new THREE.MeshStandardMaterial({
            color: 0xecf0f1,
            roughness: 0.3,
            side: THREE.BackSide
        });
        const bore = new THREE.Mesh(boreGeo, boreMat);
        bore.rotation.x = Math.PI / 2;
        bore.position.set(0, 1.85, 0);
        scannerGroup.add(bore);

        // Illuminated Bore LED Ring
        const ringGeo = new THREE.TorusGeometry(0.68, 0.04, 16, 48);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x00f2fe });
        const ringFront = new THREE.Mesh(ringGeo, ringMat);
        ringFront.position.set(0, 1.85, -1.11);
        scannerGroup.add(ringFront);

        // Bore ambient light
        const boreLight = new THREE.PointLight(0x00f2fe, 1.2, 4);
        boreLight.position.set(0, 1.85, 0);
        scannerGroup.add(boreLight);
        this.scanner.boreLight = boreLight;

        // Front Gantry Bevel Accent Rings
        const ringBack = new THREE.Mesh(ringGeo, ringMat);
        ringBack.position.set(0, 1.85, 1.11);
        scannerGroup.add(ringBack);

        // Scanner Base Support
        const baseGeo = new THREE.BoxGeometry(2.8, 0.6, 2.4);
        const baseMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.4 });
        const base = new THREE.Mesh(baseGeo, baseMat);
        base.position.set(0, 0.3, 0);
        scannerGroup.add(base);

        // Gantry Display / Touch Screen
        const gantryScreenGeo = new THREE.BoxGeometry(0.5, 0.35, 0.02);
        const gantryScreenMat = new THREE.MeshBasicMaterial({ color: 0x0984e3 });
        const gantryScreen = new THREE.Mesh(gantryScreenGeo, gantryScreenMat);
        gantryScreen.position.set(1.1, 2.3, -1.11);
        scannerGroup.add(gantryScreen);

        // Patient Couch / Table Assembly
        // Couch Base Track
        const trackGeo = new THREE.BoxGeometry(0.9, 0.5, 3.8);
        const trackMat = new THREE.MeshStandardMaterial({ color: 0x7f8c8d, metalness: 0.5 });
        const couchTrack = new THREE.Mesh(trackGeo, trackMat);
        couchTrack.position.set(0, 0.25, -2.6);
        scannerGroup.add(couchTrack);

        // Movable Couch Table (Motorized Tabletop)
        this.couchTableGroup = new THREE.Group();
        this.couchTableGroup.position.set(0, 1.0, -2.6);

        // Tabletop cradle
        const tableGeo = new THREE.BoxGeometry(0.72, 0.1, 3.4);
        const tableMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
        const tableMesh = new THREE.Mesh(tableGeo, tableMat);
        tableMesh.castShadow = true;
        this.couchTableGroup.add(tableMesh);

        // Soft Patient Mattress Pad (medical vinyl teal)
        const padGeo = new THREE.BoxGeometry(0.66, 0.06, 3.2);
        const padMat = new THREE.MeshStandardMaterial({ color: 0x16a085, roughness: 0.7 });
        const pad = new THREE.Mesh(padGeo, padMat);
        pad.position.set(0, 0.08, 0);
        this.couchTableGroup.add(pad);

        // Headrest Cradle (at patient head end — moves dynamically with head_first / feet_first)
        const headrestGeo = new THREE.BoxGeometry(0.48, 0.06, 0.42);
        const headrestMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50 });
        const headrest = new THREE.Mesh(headrestGeo, headrestMat);
        headrest.position.set(0, 0.13, 1.25);
        this.couchTableGroup.add(headrest);
        this.headrest = headrest;

        scannerGroup.add(this.couchTableGroup);

        // Overhead Laser Alignment Crosshair Projector
        const laserProjectorGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.3, 16);
        const laserProjectorMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8 });
        const projector = new THREE.Mesh(laserProjectorGeo, laserProjectorMat);
        projector.position.set(0, 3.6, -1.1);
        scannerGroup.add(projector);
        this.laserProjector = projector;

        // Laser Light Crosshair (Projected line / cross onto patient couch)
        this.laserGroup = new THREE.Group();
        this.laserGroup.position.set(0, 1.15, -1.1); // at laser isocenter plane

        // Longitudinal laser line (green/red)
        const longLaserGeo = new THREE.PlaneGeometry(0.015, 0.8);
        const laserMat = new THREE.MeshBasicMaterial({ color: 0xff0033, side: THREE.DoubleSide });
        const longLine = new THREE.Mesh(longLaserGeo, laserMat);
        longLine.rotation.x = -Math.PI / 2;
        this.laserGroup.add(longLine);

        // Transverse laser line (cross line)
        const transLaserGeo = new THREE.PlaneGeometry(0.7, 0.015);
        const transLine = new THREE.Mesh(transLaserGeo, laserMat);
        transLine.rotation.x = -Math.PI / 2;
        this.laserGroup.add(transLine);

        // Laser beam cone from ceiling projector down
        const beamGeo = new THREE.ConeGeometry(0.35, 2.4, 4, 1, true);
        const beamMat = new THREE.MeshBasicMaterial({
            color: 0xff0033,
            transparent: true,
            opacity: 0.15,
            side: THREE.DoubleSide
        });
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.y = 1.2;
        this.laserGroup.add(beam);

        this.laserGroup.visible = false;
        scannerGroup.add(this.laserGroup);

        scannerGroup.position.set(x, y, z);
        this.scene.add(scannerGroup);

        this.scanner.gantry = scannerGroup;
        this.scanner.couchTable = this.couchTableGroup;
        this.scanner.laserCrosshair = this.laserGroup;
    }

    buildCoilStationTables() {
        // Table 1: Neuro & Torso Station (Head & Neck Spine, Body Array, Shoulder)
        this.createCoilTable({
            title: 'STATION A: NEURO & TORSO ARRAYS',
            x: 8.6,
            y: 0,
            z: 14.8,
            width: 3.6,
            depth: 1.1,
            coils: [
                { id: 'head_matrix', slotX: -1.1, label: 'HEAD & NECK MATRIX', sub: '16-Ch Phased Array' },
                { id: 'body_array', slotX: 0.0, label: 'ANTERIOR BODY ARRAY', sub: '18-Ch Flexible Matrix' },
                { id: 'shoulder_coil', slotX: 1.1, label: 'SHOULDER ARRAY', sub: '16-Ch Contoured Cup' }
            ]
        });

        // Table 2: Extremity & MSK Station (Knee, Ankle, Wrist, Elbow)
        this.createCoilTable({
            title: 'STATION B: EXTREMITY & MSK ARRAYS',
            x: 8.6,
            y: 0,
            z: 8.2,
            width: 3.6,
            depth: 1.1,
            coils: [
                { id: 'knee_coil', slotX: -1.25, label: 'SMART FIT KNEE', sub: '16-Ch Clamshell QED' },
                { id: 'ankle_coil', slotX: -0.42, label: 'FOOT & ANKLE CHIMNEY', sub: '16-Ch Orthopedic Boot' },
                { id: 'wrist_coil', slotX: 0.42, label: 'HIGH-RES WRIST', sub: '8-Ch Carpal Tunnel' },
                { id: 'elbow_coil', slotX: 1.25, label: 'ELBOW & FLEX COIL', sub: 'Multi-Purpose Wrap' }
            ]
        });
    }

    createCoilTable(config) {
        const tableGroup = new THREE.Group();
        const tableHeight = 0.88;
        const topThickness = 0.08;

        // Medical-grade laminate tabletop (non-ferromagnetic)
        const topGeo = new THREE.BoxGeometry(config.width, topThickness, config.depth);
        const topMat = new THREE.MeshStandardMaterial({
            color: 0xf1f2f6,
            roughness: 0.25,
            metalness: 0.1
        });
        const tableTop = new THREE.Mesh(topGeo, topMat);
        tableTop.position.y = tableHeight;
        tableTop.receiveShadow = true;
        tableTop.castShadow = true;
        tableGroup.add(tableTop);

        // Lower equipment shelf
        const shelfGeo = new THREE.BoxGeometry(config.width - 0.2, 0.04, config.depth - 0.15);
        const shelfMat = new THREE.MeshStandardMaterial({
            color: 0xced6e0,
            roughness: 0.35,
            metalness: 0.2
        });
        const shelf = new THREE.Mesh(shelfGeo, shelfMat);
        shelf.position.y = 0.25;
        shelf.receiveShadow = true;
        tableGroup.add(shelf);

        // Non-magnetic anodized aluminum frame legs
        const legMat = new THREE.MeshStandardMaterial({
            color: 0x747d8c,
            roughness: 0.3,
            metalness: 0.6
        });
        const legRadius = 0.035;
        const legHeight = tableHeight - (topThickness / 2);
        const legGeo = new THREE.CylinderGeometry(legRadius, legRadius, legHeight, 16);

        const legOffsets = [
            [-config.width / 2 + 0.15, -config.depth / 2 + 0.12],
            [config.width / 2 - 0.15, -config.depth / 2 + 0.12],
            [-config.width / 2 + 0.15, config.depth / 2 - 0.12],
            [config.width / 2 - 0.15, config.depth / 2 - 0.12]
        ];

        legOffsets.forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(legGeo, legMat);
            leg.position.set(lx, legHeight / 2, lz);
            leg.castShadow = true;
            tableGroup.add(leg);
        });

        // Overhead Station Identifier Banner / Sign
        this.createTableStationSign(tableGroup, config.title, config.width, tableHeight + 1.25);

        // Populate Coils on this table
        config.coils.forEach(coilCfg => {
            let coilMesh = null;
            if (window.MRICoilFactory && window.MRICoilFactory.create) {
                coilMesh = window.MRICoilFactory.create(coilCfg.id);
            } else {
                // Fallback placeholder
                coilMesh = this.createFallbackCoil(coilCfg.id);
            }

            if (coilMesh) {
                // Table display scale (~0.45 of original studio scale for neat display)
                const dispScale = 0.44;
                coilMesh.scale.set(dispScale, dispScale, dispScale);
                coilMesh.position.set(coilCfg.slotX, tableHeight + 0.04, 0.02);
                coilMesh.userData = coilMesh.userData || {};
                coilMesh.userData.isCoil = true;
                coilMesh.userData.coilId = coilCfg.id;
                tableGroup.add(coilMesh);
                this.displayCoils[coilCfg.id] = coilMesh;
                this.interactiveObjects.push(coilMesh);
            }

            // High-contrast angled 3D nameplate badge in front of each coil
            const nameplate = this.createCoilNameplate(coilCfg.label, coilCfg.sub, coilCfg.id);
            nameplate.position.set(coilCfg.slotX, tableHeight + 0.045, (config.depth / 2) - 0.16);
            tableGroup.add(nameplate);
            this.interactiveObjects.push(nameplate);
        });

        tableGroup.position.set(config.x, config.y, config.z);
        this.scene.add(tableGroup);
        this.coilTables.push(tableGroup);

        // Add collider for player collision around table
        if (this.colliders) {
            this.colliders.push(new THREE.Box3().setFromObject(tableGroup));
        }
    }

    createCoilNameplate(title, subtitle, coilId) {
        const plateGroup = new THREE.Group();
        plateGroup.userData = { isNameplate: true, coilId: coilId };

        // Wedge stand geometry (angled 45 degrees for ergonomic reading)
        const plateWidth = 0.72;
        const plateHeight = 0.16;
        const plateDepth = 0.10;

        // Stand base
        const standMat = new THREE.MeshStandardMaterial({
            color: 0x1e272e,
            roughness: 0.4,
            metalness: 0.3
        });
        const standGeo = new THREE.BoxGeometry(plateWidth + 0.02, 0.03, plateDepth);
        const standMesh = new THREE.Mesh(standGeo, standMat);
        standMesh.position.set(0, 0.015, 0);
        plateGroup.add(standMesh);

        // Angled display face with high-resolution canvas text
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 160;
        const ctx = canvas.getContext('2d');

        // Background gradient: Dark navy to slate with cyan accent bar
        const grad = ctx.createLinearGradient(0, 0, 512, 160);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#1e293b');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 160);

        // Accent top bar
        ctx.fillStyle = '#00d2d3';
        ctx.fillRect(0, 0, 512, 10);

        // Coil title
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 36px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, 256, 60);

        // Subtitle / Channel info
        ctx.fillStyle = '#54a0ff';
        ctx.font = '600 24px "Segoe UI", Arial, sans-serif';
        ctx.fillText(subtitle, 256, 110);

        // Subtle border
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, 508, 156);

        const texture = new THREE.CanvasTexture(canvas);
        texture.anisotropy = 4;

        const faceGeo = new THREE.PlaneGeometry(plateWidth, plateHeight);
        const faceMat = new THREE.MeshBasicMaterial({
            map: texture,
            side: THREE.DoubleSide
        });
        const faceMesh = new THREE.Mesh(faceGeo, faceMat);
        faceMesh.rotation.x = -Math.PI / 4; // 45 degree tilt
        faceMesh.position.set(0, 0.075, 0);
        plateGroup.add(faceMesh);

        return plateGroup;
    }

    createTableStationSign(parentGroup, text, width, yOffset) {
        const canvas = document.createElement('canvas');
        canvas.width = 768;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#0c2461';
        ctx.fillRect(0, 0, 768, 128);

        ctx.strokeStyle = '#00d2d3';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, 762, 122);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 40px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 384, 64);

        const texture = new THREE.CanvasTexture(canvas);
        const signGeo = new THREE.PlaneGeometry(Math.min(width, 3.2), 0.45);
        const signMat = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });

        const signMesh = new THREE.Mesh(signGeo, signMat);
        signMesh.position.set(0, yOffset, 0);
        parentGroup.add(signMesh);

        // Support posts
        const postMat = new THREE.MeshStandardMaterial({ color: 0x57606f, metalness: 0.7, roughness: 0.3 });
        const postGeo = new THREE.CylinderGeometry(0.02, 0.02, yOffset - 0.88, 12);
        const p1 = new THREE.Mesh(postGeo, postMat);
        p1.position.set(-1.2, 0.88 + (yOffset - 0.88) / 2, 0);
        parentGroup.add(p1);

        const p2 = new THREE.Mesh(postGeo, postMat);
        p2.position.set(1.2, 0.88 + (yOffset - 0.88) / 2, 0);
        parentGroup.add(p2);
    }

    createFallbackCoil(coilId) {
        const group = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.3 });
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.4), mat);
        group.add(box);
        return group;
    }

    // Legacy delegators for existing calls
    createHeadMatrixCoil() {
        if (window.MRICoilFactory) return window.MRICoilFactory.create('head_matrix');
        return this.createFallbackCoil('head_matrix');
    }

    createKneeCoil() {
        if (window.MRICoilFactory) return window.MRICoilFactory.create('knee_coil');
        return this.createFallbackCoil('knee_coil');
    }

    createSpineCoil() {
        if (window.MRICoilFactory) return window.MRICoilFactory.create('spine_array');
        return this.createFallbackCoil('spine_array');
    }

    buildCoilStation(x, y, z) {
        this.buildCoilStationTables();
    }

    buildAccessoryCart(x, y, z) {
        const group = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });

        // Accessory stand
        const stand = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 0.8), mat);
        stand.position.y = 0.42;
        group.add(stand);

        // Earplugs Box
        const boxGeo = new THREE.BoxGeometry(0.25, 0.15, 0.2);
        const boxMat = new THREE.MeshStandardMaterial({ color: 0x27ae60 });
        const box = new THREE.Mesh(boxGeo, boxMat);
        box.position.set(-0.35, 0.92, 0);
        group.add(box);

        // Over-ear acoustic headphones on stand
        const hpStand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 12), new THREE.MeshStandardMaterial({ color: 0x222222 }));
        hpStand.position.set(0.35, 0.95, 0);
        group.add(hpStand);

        // Emergency squeeze bulb display
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), new THREE.MeshStandardMaterial({ color: 0xe74c3c }));
        bulb.position.set(0, 0.88, 0.15);
        group.add(bulb);

        // Positioning wedges/sponges
        const wedgeGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.45, 3);
        const wedgeMat = new THREE.MeshStandardMaterial({ color: 0x95a5a6, roughness: 0.8 });
        const wedge = new THREE.Mesh(wedgeGeo, wedgeMat);
        wedge.rotation.z = Math.PI / 2;
        wedge.position.set(0, 0.95, -0.15);
        group.add(wedge);

        group.position.set(x, y, z);
        this.scene.add(group);

        this.createSign('PATIENT SAFETY & POSITIONING ACCESSORIES', x, 2.0, z, 0x16a085, 2.6, 0.45);
    }

    setupLighting() {
        // Soft ambient clinic light
        const ambient = new THREE.AmbientLight(0xffffff, 0.65);
        this.scene.add(ambient);

        // Primary directional light (hospital skylight / ceiling light)
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.75);
        dirLight.position.set(10, 20, 10);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 2048;
        dirLight.shadow.mapSize.height = 2048;
        dirLight.shadow.camera.near = 0.5;
        dirLight.shadow.camera.far = 50;
        dirLight.shadow.camera.left = -20;
        dirLight.shadow.camera.right = 20;
        dirLight.shadow.camera.top = 20;
        dirLight.shadow.camera.bottom = -20;
        this.scene.add(dirLight);

        // Ceiling LED Light Panels for realistic clinic glow
        this.createCeilingPanel(-10, 4.8, -8); // Zone 1
        this.createCeilingPanel(2.5, 4.8, -8);  // Zone 2
        this.createCeilingPanel(14, 4.8, -0.2); // Zone 3
        this.createCeilingPanel(14, 4.8, 11);   // Zone 4
    }

    createCeilingPanel(x, y, z) {
        const panelGeo = new THREE.PlaneGeometry(2.5, 1.2);
        const panelMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const panel = new THREE.Mesh(panelGeo, panelMat);
        panel.rotation.x = Math.PI / 2;
        panel.position.set(x, y, z);
        this.scene.add(panel);

        const light = new THREE.PointLight(0xffffff, 0.45, 12);
        light.position.set(x, y - 0.2, z);
        this.scene.add(light);
    }

    setLaserActive(active) {
        this.laserActive = active;
        if (this.scanner.laserCrosshair) {
            this.scanner.laserCrosshair.visible = active;
        }
        if (window.soundManager) {
            window.soundManager.playLaserBeep();
        }
    }

    setLaserAligned(aligned) {
        const color = aligned ? 0x00ff66 : 0xff0033;
        if (this.laserGroup) {
            this.laserGroup.traverse(child => {
                if (child.material && child.material.color) {
                    child.material.color.setHex(color);
                }
            });
        }
    }

    updateHeadrestForPatient(orientation = 'head_first', hasHeadCoil = false) {
        if (!this.headrest) return;
        const isFeetFirst = (orientation === 'feet_first');
        this.headrest.position.set(0, 0.13, isFeetFirst ? -1.25 : 1.25);
        // Hide standard headrest block when Head/Neck Matrix Coil provides its own posterior cradle
        this.headrest.visible = !hasHeadCoil;
    }

    clearInstalledCoil() {
        if (this.installedCoil && this.couchTableGroup) {
            this.couchTableGroup.remove(this.installedCoil);
        }
        this.installedCoil = null;
        this.installedCoilId = null;
        if (this.headrest) this.headrest.visible = true;
    }

    installCoil(coilId, options = {}) {
        // Remove currently installed coil on the table
        if (this.installedCoil) {
            this.couchTableGroup.remove(this.installedCoil);
            this.installedCoil = null;
        }
        this.installedCoilId = coilId;

        const orientation = options.orientation || 'head_first';
        const posture = options.posture || 'supine';
        const isFeetFirst = (orientation === 'feet_first');
        const isProne = (posture === 'prone');
        const dir = isFeetFirst ? -1 : 1; // +1 for head_first, -1 for feet_first
        const basePatientZ = isFeetFirst ? -0.53 : 0.53; // patient.group offset inside couchTableGroup
        const baseRotY = isFeetFirst ? Math.PI : 0;

        // Helper: convert patient-local anatomy coordinates (px, pz) into couchTableGroup local coordinates
        const toCouchXZ = (px, pz) => ({
            x: px * dir,
            z: basePatientZ + pz * dir
        });

        let newCoil = null;
        if (window.MRICoilFactory && window.MRICoilFactory.create) {
            newCoil = window.MRICoilFactory.create(coilId);
        }

        if (newCoil) {
            // Anatomically calibrated fit for each coil relative to the lying Roblox patient avatar
            // (Mattress top surface = couchLocalY 0.11; patient.group.y = 1.15 -> couchLocalY +0.15)
            if (coilId === 'head_matrix') {
                // Patient head: pz=+0.72, 0.55m cube (couchLocalY 0.105..0.655).
                // Coil dome sits at local z=-0.17, neck/chest flap extends toward local +Z.
                // Rotating by baseRotY + Math.PI aligns dome completely over head & chest pad over upper chest!
                const pos = toCouchXZ(0, 0.63);
                newCoil.scale.set(0.78, 0.88, 0.84);
                newCoil.position.set(pos.x, 0.13, pos.z);
                newCoil.rotation.set(0, baseRotY + Math.PI, 0);
                this.updateHeadrestForPatient(orientation, true);
            } else if (coilId === 'body_array' || coilId === 'spine_array') {
                // Patient torso: 0.75W x 0.85L, top surface at couchLocalY=0.53.
                // Drape the phased-array pad cleanly ON TOP of the patient's lumbar/abdominal torso!
                const pos = toCouchXZ(0, -0.04);
                newCoil.scale.set(0.50, 0.68, 0.58);
                newCoil.position.set(pos.x, 0.45, pos.z);
                newCoil.rotation.set(0, baseRotY, 0);
                if (newCoil.userData) {
                    newCoil.userData.arched = true;
                    newCoil.userData.archProgress = 1.0;
                    if (typeof newCoil.userData.update === 'function') {
                        newCoil.userData.update(0.016);
                    }
                }
                this.updateHeadrestForPatient(orientation, false);
            } else if (coilId === 'knee_coil') {
                // Patient right knee: pz=-0.85, px=-0.20 (supine) or +0.20 (prone).
                // Smart Fit Knee pod sits at local x = side * 0.36 -> at scaleX=0.56, |x|=0.202m (exact knee match!)
                const pos = toCouchXZ(0, -0.85);
                newCoil.scale.set(0.56, 0.62, 0.56);
                newCoil.position.set(pos.x, 0.08, pos.z);
                newCoil.rotation.set(0, baseRotY, 0);
                if (newCoil.userData) {
                    newCoil.userData.side = isProne ? 1 : -1;
                    // Snap pod immediately to correct knee side on install
                    for (let i = 0; i < 40; i++) {
                        if (typeof newCoil.userData.update === 'function') newCoil.userData.update(0.016);
                    }
                }
                this.updateHeadrestForPatient(orientation, false);
            } else if (coilId === 'shoulder_coil') {
                // Patient shoulders: px=±0.45, pz=+0.35 (arm spans x=0.29..0.61, y=0.12..0.44).
                // Base centered at px=0, scale=(0.88, 0.90, 0.78) and slideRange=0.50 -> cup centers at ±0.44m, pz=+0.35
                // and outer C-shell wraps cleanly around BOTH Left & Right shoulders with zero clipping!
                const pos = toCouchXZ(0, 0.35);
                newCoil.scale.set(0.88, 0.90, 0.78);
                newCoil.position.set(pos.x, 0.08, pos.z);
                newCoil.rotation.set(0, baseRotY, 0);
                if (newCoil.userData) {
                    newCoil.userData.slideRange = 0.50;
                    newCoil.userData.side = isProne ? -1 : 1;
                    for (let i = 0; i < 45; i++) {
                        if (typeof newCoil.userData.update === 'function') newCoil.userData.update(0.016);
                    }
                }
                this.updateHeadrestForPatient(orientation, false);
            } else if (coilId === 'ankle_coil') {
                // Patient feet/ankles: px=±0.20, pz=-1.16 (0.34x0.34 leg ending at -1.275, couchLocalY 0.12..0.46).
                // At px=0, scale=(0.76, 0.90, 0.64): boot centers at ±0.28*0.76 = ±0.213m (dead-center on BOTH ankles!),
                // outer width 0.426m encloses 0.34m foot with zero clipping, and open tunnel faces proximally (+Z) toward shin!
                const pos = toCouchXZ(0, -1.16);
                newCoil.scale.set(0.76, 0.90, 0.64);
                if (newCoil.userData) {
                    newCoil.userData.baseScaleX = 0.76;
                    newCoil.userData.leftSide = false;
                }
                newCoil.position.set(pos.x, 0.05, pos.z);
                newCoil.rotation.set(0, baseRotY, 0);
                this.updateHeadrestForPatient(orientation, false);
            } else if (coilId === 'wrist_coil') {
                // Patient wrists/hands: px=±0.45, pz=-0.36 (0.32x0.32 distal arm at hip level, couchLocalY 0.12..0.44).
                // Rotating by baseRotY + Math.PI puts hinges PROXIMAL (forearm side) and open aperture DISTAL (fingertips side)!
                // At px=0, scale=(0.98, 0.86, 0.56): housing (local x=-0.46) centers at ±0.451m (1mm accuracy on BOTH L/R wrists!).
                const pos = toCouchXZ(0, -0.36);
                newCoil.scale.set(0.98, 0.86, 0.56);
                if (newCoil.userData) {
                    newCoil.userData.baseScaleX = 0.98;
                    newCoil.userData.leftSide = false;
                }
                newCoil.position.set(pos.x, 0.06, pos.z);
                newCoil.rotation.set(0, baseRotY + Math.PI, 0);
                this.updateHeadrestForPatient(orientation, false);
            } else if (coilId === 'elbow_coil') {
                // Patient elbows: px=±0.45, pz=0.00 (0.32x0.32 arm, world X=13.39..13.71 / 14.29..14.61, Y=1.12..1.44, Z=8.53..9.33).
                // Rotating by baseRotY + Math.PI points forearm tongue DISTALLY toward wrist (-Z).
                // At scale=(0.86, 0.88, 0.58), y=0.08, shiftPx=-0.14:
                // sleeve centers at px=-0.14 - 0.36*0.86 = -0.450m (exact elbow center!), arches cleanly ABOVE 1.44m arm top
                // with zero arm clipping, and Swap L/R Arm glides cleanly to +0.450m (exact left elbow center!).
                const shiftPx = -0.14;
                const pos = toCouchXZ(shiftPx, -0.03);
                newCoil.scale.set(0.86, 0.88, 0.58);
                if (newCoil.userData) {
                    newCoil.userData.baseScaleX = 0.86;
                    newCoil.userData.leftSide = false;
                    newCoil.userData.couchElbowShiftX = 0.14 * dir;
                    for (let i = 0; i < 40; i++) {
                        if (typeof newCoil.userData.update === 'function') newCoil.userData.update(0.016);
                    }
                }
                newCoil.position.set(pos.x, 0.08, pos.z);
                newCoil.rotation.set(0, baseRotY + Math.PI, 0);
                this.updateHeadrestForPatient(orientation, false);
            } else {
                const pos = toCouchXZ(0, 0);
                newCoil.scale.set(0.54, 0.54, 0.54);
                newCoil.position.set(pos.x, 0.12, pos.z);
                newCoil.rotation.set(0, baseRotY, 0);
                this.updateHeadrestForPatient(orientation, false);
            }
        } else {
            // Fallback
            if (coilId === 'head_matrix') {
                const pos = toCouchXZ(0, 0.72);
                newCoil = this.createHeadMatrixCoil();
                newCoil.position.set(pos.x, 0.22, pos.z);
                newCoil.rotation.set(0, baseRotY + Math.PI, 0);
            } else if (coilId === 'knee_coil') {
                const pos = toCouchXZ(0, -0.85);
                newCoil = this.createKneeCoil();
                newCoil.position.set(pos.x, 0.24, pos.z);
                newCoil.rotation.set(0, baseRotY, 0);
            } else if (coilId === 'spine_array' || coilId === 'body_array') {
                const pos = toCouchXZ(0, -0.04);
                newCoil = this.createSpineCoil();
                newCoil.position.set(pos.x, 0.40, pos.z);
                newCoil.rotation.set(0, baseRotY, 0);
            }
        }

        if (newCoil) {
            this.couchTableGroup.add(newCoil);
            this.installedCoil = newCoil;
            if (window.soundManager) {
                window.soundManager.playCoilSnap();
            }
        }
        return newCoil;
    }

    update(delta) {
        // Update animated / articulated parts of the installed coil
        if (this.installedCoil && this.installedCoil.userData && typeof this.installedCoil.userData.update === 'function') {
            this.installedCoil.userData.update(delta);
        }

        // Also update table display coils
        if (this.displayCoils) {
            for (const key in this.displayCoils) {
                const c = this.displayCoils[key];
                if (c && c.userData && typeof c.userData.update === 'function') {
                    c.userData.update(delta);
                }
            }
        }
    }

    moveCouch(deltaZ) {
        if (!this.couchTableGroup) return;
        this.scanner.tableZ = Math.max(-2.6, Math.min(1.2, this.scanner.tableZ + deltaZ));
        this.couchTableGroup.position.z = this.scanner.tableZ;
    }
}

window.RadiologyDepartment = RadiologyDepartment;
