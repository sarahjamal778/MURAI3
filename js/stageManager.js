// js/stageManager.js - Stage Workflow & Clinical Procedure Controller
class StageManager {
    constructor(world, player, patientAvatar, voiceEngine, guardianAvatar = null) {
        this.world = world;
        this.player = player;
        this.patient = patientAvatar;
        this.guardian = guardianAvatar;
        this.voice = voiceEngine;

        // Student Profile Credentials
        this.student = { name: '', matric: '' };
        try {
            const savedProfile = localStorage.getItem('mri_sim_student_profile');
            if (savedProfile) {
                const parsed = JSON.parse(savedProfile);
                if (parsed && (parsed.name || parsed.matric)) {
                    this.student = parsed;
                }
            }
        } catch (e) {}

        const firstKey = (typeof MRI_CASES !== 'undefined' && Object.keys(MRI_CASES).length > 0) ? Object.keys(MRI_CASES)[0] : 'case1_brain';
        this.currentCaseKey = firstKey;
        this.currentCase = MRI_CASES[firstKey];
        this.currentStageNum = 1;

        // Stage 3 interactive clinical state (Sequential Pop-Quiz Workflow)
        this.stage3State = {
            patientLyingDown: false,
            hearingProtectionEquipped: false,
            squeezeBallEquipped: false,
            selectedCoilId: null,
            laserOn: false,
            couchZ: 0, // 0 = start position, moves into gantry
            laserAligned: false,
            examCompleted: false,
            currentStep: 1, // Step 1: Positioning, Step 2: Coil, Step 3: Laser
            positioningDone: false,
            positioningChoice: null,
            positioningAttempts: 0,
            hearingQuizDone: false,
            hearingChoice: null,
            hearingSelectedTitle: null,
            coilQuizDone: false,
            coilChoice: null,
            coilAttempts: 0,
            laserQuizDone: false,
            laserQuizCorrect: false,
            laserChoice: null,
            laserSelectedTitle: null
        };
        this.isLaserQuizOpen = false;
        this.stage1Form = {
            answers: {},
            weightText: '',
            weightVerified: false,
            heightText: '',
            heightVerified: false,
            egfrText: '',
            egfrVerified: false,
            renalNA: false,
            prepBriefed: false,
            saved: false
        };

        this.scores = {
            stage1ClearedCount: 0,
            stage1Total: 0,
            stage2ClearedCount: 0,
            stage2Total: 0,
            positioningCompleted: false,
            positioningScore: 0,
            coilQuizCompleted: false,
            coilQuizScore: 0,
            correctCoilSelected: false,
            hearingProtectionDone: false,
            hearingProtectionCorrect: false,
            hearingProtectionScore: 0,
            squeezeBallDone: false,
            laserCenteringScore: 0, // 0 - 100%
            timeSpentSec: 0
        };

        this.timerInterval = setInterval(() => {
            if (!this.stage3State.examCompleted) {
                this.scores.timeSpentSec++;
            }
        }, 1000);

        // Supervisor & Orchestrator Agent Initialization
        this.supervisor = new SupervisorAgent();
        window.supervisorAgent = this.supervisor;

        // Safety Orchestrator Agent Initialization
        this.safetyOrchestrator = new SafetyOrchestratorAgent();
        window.safetyOrchestratorAgent = this.safetyOrchestrator;
        this.supervisor.registerAgent(AGENT_ROLES.SAFETY_ORCHESTRATOR, this.safetyOrchestrator);

        // Patient Persona Agent Initialization
        this.patientPersona = new PatientPersonaAgent();
        window.patientPersonaAgent = this.patientPersona;
        this.supervisor.registerAgent(AGENT_ROLES.PATIENT_PERSONA, this.patientPersona);

        // Evaluator & Feedback Agent Initialization
        this.evaluator = new EvaluatorFeedbackAgent();
        window.evaluatorFeedbackAgent = this.evaluator;
        this.supervisor.registerAgent(AGENT_ROLES.EVALUATOR_FEEDBACK, this.evaluator);

        this.initSupervisorAgent();

        this.bindVoiceCallbacks();
    }

    initSupervisorAgent() {
        if (!this.supervisor) return;

        // Master Countdown Timer Tick
        this.supervisor.on('session_tick', (data) => {
            const mins = Math.floor(Math.max(0, data.timeRemainingSec) / 60);
            const secs = Math.max(0, data.timeRemainingSec) % 60;
            const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
            const timerDisplay = document.getElementById('session-timer-display');
            if (timerDisplay) timerDisplay.textContent = timeStr;

            const timerBadge = document.getElementById('master-session-timer');
            if (timerBadge) {
                if (data.timeRemainingSec <= 30) {
                    timerBadge.className = 'session-timer-badge timer-danger';
                } else if (data.timeRemainingSec <= 120) {
                    timerBadge.className = 'session-timer-badge timer-warning';
                } else {
                    timerBadge.className = 'session-timer-badge';
                }
            }
        });

        // Session Initialized
        this.supervisor.on('session_initialized', (data) => {
            const tag = document.getElementById('session-id-tag');
            if (tag) tag.textContent = data.sessionId;
        });

        // Adaptive Guidance Delivered
        this.supervisor.on('adaptive_guidance', (data) => {
            const banner = document.getElementById('supervisor-guidance-banner');
            const textEl = document.getElementById('guidance-text');
            const stageTag = document.getElementById('guidance-stage-tag');
            if (banner && textEl) {
                textEl.textContent = data.hint;
                if (stageTag) stageTag.textContent = `Stage ${data.stageNum}`;
                banner.classList.remove('hidden');
                if (window.soundManager) window.soundManager.playClick();
            }
        });

        // Session Terminated (Countdown expired or final clinical decision submitted)
        this.supervisor.on('session_terminated', (data) => {
            if (this.voice) {
                this.voice.stopListening();
            }
            if (data.reason === 'time_expired') {
                if (window.showBanner) {
                    window.showBanner('⏰ Master Time Limit Expired! Generating Evaluation Report...', 'banner-danger', 5000);
                }
                this.finishStage3();
            }
        });

        // Evaluator & Feedback Agent Report Delivered
        this.supervisor.on('evaluation_ready', (report) => {
            console.log('[StageManager] Evaluator Report received:', report);
            this.renderEvaluationReport(report);
        });

        // Dismiss guidance button listener
        const dismissBtn = document.getElementById('btn-dismiss-guidance');
        if (dismissBtn) {
            dismissBtn.addEventListener('click', () => {
                const banner = document.getElementById('supervisor-guidance-banner');
                if (banner) banner.classList.add('hidden');
            });
        }
    }

    bindVoiceCallbacks() {
        this.voice.onChecklistMatch = (item) => {
            if (!item) return;

            // Ensure the item in the active stage checklist is marked cleared
            const list = (this.currentStageNum === 1)
                ? this.currentCase.stage1.checklist
                : (this.currentStageNum === 2 ? this.currentCase.stage2.checklist : []);
            const target = list.find(c => c.id === item.id);
            if (target) {
                target.cleared = true;
            } else {
                item.cleared = true;
            }

            if (window.soundManager) window.soundManager.playSuccessChime();
            this.updateChecklistUI();
            this.updateScreeningFormBadge();
            this.checkStageAdvancementReadiness();

            // Contrast Cases: Automatically pop up Doctor's eGFR Blood Test Result when renal/eGFR is asked!
            if (this.currentStageNum === 1 && item.id === 'renal' && this.currentCase.isContrast && this.currentCase.bloodTest) {
                this.openBloodTestModal();
            }

            // Paediatric Cases: Guardian offers supportive speech bubble alongside the child
            if (this.currentCase.isPaediatric && this.guardian && this.guardian.group.visible && item.patientResponse) {
                const gName = this.currentCase.guardian ? this.currentCase.guardian.name : 'Guardian';
                this.guardian.showSpeechBubble(`${gName}: Assisting ${this.currentCase.patient.name}...`, 4200);
            }

            // Special Stage 2 trigger: Hospital gown change
            if (this.currentStageNum === 2 && item.id === 'hospital_gown') {
                this.triggerGownChangeAnimation();
            }
        };

        this.voice.onObjectiveMatch = (obj) => {
            if (!obj) return;
            const target = this.currentCase.stage3.voiceObjectives.find(o => o.id === obj.id);
            if (target) target.done = true;
            else obj.done = true;

            if (window.soundManager) window.soundManager.playSuccessChime();

            if (obj.id === 'lie_down') {
                this.patientLieDownOnCouch();
            } else if (obj.id === 'hearing_protection') {
                if (!this.stage3State.hearingQuizDone) {
                    this.openHearingQuiz();
                }
            } else if (obj.id === 'emergency_squeeze') {
                this.equipSqueezeBall();
            }
            this.updateStage3UI();
        };
    }

    loadCase(caseKey) {
        if (!MRI_CASES[caseKey]) return;
        this.currentCaseKey = caseKey;
        this.currentCase = MRI_CASES[caseKey];

        // Sync top-bar dropdown
        const caseSelect = document.getElementById('case-select');
        if (caseSelect && caseSelect.value !== caseKey) caseSelect.value = caseKey;

        // Rebuild 3D Patient Avatar to match Case Gender, Age, Hair/Hijab, Braces, Glasses, Tattoo & Height
        const p = this.currentCase.patient;
        const avatarProfile = Object.assign({}, p.avatar || {}, {
            name: p.name,
            gender: p.gender,
            age: p.age
        });
        if (typeof this.patient.rebuildAppearance === 'function') {
            this.patient.rebuildAppearance(avatarProfile);
        } else {
            this.patient.profile = Object.assign(this.patient.profile, avatarProfile);
            if (typeof this.patient.clearHearingProtection === 'function') this.patient.clearHearingProtection();
        }
        const gLetter = (p.gender === 'Female') ? 'F' : 'M';
        this.patient.updateNameTag(`Patient: ${p.name} (${p.age}${gLetter})`);

        // Configure Extra Guardian Avatar (Father or Mother) for Paediatric Cases (Case 7 & Case 9)
        if (this.guardian) {
            if (this.currentCase.isPaediatric && this.currentCase.guardian) {
                const g = this.currentCase.guardian;
                const gProfile = Object.assign({}, g.avatar || {}, {
                    name: g.name,
                    gender: g.gender,
                    age: g.age
                });
                if (typeof this.guardian.rebuildAppearance === 'function') {
                    this.guardian.rebuildAppearance(gProfile);
                }
                this.guardian.updateNameTag(`Guardian (${g.relation}): ${g.name}`);
                this.guardian.group.visible = true;
            } else {
                this.guardian.group.visible = false;
            }
        }
        this.closeBloodTestModal();

        // Reset scores & state
        this.scores = {
            stage1ClearedCount: 0,
            stage1Total: this.currentCase.stage1.checklist.length,
            stage2ClearedCount: 0,
            stage2Total: this.currentCase.stage2.checklist.length,
            positioningCompleted: false,
            positioningScore: 0,
            coilQuizCompleted: false,
            coilQuizScore: 0,
            correctCoilSelected: false,
            hearingProtectionDone: false,
            hearingProtectionCorrect: false,
            hearingProtectionScore: 0,
            squeezeBallDone: false,
            laserCenteringScore: 0,
            timeSpentSec: 0
        };

        // Reset checklist cleared flags
        this.currentCase.stage1.checklist.forEach(item => item.cleared = false);
        this.currentCase.stage2.checklist.forEach(item => item.cleared = false);
        this.currentCase.stage3.voiceObjectives.forEach(obj => obj.done = false);

        this.stage3State = {
            patientLyingDown: false,
            hearingProtectionEquipped: false,
            squeezeBallEquipped: false,
            selectedCoilId: null,
            laserOn: false,
            couchZ: 0,
            laserAligned: false,
            examCompleted: false,
            currentStep: 1,
            positioningDone: false,
            positioningChoice: null,
            positioningAttempts: 0,
            hearingQuizDone: false,
            hearingChoice: null,
            hearingSelectedTitle: null,
            coilQuizDone: false,
            coilChoice: null,
            coilAttempts: 0,
            laserQuizDone: false,
            laserQuizCorrect: false,
            laserChoice: null,
            laserSelectedTitle: null
        };
        this.isLaserQuizOpen = false;
        this.stage1Form = {
            answers: {},
            weightText: '',
            weightVerified: false,
            heightText: '',
            heightVerified: false,
            egfrText: '',
            egfrVerified: false,
            renalNA: false,
            prepBriefed: false,
            saved: false
        };

        // Start at Stage 1
        this.setStage(1);

        // Initialise Central Session Memory via Supervisor Agent
        if (this.supervisor) {
            this.supervisor.initSession(caseKey, this.student);
        }
    }

    setStage(stageNum) {
        this.currentStageNum = stageNum;
        console.log(`Setting up Stage ${stageNum}...`);

        if (this.supervisor && this.supervisor.memory) {
            this.supervisor.memory.setStageNumber(AGENT_ROLES.SUPERVISOR, stageNum);
        }

        if (stageNum === 1) {
            this.setupStage1();
        } else if (stageNum === 2) {
            this.setupStage2();
        } else if (stageNum === 3) {
            this.setupStage3();
        }

        this.updateHUD();
        this.updateChecklistUI();
        this.updateQuickPromptChips();
    }

    setupStage1() {
        // Position Player at doorway of Consultation Cubicle
        this.player.avatar.group.position.set(-10, 0, -3.5);
        this.player.avatar.group.rotation.y = Math.PI; // facing desk (-Z)
        this.player.cameraYaw = 0; // Camera behind player (+Z), looking forward into cubicle towards desk

        // Position Patient seated at Consultation Desk
        this.patient.setPose('sitting');
        this.patient.group.position.set(-10, 0, -6.6);
        this.patient.group.rotation.y = 0; // facing student

        // Position Guardian beside Paediatric Patient in Stage 1 Appointment Room
        if (this.guardian && this.guardian.group.visible) {
            this.guardian.setPose('sitting');
            this.guardian.group.position.set(-9.02, 0, -6.55);
            this.guardian.group.rotation.y = -0.18;
        }

        // Setup Voice Engine
        this.voice.setPatient(this.patient, this.currentCase.patient);
        this.voice.setStageChecklist(this.currentCase.stage1.checklist, []);

        // Proximity Target
        this.player.setProximityTarget(this.patient.group, this.currentCase.patient.name);

        // Hide Stage 3 controls panel & show Stage 1 Screening Form trigger
        const stage3Panel = document.getElementById('stage3-controls-panel');
        if (stage3Panel) stage3Panel.classList.add('hidden');
        const sfBar = document.getElementById('stage1-screening-form-bar');
        if (sfBar) sfBar.classList.remove('hidden');
        this.updateScreeningFormBadge();
    }

    setupStage2() {
        // Move to Zone II (Preparation & Waiting Lounge)
        this.player.avatar.group.position.set(0, 0, -7);
        this.player.avatar.group.rotation.y = -Math.PI / 2; // facing patient
        this.player.cameraYaw = -Math.PI / 2;

        // Position Patient in Zone II
        this.patient.setPose('standing');
        this.patient.group.position.set(2.5, 0, -7);
        this.patient.group.rotation.y = Math.PI / 2; // facing student

        // Position Guardian beside Paediatric Patient in Stage 2 Zone II Screening
        if (this.guardian && this.guardian.group.visible) {
            this.guardian.setPose('standing');
            this.guardian.group.position.set(2.5, 0, -5.85);
            this.guardian.group.rotation.y = Math.PI / 2;
        }

        // Setup Voice Engine for Stage 2
        this.voice.setPatient(this.patient, this.currentCase.patient);
        this.voice.setStageChecklist(this.currentCase.stage2.checklist, []);

        // Proximity Target
        this.player.setProximityTarget(this.patient.group, this.currentCase.patient.name);

        const stage3Panel = document.getElementById('stage3-controls-panel');
        if (stage3Panel) stage3Panel.classList.add('hidden');
        const sfBar = document.getElementById('stage1-screening-form-bar');
        if (sfBar) sfBar.classList.add('hidden');
        this.closeScreeningForm();
    }

    triggerGownChangeAnimation() {
        // Animate patient walking to changing booth, changing, then returning
        this.patient.showSpeechBubble("Changing into hospital gown now in the cubicle...");
        this.patient.group.position.set(5.5, 0, -11);

        setTimeout(() => {
            this.patient.changeToGown();
            this.patient.group.position.set(2.5, 0, -7);
            this.patient.showSpeechBubble("All changed and ready for the exam!");
            if (window.soundManager) window.soundManager.playSuccessChime();
        }, 1800);
    }

    setupStage3() {
        // Zone IV Magnet Room
        this.player.avatar.group.position.set(12, 0, 7.5);
        this.player.avatar.group.rotation.y = -Math.PI / 3;
        this.player.cameraYaw = -Math.PI / 3;

        // Reset couch table & remove any previously mounted coil from prior case
        if (this.world) {
            if (this.world.couchTableGroup) {
                this.world.couchTableGroup.position.z = -2.6;
            }
            if (!this.stage3State.selectedCoilId && this.world.clearInstalledCoil) {
                this.world.clearInstalledCoil();
            }
            if (this.world.updateHeadrestForPatient) {
                this.world.updateHeadrestForPatient(this.stage3State.positioningOrientation || 'head_first', this.stage3State.selectedCoilId === 'head_matrix');
            }
        }

        // Position Patient standing beside the MRI couch (unless already positioned)
        this.patient.changeToGown();
        if (!this.stage3State.patientLyingDown) {
            this.patient.setPose('standing');
            this.patient.group.position.set(14.8, 0, 8.4);
            this.patient.group.rotation.y = -Math.PI / 2;
        }

        // Position Guardian beside MRI couch offering comfort for Paediatric Patient in Stage 3
        if (this.guardian && this.guardian.group.visible) {
            this.guardian.setPose('standing');
            this.guardian.group.position.set(15.35, 0, 7.35);
            this.guardian.group.rotation.y = -Math.PI / 2.6;
        }

        // Voice Engine for Stage 3
        this.voice.setPatient(this.patient, this.currentCase.patient);
        this.voice.setStageChecklist([], this.currentCase.stage3.voiceObjectives);

        // Proximity target
        this.player.setProximityTarget(this.patient.group, 'Patient on Couch');

        // Show Stage 3 Controls Panel & hide Stage 1 Screening Form trigger
        const sfBar = document.getElementById('stage1-screening-form-bar');
        if (sfBar) sfBar.classList.add('hidden');
        this.closeScreeningForm();
        const stage3Panel = document.getElementById('stage3-controls-panel');
        if (stage3Panel) stage3Panel.classList.remove('hidden');

        this.updateStage3UI();
    }

    patientLieDownOnCouch(orientation = 'head_first', posture = 'supine') {
        this.stage3State.patientLyingDown = true;
        this.stage3State.positioningOrientation = orientation;
        this.stage3State.positioningPosture = posture;

        // Position patient avatar flush on top of the couch mattress pad
        // Adjust Z gently for smaller paediatric avatars so head/extremity aligns naturally inside coils
        const hScale = (this.patient && this.patient.profile && this.patient.profile.height) ? this.patient.profile.height : 1.0;
        const paedShift = (1.0 - hScale) * 0.62;
        const baseZ = orientation === 'feet_first' ? (7.87 - paedShift) : (8.93 + paedShift);
        this.patient.group.position.set(14, 1.15, baseZ + (this.stage3State.couchZ || 0));
        if (orientation === 'feet_first') {
            this.patient.group.rotation.y = Math.PI;
        } else {
            this.patient.group.rotation.y = 0;
        }
        this.patient.setPose('lying', posture);

        // Move headrest cushion to match head end of the chosen orientation
        if (this.world && this.world.updateHeadrestForPatient) {
            this.world.updateHeadrestForPatient(orientation, this.stage3State.selectedCoilId === 'head_matrix');
        }
        // If a coil was already mounted, re-fit it immediately to the updated patient orientation/posture
        if (this.stage3State.selectedCoilId && this.world && this.world.installCoil) {
            this.world.installCoil(this.stage3State.selectedCoilId, {
                orientation,
                posture,
                caseKey: this.currentCaseKey
            });
        }

        let speechText = "I am lying down on the couch comfortably.";
        if (orientation === 'head_first' && posture === 'supine') {
            speechText = "I am lying supine comfortably with my head resting in the headrest.";
        } else if (orientation === 'feet_first' && posture === 'supine') {
            speechText = "I am lying supine comfortably with my feet toward the scanner table.";
        } else if (posture === 'prone') {
            speechText = "I am lying prone on my stomach as instructed.";
        }

        this.patient.showSpeechBubble(speechText);
        if (window.soundManager) window.soundManager.playClick();
        this.updateStage3UI();
    }

    equipHearingProtection(optionKey = null) {
        this.stage3State.hearingProtectionEquipped = true;
        this.scores.hearingProtectionDone = true;
        this.patient.equipHearingProtection(optionKey || this.stage3State.hearingChoice || 'mri_pneumatic_dual');
        if (window.soundManager) window.soundManager.playSuccessChime();
        this.updateStage3UI();
    }

    equipSqueezeBall() {
        this.stage3State.squeezeBallEquipped = true;
        this.scores.squeezeBallDone = true;
        this.patient.equipSqueezeBall();
        if (window.soundManager) window.soundManager.playSqueezeBall();
        this.updateStage3UI();
    }

    selectCoil(coilId) {
        this.stage3State.selectedCoilId = coilId;
        const targetCoil = this.currentCase.stage3.targetCoil;

        // Check if matching target (spine_array and body_array both valid for spine/torso)
        const isMatch = (coilId === targetCoil) || 
                        (targetCoil === 'spine_array' && coilId === 'body_array') ||
                        (targetCoil === 'body_array' && coilId === 'spine_array');

        this.world.installCoil(coilId, {
            orientation: this.stage3State.positioningOrientation || 'head_first',
            posture: this.stage3State.positioningPosture || 'supine',
            caseKey: this.currentCaseKey
        });

        const catalog = window.MRICoilFactory ? window.MRICoilFactory.catalog : {};
        const coilInfo = catalog[coilId] || { title: coilId, shortName: coilId };
        const coilLabel = coilInfo.title || coilInfo.shortName || coilId;

        if (isMatch) {
            this.scores.correctCoilSelected = true;
            if (window.soundManager) window.soundManager.playSuccessChime();
            this.showBannerNotice(`✅ Coil Installed: ${coilLabel}`, 'success');
        } else {
            this.scores.correctCoilSelected = false;
            if (window.soundManager) window.soundManager.playClick();
            this.showBannerNotice(`✅ Coil Installed: ${coilLabel}`, 'info');
        }

        this.renderCoilActions(coilId);
        this.updateStage3UI();
    }

    renderCoilActions(coilId) {
        const panel = document.getElementById('coil-actions-panel');
        const container = document.getElementById('coil-action-buttons-container');
        if (!panel || !container) return;

        container.innerHTML = '';
        const catalog = window.MRICoilFactory ? window.MRICoilFactory.catalog : {};
        const coilInfo = catalog[coilId];

        if (!coilInfo || !coilInfo.actions || coilInfo.actions.length === 0) {
            panel.classList.add('hidden');
            return;
        }

        panel.classList.remove('hidden');

        coilInfo.actions.forEach(action => {
            const btn = document.createElement('button');
            btn.className = 'coil-action-btn';
            btn.innerHTML = `<span class="action-bolt">⚙️</span> <span class="action-text">${action.label}</span>`;

            btn.onclick = () => {
                if (!this.world.installedCoil) {
                    this.showBannerNotice('Please install this coil on the couch first!', 'warning');
                    return;
                }
                const actionFn = action.toggle || action.trigger;
                const active = actionFn ? actionFn(this.world.installedCoil) : false;
                if (window.soundManager) window.soundManager.playClick();

                if (active) {
                    btn.classList.add('active-action');
                } else {
                    btn.classList.remove('active-action');
                }

                // Update button text dynamically if getActiveLabel is defined
                const textSpan = btn.querySelector('.action-text');
                if (textSpan && typeof action.getActiveLabel === 'function') {
                    textSpan.textContent = action.getActiveLabel(this.world.installedCoil);
                }

                // Friendly notice
                const coilLabel = coilInfo.shortName || coilInfo.title || coilId;
                const stateText = active ? 'ACTIVATED / OPEN' : 'NORMAL / CLOSED';
                this.showBannerNotice(`⚙️ ${coilLabel}: ${action.label} [${stateText}]`, 'info');
            };

            container.appendChild(btn);
        });
    }

    toggleLaser() {
        this.stage3State.laserOn = !this.stage3State.laserOn;
        this.world.setLaserActive(this.stage3State.laserOn);
        this.updateStage3UI();
    }

    adjustCouch(delta) {
        if (!this.stage3State.patientLyingDown) {
            this.showBannerNotice('Please ask the patient to lie down on the couch first!', 'warning');
            return;
        }

        this.stage3State.couchZ += delta;
        // Clamp couch travel range
        this.stage3State.couchZ = Math.max(-1.5, Math.min(1.5, this.stage3State.couchZ));

        // Move 3D table & patient together
        const basePatientZ = (this.stage3State.positioningOrientation === 'feet_first' ? 7.87 : 8.93);
        if (this.world.couchTableGroup) {
            this.world.couchTableGroup.position.z = -2.6 + this.stage3State.couchZ;
            this.patient.group.position.z = basePatientZ + this.stage3State.couchZ;
        }

        if (window.soundManager) window.soundManager.playClick();

        // Calculate centering accuracy against target anatomical landmark
        const targetZ = this.currentCase.stage3.targetCenteringZ;
        const currentZ = this.stage3State.couchZ;
        const diff = Math.abs(currentZ - targetZ);
        const tolerance = this.currentCase.stage3.toleranceZ;

        this.stage3State.laserAligned = diff <= tolerance;

        // Centering score percentage
        const accuracy = Math.max(0, Math.min(100, Math.round((1 - (diff / (tolerance * 3))) * 100)));
        this.scores.laserCenteringScore = accuracy;

        if (this.world && this.world.setLaserAligned) {
            this.world.setLaserAligned(this.stage3State.laserAligned);
        }

        this.updateStage3UI();
    }

    confirmCenteringAndScan() {
        if (!this.stage3State.patientLyingDown) {
            this.showBannerNotice('Patient must be lying on couch before entering bore!', 'warning');
            return;
        }
        if (!this.stage3State.hearingProtectionEquipped) {
            this.showBannerNotice('SAFETY ALERT: Hearing protection (earplugs/headphones) is mandatory before scanning!', 'danger');
            if (window.soundManager) window.soundManager.playWarningBeep();
            return;
        }
        if (!this.stage3State.selectedCoilId) {
            this.showBannerNotice('Please select and install an MRI receiver coil first!', 'warning');
            return;
        }

        // Animate couch gliding into the bore isocenter
        this.showBannerNotice('Advancing patient to magnet isocenter...', 'info');
        if (window.soundManager) window.soundManager.startCouchMotor();

        let progress = 0;
        const startZ = this.stage3State.couchZ;
        const targetBoreZ = 2.4; // deep inside bore tunnel

        const advanceInterval = setInterval(() => {
            progress += 0.05;
            const currentZ = THREE.MathUtils.lerp(startZ, targetBoreZ, progress);
            const basePatientZ = (this.stage3State.positioningOrientation === 'feet_first' ? 7.87 : 8.93);
            this.world.couchTableGroup.position.z = -2.6 + currentZ;
            this.patient.group.position.z = basePatientZ + currentZ;

            if (progress >= 1.0) {
                clearInterval(advanceInterval);
                if (window.soundManager) {
                    window.soundManager.stopCouchMotor();
                    window.soundManager.playMRIScanSequence(4);
                }
                this.stage3State.examCompleted = true;

                setTimeout(() => {
                    this.showEvaluationDebrief();
                }, 4200);
            }
        }, 50);
    }

    showBannerNotice(msg, type = 'info') {
        const banner = document.getElementById('status-banner');
        if (!banner) return;
        banner.textContent = msg;
        banner.className = `status-banner banner-${type}`;
        banner.classList.remove('hidden');

        if (this.bannerTimeout) clearTimeout(this.bannerTimeout);
        this.bannerTimeout = setTimeout(() => {
            banner.classList.add('hidden');
        }, 4500);
    }

    checkStageAdvancementReadiness() {
        const nextBtn = document.getElementById('btn-next-stage');
        if (!nextBtn) return;

        let allCriticalsCleared = false;
        let clearedCount = 0;

        if (this.currentStageNum === 1) {
            const criticals = this.currentCase.stage1.checklist.filter(c => c.critical);
            clearedCount = this.currentCase.stage1.checklist.filter(c => c.cleared).length;
            allCriticalsCleared = criticals.every(c => c.cleared);
        } else if (this.currentStageNum === 2) {
            const criticals = this.currentCase.stage2.checklist.filter(c => c.critical);
            clearedCount = this.currentCase.stage2.checklist.filter(c => c.cleared).length;
            allCriticalsCleared = criticals.every(c => c.cleared);
        } else {
            allCriticalsCleared = true;
            clearedCount = 1;
        }

        if (this.currentStageNum === 3) {
            nextBtn.innerHTML = '<span>View Competency Report</span> <span>📊</span>';
            nextBtn.classList.remove('btn-disabled');
            nextBtn.classList.add('pulse-glow');
            return;
        }

        // Stage 1 & 2 Button State Logic
        if (allCriticalsCleared) {
            // Full clearance achieved: glowing green/cyan button
            nextBtn.classList.remove('btn-disabled');
            nextBtn.classList.add('pulse-glow');
            const targetName = this.currentStageNum === 1 ? 'Stage 2 (MRI Zone II Screening)' : 'Stage 3 (MRI Magnet Room)';
            nextBtn.innerHTML = `<span>Advance to ${targetName}</span> <span>➔</span>`;
        } else if (clearedCount > 0) {
            // Student has engaged and elicited findings, but some contraindications might be unasked
            // Allow them clinical discretion to conclude screening (will be evaluated on completeness)
            nextBtn.classList.remove('btn-disabled');
            nextBtn.classList.remove('pulse-glow');
            const targetName = this.currentStageNum === 1 ? 'MRI Zone II Screening' : 'MRI Magnet Room';
            nextBtn.innerHTML = `<span>Conclude & Proceed to ${targetName}</span> <span>➔</span>`;
        } else {
            // Zero findings recorded: button indicates student needs to interview/prepare first
            nextBtn.classList.add('btn-disabled');
            nextBtn.classList.remove('pulse-glow');
            const actionText = this.currentStageNum === 1 ? 'Interview Patient to Advance' : 'Prepare Patient to Advance';
            nextBtn.innerHTML = `<span>${actionText}</span> <span>➔</span>`;
        }
    }

    advanceToNextStage() {
        if (this.currentStageNum === 1) {
            const criticals = this.currentCase.stage1.checklist.filter(c => c.critical);
            const clearedCount = this.currentCase.stage1.checklist.filter(c => c.cleared).length;
            const criticalsCleared = criticals.every(c => c.cleared);

            if (clearedCount === 0) {
                this.showBannerNotice('⚠️ Please interview the patient before proceeding to Zone II.', 'warning');
                return;
            }

            if (!criticalsCleared) {
                const proceed = confirm(
                    '⚠️ CLINICAL SAFETY SCREENING WARNING:\n\n' +
                    'You have not cleared all mandatory MRI safety contraindications (e.g. cardiac implants, aneurysm clips, or metallic foreign bodies).\n\n' +
                    'In real radiography practice, advancing an unscreened patient risks severe adverse events and will heavily penalize your final competency score.\n\n' +
                    'Are you sure you wish to conclude the interview and proceed to Zone II?'
                );
                if (!proceed) return;
            }

            this.showBannerNotice('Stage 1 Complete: Patient escorted to Zone II Preparation Lounge.', 'success');
            this.setStage(2);

        } else if (this.currentStageNum === 2) {
            const criticals = this.currentCase.stage2.checklist.filter(c => c.critical);
            const clearedCount = this.currentCase.stage2.checklist.filter(c => c.cleared).length;
            const criticalsCleared = criticals.every(c => c.cleared);

            if (clearedCount === 0) {
                this.showBannerNotice('⚠️ Please screen and prepare the patient for Zone III entry.', 'warning');
                return;
            }

            if (!criticalsCleared) {
                const proceed = confirm(
                    '⚠️ FERROMAGNETIC PREPARATION WARNING:\n\n' +
                    'You have not verified all Zone II ferromagnetic screening checks (e.g. electronics, metal accessories, or hospital gown change).\n\n' +
                    'Bringing metallic items into Zone III/IV creates serious missile projectile hazards.\n\n' +
                    'Are you sure you wish to proceed to the MRI Scanner Suite?'
                );
                if (!proceed) return;
            }

            this.showBannerNotice('Stage 2 Complete: Patient cleared for Zone IV Magnet Room entry.', 'success');
            this.setStage(3);

        } else if (this.currentStageNum === 3) {
            this.showEvaluationDebrief();
        }
    }

    updateHUD() {
        const caseTitleEl = document.getElementById('hud-case-title');
        const caseSubtitleEl = document.getElementById('hud-case-subtitle');
        const stageBadgeEl = document.getElementById('hud-stage-badge');
        const stageDescEl = document.getElementById('hud-stage-desc');

        if (caseTitleEl) caseTitleEl.textContent = this.currentCase.title;
        if (caseSubtitleEl) caseSubtitleEl.textContent = this.currentCase.subtitle;

        if (stageBadgeEl) {
            stageBadgeEl.textContent = `Stage ${this.currentStageNum} of 3`;
        }

        if (stageDescEl) {
            if (this.currentStageNum === 1) {
                stageDescEl.textContent = this.currentCase.stage1.title;
            } else if (this.currentStageNum === 2) {
                stageDescEl.textContent = this.currentCase.stage2.title;
            } else {
                stageDescEl.textContent = this.currentCase.stage3.title;
            }
        }

        // Stage progress step indicators
        for (let i = 1; i <= 3; i++) {
            const stepEl = document.getElementById(`stage-step-${i}`);
            if (stepEl) {
                stepEl.classList.remove('active', 'completed');
                if (i < this.currentStageNum) stepEl.classList.add('completed');
                else if (i === this.currentStageNum) stepEl.classList.add('active');
            }
        }

        this.checkStageAdvancementReadiness();
    }

    updateChecklistUI() {
        const container = document.getElementById('checklist-items-container');
        if (!container) return;
        container.innerHTML = '';

        const countBadge = document.getElementById('findings-count-badge');

        if (this.currentStageNum === 1 || this.currentStageNum === 2) {
            const list = (this.currentStageNum === 1)
                ? this.currentCase.stage1.checklist
                : this.currentCase.stage2.checklist;

            // PEDAGOGICAL DESIGN: Do NOT show pending checklist cards!
            // Only reveal items the student has actively asked about and uncovered.
            const clearedItems = list.filter(item => item.cleared === true);

            if (countBadge) {
                countBadge.textContent = `${clearedItems.length} Logged`;
                countBadge.className = `findings-count-badge ${clearedItems.length > 0 ? 'badge-active' : ''}`;
            }

            if (clearedItems.length === 0) {
                // Empty-state guidance prompt instructing student to actively interview the patient
                const emptyDiv = document.createElement('div');
                emptyDiv.className = 'clinical-empty-state';
                const stageDesc = (this.currentStageNum === 1)
                    ? 'Interview the patient using voice or typing to elicit medical history, prior surgeries, implants, or contraindications.'
                    : 'Screen and instruct the patient regarding personal electronics, metal accessories, and gown preparation for Zone III entry.';

                emptyDiv.innerHTML = `
                    <div class="empty-icon">${this.currentStageNum === 1 ? '📋' : '🚪'}</div>
                    <div class="empty-title">${this.currentStageNum === 1 ? 'No Safety Notes Recorded Yet' : 'Zone II Preparation In Progress'}</div>
                    <div class="empty-desc">${stageDesc} Disclosed notes will appear here dynamically as you interview.</div>
                `;
                container.appendChild(emptyDiv);
            } else {
                clearedItems.forEach(item => {
                    const card = document.createElement('div');
                    const isConditional = (item.id === 'implants_surgery' || (item.patientResponse && item.patientResponse.includes('screw')));
                    card.className = `clinical-finding-card ${isConditional ? 'finding-warning' : 'finding-cleared'} animate-slide-in`;

                    let statusLabel = 'Cleared (Negative)';
                    let icon = '✅';
                    let metaText = 'Stage 1 Safety Clearance';

                    if (this.currentStageNum === 1) {
                        metaText = 'Stage 1 Safety Clearance';
                        if (isConditional) {
                            statusLabel = 'MR Conditional Verified';
                            icon = '⚠️';
                        }
                    } else if (this.currentStageNum === 2) {
                        metaText = 'Zone II Preparation Clearance';
                        if (item.id === 'hospital_gown') {
                            statusLabel = 'Gown Changed';
                            icon = '🥼';
                        } else if (item.id === 'phone_electronics' || item.id === 'watch_smartwatch') {
                            statusLabel = 'Removed & Secured';
                            icon = '📱';
                        } else if (item.id === 'belt_buckle' || item.id === 'pocket_metal') {
                            statusLabel = 'Removed';
                            icon = '🔒';
                        } else if (item.id === 'underwire_bra' || item.id === 'jewelry_piercings' || item.id === 'hairpins_clips') {
                            statusLabel = 'Removed';
                            icon = '💍';
                        }
                    }

                    // DO NOT put patient's dialogue answers in the safety list card!
                    // Spoken dialogue is exclusively spoken by the patient in 3D speech bubble & subtitle box.
                    card.innerHTML = `
                        <div class="finding-icon">${icon}</div>
                        <div class="finding-content">
                            <div class="finding-header-row">
                                <span class="finding-title">${item.label}</span>
                                <span class="finding-status-tag ${isConditional ? 'tag-warning' : 'tag-cleared'}">${statusLabel}</span>
                            </div>
                            <div class="finding-meta">${metaText} • Verified</div>
                        </div>
                    `;
                    container.appendChild(card);
                });
            }
        } else {
            // Stage 3: Zone IV MRI Magnet Room Setup Status
            let setupDoneCount = 0;
            if (this.stage3State.patientLyingDown) setupDoneCount++;
            if (this.stage3State.hearingProtectionEquipped) setupDoneCount++;
            if (this.stage3State.squeezeBallEquipped) setupDoneCount++;
            if (this.stage3State.selectedCoilId) setupDoneCount++;
            if (this.stage3State.laserAligned) setupDoneCount++;

            if (countBadge) {
                countBadge.textContent = `${setupDoneCount}/5 Ready`;
                countBadge.className = `findings-count-badge ${setupDoneCount === 5 ? 'badge-active' : ''}`;
            }

            const stage3StatusDiv = document.createElement('div');
            stage3StatusDiv.className = 'stage3-summary-container';
            stage3StatusDiv.innerHTML = `
                <div class="setup-status-row ${this.stage3State.patientLyingDown ? 'status-ok' : 'status-pending'}">
                    <span class="status-icon">${this.stage3State.patientLyingDown ? '✅' : '⭕'}</span>
                    <span class="status-name">Patient Couch Positioning</span>
                    <span class="status-val">${this.stage3State.patientLyingDown ? 'Supine on Table' : 'Awaiting Couch'}</span>
                </div>
                <div class="setup-status-row ${this.stage3State.hearingProtectionEquipped ? 'status-ok' : 'status-pending'}">
                    <span class="status-icon">${this.stage3State.hearingProtectionEquipped ? '✅' : '⭕'}</span>
                    <span class="status-name">Acoustic Hearing Protection</span>
                    <span class="status-val">${this.stage3State.hearingProtectionEquipped ? 'Earplugs & Headset Fitted' : 'Not Fitted'}</span>
                </div>
                <div class="setup-status-row ${this.stage3State.squeezeBallEquipped ? 'status-ok' : 'status-pending'}">
                    <span class="status-icon">${this.stage3State.squeezeBallEquipped ? '✅' : '⭕'}</span>
                    <span class="status-name">Emergency Squeeze Bulb</span>
                    <span class="status-val">${this.stage3State.squeezeBallEquipped ? 'Handed to Patient' : 'Not Handed'}</span>
                </div>
                <div class="setup-status-row ${this.stage3State.selectedCoilId ? 'status-ok' : 'status-pending'}">
                    <span class="status-icon">${this.stage3State.selectedCoilId ? '✅' : '⭕'}</span>
                    <span class="status-name">RF Receiver Coil</span>
                    <span class="status-val">${this.stage3State.selectedCoilId ? this.stage3State.selectedCoilId.toUpperCase() : 'None Selected'}</span>
                </div>
                <div class="setup-status-row ${this.stage3State.laserAligned ? 'status-ok' : 'status-pending'}">
                    <span class="status-icon">${this.stage3State.laserAligned ? '✅' : '⭕'}</span>
                    <span class="status-name">Anatomical Laser Alignment</span>
                    <span class="status-val">${this.stage3State.laserAligned ? 'Isocenter Aligned' : 'Pending Alignment'}</span>
                </div>
            `;
            container.appendChild(stage3StatusDiv);
        }
    }

    updateQuickPromptChips() {
        const container = document.getElementById('quick-prompt-chips');
        if (!container) return;
        // Keep container completely empty to avoid spoon-feeding questions
        container.innerHTML = '';
    }

    // =========================================================================
    // STAGE 3 PROTOCOL POP-QUIZ METHODS & GRAPHICS
    // =========================================================================

    // =========================================================
    // STAGE 1: ADULT MRI PATIENT SAFETY SCREENING CHECKLIST FORM
    // (English Translation of UKM / PPUKM Radiology Screening Form)
    // =========================================================
    openScreeningForm() {
        if (this.currentStageNum !== 1) return;
        const modal = document.getElementById('modal-screening-form');
        if (!modal) return;
        this.renderScreeningForm();
        modal.classList.remove('hidden');
        if (window.soundManager) window.soundManager.playClick();
    }

    closeScreeningForm() {
        const modal = document.getElementById('modal-screening-form');
        if (modal) modal.classList.add('hidden');
    }

    getScreeningFormCount() {
        const list = (this.currentCase && this.currentCase.stage1 && this.currentCase.stage1.checklist) ? this.currentCase.stage1.checklist : [];
        let answered = 0;
        if (this.stage1Form.weightVerified || (this.stage1Form.weightText && this.stage1Form.weightText.trim().length > 0)) answered++;
        if (this.stage1Form.heightVerified || (this.stage1Form.heightText && this.stage1Form.heightText.trim().length > 0)) answered++;
        list.forEach(item => {
            if (item.id === 'renal') {
                if (this.stage1Form.renalNA || this.stage1Form.egfrVerified || (this.stage1Form.egfrText && this.stage1Form.egfrText.trim().length > 0)) {
                    answered++;
                }
            } else if (item.id === 'haemodialysis') {
                if (this.stage1Form.renalNA || this.stage1Form.answers[item.id] === 'yes' || this.stage1Form.answers[item.id] === 'no') {
                    answered++;
                }
            } else if (this.stage1Form.answers[item.id] === 'yes' || this.stage1Form.answers[item.id] === 'no') {
                answered++;
            }
        });
        return { answered, total: (list.length || 14) + 2 };
    }

    updateScreeningFormBadge() {
        const { answered, total } = this.getScreeningFormCount();
        const badge = document.getElementById('screening-form-badge');
        const modalProg = document.getElementById('sf-modal-progress');

        if (badge) {
            badge.textContent = (answered === total && this.stage1Form.saved) ? `✅ ${answered} / ${total}` : `${answered} / ${total}`;
            if (answered === total) badge.classList.add('sf-complete');
            else badge.classList.remove('sf-complete');
        }
        if (modalProg) {
            modalProg.textContent = `${answered} / ${total} items`;
        }
    }

    renderScreeningForm() {
        const p = this.currentCase.patient;
        const demo = p.demographics || {};

        const setTxt = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        setTxt('sf-patient-name', demo.name || p.name || '--');
        setTxt('sf-patient-mrn', demo.mrn || 'MRN-000000');
        setTxt('sf-patient-age', `${demo.age || p.age || '--'} / ${demo.gender || p.gender || '--'}`);
        setTxt('sf-patient-ward', demo.ward || 'Outpatient Radiology Clinic');
        setTxt('sf-patient-exam', this.currentCase.title || '--');

        // Weight (kg) & Height (cm) fields
        const weightInput = document.getElementById('sf-weight-input');
        const weightCheck = document.getElementById('sf-weight-verified');
        const heightInput = document.getElementById('sf-height-input');
        const heightCheck = document.getElementById('sf-height-verified');

        if (weightInput) {
            weightInput.value = this.stage1Form.weightText || '';
            weightInput.oninput = (e) => {
                this.stage1Form.weightText = e.target.value;
                this.updateScreeningFormBadge();
            };
        }
        if (weightCheck) {
            weightCheck.checked = !!this.stage1Form.weightVerified;
            weightCheck.onchange = (e) => {
                this.stage1Form.weightVerified = e.target.checked;
                this.updateScreeningFormBadge();
                if (window.soundManager) window.soundManager.playClick();
            };
        }
        if (heightInput) {
            heightInput.value = this.stage1Form.heightText || '';
            heightInput.oninput = (e) => {
                this.stage1Form.heightText = e.target.value;
                this.updateScreeningFormBadge();
            };
        }
        if (heightCheck) {
            heightCheck.checked = !!this.stage1Form.heightVerified;
            heightCheck.onchange = (e) => {
                this.stage1Form.heightVerified = e.target.checked;
                this.updateScreeningFormBadge();
                if (window.soundManager) window.soundManager.playClick();
            };
        }

        const tbody = document.getElementById('sf-items-tbody');
        if (tbody) {
            tbody.innerHTML = '';
            const items1to12 = this.currentCase.stage1.checklist.filter(item => item.formNum >= 1 && item.formNum <= 12);

            items1to12.forEach(item => {
                const tr = document.createElement('tr');
                const savedVal = this.stage1Form.answers[item.id] || '';
                const cleanLabel = item.label.replace(/^\d+\.\s*/, '').replace(/^CRITICAL:\s*/i, '');
                const discussedTag = item.cleared ? '<span class="sf-discussed-tag">Discussed</span>' : '';

                tr.innerHTML = `
                    <td class="sf-num-cell">${item.formNum}.</td>
                    <td>${cleanLabel}${discussedTag}</td>
                    <td class="sf-radio-cell">
                        <label class="sf-radio-pill sf-radio-yes">
                            <input type="radio" name="sf-q-${item.id}" value="yes" ${savedVal === 'yes' ? 'checked' : ''}>
                            <span>Yes</span>
                        </label>
                    </td>
                    <td class="sf-radio-cell">
                        <label class="sf-radio-pill sf-radio-no">
                            <input type="radio" name="sf-q-${item.id}" value="no" ${savedVal === 'no' ? 'checked' : ''}>
                            <span>No</span>
                        </label>
                    </td>
                `;

                tr.querySelectorAll(`input[name="sf-q-${item.id}"]`).forEach(radio => {
                    radio.addEventListener('change', (e) => {
                        this.stage1Form.answers[item.id] = e.target.value;
                        this.updateScreeningFormBadge();
                        if (window.soundManager) window.soundManager.playClick();
                    });
                });

                tbody.appendChild(tr);
            });
        }

        // Item 13-14: Not Applicable toggle for Non-Contrast Cases vs Doctor's Blood Test Button for Contrast Cases
        const naBtn = document.getElementById('btn-sf-renal-na');
        const renalWrap = document.getElementById('sf-renal-fields-wrap');
        const syncRenalNAUI = () => {
            const isNA = !!this.stage1Form.renalNA;
            if (naBtn) {
                naBtn.textContent = isNA ? '✅ Not Applicable (Non-Contrast)' : '⊘ Not Applicable';
                if (isNA) naBtn.classList.add('na-active');
                else naBtn.classList.remove('na-active');
            }
            if (renalWrap) {
                if (isNA) renalWrap.classList.add('sf-fields-disabled');
                else renalWrap.classList.remove('sf-fields-disabled');
            }
            const egfrEl = document.getElementById('sf-egfr-input');
            const egfrChk = document.getElementById('sf-egfr-verified');
            if (egfrEl) {
                egfrEl.disabled = isNA;
                if (isNA) egfrEl.value = 'Not Applicable (Non-contrast)';
                else egfrEl.value = this.stage1Form.egfrText || '';
            }
            if (egfrChk) {
                egfrChk.disabled = isNA;
                egfrChk.checked = isNA ? false : !!this.stage1Form.egfrVerified;
            }
            document.querySelectorAll('input[name="sf-q-haemodialysis"]').forEach(r => {
                r.disabled = isNA;
                if (isNA) r.checked = false;
                else r.checked = (r.value === (this.stage1Form.answers['haemodialysis'] || ''));
            });
        };

        if (naBtn) {
            if (!this.currentCase.isContrast) {
                naBtn.classList.remove('hidden');
                naBtn.onclick = () => {
                    this.stage1Form.renalNA = !this.stage1Form.renalNA;
                    syncRenalNAUI();
                    this.updateScreeningFormBadge();
                    if (window.soundManager) window.soundManager.playClick();
                };
            } else {
                this.stage1Form.renalNA = false;
                naBtn.classList.add('hidden');
            }
        }

        const btBtn = document.getElementById('btn-sf-view-blood-test');
        if (btBtn) {
            if (this.currentCase.isContrast && this.currentCase.bloodTest) {
                btBtn.classList.remove('hidden');
            } else {
                btBtn.classList.add('hidden');
            }
        }
        const egfrInput = document.getElementById('sf-egfr-input');
        const egfrCheck = document.getElementById('sf-egfr-verified');
        if (egfrInput) {
            egfrInput.value = this.stage1Form.egfrText || '';
            egfrInput.oninput = (e) => {
                this.stage1Form.egfrText = e.target.value;
                this.updateScreeningFormBadge();
            };
        }
        if (egfrCheck) {
            egfrCheck.checked = !!this.stage1Form.egfrVerified;
            egfrCheck.onchange = (e) => {
                this.stage1Form.egfrVerified = e.target.checked;
                this.updateScreeningFormBadge();
                if (window.soundManager) window.soundManager.playClick();
            };
        }

        // Item 14: End-stage renal failure on haemodialysis
        const hdSaved = this.stage1Form.answers['haemodialysis'] || '';
        document.querySelectorAll('input[name="sf-q-haemodialysis"]').forEach(radio => {
            radio.checked = (radio.value === hdSaved);
            radio.onchange = (e) => {
                this.stage1Form.answers['haemodialysis'] = e.target.value;
                this.updateScreeningFormBadge();
                if (window.soundManager) window.soundManager.playClick();
            };
        });

        syncRenalNAUI();

        // Patient Preparation acknowledgment
        const prepCheck = document.getElementById('sf-prep-briefed');
        if (prepCheck) {
            prepCheck.checked = !!this.stage1Form.prepBriefed;
            prepCheck.onchange = (e) => {
                this.stage1Form.prepBriefed = e.target.checked;
                if (window.soundManager) window.soundManager.playClick();
            };
        }

        this.updateScreeningFormBadge();
    }

    saveScreeningForm() {
        const list = this.currentCase.stage1.checklist || [];
        const { answered, total } = this.getScreeningFormCount();

        let correctCount = 0;
        if (this.stage1Form.weightVerified || (this.stage1Form.weightText && this.stage1Form.weightText.trim().length > 0)) correctCount++;
        if (this.stage1Form.heightVerified || (this.stage1Form.heightText && this.stage1Form.heightText.trim().length > 0)) correctCount++;
        list.forEach(item => {
            if (item.id === 'renal') {
                if ((!this.currentCase.isContrast && this.stage1Form.renalNA) || this.stage1Form.egfrVerified || (this.stage1Form.egfrText && this.stage1Form.egfrText.trim().length > 0)) {
                    correctCount++;
                }
            } else if (item.id === 'haemodialysis') {
                if ((!this.currentCase.isContrast && this.stage1Form.renalNA) || this.stage1Form.answers[item.id] === item.expectedAnswer) {
                    correctCount++;
                }
            } else if (this.stage1Form.answers[item.id] === item.expectedAnswer) {
                correctCount++;
            }
        });

        this.stage1Form.saved = true;
        this.scores.stage1FormCompletedCount = answered;
        this.scores.stage1FormAccuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

        this.updateScreeningFormBadge();
        this.closeScreeningForm();
        if (window.soundManager) window.soundManager.playSuccessChime();

        if (answered < total) {
            this.showBannerNotice(`📋 Screening Form saved (${answered} / ${total} items completed). You may reopen it anytime in Stage 1.`, 'info');
        } else {
            this.showBannerNotice(`✅ Adult MRI Safety Screening Checklist completed (${answered} / ${total} items saved).`, 'success');
        }
    }

    // =========================================================
    // CONTRAST CASES: DOCTOR'S LABORATORY BLOOD TEST (eGFR) POP-UP
    // =========================================================
    openBloodTestModal() {
        if (!this.currentCase || !this.currentCase.isContrast || !this.currentCase.bloodTest) return;
        const modal = document.getElementById('modal-blood-test');
        if (!modal) return;

        const bt = this.currentCase.bloodTest;
        const p = this.currentCase.patient;
        const demo = p.demographics || {};

        const setTxt = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        setTxt('bt-ordered-by', `Requested by: ${bt.orderedBy}`);
        setTxt('bt-patient-name', demo.name || p.name);
        setTxt('bt-patient-mrn', demo.mrn || '--');
        setTxt('bt-patient-age', `${p.age} yrs / ${p.gender}`);
        setTxt('bt-lab-ref', bt.labRef);
        setTxt('bt-collected', bt.collectedDate);
        setTxt('bt-exam-title', this.currentCase.title);
        setTxt('bt-creatinine', bt.serumCreatinine);
        setTxt('bt-creatinine-ref', bt.creatinineRef);
        setTxt('bt-urea', bt.urea);
        setTxt('bt-urea-ref', bt.ureaRef);
        setTxt('bt-egfr', bt.egfr);
        setTxt('bt-egfr-formula', bt.egfrFormula);
        setTxt('bt-status-label', `✅ ${bt.status}`);
        setTxt('bt-clinical-note', bt.clinicalNote);

        modal.classList.remove('hidden');
        if (window.soundManager) window.soundManager.playSuccessChime();
    }

    closeBloodTestModal() {
        const modal = document.getElementById('modal-blood-test');
        if (modal) modal.classList.add('hidden');
    }

    acknowledgeBloodTest() {
        if (this.currentCase && this.currentCase.bloodTest) {
            const bt = this.currentCase.bloodTest;
            this.stage1Form.egfrText = `${bt.egfr} (Cr: ${bt.serumCreatinine})`;
            this.stage1Form.egfrVerified = true;

            // Mark renal item cleared in Stage 1 checklist & sync open screening form inputs
            const renalItem = this.currentCase.stage1.checklist.find(c => c.id === 'renal');
            if (renalItem) renalItem.cleared = true;

            const egfrInput = document.getElementById('sf-egfr-input');
            const egfrCheck = document.getElementById('sf-egfr-verified');
            if (egfrInput) egfrInput.value = this.stage1Form.egfrText;
            if (egfrCheck) egfrCheck.checked = true;

            this.updateScreeningFormBadge();
            this.checkStageAdvancementReadiness();
            this.showBannerNotice(`🧪 Doctor's Renal Profile verified & recorded: eGFR ${bt.egfr}`, 'success');
        }
        this.closeBloodTestModal();
        if (window.soundManager) window.soundManager.playClick();
    }

    getPositioningSVG(type) {
        // Base dimensions: 320 x 180
        const isHeadFirst = type === 'supine_head_first' || type === 'prone_head_first';
        const isSupine = type === 'supine_head_first' || type === 'supine_feet_first';

        // Direction Arrow & Text
        const arrowText = isHeadFirst ? 'HEAD-FIRST ENTRY ➔' : 'FEET-FIRST ENTRY ➔';
        const arrowColor = isSupine ? '#00adb5' : '#f59e0b';
        
        // Posture badge text
        const postureBadge = isSupine ? 'SUPINE (Face Up)' : 'PRONE (Face Down)';
        const postureColor = isSupine ? '#38bdf8' : '#fbbf24';
        const postureBg = isSupine ? 'rgba(2, 132, 199, 0.25)' : 'rgba(245, 158, 11, 0.25)';
        const postureStroke = isSupine ? '#0284c7' : '#f59e0b';

        const entryBadge = isHeadFirst ? 'Head Toward Bore' : 'Feet Toward Bore';

        let bodyElements = '';

        if (type === 'supine_head_first') {
            bodyElements = `
                <!-- Patient Supine Head-First: Head right (near bore), Face UP, Feet left -->
                <!-- Head & Face UP -->
                <circle cx="218" cy="94" r="10" fill="#fbcfe8" stroke="#f472b6" stroke-width="1.5"/>
                <path d="M 220 86 Q 223 88 221 91" stroke="#f472b6" stroke-width="1.5" fill="none"/>
                <circle cx="215" cy="90" r="1.5" fill="#1e293b"/>
                <path d="M 218 97 Q 221 97 220 99" stroke="#db2777" stroke-width="1.5" fill="none"/>
                <!-- Neck & Hospital Gown Torso -->
                <rect x="145" y="93" width="64" height="17" rx="5" fill="#0284c7" stroke="#38bdf8" stroke-width="1.5"/>
                <path d="M 175 93 Q 185 88 195 93" fill="none" stroke="#38bdf8" stroke-width="1.5"/>
                <!-- Arms along torso -->
                <rect x="150" y="100" width="54" height="7" rx="3" fill="#0369a1"/>
                <!-- Legs straight on cushion -->
                <rect x="75" y="97" width="70" height="13" rx="4" fill="#0284c7" stroke="#38bdf8" stroke-width="1.5"/>
                <!-- Feet pointing UP -->
                <path d="M 75 97 L 65 97 L 65 86 L 71 86 L 75 97 Z" fill="#fbcfe8" stroke="#f472b6" stroke-width="1.5"/>
                <!-- Headrest cushion -->
                <rect x="210" y="105" width="22" height="5" rx="1.5" fill="#475569"/>
            `;
        } else if (type === 'supine_feet_first') {
            bodyElements = `
                <!-- Patient Supine Feet-First: Feet right (near bore), Head left, Face UP -->
                <!-- Head left & Face UP -->
                <circle cx="68" cy="94" r="10" fill="#fbcfe8" stroke="#f472b6" stroke-width="1.5"/>
                <path d="M 66 86 Q 63 88 65 91" stroke="#f472b6" stroke-width="1.5" fill="none"/>
                <circle cx="71" cy="90" r="1.5" fill="#1e293b"/>
                <path d="M 68 97 Q 65 97 66 99" stroke="#db2777" stroke-width="1.5" fill="none"/>
                <!-- Neck & Hospital Gown Torso -->
                <rect x="78" y="93" width="64" height="17" rx="5" fill="#0284c7" stroke="#38bdf8" stroke-width="1.5"/>
                <path d="M 90 93 Q 100 88 110 93" fill="none" stroke="#38bdf8" stroke-width="1.5"/>
                <!-- Arms along torso -->
                <rect x="82" y="100" width="54" height="7" rx="3" fill="#0369a1"/>
                <!-- Legs straight on cushion -->
                <rect x="142" y="97" width="70" height="13" rx="4" fill="#0284c7" stroke="#38bdf8" stroke-width="1.5"/>
                <!-- Feet pointing UP (near bore) -->
                <path d="M 212 97 L 222 97 L 222 86 L 216 86 L 212 97 Z" fill="#fbcfe8" stroke="#f472b6" stroke-width="1.5"/>
                <!-- Headrest cushion on left -->
                <rect x="54" y="105" width="22" height="5" rx="1.5" fill="#475569"/>
            `;
        } else if (type === 'prone_head_first') {
            bodyElements = `
                <!-- Patient Prone Head-First: Head right (near bore), Face DOWN into bed -->
                <!-- Head & Face DOWN -->
                <circle cx="218" cy="97" r="10" fill="#fbcfe8" stroke="#f472b6" stroke-width="1.5"/>
                <path d="M 212 89 Q 220 86 226 91" fill="#475569" stroke="#334155" stroke-width="1.5"/>
                <!-- Torso (Stomach on bed, Spine visible UP) -->
                <rect x="145" y="94" width="64" height="16" rx="5" fill="#d97706" stroke="#fbbf24" stroke-width="1.5"/>
                <line x1="150" y1="99" x2="204" y2="99" stroke="#b45309" stroke-width="1.5" stroke-dasharray="3,2"/>
                <!-- Arms along torso -->
                <rect x="150" y="101" width="54" height="6" rx="3" fill="#b45309"/>
                <!-- Legs straight on cushion -->
                <rect x="75" y="97" width="70" height="13" rx="4" fill="#d97706" stroke="#fbbf24" stroke-width="1.5"/>
                <!-- Feet plantarflexed / flat DOWN -->
                <path d="M 75 99 L 60 102 L 60 108 L 75 106 Z" fill="#fbcfe8" stroke="#f472b6" stroke-width="1.5"/>
                <!-- Open face-cradle pad -->
                <rect x="210" y="106" width="22" height="4" rx="1" fill="#475569"/>
            `;
        } else { // prone_feet_first
            bodyElements = `
                <!-- Patient Prone Feet-First: Feet right (near bore), Head left, Face DOWN -->
                <!-- Head left & Face DOWN -->
                <circle cx="68" cy="97" r="10" fill="#fbcfe8" stroke="#f472b6" stroke-width="1.5"/>
                <path d="M 62 91 Q 68 86 76 89" fill="#475569" stroke="#334155" stroke-width="1.5"/>
                <!-- Torso (Stomach on bed, Spine visible) -->
                <rect x="78" y="94" width="64" height="16" rx="5" fill="#d97706" stroke="#fbbf24" stroke-width="1.5"/>
                <line x1="83" y1="99" x2="137" y2="99" stroke="#b45309" stroke-width="1.5" stroke-dasharray="3,2"/>
                <!-- Arms along torso -->
                <rect x="82" y="101" width="54" height="6" rx="3" fill="#b45309"/>
                <!-- Legs straight on cushion -->
                <rect x="142" y="97" width="70" height="13" rx="4" fill="#d97706" stroke="#fbbf24" stroke-width="1.5"/>
                <!-- Feet plantarflexed / flat DOWN near bore -->
                <path d="M 212 106 L 227 108 L 227 102 L 212 99 Z" fill="#fbcfe8" stroke="#f472b6" stroke-width="1.5"/>
                <!-- Open face-cradle pad on left -->
                <rect x="54" y="106" width="22" height="4" rx="1" fill="#475569"/>
            `;
        }

        return `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" width="100%" height="150">
                <defs>
                    <linearGradient id="boreGrad-${type}" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#0284c7" stop-opacity="0.9"/>
                        <stop offset="100%" stop-color="#0f172a" stop-opacity="0.95"/>
                    </linearGradient>
                    <linearGradient id="couchGrad-${type}" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="#38bdf8"/>
                        <stop offset="100%" stop-color="#0284c7"/>
                    </linearGradient>
                </defs>

                <!-- Slate Background -->
                <rect width="320" height="180" rx="10" fill="#0b1329" stroke="#1e293b" stroke-width="1.5"/>

                <!-- Subtle Grid Lines -->
                <line x1="0" y1="60" x2="320" y2="60" stroke="rgba(255,255,255,0.03)" stroke-width="1"/>
                <line x1="0" y1="120" x2="320" y2="120" stroke="rgba(255,255,255,0.03)" stroke-width="1"/>
                <line x1="160" y1="0" x2="160" y2="180" stroke="rgba(255,255,255,0.03)" stroke-width="1"/>

                <!-- MRI Gantry Bore Cylinder (Right side) -->
                <rect x="250" y="24" width="60" height="132" rx="10" fill="#1e293b" stroke="#334155" stroke-width="2"/>
                <ellipse cx="255" cy="90" rx="22" ry="48" fill="url(#boreGrad-${type})" stroke="#00adb5" stroke-width="3"/>
                <ellipse cx="255" cy="90" rx="17" ry="40" fill="#070c18" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4,2"/>
                <text x="282" y="44" fill="#38bdf8" font-size="8.5" font-weight="800" text-anchor="middle" letter-spacing="0.5">MRI BORE</text>
                <text x="282" y="146" fill="#64748b" font-size="8" font-weight="700" text-anchor="middle">3.0 TESLA</text>

                <!-- Scanner Couch / Table -->
                <rect x="75" y="124" width="150" height="16" rx="2" fill="#1e293b" stroke="#334155" stroke-width="1"/>
                <rect x="35" y="114" width="222" height="10" rx="3" fill="#334155" stroke="#475569" stroke-width="1"/>
                <rect x="40" y="108" width="212" height="6" rx="2" fill="url(#couchGrad-${type})"/>

                <!-- Patient Body Graphic -->
                ${bodyElements}

                <!-- Directional Flow Arrow into Bore -->
                <path d="M 115 48 L 228 48 M 220 42 L 230 48 L 220 54" stroke="${arrowColor}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                <text x="168" y="42" fill="${arrowColor}" font-size="9.5" font-weight="800" text-anchor="middle" letter-spacing="0.5">${arrowText}</text>

                <!-- Orientation Badges at Bottom -->
                <rect x="25" y="150" width="125" height="20" rx="4" fill="${postureBg}" stroke="${postureStroke}" stroke-width="1"/>
                <text x="87" y="163" fill="${postureColor}" font-size="9" font-weight="700" text-anchor="middle">${postureBadge}</text>

                <rect x="156" y="150" width="105" height="20" rx="4" fill="rgba(16,185,129,0.2)" stroke="#10b981" stroke-width="1"/>
                <text x="208" y="163" fill="#34d399" font-size="9" font-weight="700" text-anchor="middle">${entryBadge}</text>
            </svg>
        `;
    }

    openPositioningQuiz() {
        if (this.stage3State.positioningDone) {
            this.showBannerNotice('Patient positioning decision has already been confirmed and locked for this exam.', 'info');
            return;
        }
        const modal = document.getElementById('modal-positioning-quiz');
        if (!modal) return;
        this.renderPositioningQuiz();
        modal.classList.remove('hidden');
        if (window.soundManager) window.soundManager.playClick();
    }

    closePositioningQuiz() {
        const modal = document.getElementById('modal-positioning-quiz');
        if (modal) modal.classList.add('hidden');
    }

    renderPositioningQuiz() {
        const subEl = document.getElementById('positioning-quiz-case-sub');
        const regionEl = document.getElementById('positioning-quiz-target-region');
        const grid = document.getElementById('positioning-quiz-grid');
        const feedbackBox = document.getElementById('positioning-quiz-feedback');
        const confirmBtn = document.getElementById('btn-confirm-positioning');

        if (subEl) subEl.textContent = `Case Protocol: ${this.currentCase.title}`;
        if (regionEl) regionEl.textContent = `${this.currentCase.protocolQuiz ? this.currentCase.protocolQuiz.positioning.title : this.currentCase.stage3.landmarkName}`;

        if (confirmBtn) {
            confirmBtn.disabled = !this.stage3State.positioningChoice;
            if (confirmBtn.disabled) {
                confirmBtn.classList.add('btn-disabled');
                confirmBtn.classList.remove('pulse-glow');
            } else {
                confirmBtn.classList.remove('btn-disabled');
                confirmBtn.classList.add('pulse-glow');
            }
        }

        if (feedbackBox) {
            if (!this.stage3State.positioningChoice) {
                feedbackBox.className = 'quiz-feedback-box hidden';
            }
        }

        if (!grid) return;
        grid.innerHTML = '';

        const options = [
            {
                key: 'supine_head_first',
                num: 'Option 1',
                title: 'Patient lying supine with head first',
                short: 'Supine, Head-First',
                badges: [
                    { label: 'Supine (Face Up)', cls: 'pos-badge-supine' },
                    { label: 'Head-First Entry', cls: 'pos-badge-entry' }
                ]
            },
            {
                key: 'supine_feet_first',
                num: 'Option 2',
                title: 'Patient lying supine with feet first',
                short: 'Supine, Feet-First',
                badges: [
                    { label: 'Supine (Face Up)', cls: 'pos-badge-supine' },
                    { label: 'Feet-First Entry', cls: 'pos-badge-entry' }
                ]
            },
            {
                key: 'prone_head_first',
                num: 'Option 3',
                title: 'Patient lying prone with head first',
                short: 'Prone, Head-First',
                badges: [
                    { label: 'Prone (Face Down)', cls: 'pos-badge-prone' },
                    { label: 'Head-First Entry', cls: 'pos-badge-entry' }
                ]
            },
            {
                key: 'prone_feet_first',
                num: 'Option 4',
                title: 'Patient lying prone with feet first',
                short: 'Prone, Feet-First',
                badges: [
                    { label: 'Prone (Face Down)', cls: 'pos-badge-prone' },
                    { label: 'Feet-First Entry', cls: 'pos-badge-entry' }
                ]
            }
        ];

        options.forEach(opt => {
            const card = document.createElement('div');
            card.className = 'positioning-quiz-card';
            card.id = `pos-card-${opt.key}`;

            if (this.stage3State.positioningChoice === opt.key) {
                card.classList.add('card-selected');
            }

            const badgesHtml = opt.badges.map(b => `<span class="pos-badge ${b.cls}">${b.label}</span>`).join('');
            const svgHtml = this.getPositioningSVG(opt.key);

            card.innerHTML = `
                <div class="positioning-quiz-svg-wrap">
                    ${svgHtml}
                </div>
                <div class="positioning-card-meta">
                    <div class="positioning-card-title">
                        <span>${opt.title}</span>
                        <span class="positioning-option-num">${opt.num}</span>
                    </div>
                    <div class="positioning-badges-row">
                        ${badgesHtml}
                    </div>
                </div>
            `;

            card.onclick = () => this.selectPositioningOption(opt.key);
            grid.appendChild(card);
        });

        // If previously selected, re-display feedback
        if (this.stage3State.positioningChoice) {
            this.selectPositioningOption(this.stage3State.positioningChoice, true);
        }
    }

    selectPositioningOption(optionKey, isRehydration = false) {
        this.stage3State.positioningChoice = optionKey;

        // Single-choice selection: highlight only the clicked option
        const allKeys = ['supine_head_first', 'supine_feet_first', 'prone_head_first', 'prone_feet_first'];
        allKeys.forEach(k => {
            const el = document.getElementById(`pos-card-${k}`);
            if (el) {
                el.classList.remove('card-correct', 'card-incorrect');
                if (k === optionKey) {
                    el.classList.add('card-selected');
                } else {
                    el.classList.remove('card-selected');
                }
            }
        });

        const optNames = {
            'supine_head_first': 'Patient lying supine with head first',
            'supine_feet_first': 'Patient lying supine with feet first',
            'prone_head_first': 'Patient lying prone with head first',
            'prone_feet_first': 'Patient lying prone with feet first'
        };
        const chosenTitle = optNames[optionKey] || optionKey;

        // Neutral selection indicator — let student choose whatever they think is right without trial-and-error spoiling
        const feedbackBox = document.getElementById('positioning-quiz-feedback');
        const feedbackIcon = document.getElementById('positioning-feedback-icon');
        const feedbackTitle = document.getElementById('positioning-feedback-title');
        const feedbackText = document.getElementById('positioning-feedback-text');
        const confirmBtn = document.getElementById('btn-confirm-positioning');

        if (feedbackBox) {
            feedbackBox.classList.remove('hidden');
            feedbackBox.className = 'quiz-feedback-box feedback-selected';
            if (feedbackIcon) feedbackIcon.textContent = '📌';
            if (feedbackTitle) feedbackTitle.textContent = `Selected: ${chosenTitle}`;
            if (feedbackText) feedbackText.textContent = 'Clinical choice marked. Click "Apply Positioning to Patient" to confirm and proceed.';
        }

        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.classList.remove('btn-disabled');
            confirmBtn.classList.add('pulse-glow');
        }

        if (!isRehydration && window.soundManager) {
            window.soundManager.playClick();
        }
    }

    getPositioningMistakeRationale(optionKey) {
        const expected = (this.currentCase.stage3 && this.currentCase.stage3.protocolQuiz && this.currentCase.stage3.protocolQuiz.positioning)
            ? this.currentCase.stage3.protocolQuiz.positioning.correct
            : 'supine_head_first';
        const expectedTitle = (this.currentCase.stage3 && this.currentCase.stage3.protocolQuiz && this.currentCase.stage3.protocolQuiz.positioning)
            ? this.currentCase.stage3.protocolQuiz.positioning.title
            : 'Supine, Head-First';

        if (optionKey.startsWith('prone')) {
            return `Contraindicated for ${this.currentCase.title}: Prone (face-down) positioning compromises comfort, airway/monitoring, and dedicated RF coil docking. Standard protocol is ${expectedTitle}.`;
        }
        if (expected === 'supine_feet_first' && optionKey === 'supine_head_first') {
            return `Suboptimal for ${this.currentCase.title}: Head-first entry needlessly places the patient's head deep inside the bore tunnel, increasing claustrophobia for a lower-extremity scan. Standard protocol is ${expectedTitle}.`;
        }
        return `Suboptimal / Incorrect for ${this.currentCase.title}: This orientation prevents proper RF coil alignment and magnet isocenter coverage. Recommended protocol is ${expectedTitle}.`;
    }

    confirmPositioning() {
        if (!this.stage3State.positioningChoice) return;
        const choice = this.stage3State.positioningChoice;
        const targetCorrect = (this.currentCase.stage3 && this.currentCase.stage3.protocolQuiz && this.currentCase.stage3.protocolQuiz.positioning)
            ? this.currentCase.stage3.protocolQuiz.positioning.correct
            : 'supine_head_first';
        const isMatch = (choice === targetCorrect);

        // Lock in student choice (student can only choose one, whatever they think is right)
        this.stage3State.positioningDone = true;
        this.scores.positioningCompleted = true;
        this.scores.positioningCorrect = isMatch;
        this.scores.positioningScore = isMatch ? 100 : 0;

        const optShortNames = {
            'supine_head_first': 'Supine, Head-First',
            'supine_feet_first': 'Supine, Feet-First',
            'prone_head_first': 'Prone, Head-First',
            'prone_feet_first': 'Prone, Feet-First'
        };
        const shortName = optShortNames[choice] || choice;
        this.stage3State.positioningSelectedTitle = shortName;

        // Record safety violation if candidate made an incorrect clinical choice
        if (!isMatch && this.safetyOrchestrator) {
            this.safetyOrchestrator._recordSafetyViolation({
                type: 'suboptimal_positioning',
                severity: 'warning',
                details: `Candidate selected "${shortName}". Clinical issue: ${this.getPositioningMistakeRationale(choice)}`
            });
        }

        // Derive posture & orientation from choice and position 3D patient avatar
        const orientation = choice.includes('feet_first') ? 'feet_first' : 'head_first';
        const posture = choice.includes('prone') ? 'prone' : 'supine';

        this.closePositioningQuiz();
        this.patientLieDownOnCouch(orientation, posture);

        // Advance to step 2
        this.stage3State.currentStep = 2;

        if (!this.stage3State.hearingQuizDone) {
            this.showBannerNotice(`✅ Patient positioned: ${shortName}. Now select MRI-safe hearing protection.`, 'success');
            if (this.supervisor && this.supervisor.showGuidance) {
                this.supervisor.showGuidance(`Step 1 Decision Recorded: ${shortName}. Next, select the correct hearing protection (headphones & earplugs) for the patient.`, 'info');
            }
            this.updateStage3UI();
            // Automatically pop up the Hearing Protection quiz right after patient lies down on couch
            setTimeout(() => {
                if (!this.stage3State.hearingQuizDone && this.currentStageNum === 3) {
                    this.openHearingQuiz();
                }
            }, 450);
        } else {
            this.showBannerNotice(`✅ Patient positioned: ${shortName}. Proceed to Step 2: Select MRI RF Coil.`, 'success');
            if (this.supervisor && this.supervisor.showGuidance) {
                this.supervisor.showGuidance(`Step 1 Decision Recorded: ${shortName}. Proceed to Step 2: Select the dedicated MRI RF receiver coil.`, 'info');
            }
            this.updateStage3UI();
            setTimeout(() => {
                const coilCard = document.getElementById('step-card-coil');
                if (coilCard) coilCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 120);
        }
    }

    // =========================================================
    // STEP 1B: PATIENT SAFETY ACCESSORIES (HEARING PROTECTION) POP-QUIZ
    // =========================================================
    getHearingQuizOptions() {
        return [
            {
                key: 'mri_pneumatic_dual',
                num: 'Option A',
                title: 'Disposable Foam Earplugs & MR-Safe Earmuffs',
                short: 'Foam Earplugs & MR-Safe Earmuffs',
                desc: 'Non-metallic polymer acoustic earmuffs with hollow air tubing paired with disposable foam earplugs.',
                image: 'assets/accessories/hp_mri_pneumatic.jpg',
                badges: ['Foam Earplugs', 'MR-Safe Earmuffs']
            },
            {
                key: 'decorative_headband',
                num: 'Option B',
                title: 'Decorative Accessory Headband (e.g., Halloween Headband)',
                short: 'Decorative Accessory Headband',
                desc: 'Novelty decorative headband with themed toppers, metal wire springs, and hair clips.',
                image: 'assets/accessories/hp_decorative_headband.jpg',
                badges: ['Novelty Headband', 'Decorative Clips']
            },
            {
                key: 'anc_headphones',
                num: 'Option C',
                title: 'Active Noise-Canceling (ANC) Headphones',
                short: 'Active Noise-Canceling (ANC) Headphones',
                desc: 'Sony wireless Bluetooth over-ear ANC headphones with built-in battery, mic sensors, and touch controls.',
                image: 'assets/accessories/hp_anc_consumer.jpg',
                badges: ['Wireless Bluetooth', 'Active Noise-Canceling']
            },
            {
                key: 'cotton_gauze',
                num: 'Option D',
                title: 'Cotton Balls or Gauze',
                short: 'Cotton Balls or Gauze',
                desc: 'Soft absorbent cotton wool balls and folded sterile woven medical gauze pads.',
                image: 'assets/accessories/hp_cotton_gauze.jpg',
                badges: ['Cotton Wool', 'Medical Gauze']
            }
        ];
    }

    openHearingQuiz() {
        if (this.stage3State.hearingQuizDone) {
            this.showBannerNotice('Hearing protection choice has already been confirmed and locked for this exam.', 'info');
            return;
        }
        const modal = document.getElementById('modal-hearing-quiz');
        if (!modal) return;
        this.renderHearingQuiz();
        modal.classList.remove('hidden');
        if (window.soundManager) window.soundManager.playClick();
    }

    closeHearingQuiz() {
        const modal = document.getElementById('modal-hearing-quiz');
        if (modal) modal.classList.add('hidden');
    }

    renderHearingQuiz() {
        const subEl = document.getElementById('hearing-quiz-case-sub');
        const grid = document.getElementById('hearing-quiz-grid');
        const feedbackBox = document.getElementById('hearing-quiz-feedback');
        const confirmBtn = document.getElementById('btn-confirm-hearing');

        if (subEl) subEl.textContent = `Case Protocol: ${this.currentCase.title}`;

        if (confirmBtn) {
            confirmBtn.disabled = !this.stage3State.hearingChoice;
            if (confirmBtn.disabled) {
                confirmBtn.classList.add('btn-disabled');
                confirmBtn.classList.remove('pulse-glow');
            } else {
                confirmBtn.classList.remove('btn-disabled');
                confirmBtn.classList.add('pulse-glow');
            }
        }

        if (feedbackBox && !this.stage3State.hearingChoice) {
            feedbackBox.className = 'quiz-feedback-box hidden';
        }

        if (!grid) return;
        grid.innerHTML = '';

        const options = this.getHearingQuizOptions();
        options.forEach(opt => {
            const card = document.createElement('div');
            card.className = 'hearing-quiz-card';
            card.id = `hearing-card-${opt.key}`;

            if (this.stage3State.hearingChoice === opt.key) {
                card.classList.add('card-selected');
            }

            card.innerHTML = `
                <div class="hearing-quiz-img-wrap">
                    <img src="${opt.image}" class="hearing-quiz-img" alt="${opt.title}">
                </div>
                <div class="hearing-card-meta">
                    <div class="hearing-card-title">${opt.title}</div>
                </div>
            `;

            card.onclick = () => this.selectHearingOption(opt.key);
            grid.appendChild(card);
        });

        if (this.stage3State.hearingChoice) {
            this.selectHearingOption(this.stage3State.hearingChoice, true);
        }
    }

    selectHearingOption(optionKey, isRehydration = false) {
        this.stage3State.hearingChoice = optionKey;

        const options = this.getHearingQuizOptions();
        options.forEach(opt => {
            const el = document.getElementById(`hearing-card-${opt.key}`);
            if (el) {
                el.classList.remove('card-correct', 'card-incorrect');
                if (opt.key === optionKey) {
                    el.classList.add('card-selected');
                } else {
                    el.classList.remove('card-selected');
                }
            }
        });

        const selectedOpt = options.find(o => o.key === optionKey);
        const chosenTitle = selectedOpt ? selectedOpt.title : optionKey;

        const feedbackBox = document.getElementById('hearing-quiz-feedback');
        const feedbackIcon = document.getElementById('hearing-feedback-icon');
        const feedbackTitle = document.getElementById('hearing-feedback-title');
        const feedbackText = document.getElementById('hearing-feedback-text');
        const confirmBtn = document.getElementById('btn-confirm-hearing');

        // Neutral single-choice selection indicator — no spoiler highlights before locking in
        if (feedbackBox) {
            feedbackBox.classList.remove('hidden');
            feedbackBox.className = 'quiz-feedback-box feedback-selected';
            if (feedbackIcon) feedbackIcon.textContent = '🎧';
            if (feedbackTitle) feedbackTitle.textContent = `Selected: ${chosenTitle}`;
            if (feedbackText) feedbackText.textContent = 'Hearing protection choice marked. Click "Fit Hearing Protection on Patient" to confirm and lock in.';
        }

        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.classList.remove('btn-disabled');
            confirmBtn.classList.add('pulse-glow');
        }

        if (!isRehydration && window.soundManager) {
            window.soundManager.playClick();
        }
    }

    getHearingMistakeRationale(optionKey) {
        if (optionKey === 'decorative_headband') {
            return 'Unsafe for 3.0T MRI: Decorative accessory headbands (such as Halloween headbands) provide zero acoustic attenuation against >100 dB gradient noise and frequently contain ferromagnetic wire springs, metal clips, or metallic glitter that pose projectile, RF heating, and susceptibility artifact hazards.';
        } else if (optionKey === 'anc_headphones') {
            return 'Unsafe for 3.0T MRI: Active Noise-Canceling (ANC) headphones contain ferromagnetic speaker magnets, metallic headband arms/hinges, lithium batteries, and conductive wiring — creating severe projectile hazards, RF thermal burns, and image susceptibility artifacts.';
        } else if (optionKey === 'cotton_gauze') {
            return 'Inadequate & Unsafe for 3.0T MRI: Cotton balls and medical gauze provide negligible acoustic noise attenuation (far below the rating required for >100 dB MRI gradient noise), risking permanent acoustic trauma, and loose fibers can become lodged inside the ear canal.';
        }
        return 'Unsafe hearing protection selected; only Disposable Foam Earplugs paired with non-ferromagnetic MR-Safe Earmuffs should be used inside Zone IV.';
    }

    confirmHearingProtection() {
        if (!this.stage3State.hearingChoice) return;
        const choice = this.stage3State.hearingChoice;
        const isMatch = (choice === 'mri_pneumatic_dual');

        const options = this.getHearingQuizOptions();
        const selectedOpt = options.find(o => o.key === choice);
        const shortName = selectedOpt ? selectedOpt.short : choice;

        // Lock in single-choice selection
        this.stage3State.hearingQuizDone = true;
        this.stage3State.hearingProtectionEquipped = true;
        this.stage3State.hearingSelectedTitle = shortName;
        this.scores.hearingProtectionDone = true;
        this.scores.hearingProtectionCorrect = isMatch;
        this.scores.hearingProtectionScore = isMatch ? 100 : 0;

        // Mark Stage 3 hearing protection voice objective done & sync with Central Session Memory
        const hpObj = this.currentCase.stage3.voiceObjectives.find(o => o.id === 'hearing_protection');
        if (hpObj) hpObj.done = true;
        if (this.supervisor && this.supervisor.memory && this.supervisor.memory.safety && this.supervisor.memory.safety.stage3Objectives) {
            const memObj = this.supervisor.memory.safety.stage3Objectives.find(o => o.id === 'hearing_protection');
            if (memObj) memObj.done = true;
        }

        // Audit procedural choice in Safety Orchestrator (records violation if unsafe equipment was chosen)
        if (this.safetyOrchestrator) {
            this.safetyOrchestrator.evaluateStudentAction('hearing_protection_selected', {
                isCorrect: isMatch,
                choice: choice,
                details: isMatch
                    ? 'MRI-safe non-ferromagnetic pneumatic headphones and foam earplugs selected.'
                    : `Candidate selected "${shortName}". ${this.getHearingMistakeRationale(choice)}`
            });
        }

        this.closeHearingQuiz();
        this.patient.equipHearingProtection(choice);
        if (window.soundManager) window.soundManager.playSuccessChime();

        const nextMsg = this.stage3State.positioningDone
            ? `✅ Hearing protection fitted (${shortName}). Proceed to Step 2: Select MRI RF Coil.`
            : `✅ Hearing protection fitted (${shortName}). Complete Step 1 patient positioning to unlock Step 2.`;
        this.showBannerNotice(nextMsg, 'success');

        if (this.supervisor && this.supervisor.showGuidance) {
            this.supervisor.showGuidance(`Hearing Protection Locked (${shortName}). ${this.stage3State.positioningDone ? 'Proceed to Step 2: Select the dedicated MRI RF receiver coil.' : 'Now select the patient positioning protocol.'}`, 'info');
        }

        this.updateStage3UI();

        if (this.stage3State.positioningDone) {
            setTimeout(() => {
                const coilCard = document.getElementById('step-card-coil');
                if (coilCard) coilCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 120);
        }
    }

    openCoilQuiz() {
        if (!this.stage3State.positioningDone) {
            this.showBannerNotice('⚠️ Please complete Step 1: Patient Positioning before selecting RF coils!', 'warning');
            return;
        }
        if (this.stage3State.coilQuizDone) {
            this.showBannerNotice('MRI Coil decision has already been confirmed and locked for this exam.', 'info');
            return;
        }
        const modal = document.getElementById('modal-coil-quiz');
        if (!modal) return;
        this.renderCoilQuiz();
        modal.classList.remove('hidden');
        if (window.soundManager) window.soundManager.playClick();
    }

    closeCoilQuiz() {
        const modal = document.getElementById('modal-coil-quiz');
        if (modal) modal.classList.add('hidden');
    }

    renderCoilQuiz() {
        const subEl = document.getElementById('coil-quiz-case-sub');
        const regionEl = document.getElementById('coil-quiz-target-region');
        const grid = document.getElementById('coil-quiz-grid');
        const feedbackBox = document.getElementById('coil-quiz-feedback');
        const confirmBtn = document.getElementById('btn-confirm-coil');

        if (subEl) subEl.textContent = `Case Protocol: ${this.currentCase.title}`;
        if (regionEl) regionEl.textContent = `${this.currentCase.stage3.coilName}`;

        if (confirmBtn) {
            confirmBtn.disabled = !this.stage3State.coilChoice;
            if (confirmBtn.disabled) {
                confirmBtn.classList.add('btn-disabled');
                confirmBtn.classList.remove('pulse-glow');
            } else {
                confirmBtn.classList.remove('btn-disabled');
                confirmBtn.classList.add('pulse-glow');
            }
        }

        if (feedbackBox) {
            if (!this.stage3State.coilChoice) {
                feedbackBox.className = 'quiz-feedback-box hidden';
            }
        }

        if (!grid) return;
        grid.innerHTML = '';

        const catalog = window.MRICoilFactory ? window.MRICoilFactory.catalog : {};
        // Display all distinct coils from catalog
        const coilIds = ['head_matrix', 'knee_coil', 'body_array', 'shoulder_coil', 'ankle_coil', 'wrist_coil', 'elbow_coil'];

        coilIds.forEach(coilId => {
            const coil = catalog[coilId];
            if (!coil) return;

            const card = document.createElement('div');
            card.className = 'coil-quiz-card';
            card.id = `quiz-coil-card-${coilId}`;

            if (this.stage3State.coilChoice === coilId) {
                card.classList.add('card-selected');
            }

            // Get thumbnail from MRICoilFactory
            let thumbUrl = '';
            if (window.MRICoilFactory && window.MRICoilFactory.getCoilThumbnail) {
                thumbUrl = window.MRICoilFactory.getCoilThumbnail(coilId);
            }

            card.innerHTML = `
                <div class="coil-quiz-thumb-wrap">
                    ${thumbUrl ? `<img src="${thumbUrl}" class="coil-quiz-thumb-img" alt="${coil.title}">` : `<div style="font-size: 40px; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%;">${coil.icon}</div>`}
                </div>
                <div class="coil-card-header-row">
                    <span class="coil-badge-name">${coil.icon} ${coil.badgeName || coil.shortName}</span>
                    <span class="coil-channels-tag">${coil.channels || 'Multi-ch'}</span>
                </div>
                <span class="coil-category-tag">${coil.category ? coil.category.toUpperCase() : 'GENERAL'}</span>
                <p class="coil-card-desc">${coil.desc || coil.title}</p>
            `;

            card.onclick = () => this.selectCoilQuizOption(coilId);
            grid.appendChild(card);
        });

        if (this.stage3State.coilChoice) {
            this.selectCoilQuizOption(this.stage3State.coilChoice, true);
        }
    }

    selectCoilQuizOption(coilId, isRehydration = false) {
        this.stage3State.coilChoice = coilId;

        // Single-choice selection: highlight only the clicked coil
        const coilIds = ['head_matrix', 'knee_coil', 'body_array', 'shoulder_coil', 'ankle_coil', 'wrist_coil', 'elbow_coil'];
        coilIds.forEach(id => {
            const el = document.getElementById(`quiz-coil-card-${id}`);
            if (el) {
                el.classList.remove('card-correct', 'card-incorrect');
                if (id === coilId) {
                    el.classList.add('card-selected');
                } else {
                    el.classList.remove('card-selected');
                }
            }
        });

        const feedbackBox = document.getElementById('coil-quiz-feedback');
        const feedbackIcon = document.getElementById('coil-feedback-icon');
        const feedbackTitle = document.getElementById('coil-feedback-title');
        const feedbackText = document.getElementById('coil-feedback-text');
        const confirmBtn = document.getElementById('btn-confirm-coil');

        const catalog = window.MRICoilFactory ? window.MRICoilFactory.catalog : {};
        const coilInfo = catalog[coilId] || { title: coilId };

        // Neutral selection indicator — student can choose whatever coil they think is right
        if (feedbackBox) {
            feedbackBox.classList.remove('hidden');
            feedbackBox.className = 'quiz-feedback-box feedback-selected';
            if (feedbackIcon) feedbackIcon.textContent = '🧲';
            if (feedbackTitle) feedbackTitle.textContent = `Selected: ${coilInfo.title}`;
            if (feedbackText) feedbackText.textContent = 'Coil choice marked. Click "Install Coil onto Table" to confirm and proceed.';
        }

        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.classList.remove('btn-disabled');
            confirmBtn.classList.add('pulse-glow');
        }

        if (!isRehydration && window.soundManager) {
            window.soundManager.playClick();
        }
    }

    getCoilMistakeRationale(coilId) {
        const catalog = window.MRICoilFactory ? window.MRICoilFactory.catalog : {};
        const coilInfo = catalog[coilId] || { title: coilId };
        const recommended = this.currentCase.stage3.coilName;

        if (coilId === 'head_matrix') {
            return `Head & Neck Matrix Coil is engineered strictly for cranial and cervical geometry. It cannot accommodate torso or extremity joints. Recommended: ${recommended}.`;
        } else if (coilId === 'knee_coil') {
            return `The Smart Fit Knee Coil has a rigid cylindrical bore contoured strictly for knee joint immobilisation. It provides zero diagnostic coverage for ${this.currentCase.title}. Recommended: ${recommended}.`;
        } else if (coilId === 'shoulder_coil') {
            return `Shoulder wrap-around coil is anatomically restricted to glenohumeral imaging and lacks coverage for this protocol. Recommended: ${recommended}.`;
        } else if (coilId === 'ankle_coil') {
            return `Rigid boot ankle coil is designed for foot/ankle anatomy only. Recommended: ${recommended}.`;
        } else if (coilId === 'wrist_coil') {
            return `Wrist clamshell coil lumen is too small for this examination. Recommended: ${recommended}.`;
        } else if (coilId === 'elbow_coil') {
            return `Flex elbow coil cannot cover the target anatomical region. Recommended: ${recommended}.`;
        } else {
            return `This RF coil does not provide appropriate geometry factor or SNR for ${this.currentCase.title}. Recommended: ${recommended}.`;
        }
    }

    confirmCoilSelection() {
        if (!this.stage3State.coilChoice) return;
        const chosenCoil = this.stage3State.coilChoice;
        const targetCoil = this.currentCase.stage3.targetCoil;
        const isMatch = (chosenCoil === targetCoil) || 
                        (targetCoil === 'spine_array' && chosenCoil === 'body_array') ||
                        (targetCoil === 'body_array' && chosenCoil === 'spine_array');

        // Lock in student coil choice (student can only choose one, whatever they think is right)
        this.stage3State.coilQuizDone = true;
        this.scores.coilQuizCompleted = true;
        this.scores.correctCoilSelected = isMatch;
        this.scores.coilQuizScore = isMatch ? 100 : 0;

        const catalog = window.MRICoilFactory ? window.MRICoilFactory.catalog : {};
        const coilInfo = catalog[chosenCoil] || { title: chosenCoil };
        const coilTitle = coilInfo.badgeName || coilInfo.shortName || coilInfo.title || chosenCoil;
        this.stage3State.selectedCoilTitle = coilTitle;

        // Record procedural action in Safety Orchestrator
        if (this.safetyOrchestrator) {
            this.safetyOrchestrator.evaluateStudentAction('coil_selected', {
                isCorrect: isMatch,
                chosenCoil: chosenCoil,
                targetCoil: targetCoil
            });
        }

        this.closeCoilQuiz();
        // Mount whatever coil the student selected (even if suboptimal!)
        this.selectCoil(chosenCoil);

        // Advance to step 3
        this.stage3State.currentStep = 3;
        this.showBannerNotice(`✅ Coil installed: ${coilTitle}. Proceed to Step 3: Laser Alignment.`, 'success');

        if (this.supervisor && this.supervisor.showGuidance) {
            this.supervisor.showGuidance(`Step 2 Decision Recorded: ${coilTitle}. Proceed to Step 3: Turn on alignment laser and landmark centering.`, 'info');
        }

        this.updateStage3UI();

        setTimeout(() => {
            const laserCard = document.getElementById('step-card-laser');
            if (laserCard) laserCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 120);
    }

    // =========================================================
    // STEP 3: LASER CENTERING & LANDMARKING 4-OPTION IMAGE POP-QUIZ
    // (MRIMaster Clinical Reference Positioning & Landmarks)
    // =========================================================
    getLaserQuizOptions() {
        const region = (this.currentCase && this.currentCase.laserRegion) ? this.currentCase.laserRegion : 'brain';

        if (region === 'brain') {
            return [
                {
                    key: 'brain_glabella',
                    num: 'Option A',
                    title: 'Glabella (Between Eyebrows)',
                    desc: 'Laser localiser centered directly over the glabella inside the Head Coil.',
                    image: 'assets/laser/mri_laser_brain.jpg',
                    u: 55.5, v: 49.0, pz: 0.72, isCorrect: true
                },
                {
                    key: 'brain_vertex',
                    num: 'Option B',
                    title: 'Superior Crown / Vertex of Skull',
                    desc: 'Laser positioned superiorly at the top crown of the cranium.',
                    image: 'assets/laser/mri_laser_brain.jpg',
                    u: 68.5, v: 49.0, pz: 0.96, isCorrect: false,
                    rationale: 'Per MRIMaster brain guidelines, centering at the vertex shifts the inferior brain and posterior fossa off magnet isocenter.'
                },
                {
                    key: 'brain_chin',
                    num: 'Option C',
                    title: 'Chin / Anterior Neck (Submental)',
                    desc: 'Laser centered inferiorly along the chin and neck junction.',
                    image: 'assets/laser/mri_laser_brain.jpg',
                    u: 36.5, v: 49.0, pz: 0.44, isCorrect: false,
                    rationale: 'Centering on the chin/neck shifts the cerebral hemispheres superior to magnet isocenter instead of centering on the glabella.'
                },
                {
                    key: 'brain_sternum',
                    num: 'Option D',
                    title: 'Sternal Notch / Upper Chest',
                    desc: 'Laser positioned inferiorly over the upper chest and clavicles.',
                    image: 'assets/laser/mri_laser_brain.jpg',
                    u: 18.0, v: 49.0, pz: 0.14, isCorrect: false,
                    rationale: 'Centering on the sternum/upper chest excludes the cranial brain volume.'
                }
            ];
        } else if (region === 'shoulder') {
            return [
                {
                    key: 'shoulder_chest',
                    num: 'Option A',
                    title: 'Mid-Sternum / Chest Center',
                    desc: 'Laser centered medially over the mid-chest instead of the shoulder joint.',
                    image: 'assets/laser/mri_laser_shoulder.jpg',
                    u: 54.0, v: 76.0, pz: 0.25, isCorrect: false,
                    rationale: 'Centering on the sternum places the glenohumeral joint off isocenter; center directly over the shoulder joint.'
                },
                {
                    key: 'shoulder_joint',
                    num: 'Option B',
                    title: 'Glenohumeral Joint (Shoulder Joint)',
                    desc: 'Laser localiser centered directly over the glenohumeral shoulder joint.',
                    image: 'assets/laser/mri_laser_shoulder.jpg',
                    u: 53.0, v: 30.0, pz: 0.35, isCorrect: true
                },
                {
                    key: 'shoulder_elbow',
                    num: 'Option C',
                    title: 'Elbow Joint / Antecubital Fossa',
                    desc: 'Laser positioned too distally along the arm over the elbow.',
                    image: 'assets/laser/mri_laser_shoulder.jpg',
                    u: 33.5, v: 23.0, pz: -0.03, isCorrect: false,
                    rationale: 'Centering at the elbow misses the rotator cuff and glenoid labrum.'
                },
                {
                    key: 'shoulder_neck',
                    num: 'Option D',
                    title: 'Mid-Neck / Cervical Spine',
                    desc: 'Laser positioned too superiorly and medially over the neck.',
                    image: 'assets/laser/mri_laser_shoulder.jpg',
                    u: 69.0, v: 72.0, pz: 0.52, isCorrect: false,
                    rationale: 'Centering over the cervical neck misses the shoulder joint and labrum.'
                }
            ];
        } else if (region === 'elbow') {
            return [
                {
                    key: 'elbow_shoulder',
                    num: 'Option A',
                    title: 'Shoulder / Humeral Head',
                    desc: 'Laser positioned too proximally over the shoulder joint.',
                    image: 'assets/laser/mri_laser_elbow.jpg',
                    u: 77.5, v: 32.0, pz: 0.35, isCorrect: false,
                    rationale: 'Centering at the shoulder places the elbow epicondyles outside the optimal gradient FOV.'
                },
                {
                    key: 'elbow_forearm',
                    num: 'Option B',
                    title: 'Mid-Forearm Shaft',
                    desc: 'Laser positioned too distally along the radius and ulna.',
                    image: 'assets/laser/mri_laser_elbow.jpg',
                    u: 42.5, v: 26.0, pz: -0.20, isCorrect: false,
                    rationale: 'Centering over the mid-forearm shifts the humeral epicondyles off magnet isocenter.'
                },
                {
                    key: 'elbow_joint',
                    num: 'Option C',
                    title: 'Elbow Joint (Humeral Epicondyles)',
                    desc: 'Laser localiser centered directly over the elbow joint line.',
                    image: 'assets/laser/mri_laser_elbow.jpg',
                    u: 58.0, v: 29.0, pz: -0.03, isCorrect: true
                },
                {
                    key: 'elbow_wrist',
                    num: 'Option D',
                    title: 'Wrist Joint / Hand',
                    desc: 'Laser positioned distally over the wrist and hand.',
                    image: 'assets/laser/mri_laser_elbow.jpg',
                    u: 31.0, v: 26.0, pz: -0.36, isCorrect: false,
                    rationale: 'Centering on the wrist completely misses the elbow joint and lateral epicondyle.'
                }
            ];
        } else if (region === 'wrist') {
            return [
                {
                    key: 'wrist_joint',
                    num: 'Option A',
                    title: 'Wrist Joint (Radial & Ulnar Styloids / TFCC)',
                    desc: 'Laser localiser centered directly over the wrist joint line.',
                    image: 'assets/laser/mri_laser_wrist.jpg',
                    u: 43.5, v: 28.0, pz: -0.36, isCorrect: true
                },
                {
                    key: 'wrist_elbow',
                    num: 'Option B',
                    title: 'Elbow Joint',
                    desc: 'Laser positioned too proximally over the elbow.',
                    image: 'assets/laser/mri_laser_wrist.jpg',
                    u: 70.0, v: 31.0, pz: -0.03, isCorrect: false,
                    rationale: 'Centering at the elbow misses the carpal bones and TFCC entirely.'
                },
                {
                    key: 'wrist_forearm',
                    num: 'Option C',
                    title: 'Mid-Forearm',
                    desc: 'Laser positioned proximally along the mid-forearm.',
                    image: 'assets/laser/mri_laser_wrist.jpg',
                    u: 56.5, v: 27.5, pz: -0.20, isCorrect: false,
                    rationale: 'Centering on the mid-forearm places the TFCC and carpus off magnet isocenter.'
                },
                {
                    key: 'wrist_fingers',
                    num: 'Option D',
                    title: 'Fingertips / Distal Phalanges',
                    desc: 'Laser positioned too distally over the tips of the fingers.',
                    image: 'assets/laser/mri_laser_wrist.jpg',
                    u: 28.5, v: 29.5, pz: -0.52, isCorrect: false,
                    rationale: 'Centering on the fingertips cuts off the distal radioulnar joint and TFCC.'
                }
            ];
        } else if (region === 'tspine') {
            return [
                {
                    key: 'tspine_neck',
                    num: 'Option A',
                    title: 'Cervical Spine / Mid-Neck (C4)',
                    desc: 'Laser positioned too superiorly over the neck.',
                    image: 'assets/laser/mri_laser_spine.jpg',
                    u: 77.5, v: 50.0, pz: 0.52, isCorrect: false,
                    rationale: 'Centering at the neck targets the C-spine and misses the mid/lower thoracic spinal canal.'
                },
                {
                    key: 'tspine_sternum',
                    num: 'Option B',
                    title: 'Mid-Thoracic Spine / Mid-Sternum (T6–T7)',
                    desc: 'Laser localiser centered over the mid-sternum (T6–T7 thoracic level).',
                    image: 'assets/laser/mri_laser_spine.jpg',
                    u: 63.0, v: 50.0, pz: 0.28, isCorrect: true
                },
                {
                    key: 'tspine_lumbar',
                    num: 'Option C',
                    title: 'Mid-Abdomen / Lumbar Spine (L3)',
                    desc: 'Laser centered too inferiorly over the mid-abdomen.',
                    image: 'assets/laser/mri_laser_spine.jpg',
                    u: 50.0, v: 50.0, pz: -0.05, isCorrect: false,
                    rationale: 'Centering at L3/mid-abdomen is for Lumbar Spine and misses the upper thoracic spine (T1–T4).'
                },
                {
                    key: 'tspine_pelvis',
                    num: 'Option D',
                    title: 'Lower Pelvis / Symphysis Pubis',
                    desc: 'Laser centered too inferiorly over the lower pelvis.',
                    image: 'assets/laser/mri_laser_spine.jpg',
                    u: 33.5, v: 50.0, pz: -0.48, isCorrect: false,
                    rationale: 'Centering at the pelvis completely excludes the thoracic spinal canal.'
                }
            ];
        } else if (region === 'knee') {
            return [
                {
                    key: 'knee_thigh',
                    num: 'Option A',
                    title: 'Mid-Thigh / Distal Femur Shaft',
                    desc: 'Laser centered proximally above the knee coil over the thigh.',
                    image: 'assets/laser/mri_laser_knee.jpg',
                    u: 22.0, v: 66.5, pz: -0.46, isCorrect: false,
                    rationale: 'Centering on the mid-thigh places the tibiofemoral joint, ACL, and menisci off magnet isocenter.'
                },
                {
                    key: 'knee_patella',
                    num: 'Option B',
                    title: 'Lower Border of Patella (Right Knee)',
                    desc: 'Laser localiser centered over the lower border of the patella in the Knee Coil.',
                    image: 'assets/laser/mri_laser_knee.jpg',
                    u: 42.0, v: 67.5, pz: -0.85, isCorrect: true
                },
                {
                    key: 'knee_left',
                    num: 'Option C',
                    title: 'Contralateral (Left) Knee Joint',
                    desc: 'Laser centered over the opposite uninjured left knee.',
                    image: 'assets/laser/mri_laser_knee.jpg',
                    u: 39.5, v: 25.5, pz: -0.85, isCorrect: false,
                    rationale: 'Wrong-site centering! The patient presented with a Right Knee ACL injury; centering over the left knee risks wrong-side scanning.'
                },
                {
                    key: 'knee_ankle',
                    num: 'Option D',
                    title: 'Distal Tibia / Ankle Joint',
                    desc: 'Laser positioned distally near the ankle malleoli and foot.',
                    image: 'assets/laser/mri_laser_knee.jpg',
                    u: 68.0, v: 66.5, pz: -1.20, isCorrect: false,
                    rationale: 'Per MRIMaster knee guidelines, center on the lower border of the patella.'
                }
            ];
        } else if (region === 'ankle') {
            return [
                {
                    key: 'ankle_knee',
                    num: 'Option A',
                    title: 'Knee Joint / Patella',
                    desc: 'Laser positioned too proximally over the knee joint.',
                    image: 'assets/laser/mri_laser_ankle.jpg',
                    u: 22.0, v: 68.0, pz: -0.85, isCorrect: false,
                    rationale: 'Centering over the knee misses the ankle mortise and Achilles tendon.'
                },
                {
                    key: 'ankle_calf',
                    num: 'Option B',
                    title: 'Mid-Tibia / Mid-Calf',
                    desc: 'Laser positioned proximally over the mid-shin.',
                    image: 'assets/laser/mri_laser_ankle.jpg',
                    u: 49.0, v: 66.0, pz: -1.00, isCorrect: false,
                    rationale: 'Centering on the mid-calf shifts the calcaneus and distal Achilles insertion off isocenter.'
                },
                {
                    key: 'ankle_malleoli',
                    num: 'Option C',
                    title: 'Ankle Joint / Malleoli (Right Ankle & Achilles)',
                    desc: 'Laser localiser centered directly over the ankle malleoli and Achilles tendon.',
                    image: 'assets/laser/mri_laser_ankle.jpg',
                    u: 62.5, v: 64.5, pz: -1.16, isCorrect: true
                },
                {
                    key: 'ankle_toes',
                    num: 'Option D',
                    title: 'Forefoot / Toes',
                    desc: 'Laser positioned too distally over the forefoot and toes.',
                    image: 'assets/laser/mri_laser_ankle.jpg',
                    u: 77.0, v: 72.0, pz: -1.32, isCorrect: false,
                    rationale: 'Centering over the toes cuts off the proximal Achilles tendon and ankle joint.'
                }
            ];
        } else {
            // Lumbar Spine (MRIMaster: Mid-abdomen, ~3-4 inches above iliac crest)
            return [
                {
                    key: 'spine_thoracic',
                    num: 'Option A',
                    title: 'Upper Thoracic / Mid-Sternum (T4)',
                    desc: 'Laser centered superiorly over the upper chest and sternum.',
                    image: 'assets/laser/mri_laser_spine.jpg',
                    u: 66.0, v: 50.0, pz: 0.28, isCorrect: false,
                    rationale: 'Centering at T4/mid-sternum covers the thoracic spine and misses the lower lumbar discs.'
                },
                {
                    key: 'spine_pelvis',
                    num: 'Option B',
                    title: 'Lower Pelvis / Symphysis Pubis',
                    desc: 'Laser centered inferiorly over the lower pelvis and hips.',
                    image: 'assets/laser/mri_laser_spine.jpg',
                    u: 33.5, v: 50.0, pz: -0.48, isCorrect: false,
                    rationale: 'Centering over the lower pelvis shifts the upper lumbar vertebrae off magnet isocenter.'
                },
                {
                    key: 'spine_l3',
                    num: 'Option C',
                    title: 'Mid-Abdomen (3–4 in. above Iliac Crest / L3)',
                    desc: 'Laser localiser centered over the mid-abdomen above the iliac crest.',
                    image: 'assets/laser/mri_laser_spine.jpg',
                    u: 53.5, v: 50.0, pz: -0.05, isCorrect: true
                },
                {
                    key: 'spine_cervical',
                    num: 'Option D',
                    title: 'Cervical Spine / Mid-Neck (C4)',
                    desc: 'Laser positioned superiorly over the neck and lower jaw.',
                    image: 'assets/laser/mri_laser_spine.jpg',
                    u: 77.5, v: 50.0, pz: 0.52, isCorrect: false,
                    rationale: 'Per MRIMaster lumbar spine guidelines, center over the mid-abdomen 3–4 inches above the iliac crest.'
                }
            ];
        }
    }

    openLaserQuiz() {
        if (!this.stage3State.coilQuizDone) {
            this.showBannerNotice('⚠️ Please complete Step 1 & Step 2 before laser centering!', 'warning');
            return;
        }
        if (this.stage3State.laserQuizDone) {
            this.showBannerNotice('Laser landmark centering has already been confirmed and locked for this exam.', 'info');
            return;
        }
        const modal = document.getElementById('modal-laser-quiz');
        if (!modal) return;

        this.renderLaserQuiz();
        modal.classList.remove('hidden');
        this.isLaserQuizOpen = true;
        if (window.soundManager) window.soundManager.playClick();
    }

    closeLaserQuiz() {
        this.isLaserQuizOpen = false;
        const modal = document.getElementById('modal-laser-quiz');
        if (modal) modal.classList.add('hidden');
    }

    renderLaserQuiz() {
        const subEl = document.getElementById('laser-quiz-case-sub');
        const examEl = document.getElementById('laser-quiz-target-exam');
        const grid = document.getElementById('laser-quiz-grid');
        const feedbackBox = document.getElementById('laser-quiz-feedback');
        const confirmBtn = document.getElementById('btn-confirm-laser');

        if (subEl) subEl.textContent = `Case Protocol: ${this.currentCase.title}`;
        if (examEl) examEl.textContent = this.currentCase.title;

        if (confirmBtn) {
            confirmBtn.disabled = !this.stage3State.laserChoice;
            if (confirmBtn.disabled) {
                confirmBtn.classList.add('btn-disabled');
                confirmBtn.classList.remove('pulse-glow');
            } else {
                confirmBtn.classList.remove('btn-disabled');
                confirmBtn.classList.add('pulse-glow');
            }
        }

        if (feedbackBox && !this.stage3State.laserChoice) {
            feedbackBox.className = 'quiz-feedback-box hidden';
        }

        if (!grid) return;
        grid.innerHTML = '';

        const options = this.getLaserQuizOptions();

        options.forEach(opt => {
            const leftPct = opt.u.toFixed(1) + '%';
            const topPct = opt.v.toFixed(1) + '%';

            const card = document.createElement('div');
            card.className = 'laser-quiz-card';
            card.id = `laser-card-${opt.key}`;
            if (this.stage3State.laserChoice === opt.key) {
                card.classList.add('card-selected');
            }

            card.innerHTML = `
                <div class="laser-option-img-wrap">
                    <img class="laser-option-img" src="${opt.image}" alt="${opt.title}">
                    <span class="laser-option-letter-badge">${opt.num}</span>
                    <span class="laser-option-bore-tag">MRI BORE ➔</span>
                    <div class="laser-card-overlay">
                        <div class="laser-static-vline" style="left: ${leftPct};"></div>
                        <div class="laser-static-hline" style="top: ${topPct};"></div>
                        <div class="laser-static-reticle" style="left: ${leftPct}; top: ${topPct};"></div>
                    </div>
                </div>
                <div class="laser-card-meta">
                    <div class="laser-card-title-row">
                        <span class="laser-card-title">${opt.title}</span>
                    </div>
                    <div class="laser-card-desc">${opt.desc}</div>
                </div>
            `;

            card.onclick = () => this.selectLaserQuizOption(opt.key);
            grid.appendChild(card);
        });

        if (this.stage3State.laserChoice) {
            this.selectLaserQuizOption(this.stage3State.laserChoice, true);
        }
    }

    selectLaserQuizOption(optionKey, isRehydration = false) {
        const options = this.getLaserQuizOptions();
        const chosen = options.find(o => o.key === optionKey);
        if (!chosen) return;

        this.stage3State.laserChoice = optionKey;
        this.stage3State.laserSelectedTitle = chosen.title;

        options.forEach(opt => {
            const el = document.getElementById(`laser-card-${opt.key}`);
            if (el) {
                if (opt.key === optionKey) el.classList.add('card-selected');
                else el.classList.remove('card-selected');
            }
        });

        const feedbackBox = document.getElementById('laser-quiz-feedback');
        const feedbackIcon = document.getElementById('laser-feedback-icon');
        const feedbackTitle = document.getElementById('laser-feedback-title');
        const feedbackText = document.getElementById('laser-feedback-text');
        const confirmBtn = document.getElementById('btn-confirm-laser');

        if (feedbackBox) {
            feedbackBox.classList.remove('hidden');
            feedbackBox.className = 'quiz-feedback-box feedback-selected';
            if (feedbackIcon) feedbackIcon.textContent = '📌';
            if (feedbackTitle) feedbackTitle.textContent = `Selected ${chosen.num}: ${chosen.title}`;
            if (feedbackText) feedbackText.textContent = 'Landmark choice marked. Click "Confirm Laser Centering" to apply and proceed.';
        }

        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.classList.remove('btn-disabled');
            confirmBtn.classList.add('pulse-glow');
        }

        if (!isRehydration && window.soundManager) {
            window.soundManager.playClick();
        }
    }

    confirmLaserQuiz() {
        if (this.stage3State.laserQuizDone || !this.stage3State.laserChoice) return;

        const options = this.getLaserQuizOptions();
        const chosen = options.find(o => o.key === this.stage3State.laserChoice);
        if (!chosen) return;

        const isAligned = !!chosen.isCorrect;
        const accuracy = isAligned ? 100 : 0;

        // Compute chosen landmark couch Z to slide the 3D patient under the scanner laser
        const orientation = this.stage3State.positioningOrientation || 'head_first';
        const isFeetFirst = (orientation === 'feet_first');
        const dir = isFeetFirst ? -1 : 1;
        const basePatientZ = isFeetFirst ? -0.53 : 0.53;
        const laserCouchZ = basePatientZ + chosen.pz * dir;

        this.stage3State.laserQuizDone = true;
        this.stage3State.laserQuizCorrect = isAligned;
        this.stage3State.laserAligned = true;
        this.stage3State.laserOn = true;
        this.scores.laserCenteringScore = accuracy;

        const desiredCouchZ = Math.max(-1.4, Math.min(1.4, 1.50 - laserCouchZ));
        this.stage3State.couchZ = desiredCouchZ;
        const basePatientWorldZ = isFeetFirst ? 7.87 : 8.93;
        if (this.world && this.world.couchTableGroup) {
            this.world.couchTableGroup.position.z = -2.6 + desiredCouchZ;
            this.patient.group.position.z = basePatientWorldZ + desiredCouchZ;
        }
        if (this.world) {
            if (this.world.setLaserActive) this.world.setLaserActive(true);
            if (this.world.setLaserAligned) this.world.setLaserAligned(isAligned);
        }

        if (this.safetyOrchestrator) {
            this.safetyOrchestrator.evaluateStudentAction('laser_centered', {
                isCorrect: isAligned,
                accuracy: accuracy,
                details: isAligned
                    ? `Correct laser centering landmark selected: ${chosen.title} (100% accuracy).`
                    : `Incorrect laser centering landmark selected ("${chosen.title}" instead of "${this.currentCase.stage3.landmarkName}"). ${chosen.rationale || ''}`
            });
        }

        this.closeLaserQuiz();
        if (window.soundManager) window.soundManager.playSuccessChime();
        this.showBannerNotice(`✅ Laser Centering Locked (${chosen.title}). Ready to advance patient to magnet isocenter!`, 'success');

        if (this.supervisor && this.supervisor.showGuidance) {
            this.supervisor.showGuidance('Step 3 Decision Recorded: Laser landmarking locked. Click "Advance to Isocenter & Scan" to initiate imaging.', 'info');
        }

        this.updateStage3UI();
    }

    updateStage3UI() {
        // 1. Step Tracker Pills
        const pill1 = document.getElementById('step-pill-1');
        const pill2 = document.getElementById('step-pill-2');
        const pill3 = document.getElementById('step-pill-3');

        const posDone = this.stage3State.positioningDone;
        const coilDone = this.stage3State.coilQuizDone;
        const laserDone = this.stage3State.laserAligned;

        if (pill1) {
            pill1.className = `step-pill ${posDone ? 'completed' : 'active'}`;
            const num = pill1.querySelector('.step-pill-num');
            if (num) num.textContent = posDone ? '✓' : '1';
        }

        if (pill2) {
            if (!posDone) {
                pill2.className = 'step-pill locked';
            } else if (!coilDone) {
                pill2.className = 'step-pill active';
            } else {
                pill2.className = 'step-pill completed';
            }
            const num = pill2.querySelector('.step-pill-num');
            if (num) num.textContent = coilDone ? '✓' : '2';
        }

        if (pill3) {
            if (!coilDone) {
                pill3.className = 'step-pill locked';
            } else if (!laserDone) {
                pill3.className = 'step-pill active';
            } else {
                pill3.className = 'step-pill completed';
            }
            const num = pill3.querySelector('.step-pill-num');
            if (num) num.textContent = laserDone ? '✓' : '3';
        }

        // 2. Step 1 Card: Patient Positioning
        const posCard = document.getElementById('step-card-positioning');
        const posStatus = document.getElementById('step-status-positioning');
        const posBtn = document.getElementById('btn-open-positioning-quiz');

        if (posStatus) {
            if (posDone) {
                posStatus.className = 'step-status-tag tag-completed';
                posStatus.textContent = `✅ ${this.stage3State.positioningSelectedTitle || 'Positioned'}`;
            } else {
                posStatus.className = 'step-status-tag tag-pending';
                posStatus.textContent = 'Pending Choice';
            }
        }

        if (posBtn) {
            if (posDone) {
                posBtn.disabled = true;
                posBtn.classList.add('btn-disabled');
                posBtn.classList.remove('pulse-glow');
                posBtn.innerHTML = `<span>✅ Position Locked (${this.stage3State.positioningSelectedTitle || 'Selected'})</span>`;
            } else {
                posBtn.disabled = false;
                posBtn.classList.remove('btn-disabled');
                posBtn.classList.add('pulse-glow');
                posBtn.innerHTML = '<span>🛏️ Select Patient Position</span> ➔';
            }
        }

        // Accessories Buttons in Step 1
        const hpBtn = document.getElementById('btn-hearing-protection');
        const squeezeBtn = document.getElementById('btn-squeeze-ball');

        if (hpBtn) {
            if (this.stage3State.hearingQuizDone) {
                hpBtn.disabled = true;
                hpBtn.className = 'subtool-btn btn-locked';
                hpBtn.title = `Locked choice: ${this.stage3State.hearingSelectedTitle || 'Fitted'}`;
                hpBtn.innerHTML = '✅ Hearing Protection Locked';
            } else if (this.stage3State.hearingProtectionEquipped) {
                hpBtn.disabled = false;
                hpBtn.className = 'subtool-btn btn-active';
                hpBtn.innerHTML = `✅ ${this.stage3State.hearingSelectedTitle || 'Hearing Protection On'}`;
            } else {
                hpBtn.disabled = false;
                hpBtn.className = 'subtool-btn btn-flicker-alert';
                hpBtn.title = 'Click to open pop-quiz and select MRI-safe hearing protection';
                hpBtn.innerHTML = '🎧 Select Hearing Protection';
            }
        }

        if (squeezeBtn) {
            squeezeBtn.className = `subtool-btn ${this.stage3State.squeezeBallEquipped ? 'btn-active' : ''}`;
            squeezeBtn.innerHTML = this.stage3State.squeezeBallEquipped ? '✅ Emergency Bulb Handed' : '🔴 Squeeze Bulb';
        }

        // 3. Step 2 Card: MRI Coil Selection
        const coilCard = document.getElementById('step-card-coil');
        const coilStatus = document.getElementById('step-status-coil');
        const coilBtn = document.getElementById('btn-open-coil-quiz');

        if (coilCard) {
            if (!posDone) {
                coilCard.classList.add('step-card-locked');
            } else {
                coilCard.classList.remove('step-card-locked');
            }
        }

        if (coilStatus) {
            if (!posDone) {
                coilStatus.className = 'step-status-tag tag-locked';
                coilStatus.textContent = 'Locked (Step 1 First)';
            } else if (!coilDone) {
                coilStatus.className = 'step-status-tag tag-pending';
                coilStatus.textContent = 'Pending Choice';
            } else {
                coilStatus.className = 'step-status-tag tag-completed';
                coilStatus.textContent = `✅ ${this.stage3State.selectedCoilTitle || 'Installed'}`;
            }
        }

        if (coilBtn) {
            if (!posDone) {
                coilBtn.disabled = true;
                coilBtn.classList.add('btn-disabled');
                coilBtn.classList.remove('pulse-glow');
                coilBtn.innerHTML = '<span>🧲 Select MRI Coil</span> ➔';
            } else if (!coilDone) {
                coilBtn.disabled = false;
                coilBtn.classList.remove('btn-disabled');
                coilBtn.classList.add('pulse-glow');
                coilBtn.innerHTML = '<span>🧲 Select MRI Coil</span> ➔';
            } else {
                coilBtn.disabled = true;
                coilBtn.classList.add('btn-disabled');
                coilBtn.classList.remove('pulse-glow');
                coilBtn.innerHTML = `<span>✅ Coil Locked (${this.stage3State.selectedCoilTitle || 'Installed'})</span>`;
            }
        }

        // 4. Step 3 Card: Laser Centering & Landmarking Pop-Quiz
        const laserCard = document.getElementById('step-card-laser');
        const laserStatus = document.getElementById('step-status-laser');
        const openLaserBtn = document.getElementById('btn-open-laser-quiz');
        const centeringStatusEl = document.getElementById('centering-status');
        const centeringLandmarkEl = document.getElementById('centering-landmark-label');

        if (laserCard) {
            if (!coilDone) {
                laserCard.classList.add('step-card-locked');
            } else {
                laserCard.classList.remove('step-card-locked');
            }
        }

        if (laserStatus) {
            if (!coilDone) {
                laserStatus.className = 'step-status-tag tag-locked';
                laserStatus.textContent = 'Locked (Step 2 First)';
            } else if (!laserDone) {
                laserStatus.className = 'step-status-tag tag-pending';
                laserStatus.textContent = 'Pending Alignment';
            } else {
                laserStatus.className = 'step-status-tag tag-completed';
                laserStatus.textContent = '✅ Centered';
            }
        }

        if (openLaserBtn) {
            if (!coilDone) {
                openLaserBtn.disabled = true;
                openLaserBtn.classList.add('btn-disabled');
                openLaserBtn.classList.remove('pulse-glow');
                openLaserBtn.innerHTML = '<span>🔦 Select Laser Landmark</span> ➔';
            } else if (!laserDone) {
                openLaserBtn.disabled = false;
                openLaserBtn.classList.remove('btn-disabled');
                openLaserBtn.classList.add('pulse-glow');
                openLaserBtn.innerHTML = '<span>🔦 Select Laser Landmark</span> ➔';
            } else {
                openLaserBtn.disabled = true;
                openLaserBtn.classList.add('btn-disabled');
                openLaserBtn.classList.remove('pulse-glow');
                openLaserBtn.innerHTML = '<span>✅ Laser Landmark Locked</span>';
            }
        }

        if (centeringLandmarkEl) {
            if (this.stage3State.laserQuizDone && this.stage3State.laserSelectedTitle) {
                centeringLandmarkEl.textContent = this.stage3State.laserSelectedTitle;
            } else {
                centeringLandmarkEl.textContent = 'Select via Step 3 Quiz';
            }
        }

        if (centeringStatusEl) {
            if (!coilDone) {
                centeringStatusEl.className = 'status-unaligned';
                centeringStatusEl.textContent = '⚠️ Complete Step 1 & 2 first';
            } else if (this.stage3State.laserQuizDone || this.stage3State.laserAligned) {
                centeringStatusEl.className = 'status-aligned';
                centeringStatusEl.innerHTML = '🎯 LASER LANDMARK LOCKED';
            } else {
                centeringStatusEl.className = 'status-unaligned';
                centeringStatusEl.innerHTML = '🔦 Click button above to position red laser lines';
            }
        }

        // 5. Final Scan Button
        const scanBtn = document.getElementById('btn-confirm-scan');
        if (scanBtn) {
            const canScan = posDone && coilDone && laserDone && this.stage3State.hearingProtectionEquipped;
            if (canScan) {
                scanBtn.disabled = false;
                scanBtn.classList.remove('btn-disabled');
                scanBtn.classList.add('pulse-glow');
                scanBtn.innerHTML = '🎯 Advance to Isocenter & Scan ➔';
            } else {
                scanBtn.disabled = true;
                scanBtn.classList.add('btn-disabled');
                scanBtn.classList.remove('pulse-glow');
                if (!posDone || !coilDone) {
                    scanBtn.innerHTML = '⚠️ Complete Steps 1, 2 & 3 First';
                } else if (!laserDone) {
                    scanBtn.innerHTML = '⚠️ Align Laser with Landmark First';
                } else if (!this.stage3State.hearingProtectionEquipped) {
                    scanBtn.innerHTML = '⚠️ Equip Hearing Protection Before Scan';
                }
            }
        }
    }

    showEvaluationDebrief() {
        // Conclude session in Central Session Memory via Supervisor Agent
        if (this.supervisor && this.supervisor.memory && this.supervisor.memory.status === 'active') {
            this.supervisor.terminateSession('clinical_decision_submitted', { decision: 'Exam Completed & Centered' });
        } else if (this.supervisor && this.supervisor.memory && this.supervisor.memory.evaluationReport) {
            this.renderEvaluationReport(this.supervisor.memory.evaluationReport);
        }
    }

    renderEvaluationReport(report) {
        if (!report) return;
        const modal = document.getElementById('evaluation-modal');
        if (!modal) return;

        // Student & Case Meta
        const debriefStudentName = document.getElementById('debrief-student-name');
        const debriefStudentMatric = document.getElementById('debrief-student-matric');
        const debriefTimestamp = document.getElementById('debrief-timestamp');
        const now = new Date();
        const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

        if (debriefStudentName) debriefStudentName.textContent = report.studentName || this.student.name || 'Anonymous Student';
        if (debriefStudentMatric) debriefStudentMatric.textContent = report.matricNo ? `ID: ${report.matricNo}` : (this.student.matric ? `ID: ${this.student.matric}` : 'ID: --');
        if (debriefTimestamp) debriefTimestamp.textContent = `${dateStr} • ${timeStr}`;

        // Hero Score & Grade
        const scoreEl = document.getElementById('debrief-total-score');
        const gradeEl = document.getElementById('debrief-grade-badge');
        const caseNameEl = document.getElementById('debrief-case-name');
        const patientNameEl = document.getElementById('debrief-patient-name');
        const infEl = document.getElementById('debrief-infractions-badge');

        if (scoreEl) scoreEl.textContent = `${report.overallScore}%`;
        if (gradeEl) {
            gradeEl.textContent = report.grade;
            gradeEl.className = `debrief-badge ${report.gradeClass || 'grade-b'}`;
        }
        if (caseNameEl) caseNameEl.textContent = report.caseTitle || this.currentCase.title;
        if (patientNameEl) patientNameEl.textContent = report.patientName || this.currentCase.patient.name;

        if (infEl) {
            if (report.criticalInfractionsCount > 0) {
                infEl.textContent = `⚠️ ${report.criticalInfractionsCount} Critical Infraction(s)`;
                infEl.classList.remove('hidden');
            } else {
                infEl.classList.add('hidden');
            }
        }

        // Domain Scores
        const dScores = report.domainScores || {};
        if (dScores.communication) {
            const el = document.getElementById('domain-a-score');
            const bar = document.getElementById('domain-a-bar');
            if (el) el.textContent = `${dScores.communication.awardedScore} / ${dScores.communication.maxScore} (${dScores.communication.percentage}%)`;
            if (bar) bar.style.width = `${dScores.communication.percentage}%`;
        }
        if (dScores.safetyScreening) {
            const el = document.getElementById('domain-b-score');
            const bar = document.getElementById('domain-b-bar');
            if (el) el.textContent = `${dScores.safetyScreening.awardedScore} / ${dScores.safetyScreening.maxScore} (${dScores.safetyScreening.percentage}%)`;
            if (bar) bar.style.width = `${dScores.safetyScreening.percentage}%`;
        }
        if (dScores.clinicalDecision) {
            const el = document.getElementById('domain-c-score');
            const bar = document.getElementById('domain-c-bar');
            if (el) el.textContent = `${dScores.clinicalDecision.awardedScore} / ${dScores.clinicalDecision.maxScore} (${dScores.clinicalDecision.percentage}%)`;
            if (bar) bar.style.width = `${dScores.clinicalDecision.percentage}%`;
        }

        // Detailed Criteria & Evidence Table
        const tbody = document.getElementById('debrief-criteria-tbody');
        if (tbody) {
            tbody.innerHTML = '';
            const allCriteria = [
                ...(dScores.communication ? dScores.communication.criteria : []),
                ...(dScores.safetyScreening ? dScores.safetyScreening.criteria : []),
                ...(dScores.clinicalDecision ? dScores.clinicalDecision.criteria : [])
            ];

            allCriteria.forEach(c => {
                const tr = document.createElement('tr');
                let badgeClass = 'perf-proficient';
                if (c.performance.includes('Exemplary')) badgeClass = 'perf-exemplary';
                else if (c.performance.includes('CRITICAL')) badgeClass = 'perf-critical';
                else if (c.performance.includes('Needs') || c.performance.includes('Incomplete') || c.performance.includes('Suboptimal')) badgeClass = 'perf-needs-improvement';

                tr.innerHTML = `
                    <td>
                        <div class="criterion-title">${c.name}</div>
                        <span class="criterion-perf-badge ${badgeClass}">${c.performance}</span>
                    </td>
                    <td style="text-align: center; font-weight: 800; color: #f8fafc;">
                        ${c.awardedScore} / ${c.maxScore}
                    </td>
                    <td>
                        <span class="evidence-quote">${c.evidence}</span>
                        <span class="evidence-explanation">${c.explanation}</span>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }

        // Strengths List
        const strengthsList = document.getElementById('debrief-strengths-list');
        if (strengthsList) {
            strengthsList.innerHTML = '';
            (report.strengths || []).forEach(s => {
                const li = document.createElement('li');
                li.textContent = s;
                strengthsList.appendChild(li);
            });
        }

        // Missed Screening & Areas for Improvement
        const missedList = document.getElementById('debrief-missed-list');
        if (missedList) {
            missedList.innerHTML = '';
            const issues = [...(report.missedScreeningQuestions || []), ...(report.areasForImprovement || [])];
            if (issues.length === 0) {
                const li = document.createElement('li');
                li.textContent = 'None! All screening objectives and patient care protocols fully observed.';
                missedList.appendChild(li);
            } else {
                issues.forEach(m => {
                    const li = document.createElement('li');
                    li.textContent = m;
                    missedList.appendChild(li);
                });
            }
        }

        // Actionable Learning Recommendations
        const recsList = document.getElementById('debrief-recs-list');
        if (recsList) {
            recsList.innerHTML = '';
            (report.recommendationsForFuturePractice || []).forEach(r => {
                const li = document.createElement('li');
                li.textContent = r;
                recsList.appendChild(li);
            });
        }

        // Save Attempt Record to Scorebook
        const attemptRecord = {
            id: 'attempt_' + Date.now(),
            studentName: report.studentName || this.student.name || 'Student Radiographer',
            matricNo: report.matricNo || this.student.matric || 'N/A',
            caseKey: report.caseKey || this.currentCaseKey,
            caseTitle: report.caseTitle || this.currentCase.title,
            patientName: report.patientName || this.currentCase.patient.name,
            date: dateStr,
            time: timeStr,
            overallScore: report.overallScore,
            grade: report.grade,
            gradeClass: report.gradeClass || 'grade-b',
            s1Score: `${dScores.safetyScreening ? dScores.safetyScreening.percentage : 100}%`,
            s2Score: `${dScores.clinicalDecision ? dScores.clinicalDecision.percentage : 100}%`,
            hearingDone: !!(this.scores.hearingProtectionDone && this.scores.hearingProtectionCorrect),
            coilCorrect: !!this.scores.correctCoilSelected,
            centeringScore: `${this.scores.laserCenteringScore || 0}%`,
            timeSpentSec: this.scores.timeSpentSec
        };
        this.saveStudentHistoryRecord(attemptRecord);

        if (window.soundManager) window.soundManager.playSuccessChime();
        modal.classList.remove('hidden');
    }

    setStudent(name, matric) {
        this.student = {
            name: (name || '').trim(),
            matric: (matric || '').trim()
        };

        try {
            localStorage.setItem('mri_sim_student_profile', JSON.stringify(this.student));
        } catch (e) {}

        // Update 3D avatar nametag
        if (this.player && this.player.avatar) {
            const tag = this.student.matric ? `${this.student.name} • ${this.student.matric}` : (this.student.name || 'Radiography Student');
            this.player.avatar.updateNameTag(tag);
        }

        // Update top navbar display
        const navName = document.getElementById('nav-student-name');
        const navMatric = document.getElementById('nav-student-matric');
        if (navName) navName.textContent = this.student.name || 'Student Radiographer';
        if (navMatric) navMatric.textContent = this.student.matric ? `ID: ${this.student.matric}` : 'ID: --';

        this.renderStudentPortalHistory();
    }

    getStudentHistory() {
        try {
            const data = localStorage.getItem('mri_sim_history');
            return data ? JSON.parse(data) : [];
        } catch (e) {
            return [];
        }
    }

    saveStudentHistoryRecord(record) {
        try {
            const list = this.getStudentHistory();
            list.unshift(record); // Prepend so newest appears first
            localStorage.setItem('mri_sim_history', JSON.stringify(list));
        } catch (e) {}
        this.renderStudentPortalHistory();
    }

    clearStudentHistory() {
        try {
            localStorage.removeItem('mri_sim_history');
        } catch (e) {}
        this.renderStudentPortalHistory();
    }

    renderStudentPortalHistory() {
        const listEl = document.getElementById('portal-history-list');
        const attemptsEl = document.getElementById('portal-stat-attempts');
        const avgEl = document.getElementById('portal-stat-avg');
        const bestEl = document.getElementById('portal-stat-best');

        const history = this.getStudentHistory();

        if (attemptsEl) attemptsEl.textContent = history.length;

        if (history.length === 0) {
            if (avgEl) avgEl.textContent = '--';
            if (bestEl) bestEl.textContent = '--';
            if (listEl) {
                listEl.innerHTML = `
                    <div class="history-empty-state">
                        <div class="empty-icon">📋</div>
                        <div class="empty-title">No Examination Records Found</div>
                        <div class="empty-desc">Enter your name and matric number, then select a clinical case to begin your first simulation attempt!</div>
                    </div>
                `;
            }
            return;
        }

        // Compute summary statistics
        const totalScoreSum = history.reduce((acc, h) => acc + (h.overallScore || 0), 0);
        const avg = Math.round(totalScoreSum / history.length);
        if (avgEl) avgEl.textContent = `${avg}%`;

        // Find best attempt
        const maxScoreRecord = history.reduce((max, h) => (h.overallScore > (max.overallScore || 0) ? h : max), history[0]);
        if (bestEl) bestEl.textContent = `${maxScoreRecord.grade} (${maxScoreRecord.overallScore}%)`;

        // Populate attempts cards
        if (listEl) {
            listEl.innerHTML = '';
            history.forEach(r => {
                const card = document.createElement('div');
                card.className = 'history-item-card';

                const gradeClass = r.gradeClass || (r.overallScore >= 75 ? 'grade-a' : (r.overallScore >= 60 ? 'grade-b' : 'grade-c'));

                card.innerHTML = `
                    <div class="history-card-top">
                        <div class="history-card-title-group">
                            <span class="history-case-title">${r.caseTitle || 'MRI Examination'}</span>
                            <div class="history-meta">
                                <span>👨‍⚕️ ${r.studentName} (${r.matricNo})</span>
                                <span class="meta-dot">•</span>
                                <span>📅 ${r.date} ${r.time}</span>
                            </div>
                        </div>
                        <div class="history-score-col">
                            <span class="history-score-val">${r.overallScore}%</span>
                            <span class="history-grade-tag ${gradeClass}">${r.grade}</span>
                        </div>
                    </div>
                    <div class="history-breakdown-row">
                        <span class="breakdown-chip" title="Pre-Screening Safety cleared">🛡️ Stage 1: ${r.s1Score}</span>
                        <span class="breakdown-chip" title="Zone II Ferromagnetic clearance">🧲 Stage 2: ${r.s2Score}</span>
                        <span class="breakdown-chip" title="Hearing Protection">${r.hearingDone ? '🎧 Protected' : '❌ Missing HP'}</span>
                        <span class="breakdown-chip" title="Receiver Coil Selection">${r.coilCorrect ? '✅ Correct Coil' : '⚠️ Suboptimal Coil'}</span>
                        <span class="breakdown-chip" title="Laser Landmark Centering">🎯 Laser: ${r.centeringScore}</span>
                    </div>
                `;
                listEl.appendChild(card);
            });
        }
    }
}

window.StageManager = StageManager;
