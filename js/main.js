// js/main.js - Application Entrypoint & Main Game Loop
window.addEventListener('DOMContentLoaded', () => {
    // 1. Scene, Camera, Renderer Setup
    const canvas = document.getElementById('webgl-canvas');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdfe6e9);
    scene.fog = new THREE.FogExp2(0xdfe6e9, 0.025);

    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 150);

    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    window.appScene = scene;
    window.appRenderer = renderer;

    // 2. Build 3D Radiology Department & MRI Suite
    const world = new RadiologyDepartment(scene);

    // 3. Create Avatars (Student Radiographer & Patient)
    const studentAvatar = new RobloxAvatar(true, {
        name: 'Radiography Student',
        skinColor: 0xffd5b3,
        shirtColor: 0x1b4965,
        pantsColor: 0x2c3e50
    });
    scene.add(studentAvatar.group);

    const patientAvatar = new RobloxAvatar(false, {
        name: 'Siti Nur Amirah Binti Hassan',
        gender: 'Female',
        age: 67,
        skinColor: 0xe6b89c,
        shirtColor: 0x3b7a75,
        pantsColor: 0x26383b,
        hairStyle: 'hijab',
        hijabColor: 0x4f7d78
    });
    scene.add(patientAvatar.group);

    // Extra Guardian Avatar (Father or Mother) displayed automatically for Paediatric Cases (Case 7 & Case 9)
    const guardianAvatar = new RobloxAvatar(false, {
        name: 'Guardian',
        gender: 'Male',
        age: 40,
        skinColor: 0xdfb088,
        shirtColor: 0x1e40af,
        pantsColor: 0x1f2937
    });
    guardianAvatar.group.visible = false;
    scene.add(guardianAvatar.group);

    // 4. Player Controls (Roblox 3rd person)
    const playerController = new PlayerController(camera, studentAvatar, scene, world.colliders);
    window.appCamera = camera;
    window.playerController = playerController;

    // 5. Voice Interaction Engine
    const voiceEngine = new VoiceEngine();

    // 6. Stage Manager
    const stageManager = new StageManager(world, playerController, patientAvatar, voiceEngine, guardianAvatar);
    window.stageManager = stageManager;

    // Load initial case (Case 1 from MURAI Case Library)
    stageManager.loadCase('case1_brain');

    // 7. Global Callbacks & UI Event Binding
    setupUIEvents(stageManager, voiceEngine, playerController, world, camera, canvas);

    // 8. Main Render & Animation Loop
    let clock = new THREE.Clock();
    function animate() {
        requestAnimationFrame(animate);
        const delta = Math.min(0.1, clock.getDelta());

        playerController.update(delta);
        patientAvatar.update(delta);
        if (guardianAvatar && guardianAvatar.group.visible) {
            guardianAvatar.update(delta);
        }
        if (world.update) world.update(delta);

        renderer.render(scene, camera);
    }
    animate();

    // Handle Window Resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
});

function setupUIEvents(stageManager, voiceEngine, playerController, world, camera, canvas) {
    // Case Selector
    const caseSelect = document.getElementById('case-select');
    if (caseSelect) {
        caseSelect.addEventListener('change', (e) => {
            stageManager.loadCase(e.target.value);
            if (window.soundManager) window.soundManager.playClick();
        });
    }

    // =========================================================
    // Student Interaction Modes: Voice-to-Text & Type Options
    // =========================================================
    const tabVoiceMode = document.getElementById('tab-voice-mode');
    const tabTypeMode = document.getElementById('tab-type-mode');
    const voiceModeContainer = document.getElementById('voice-mode-container');
    const typeModeContainer = document.getElementById('type-mode-container');
    const modeHint = document.getElementById('interaction-mode-hint');

    const studentTextInput = document.getElementById('student-text-input');
    const btnSendText = document.getElementById('btn-send-text');
    const btnDictateInput = document.getElementById('btn-dictate-input');

    let currentInteractionMode = 'voice'; // 'voice' | 'type'
    let isDictatingToInput = false;

    if (tabVoiceMode && tabTypeMode) {
        tabVoiceMode.addEventListener('click', () => {
            currentInteractionMode = 'voice';
            tabVoiceMode.classList.add('active');
            tabVoiceMode.setAttribute('aria-selected', 'true');
            tabTypeMode.classList.remove('active');
            tabTypeMode.setAttribute('aria-selected', 'false');

            if (voiceModeContainer) voiceModeContainer.classList.remove('hidden');
            if (typeModeContainer) typeModeContainer.classList.add('hidden');
            if (modeHint) modeHint.textContent = 'Speak into your microphone to interview the patient';
            if (window.soundManager) window.soundManager.playClick();
        });

        tabTypeMode.addEventListener('click', () => {
            currentInteractionMode = 'type';
            tabTypeMode.classList.add('active');
            tabTypeMode.setAttribute('aria-selected', 'true');
            tabVoiceMode.classList.remove('active');
            tabVoiceMode.setAttribute('aria-selected', 'false');

            if (typeModeContainer) typeModeContainer.classList.remove('hidden');
            if (voiceModeContainer) voiceModeContainer.classList.add('hidden');
            if (modeHint) modeHint.textContent = 'Type clinical questions and press Enter or Ask Patient';
            if (studentTextInput) studentTextInput.focus();
            if (window.soundManager) window.soundManager.playClick();
        });
    }

    // Function to submit typed student question
    function submitTypedQuestion() {
        if (!studentTextInput) return;
        const text = studentTextInput.value.trim();
        if (!text) return;

        // Display on transcript
        const transcriptEl = document.getElementById('live-transcript-text');
        if (transcriptEl) {
            transcriptEl.innerHTML = `<span class="speaker-tag">You:</span> "${text}"`;
            transcriptEl.className = 'transcript-final';
        }

        // Process through clinical multi-agent simulation pipeline
        voiceEngine.processTranscript(text);

        // Reset text input & sound
        studentTextInput.value = '';
        studentTextInput.focus();
        if (window.soundManager) window.soundManager.playClick();
    }

    if (btnSendText) {
        btnSendText.addEventListener('click', submitTypedQuestion);
    }

    if (studentTextInput) {
        studentTextInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                submitTypedQuestion();
            }
        });
    }

    // Dictate directly into text input field
    if (btnDictateInput) {
        btnDictateInput.addEventListener('click', () => {
            isDictatingToInput = !isDictatingToInput;
            if (isDictatingToInput) {
                btnDictateInput.classList.add('dictating');
                btnDictateInput.textContent = '🛑 Stop Dictating';
                voiceEngine.startListening();
            } else {
                btnDictateInput.classList.remove('dictating');
                btnDictateInput.textContent = '🎙️ Dictate';
                voiceEngine.stopListening();
            }
            if (window.soundManager) window.soundManager.playClick();
        });
    }

    // Microphone Push-to-Talk / Toggle Button
    const micBtn = document.getElementById('btn-mic-toggle');
    const micStatus = document.getElementById('mic-status-label');
    const speechWave = document.getElementById('speech-wave-indicator');

    if (micBtn) {
        micBtn.addEventListener('click', () => {
            isDictatingToInput = false;
            if (btnDictateInput) {
                btnDictateInput.classList.remove('dictating');
                btnDictateInput.textContent = '🎙️ Dictate';
            }
            const listening = voiceEngine.toggleListening();
            updateMicButtonUI(listening);
        });
    }

    voiceEngine.onSpeechStart = () => {
        if (!isDictatingToInput) {
            updateMicButtonUI(true);
        }
    };

    voiceEngine.onSpeechEnd = (errNotice) => {
        updateMicButtonUI(false);
        if (btnDictateInput) {
            btnDictateInput.classList.remove('dictating');
            btnDictateInput.textContent = '🎙️ Dictate';
        }
        isDictatingToInput = false;
        if (errNotice) {
            stageManager.showBannerNotice(errNotice, 'warning');
        }
    };

    voiceEngine.onSpeechResult = (transcript, isFinal) => {
        if (isDictatingToInput && studentTextInput) {
            // Stream speech directly into text input field for editing
            studentTextInput.value = transcript;
            return;
        }

        const transcriptEl = document.getElementById('live-transcript-text');
        if (transcriptEl) {
            transcriptEl.innerHTML = `<span class="speaker-tag">You:</span> "${transcript}"`;
            transcriptEl.className = isFinal ? 'transcript-final' : 'transcript-interim';
        }
    };

    function updateMicButtonUI(listening) {
        if (!micBtn) return;
        if (listening) {
            micBtn.classList.add('mic-active');
            if (micStatus) micStatus.textContent = 'Listening... Speak clearly';
            if (speechWave) speechWave.classList.remove('hidden');
        } else {
            micBtn.classList.remove('mic-active');
            if (micStatus) micStatus.textContent = 'Click to Speak (Push-to-Talk)';
            if (speechWave) speechWave.classList.add('hidden');
        }
    }

    // Advance to Next Stage Button
    const nextStageBtn = document.getElementById('btn-next-stage');
    if (nextStageBtn) {
        nextStageBtn.addEventListener('click', () => {
            stageManager.advanceToNextStage();
            if (window.soundManager) window.soundManager.playClick();
        });
    }

    // Top Navigation Stage Stepper direct jumps
    [1, 2, 3].forEach(stageNum => {
        const stepEl = document.getElementById(`stage-step-${stageNum}`);
        if (stepEl) {
            stepEl.style.cursor = 'pointer';
            stepEl.title = `Jump directly to Stage ${stageNum}`;
            stepEl.addEventListener('click', () => {
                stageManager.setStage(stageNum);
                if (window.soundManager) window.soundManager.playClick();
            });
        }
    });

    // =========================================================
    // Student Assessment Portal & Scorebook Event Handlers
    // =========================================================
    let portalSelectedCaseKey = 'case1_brain';
    const portalCards = document.querySelectorAll('.portal-case-card');
    portalCards.forEach(card => {
        card.addEventListener('click', () => {
            portalCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            portalSelectedCaseKey = card.dataset.case || 'case1_brain';
            if (caseSelect) caseSelect.value = portalSelectedCaseKey;
            if (window.soundManager) window.soundManager.playClick();
        });
    });

    const launchBtn = document.getElementById('btn-portal-launch');
    const nameInput = document.getElementById('portal-student-name');
    const matricInput = document.getElementById('portal-student-matric');
    const validationMsg = document.getElementById('portal-validation-msg');
    const portalOverlay = document.getElementById('student-portal-overlay');

    // Pre-fill existing student profile & render history on startup
    if (stageManager.student && stageManager.student.name && nameInput) {
        nameInput.value = stageManager.student.name;
    }
    if (stageManager.student && stageManager.student.matric && matricInput) {
        matricInput.value = stageManager.student.matric;
    }
    stageManager.renderStudentPortalHistory();

    if (launchBtn) {
        launchBtn.addEventListener('click', () => {
            const sName = nameInput ? nameInput.value.trim() : '';
            const sMatric = matricInput ? matricInput.value.trim() : '';

            if (!sName || !sMatric) {
                if (validationMsg) {
                    validationMsg.classList.remove('hidden');
                    validationMsg.textContent = '⚠️ Please fill in both your Student Name and Matric / Student ID number before proceeding.';
                }
                if (!sName && nameInput) nameInput.focus();
                else if (!sMatric && matricInput) matricInput.focus();
                if (window.soundManager) window.soundManager.playWarningBeep();
                return;
            }

            if (validationMsg) validationMsg.classList.add('hidden');

            // Save and apply verified student identity
            stageManager.setStudent(sName, sMatric);

            // Load selected case
            stageManager.loadCase(portalSelectedCaseKey);

            // Hide portal overlay to enter game
            if (portalOverlay) portalOverlay.classList.add('hidden');

            if (window.soundManager) window.soundManager.playSuccessChime();
            stageManager.showBannerNotice(`Welcome ${sName}! Starting ${stageManager.currentCase.title}`, 'success');
        });
    }

    // Auto-launch simulation if ?autostart=1 is present in URL (headless verification / quick test)
    if (window.location.search.includes('autostart=1')) {
        stageManager.setStudent('Nur Aina Binti Razak', 'RAD-2024-001');
        stageManager.loadCase('case1_brain');
        if (portalOverlay) portalOverlay.classList.add('hidden');
    }

    // Portal Shortcut (Top Navbar)
    const openPortalBtn = document.getElementById('btn-open-portal');
    if (openPortalBtn) {
        openPortalBtn.addEventListener('click', () => {
            if (portalOverlay) {
                if (nameInput && stageManager.student.name) nameInput.value = stageManager.student.name;
                if (matricInput && stageManager.student.matric) matricInput.value = stageManager.student.matric;
                stageManager.renderStudentPortalHistory();
                portalOverlay.classList.remove('hidden');
                if (window.soundManager) window.soundManager.playClick();
            }
        });
    }

    // Return to Portal from Debrief Modal
    const returnPortalBtn = document.getElementById('btn-return-portal');
    if (returnPortalBtn) {
        returnPortalBtn.addEventListener('click', () => {
            const debriefModal = document.getElementById('evaluation-modal');
            if (debriefModal) debriefModal.classList.add('hidden');
            if (portalOverlay) {
                stageManager.renderStudentPortalHistory();
                portalOverlay.classList.remove('hidden');
                if (window.soundManager) window.soundManager.playClick();
            }
        });
    }

    // Clear History Button
    const clearHistoryBtn = document.getElementById('btn-clear-history');
    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to clear your examination score history?')) {
                stageManager.clearStudentHistory();
                if (window.soundManager) window.soundManager.playClick();
            }
        });
    }

    // Stage 3 Interactive Controls (Sequential Pop-Quiz Workflow)
    const openPosBtn = document.getElementById('btn-open-positioning-quiz');
    if (openPosBtn) {
        openPosBtn.addEventListener('click', () => {
            stageManager.openPositioningQuiz();
        });
    }

    const closePosBtn = document.getElementById('btn-close-positioning-quiz');
    if (closePosBtn) {
        closePosBtn.addEventListener('click', () => {
            stageManager.closePositioningQuiz();
        });
    }

    const cancelPosBtn = document.getElementById('btn-cancel-positioning-quiz');
    if (cancelPosBtn) {
        cancelPosBtn.addEventListener('click', () => {
            stageManager.closePositioningQuiz();
        });
    }

    const confirmPosBtn = document.getElementById('btn-confirm-positioning');
    if (confirmPosBtn) {
        confirmPosBtn.addEventListener('click', () => {
            stageManager.confirmPositioning();
        });
    }

    // Step 2 Coil Quiz Controls
    const openCoilBtn = document.getElementById('btn-open-coil-quiz');
    if (openCoilBtn) {
        openCoilBtn.addEventListener('click', () => {
            stageManager.openCoilQuiz();
        });
    }

    const closeCoilBtn = document.getElementById('btn-close-coil-quiz');
    if (closeCoilBtn) {
        closeCoilBtn.addEventListener('click', () => {
            stageManager.closeCoilQuiz();
        });
    }

    const cancelCoilBtn = document.getElementById('btn-cancel-coil-quiz');
    if (cancelCoilBtn) {
        cancelCoilBtn.addEventListener('click', () => {
            stageManager.closeCoilQuiz();
        });
    }

    const confirmCoilBtn = document.getElementById('btn-confirm-coil');
    if (confirmCoilBtn) {
        confirmCoilBtn.addEventListener('click', () => {
            stageManager.confirmCoilSelection();
        });
    }

    // Legacy or direct trigger button support
    const lieDownBtn = document.getElementById('btn-lie-down');
    if (lieDownBtn) {
        lieDownBtn.addEventListener('click', () => {
            stageManager.openPositioningQuiz();
        });
    }

    // Step 1B Hearing Protection Pop-Quiz Controls
    const hpBtn = document.getElementById('btn-hearing-protection');
    if (hpBtn) {
        hpBtn.addEventListener('click', () => {
            stageManager.openHearingQuiz();
        });
    }

    const closeHearingBtn = document.getElementById('btn-close-hearing-quiz');
    if (closeHearingBtn) {
        closeHearingBtn.addEventListener('click', () => {
            stageManager.closeHearingQuiz();
        });
    }

    const cancelHearingBtn = document.getElementById('btn-cancel-hearing-quiz');
    if (cancelHearingBtn) {
        cancelHearingBtn.addEventListener('click', () => {
            stageManager.closeHearingQuiz();
        });
    }

    const confirmHearingBtn = document.getElementById('btn-confirm-hearing');
    if (confirmHearingBtn) {
        confirmHearingBtn.addEventListener('click', () => {
            stageManager.confirmHearingProtection();
        });
    }

    const squeezeBtn = document.getElementById('btn-squeeze-ball');
    if (squeezeBtn) {
        squeezeBtn.addEventListener('click', () => {
            stageManager.equipSqueezeBall();
        });
    }

    // Coils Selection Buttons (all 7 coils)
    ['head_matrix', 'knee_coil', 'spine_array', 'shoulder_coil', 'ankle_coil', 'wrist_coil', 'elbow_coil'].forEach(coilId => {
        const card = document.getElementById(`coil-card-${coilId}`);
        if (card) {
            card.addEventListener('click', () => {
                stageManager.selectCoil(coilId);
            });
        }
    });

    // 3D Raycasting for clicking coils & nameplates directly on tables in Zone IV
    if (canvas && camera && world) {
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        let downPos = { x: 0, y: 0 };

        canvas.addEventListener('pointerdown', (e) => {
            downPos.x = e.clientX;
            downPos.y = e.clientY;
        });

        canvas.addEventListener('pointerup', (e) => {
            const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
            if (dist > 8) return; // Ignore drag/camera orbit

            mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

            raycaster.setFromCamera(mouse, camera);
            if (world.interactiveObjects && world.interactiveObjects.length > 0) {
                const hits = raycaster.intersectObjects(world.interactiveObjects, true);
                if (hits.length > 0) {
                    let cur = hits[0].object;
                    while (cur && (!cur.userData || !cur.userData.coilId)) {
                        cur = cur.parent;
                    }
                    if (cur && cur.userData && cur.userData.coilId) {
                        stageManager.selectCoil(cur.userData.coilId);
                        if (window.soundManager) window.soundManager.playClick();
                    }
                }
            }
        });
    }

    // Step 3 Laser Centering Pop-Quiz Controls
    const openLaserBtn = document.getElementById('btn-open-laser-quiz');
    if (openLaserBtn) {
        openLaserBtn.addEventListener('click', () => {
            stageManager.openLaserQuiz();
        });
    }

    const closeLaserBtn = document.getElementById('btn-close-laser-quiz');
    if (closeLaserBtn) {
        closeLaserBtn.addEventListener('click', () => {
            stageManager.closeLaserQuiz();
        });
    }

    const cancelLaserBtn = document.getElementById('btn-cancel-laser-quiz');
    if (cancelLaserBtn) {
        cancelLaserBtn.addEventListener('click', () => {
            stageManager.closeLaserQuiz();
        });
    }

    const confirmLaserBtn = document.getElementById('btn-confirm-laser');
    if (confirmLaserBtn) {
        confirmLaserBtn.addEventListener('click', () => {
            stageManager.confirmLaserQuiz();
        });
    }

    // Legacy Laser Toggle & Couch Controls (kept compatible if present)
    const laserBtn = document.getElementById('btn-toggle-laser');
    if (laserBtn) {
        laserBtn.addEventListener('click', () => {
            stageManager.toggleLaser();
        });
    }

    // Couch Controls (In / Out)
    const couchInBtn = document.getElementById('btn-couch-in');
    if (couchInBtn) {
        couchInBtn.addEventListener('click', () => {
            stageManager.adjustCouch(0.1);
        });
    }

    const couchOutBtn = document.getElementById('btn-couch-out');
    if (couchOutBtn) {
        couchOutBtn.addEventListener('click', () => {
            stageManager.adjustCouch(-0.1);
        });
    }

    // Confirm Centering & Scan
    const scanBtn = document.getElementById('btn-confirm-scan');
    if (scanBtn) {
        scanBtn.addEventListener('click', () => {
            stageManager.confirmCenteringAndScan();
        });
    }

    // Stage 1 Adult MRI Safety Screening Checklist Modal Controls
    const btnOpenSF = document.getElementById('btn-open-screening-form');
    const btnCloseSF = document.getElementById('btn-close-screening-form');
    const btnCancelSF = document.getElementById('btn-cancel-screening-form');
    const btnSaveSF = document.getElementById('btn-save-screening-form');

    if (btnOpenSF) btnOpenSF.addEventListener('click', () => stageManager.openScreeningForm());
    if (btnCloseSF) btnCloseSF.addEventListener('click', () => stageManager.closeScreeningForm());
    if (btnCancelSF) btnCancelSF.addEventListener('click', () => stageManager.closeScreeningForm());
    if (btnSaveSF) btnSaveSF.addEventListener('click', () => stageManager.saveScreeningForm());

    // Doctor's Blood Test (eGFR) Pop-Up Modal Controls (Contrast Cases)
    const btnSfBloodTest = document.getElementById('btn-sf-view-blood-test');
    const btnCloseBT = document.getElementById('btn-close-blood-test');
    const btnRecordBT = document.getElementById('btn-bt-record-egfr');

    if (btnSfBloodTest) btnSfBloodTest.addEventListener('click', () => stageManager.openBloodTestModal());
    if (btnCloseBT) btnCloseBT.addEventListener('click', () => stageManager.closeBloodTestModal());
    if (btnRecordBT) btnRecordBT.addEventListener('click', () => stageManager.acknowledgeBloodTest());

    // Debrief Modal Buttons
    const restartBtn = document.getElementById('btn-restart-exam');
    if (restartBtn) {
        restartBtn.addEventListener('click', () => {
            document.getElementById('evaluation-modal').classList.add('hidden');
            stageManager.loadCase(stageManager.currentCaseKey);
        });
    }

    const nextCaseBtn = document.getElementById('btn-next-case');
    if (nextCaseBtn) {
        nextCaseBtn.addEventListener('click', () => {
            document.getElementById('evaluation-modal').classList.add('hidden');
            const keys = Object.keys(window.MRI_CASES || {});
            const currentIndex = keys.indexOf(stageManager.currentCaseKey);
            const nextKey = keys[(currentIndex + 1) % keys.length] || 'case1_brain';
            if (caseSelect) caseSelect.value = nextKey;
            stageManager.loadCase(nextKey);
        });
    }

    // Subtitle Display helper
    window.showSubtitle = function(speaker, text) {
        const subBox = document.getElementById('subtitle-box');
        const subText = document.getElementById('subtitle-text');
        const subSpeaker = document.getElementById('subtitle-speaker');

        if (subBox && subText && subSpeaker) {
            subSpeaker.textContent = speaker;
            subText.textContent = text;
            subBox.classList.remove('hidden');

            if (window.subtitleTimeout) clearTimeout(window.subtitleTimeout);
            window.subtitleTimeout = setTimeout(() => {
                subBox.classList.add('hidden');
            }, Math.max(4500, text.length * 75));
        }
    };

    // Proximity Interaction
    window.onProximityInteract = function(target) {
        if (target && target.mesh) {
            // Open speech interaction or trigger mic
            voiceEngine.startListening();
        }
    };

    // Info / Help Modal
    const helpBtn = document.getElementById('btn-help');
    const helpModal = document.getElementById('help-modal');
    const closeHelpBtn = document.getElementById('btn-close-help');

    if (helpBtn && helpModal) {
        helpBtn.addEventListener('click', () => {
            helpModal.classList.remove('hidden');
            if (window.soundManager) window.soundManager.playClick();
        });
    }
    if (closeHelpBtn && helpModal) {
        closeHelpBtn.addEventListener('click', () => {
            helpModal.classList.add('hidden');
        });
    }
}
