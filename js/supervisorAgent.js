// ============================================================================
// MURAI Multi-Agent Clinical MRI Radiography Simulation Architecture
// MODULE: Supervisor and Orchestrator Agent & Central Session Memory
// ============================================================================

/**
 * Role-Based Access Control Definitions for Central Session Memory
 */
const AGENT_ROLES = {
    SUPERVISOR: 'supervisor',
    PATIENT_PERSONA: 'patient_persona',
    SAFETY_ORCHESTRATOR: 'safety_orchestrator',
    EVALUATOR_FEEDBACK: 'evaluator_feedback',
    STUDENT_INPUT: 'student_input'
};

/**
 * ============================================================================
 * CLASS: CentralSessionMemory
 * ============================================================================
 * The authoritative, immutable-by-default state repository for the clinical simulation.
 * Enforces role-based write boundaries so individual agents cannot corrupt
 * data domains outside their assigned responsibilities.
 */
class CentralSessionMemory {
    constructor(sessionId, caseKey, caseScenario, studentProfile, totalDurationSec = 600) {
        this.sessionId = sessionId;
        this.caseKey = caseKey;
        this.caseScenario = caseScenario;
        this.createdAt = new Date().toISOString();

        // Session Lifecycle State
        this.status = 'initialising'; // 'initialising' | 'active' | 'paused' | 'concluded' | 'expired'
        this.terminationReason = null;
        this.finalClinicalDecision = null;

        // Master Countdown Timer
        this.timer = {
            totalDurationSec: totalDurationSec,
            timeRemainingSec: totalDurationSec,
            elapsedSec: 0,
            isRunning: false
        };

        // Student Profile & Engagement Tracking
        this.student = {
            name: studentProfile.name || 'Student Radiographer',
            matricNo: studentProfile.matric || 'N/A',
            questionsAsked: 0,
            actionsPerformed: 0,
            lastActivityTimestamp: Date.now(),
            inactivityAlertsIssued: 0
        };

        // Patient Demographics, Personality & Dynamic State
        const patientData = caseScenario.patient || {};
        this.patient = {
            demographics: Object.assign({}, patientData.demographics || {
                name: patientData.name || 'Patient',
                age: patientData.age || 40,
                gender: patientData.gender || 'Unknown',
                occupation: 'N/A'
            }),
            clinicalHistory: patientData.history || '',
            personality: patientData.personality || 'Calm and cooperative',
            behaviouralTraits: Array.isArray(patientData.behaviouralCharacteristics)
                ? [...patientData.behaviouralCharacteristics]
                : [],
            hiddenRisks: Array.isArray(patientData.hiddenRisks)
                ? JSON.parse(JSON.stringify(patientData.hiddenRisks))
                : [],
            // Dynamic emotional and physiological states (Patient Persona Domain)
            dynamicState: {
                anxiety: (patientData.emotionalBaseline && patientData.emotionalBaseline.anxiety) || 0.4,
                pain: (patientData.emotionalBaseline && patientData.emotionalBaseline.pain) || 0.2,
                agitation: (patientData.emotionalBaseline && patientData.emotionalBaseline.agitation) || 0.1,
                compliance: (patientData.emotionalBaseline && patientData.emotionalBaseline.compliance) || 0.9,
                isSpeaking: false,
                lastUtterance: ''
            }
        };

        // Safety Screening & Risk Records (Safety Orchestrator Domain)
        this.safety = {
            stage1Checklist: (caseScenario.stage1 && caseScenario.stage1.checklist)
                ? caseScenario.stage1.checklist.map(item => ({
                    id: item.id,
                    label: item.label,
                    status: 'not_asked', // 'not_asked' | 'asked_unanswered' | 'information_obtained' | 'potential_risk_identified' | 'requires_further_investigation' | 'adequately_clarified'
                    cleared: false,
                    critical: !!item.critical,
                    rationale: item.rationale || '',
                    informationObtained: '',
                    clearedAtTimestamp: null
                }))
                : [],
            stage2Checklist: (caseScenario.stage2 && caseScenario.stage2.checklist)
                ? caseScenario.stage2.checklist.map(item => ({
                    id: item.id,
                    label: item.label,
                    status: 'not_asked',
                    cleared: false,
                    critical: !!item.critical,
                    actionItem: item.actionItem || '',
                    informationObtained: '',
                    clearedAtTimestamp: null
                }))
                : [],
            stage3Objectives: (caseScenario.stage3 && caseScenario.stage3.voiceObjectives)
                ? caseScenario.stage3.voiceObjectives.map(obj => ({
                    id: obj.id,
                    label: obj.label,
                    done: false,
                    completedAtTimestamp: null
                }))
                : [],
            contraindicationsIdentified: [],
            identifiedRisks: [],
            safetyViolations: [],
            communicationObservations: [],
            missingInformation: [],
            currentStageNum: 1
        };

        // Conversation & Interaction Transcript
        this.transcripts = [];

        // Adaptive Guidance & Hint History
        this.guidanceHistory = [];

        // Evaluator Debrief Report
        this.evaluationReport = null;
    }

    /**
     * Asserts that the caller possesses the appropriate role permission.
     * Prevents cross-agent unauthorized data tampering.
     */
    _assertRole(callerRole, allowedRoles, operation) {
        if (!allowedRoles.includes(callerRole)) {
            const err = `[AccessControl Violation] Role "${callerRole}" is not authorized to execute "${operation}". Allowed roles: [${allowedRoles.join(', ')}]`;
            console.error(err);
            throw new Error(err);
        }
    }

    // ------------------------------------------------------------------------
    // Supervised Session Lifecycle Mutations (Supervisor Only)
    // ------------------------------------------------------------------------
    setStatus(role, status, reason = null) {
        this._assertRole(role, [AGENT_ROLES.SUPERVISOR], 'setStatus');
        this.status = status;
        if (reason) this.terminationReason = reason;
    }

    setStageNumber(role, stageNum) {
        this._assertRole(role, [AGENT_ROLES.SUPERVISOR], 'setStageNumber');
        this.safety.currentStageNum = stageNum;
    }

    updateTimer(role, elapsedSec, remainingSec) {
        this._assertRole(role, [AGENT_ROLES.SUPERVISOR], 'updateTimer');
        this.timer.elapsedSec = elapsedSec;
        this.timer.timeRemainingSec = remainingSec;
    }

    recordStudentActivity(role, activityType = 'question') {
        this._assertRole(role, [AGENT_ROLES.SUPERVISOR, AGENT_ROLES.STUDENT_INPUT], 'recordStudentActivity');
        this.student.lastActivityTimestamp = Date.now();
        if (activityType === 'question') {
            this.student.questionsAsked++;
        } else if (activityType === 'action') {
            this.student.actionsPerformed++;
        }
    }

    recordGuidance(role, hintText, triggerReason) {
        this._assertRole(role, [AGENT_ROLES.SUPERVISOR], 'recordGuidance');
        const entry = {
            id: `hint_${this.guidanceHistory.length + 1}`,
            timestamp: Date.now(),
            hintText: hintText,
            triggerReason: triggerReason,
            stageNum: this.safety.currentStageNum
        };
        this.guidanceHistory.push(entry);
        this.student.inactivityAlertsIssued++;
        return entry;
    }

    appendTranscript(role, speaker, text, metadata = {}) {
        this._assertRole(role, [AGENT_ROLES.SUPERVISOR, AGENT_ROLES.PATIENT_PERSONA, AGENT_ROLES.SAFETY_ORCHESTRATOR], 'appendTranscript');
        const entry = {
            id: `tr_${this.transcripts.length + 1}`,
            timestamp: Date.now(),
            stageNum: this.safety.currentStageNum,
            speaker: speaker, // 'student' | 'patient' | 'supervisor' | 'system'
            text: text,
            metadata: metadata
        };
        this.transcripts.push(entry);
        return entry;
    }

    // ------------------------------------------------------------------------
    // Patient Persona Domain Mutations (Patient Persona Agent & Supervisor)
    // ------------------------------------------------------------------------
    updatePatientDynamicState(role, dynamicUpdates) {
        this._assertRole(role, [AGENT_ROLES.PATIENT_PERSONA, AGENT_ROLES.SUPERVISOR], 'updatePatientDynamicState');
        Object.assign(this.patient.dynamicState, dynamicUpdates);
    }

    // ------------------------------------------------------------------------
    // Safety Orchestrator Domain Mutations (Safety Agent & Supervisor)
    // ------------------------------------------------------------------------
    clearSafetyItem(role, stageNum, itemId, notes = '') {
        this._assertRole(role, [AGENT_ROLES.SAFETY_ORCHESTRATOR, AGENT_ROLES.SUPERVISOR], 'clearSafetyItem');
        const checklist = stageNum === 1 ? this.safety.stage1Checklist :
                          stageNum === 2 ? this.safety.stage2Checklist : null;

        if (checklist) {
            const item = checklist.find(i => i.id === itemId);
            if (item && !item.cleared) {
                item.cleared = true;
                item.status = 'adequately_clarified';
                item.clearedAtTimestamp = Date.now();
                item.notes = notes;
                return true;
            }
        }
        return false;
    }

    updateScreeningItemStatus(role, stageNum, itemId, newStatus, details = {}) {
        this._assertRole(role, [AGENT_ROLES.SAFETY_ORCHESTRATOR, AGENT_ROLES.SUPERVISOR], 'updateScreeningItemStatus');
        const checklist = stageNum === 1 ? this.safety.stage1Checklist :
                          stageNum === 2 ? this.safety.stage2Checklist : null;

        if (checklist) {
            const item = checklist.find(i => i.id === itemId);
            if (item) {
                item.status = newStatus;
                if (details.informationObtained) item.informationObtained = details.informationObtained;
                if (details.notes) item.notes = details.notes;
                if (newStatus === 'adequately_clarified') {
                    item.cleared = true;
                    item.clearedAtTimestamp = Date.now();
                }
                return true;
            }
        }
        return false;
    }

    recordIdentifiedRisk(role, riskRecord) {
        this._assertRole(role, [AGENT_ROLES.SAFETY_ORCHESTRATOR, AGENT_ROLES.SUPERVISOR], 'recordIdentifiedRisk');
        const entry = Object.assign({
            id: `risk_${this.safety.identifiedRisks.length + 1}`,
            timestamp: Date.now(),
            stageNum: this.safety.currentStageNum
        }, riskRecord);
        this.safety.identifiedRisks.push(entry);
        return entry;
    }

    recordCommunicationObservation(role, observation) {
        this._assertRole(role, [AGENT_ROLES.SAFETY_ORCHESTRATOR, AGENT_ROLES.SUPERVISOR], 'recordCommunicationObservation');
        const entry = Object.assign({
            id: `obs_${this.safety.communicationObservations.length + 1}`,
            timestamp: Date.now(),
            stageNum: this.safety.currentStageNum
        }, observation);
        this.safety.communicationObservations.push(entry);
        return entry;
    }

    completeStage3Objective(role, objectiveId) {
        this._assertRole(role, [AGENT_ROLES.SAFETY_ORCHESTRATOR, AGENT_ROLES.SUPERVISOR], 'completeStage3Objective');
        const obj = this.safety.stage3Objectives.find(o => o.id === objectiveId);
        if (obj && !obj.done) {
            obj.done = true;
            obj.completedAtTimestamp = Date.now();
            return true;
        }
        return false;
    }

    flagSafetyViolation(role, violation) {
        this._assertRole(role, [AGENT_ROLES.SAFETY_ORCHESTRATOR, AGENT_ROLES.SUPERVISOR], 'flagSafetyViolation');
        this.safety.safetyViolations.push(Object.assign({
            timestamp: Date.now(),
            stageNum: this.safety.currentStageNum
        }, violation));
    }

    verifyHiddenRisk(role, riskId, verifiedDetails) {
        this._assertRole(role, [AGENT_ROLES.SAFETY_ORCHESTRATOR, AGENT_ROLES.SUPERVISOR], 'verifyHiddenRisk');
        const risk = this.patient.hiddenRisks.find(r => r.id === riskId);
        if (risk) {
            risk.verified = true;
            risk.verifiedAt = Date.now();
            risk.verifiedDetails = verifiedDetails;
            return true;
        }
        return false;
    }

    // ------------------------------------------------------------------------
    // Evaluator Domain Mutations (Evaluator Agent & Supervisor)
    // ------------------------------------------------------------------------
    setEvaluationReport(role, report) {
        this._assertRole(role, [AGENT_ROLES.EVALUATOR_FEEDBACK, AGENT_ROLES.SUPERVISOR], 'setEvaluationReport');
        this.evaluationReport = report;
    }

    // ------------------------------------------------------------------------
    // Read-Only Snapshot Queries (Accessible to All Agents)
    // ------------------------------------------------------------------------
    getSnapshot() {
        return JSON.parse(JSON.stringify({
            sessionId: this.sessionId,
            caseKey: this.caseKey,
            status: this.status,
            terminationReason: this.terminationReason,
            finalClinicalDecision: this.finalClinicalDecision,
            timer: this.timer,
            student: this.student,
            patient: this.patient,
            safety: this.safety,
            transcripts: this.transcripts,
            guidanceHistory: this.guidanceHistory,
            evaluationReport: this.evaluationReport
        }));
    }

    getSafetyProgress() {
        const s1Cleared = this.safety.stage1Checklist.filter(i => i.cleared).length;
        const s1Total = this.safety.stage1Checklist.length;
        const s2Cleared = this.safety.stage2Checklist.filter(i => i.cleared).length;
        const s2Total = this.safety.stage2Checklist.length;
        const s3Done = this.safety.stage3Objectives.filter(o => o.done).length;
        const s3Total = this.safety.stage3Objectives.length;

        const totalCleared = s1Cleared + s2Cleared + s3Done;
        const totalItems = s1Total + s2Total + s3Total;

        const criticalUncleared = [
            ...this.safety.stage1Checklist.filter(i => i.critical && !i.cleared),
            ...this.safety.stage2Checklist.filter(i => i.critical && !i.cleared)
        ];

        return {
            s1Cleared, s1Total,
            s2Cleared, s2Total,
            s3Done, s3Total,
            totalCleared,
            totalItems,
            percentage: totalItems > 0 ? Math.round((totalCleared / totalItems) * 100) : 0,
            criticalUnclearedCount: criticalUncleared.length,
            criticalUncleared: criticalUncleared.map(i => i.label)
        };
    }
}

/**
 * ============================================================================
 * CLASS: SupervisorAgent
 * ============================================================================
 * The central controller of the MURAI multi-agent clinical simulation system.
 * Coordinates Patient Persona Agent, Safety Orchestrator Agent, and Evaluator Agent.
 */
class SupervisorAgent {
    constructor(config = {}) {
        this.role = AGENT_ROLES.SUPERVISOR;
        this.config = Object.assign({
            masterTimeLimitSec: 600, // 10 minutes default
            inactivityThresholdSec: 40, // 40 seconds before adaptive guidance
            inactivityCheckIntervalMs: 5000,
            enableAdaptiveGuidance: true
        }, config);

        this.memory = null;
        this.timerInterval = null;
        this.inactivityInterval = null;

        // Registered Sub-Agents
        this.agents = {
            patientPersona: null,
            safetyOrchestrator: null,
            evaluatorFeedback: null
        };

        // Event Dispatcher Bus
        this.listeners = {};

        console.log('[SupervisorAgent] Central Controller instantiated.');
    }

    // ------------------------------------------------------------------------
    // Event Emitter Implementation
    // ------------------------------------------------------------------------
    on(event, handler) {
        if (!this.listeners[event]) this.listeners[event] = [];
        this.listeners[event].push(handler);
        return () => this.off(event, handler);
    }

    off(event, handler) {
        if (!this.listeners[event]) return;
        this.listeners[event] = this.listeners[event].filter(h => h !== handler);
    }

    emit(event, payload) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(handler => {
                try {
                    handler(payload);
                } catch (err) {
                    console.error(`[SupervisorAgent] Error in event listener for "${event}":`, err);
                }
            });
        }
    }

    // ------------------------------------------------------------------------
    // Sub-Agent Registration & Handoff Contract
    // ------------------------------------------------------------------------
    registerAgent(agentRole, agentInstance) {
        if (agentRole === AGENT_ROLES.PATIENT_PERSONA) {
            this.agents.patientPersona = agentInstance;
            console.log('[SupervisorAgent] Patient Persona Agent registered.');
        } else if (agentRole === AGENT_ROLES.SAFETY_ORCHESTRATOR) {
            this.agents.safetyOrchestrator = agentInstance;
            console.log('[SupervisorAgent] Safety Orchestrator Agent registered.');
        } else if (agentRole === AGENT_ROLES.EVALUATOR_FEEDBACK) {
            this.agents.evaluatorFeedback = agentInstance;
            console.log('[SupervisorAgent] Evaluator & Feedback Agent registered.');
        } else {
            console.warn(`[SupervisorAgent] Unknown agent role registered: ${agentRole}`);
        }
    }

    // ------------------------------------------------------------------------
    // 1. SESSION INITIALISATION
    // ------------------------------------------------------------------------
    initSession(caseKey, studentProfile = {}, options = {}) {
        const scenario = (window.MRI_CASES && window.MRI_CASES[caseKey]) ? window.MRI_CASES[caseKey] : null;
        if (!scenario) {
            console.error(`[SupervisorAgent] Case "${caseKey}" not found in case library.`);
            return null;
        }

        // Clean up any existing active session timers
        this._stopTimers();

        // Generate unique Session ID
        const datePrefix = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
        const sessionId = `MURAI-${datePrefix}-${randomSuffix}`;

        const duration = options.durationSec || this.config.masterTimeLimitSec;

        // Instantiate Central Session Memory
        this.memory = new CentralSessionMemory(
            sessionId,
            caseKey,
            scenario,
            studentProfile,
            duration
        );

        // Transition status to ACTIVE
        this.memory.setStatus(this.role, 'active');

        console.log(`[SupervisorAgent] Initialised Session: ${sessionId} for Case: [${caseKey}] ${scenario.title}`);

        // Dispatch patient profile and context to Patient Persona Agent
        this._dispatchToPatientPersonaAgent('init_session', {
            sessionId: sessionId,
            caseKey: caseKey,
            patientDemographics: this.memory.patient.demographics,
            clinicalHistory: this.memory.patient.clinicalHistory,
            personality: this.memory.patient.personality,
            behaviouralTraits: this.memory.patient.behaviouralTraits,
            emotionalBaseline: this.memory.patient.dynamicState
        });

        // Dispatch screening rules and hidden risk tracking to Safety Orchestrator Agent
        this._dispatchToSafetyOrchestratorAgent('init_session', {
            sessionId: sessionId,
            caseKey: caseKey,
            stage1Checklist: this.memory.safety.stage1Checklist,
            stage2Checklist: this.memory.safety.stage2Checklist,
            stage3Objectives: this.memory.safety.stage3Objectives,
            hiddenRisks: this.memory.patient.hiddenRisks
        });

        // Start Master Countdown Timer & Inactivity Watcher
        this._startMasterTimer();
        this._startInactivityWatcher();

        // Broadcast initialisation event to UI & listeners
        this.emit('session_initialized', {
            sessionId: sessionId,
            caseKey: caseKey,
            caseScenario: scenario,
            student: this.memory.student,
            timer: this.memory.timer
        });

        return this.memory;
    }

    // ------------------------------------------------------------------------
    // 2. MASTER COUNTDOWN TIMER & SESSION MONITORING
    // ------------------------------------------------------------------------
    _startMasterTimer() {
        this.memory.timer.isRunning = true;
        this.timerInterval = setInterval(() => {
            if (!this.memory || this.memory.status !== 'active') return;

            this.memory.timer.elapsedSec++;
            this.memory.timer.timeRemainingSec--;

            this.memory.updateTimer(
                this.role,
                this.memory.timer.elapsedSec,
                this.memory.timer.timeRemainingSec
            );

            // Emit tick event for HUD countdown updates
            this.emit('session_tick', {
                timeRemainingSec: this.memory.timer.timeRemainingSec,
                elapsedSec: this.memory.timer.elapsedSec,
                percentageLeft: Math.max(0, Math.round((this.memory.timer.timeRemainingSec / this.memory.timer.totalDurationSec) * 100)),
                patientAnxiety: this.memory.patient.dynamicState.anxiety
            });

            // Check for allocated time expiration
            if (this.memory.timer.timeRemainingSec <= 0) {
                console.warn('[SupervisorAgent] Allocated session countdown time expired.');
                this.terminateSession('time_expired', { reason: 'Allocated clinical screening time expired.' });
            }
        }, 1000);
    }

    _startInactivityWatcher() {
        this.inactivityInterval = setInterval(() => {
            if (!this.memory || this.memory.status !== 'active') return;
            this._checkStudentInactivity();
        }, this.config.inactivityCheckIntervalMs);
    }

    _stopTimers() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        if (this.inactivityInterval) {
            clearInterval(this.inactivityInterval);
            this.inactivityInterval = null;
        }
        if (this.memory && this.memory.timer) {
            this.memory.timer.isRunning = false;
        }
    }

    // ------------------------------------------------------------------------
    // 3. AGENT COORDINATION & STUDENT INPUT PROCESSING
    // ------------------------------------------------------------------------
    /**
     * Central ingestion point for all student verbal utterances or clinical interview inputs.
     * Evaluates session validity, informs safety and persona agents, maintains data integrity.
     */
    processStudentUtterance(rawText, currentStageNum = 1) {
        if (!this.memory || this.memory.status !== 'active') {
            console.warn('[SupervisorAgent] Refused student input: Simulation is not currently active.');
            return {
                status: 'rejected',
                reason: 'Session is not active or has concluded.'
            };
        }

        const cleanText = (rawText || '').trim();
        if (!cleanText) return { status: 'empty' };

        // 1. Record student engagement & reset inactivity timer
        this.memory.recordStudentActivity(AGENT_ROLES.SUPERVISOR, 'question');
        this.memory.appendTranscript(this.role, 'student', cleanText, { stageNum: currentStageNum });

        this.emit('student_activity', {
            type: 'utterance',
            text: cleanText,
            timestamp: Date.now(),
            totalQuestions: this.memory.student.questionsAsked
        });

        // 2. Query Safety Orchestrator Agent for rule matches or risk clearance
        const safetyResult = this._querySafetyOrchestrator(cleanText, currentStageNum);

        // 3. Query Patient Persona Agent for character response & emotional adjustment
        const personaResponse = this._queryPatientPersona(cleanText, currentStageNum, safetyResult);

        // 4. Synchronize state and append patient transcript
        this.memory.appendTranscript(AGENT_ROLES.PATIENT_PERSONA, 'patient', personaResponse.speechText, {
            matchedSafetyId: safetyResult.matchedItemId || null,
            emotionalShift: personaResponse.emotionalShift || null
        });

        // 5. Emit synchronized response for UI presentation and 3D Avatar speech
        this.emit('agent_dialogue_ready', {
            studentUtterance: cleanText,
            patientSpeech: personaResponse.speechText,
            safetyResult: safetyResult,
            patientState: this.memory.patient.dynamicState,
            stageNum: currentStageNum
        });

        return {
            status: 'processed',
            safetyResult: safetyResult,
            personaResponse: personaResponse
        };
    }

    /**
     * Ingestion point for student 3D manipulation actions (e.g. Coil placement, laser centering).
     */
    processStudentAction(actionType, actionData = {}) {
        if (!this.memory || this.memory.status !== 'active') return false;

        this.memory.recordStudentActivity(AGENT_ROLES.SUPERVISOR, 'action');
        this.memory.appendTranscript(this.role, 'student_action', `Action performed: ${actionType}`, actionData);

        // Notify Safety Orchestrator of procedural action
        this._dispatchToSafetyOrchestratorAgent('student_action', { actionType, actionData });

        this.emit('student_activity', {
            type: 'action',
            actionType: actionType,
            data: actionData,
            timestamp: Date.now()
        });

        return true;
    }

    // ------------------------------------------------------------------------
    // Internal Agent Routing & Query Handlers
    // ------------------------------------------------------------------------
    _querySafetyOrchestrator(text, stageNum) {
        // If a dedicated Safety Orchestrator Agent is registered, delegate to it
        if (this.agents.safetyOrchestrator && typeof this.agents.safetyOrchestrator.evaluateUtterance === 'function') {
            return this.agents.safetyOrchestrator.evaluateUtterance(text, stageNum, this.memory.getSnapshot());
        }

        // Built-in Supervisor Fallback Safety Evaluator
        const lower = text.toLowerCase();
        let matchedItem = null;
        let stageChecklist = stageNum === 1 ? this.memory.safety.stage1Checklist :
                             stageNum === 2 ? this.memory.safety.stage2Checklist : [];

        // Check against active stage checklist items
        const rawChecklist = stageNum === 1 ? (this.memory.caseScenario.stage1 && this.memory.caseScenario.stage1.checklist) :
                             stageNum === 2 ? (this.memory.caseScenario.stage2 && this.memory.caseScenario.stage2.checklist) : [];

        if (rawChecklist && rawChecklist.length > 0) {
            for (const item of rawChecklist) {
                const alreadyCleared = stageChecklist.find(c => c.id === item.id && c.cleared);
                if (!alreadyCleared) {
                    const isMatch = item.keywords.some(kw => lower.includes(kw.toLowerCase()));
                    if (isMatch) {
                        matchedItem = item;
                        this.memory.clearSafetyItem(this.role, stageNum, item.id, 'Cleared via student question');

                        // Check if this cleared item satisfies a hidden risk verification
                        const hiddenMatch = this.memory.patient.hiddenRisks.find(hr => hr.id.includes(item.id) || item.id.includes(hr.id));
                        if (hiddenMatch) {
                            this.memory.verifyHiddenRisk(this.role, hiddenMatch.id, `Uncovered during ${item.label} questioning`);
                        }
                        break;
                    }
                }
            }
        }

        // Stage 3 Voice Objectives check
        if (!matchedItem && stageNum === 3) {
            const rawObjectives = this.memory.caseScenario.stage3 && this.memory.caseScenario.stage3.voiceObjectives;
            if (rawObjectives) {
                for (const obj of rawObjectives) {
                    const alreadyDone = this.memory.safety.stage3Objectives.find(o => o.id === obj.id && o.done);
                    if (!alreadyDone) {
                        const isMatch = obj.keywords.some(kw => lower.includes(kw.toLowerCase()));
                        if (isMatch) {
                            matchedItem = obj;
                            this.memory.completeStage3Objective(this.role, obj.id);
                            break;
                        }
                    }
                }
            }
        }

        return {
            matched: !!matchedItem,
            matchedItemId: matchedItem ? matchedItem.id : null,
            itemDetails: matchedItem,
            isCritical: matchedItem ? !!matchedItem.critical : false
        };
    }

    _queryPatientPersona(text, stageNum, safetyResult) {
        // If a dedicated Patient Persona Agent is registered, delegate to it
        if (this.agents.patientPersona && typeof this.agents.patientPersona.generateResponse === 'function') {
            return this.agents.patientPersona.generateResponse(text, stageNum, safetyResult, this.memory.getSnapshot());
        }

        // Built-in Supervisor Fallback Persona Generator
        let speechText = '';
        let emotionalShift = { anxiety: 0, pain: 0 };

        if (safetyResult.matched && safetyResult.itemDetails && safetyResult.itemDetails.patientResponse) {
            speechText = safetyResult.itemDetails.patientResponse;
            // Patient feels reassured when critical safety items are asked politely
            emotionalShift.anxiety = -0.05;
        } else {
            const lower = text.toLowerCase();
            if (lower.includes('hello') || lower.includes('hi') || lower.includes('morning') || lower.includes('afternoon')) {
                speechText = `Hello. I am ${this.memory.patient.demographics.name}. I am here for my MRI exam.`;
            } else if (lower.includes('how are you') || lower.includes('feel') || lower.includes('doing today')) {
                const painDesc = this.memory.patient.dynamicState.pain > 0.5 ? 'I am experiencing quite a bit of pain, but hanging in there.' : 'I feel alright, just hoping the scan goes smoothly.';
                speechText = painDesc;
            } else if (lower.includes('pain') || lower.includes('hurt')) {
                speechText = `It hurts mostly when I stand or lie completely flat, so having proper support will help a lot.`;
            } else {
                speechText = "I understand. Could you please clarify what specific safety questions or procedures you need to verify?";
                emotionalShift.anxiety = +0.02; // Mild anxiety increase if questions are vague
            }
        }

        // Apply dynamic emotional shift
        const newAnxiety = Math.min(1.0, Math.max(0.0, this.memory.patient.dynamicState.anxiety + emotionalShift.anxiety));
        this.memory.updatePatientDynamicState(this.role, {
            anxiety: parseFloat(newAnxiety.toFixed(2)),
            lastUtterance: speechText,
            isSpeaking: true
        });

        return {
            speechText: speechText,
            emotionalShift: emotionalShift
        };
    }

    _dispatchToPatientPersonaAgent(action, payload) {
        if (this.agents.patientPersona && typeof this.agents.patientPersona.handleOrchestratorEvent === 'function') {
            this.agents.patientPersona.handleOrchestratorEvent(action, payload);
        }
    }

    _dispatchToSafetyOrchestratorAgent(action, payload) {
        if (this.agents.safetyOrchestrator && typeof this.agents.safetyOrchestrator.handleOrchestratorEvent === 'function') {
            this.agents.safetyOrchestrator.handleOrchestratorEvent(action, payload);
        }
    }

    // ------------------------------------------------------------------------
    // 4. ADAPTIVE GUIDANCE & INACTIVITY DETECTION
    // ------------------------------------------------------------------------
    _checkStudentInactivity() {
        if (!this.config.enableAdaptiveGuidance) return;
        const elapsedSinceLastActivitySec = (Date.now() - this.memory.student.lastActivityTimestamp) / 1000;

        if (elapsedSinceLastActivitySec >= this.config.inactivityThresholdSec) {
            const hint = this.generateAdaptiveHint(this.memory.safety.currentStageNum);
            if (hint) {
                // Record guidance event in central memory
                this.memory.recordGuidance(this.role, hint.text, hint.reason);
                // Reset timestamp to prevent repetitive spamming
                this.memory.student.lastActivityTimestamp = Date.now();

                console.log(`[SupervisorAgent] Delivered adaptive guidance: "${hint.text}"`);
                this.emit('adaptive_guidance', {
                    hint: hint.text,
                    category: hint.category,
                    reason: hint.reason,
                    stageNum: this.memory.safety.currentStageNum
                });
            }
        }
    }

    /**
     * Context-aware clinical hint generator.
     * CRITICAL RULE: Prompts directional exploration without directly revealing hidden risks.
     */
    generateAdaptiveHint(currentStageNum) {
        if (!this.memory) return null;

        if (currentStageNum === 1) {
            const uncleared = this.memory.safety.stage1Checklist.filter(i => !i.cleared);
            if (uncleared.length === 0) {
                return {
                    text: 'All Stage 1 safety questions appear cleared. Proceed to escort the patient into Zone II for metal clearance.',
                    category: 'progression',
                    reason: 'Stage 1 safety checklist complete'
                };
            }

            // Prioritize critical items without spoon-feeding answers
            const criticalItem = uncleared.find(i => i.critical);
            if (criticalItem) {
                if (criticalItem.id === 'metal_eyes') {
                    return {
                        text: 'Clinical Tip: Consider screening for any prior occupational exposure to grinding, cutting, or metallic fragments.',
                        category: 'safety_prompt',
                        reason: 'Occupational foreign body screening pending'
                    };
                } else if (criticalItem.id === 'pacemaker') {
                    return {
                        text: 'Clinical Tip: Ensure you explicitly verify all active cardiovascular and electro-mechanical implants.',
                        category: 'safety_prompt',
                        reason: 'Cardiac pacemaker check pending'
                    };
                } else if (criticalItem.id === 'aneurysm_clip') {
                    return {
                        text: 'Clinical Tip: Don’t forget to inquire about any previous neurological, head, or intracranial surgical clips.',
                        category: 'safety_prompt',
                        reason: 'Aneurysm clip check pending'
                    };
                }
            }

            return {
                text: 'Clinical Tip: Review the patient’s past surgical history and check for any potential claustrophobia or comfort requirements.',
                category: 'clinical_history',
                reason: 'General screening incomplete'
            };
        } else if (currentStageNum === 2) {
            const uncleared = this.memory.safety.stage2Checklist.filter(i => !i.cleared);
            if (uncleared.length === 0) {
                return {
                    text: 'Zone II metal clearance complete. You may now accompany the patient into Zone IV (MRI Magnet Room).',
                    category: 'progression',
                    reason: 'Zone II checklist complete'
                };
            }

            const patchItem = uncleared.find(i => i.id === 'transdermal_patch');
            if (patchItem) {
                return {
                    text: 'Clinical Alert: Carefully review whether the patient is wearing any transdermal medication patches or skin adhesives that may contain metallic foil backing.',
                    category: 'thermal_safety',
                    reason: 'Transdermal patch burn hazard screening'
                };
            }

            return {
                text: 'Clinical Tip: Screen thoroughly for external pocket metal, wearable electronics, jewelry, or underwire clothing before entering Zone III/IV.',
                category: 'metal_clearance',
                reason: 'External ferromagnetic items screening'
            };
        } else if (currentStageNum === 3) {
            const pending = this.memory.safety.stage3Objectives.filter(o => !o.done);
            if (pending.length > 0) {
                const nextObj = pending[0];
                if (nextObj.id === 'lie_down') {
                    return {
                        text: 'Procedure Tip: Invite the patient to lie down comfortably on the scanner table, ensuring appropriate ergonomic support sponges.',
                        category: 'positioning',
                        reason: 'Patient not yet supine'
                    };
                } else if (nextObj.id === 'hearing_protection') {
                    return {
                        text: 'Safety Reminder: High gradient acoustic noise in 3.0T MRI mandates providing dual hearing protection (earplugs and headphones).',
                        category: 'acoustic_safety',
                        reason: 'Hearing protection pending'
                    };
                } else if (nextObj.id === 'emergency_squeeze') {
                    return {
                        text: 'Patient Care Tip: Hand the emergency squeeze bulb to the patient and explain how they can alert you during the scan.',
                        category: 'patient_safety',
                        reason: 'Emergency squeeze bulb pending'
                    };
                }
            }
        }

        return null;
    }

    // ------------------------------------------------------------------------
    // 5. SESSION TERMINATION & EVALUATOR HANDOFF
    // ------------------------------------------------------------------------
    /**
     * Concludes the simulation session.
     * Stops interview input ingestion, freezes Central Session Memory,
     * triggers Evaluator and Feedback Agent, and displays completion reports.
     */
    terminateSession(reason = 'decision_submitted', details = {}) {
        if (!this.memory || this.memory.status === 'concluded' || this.memory.status === 'expired') {
            console.warn('[SupervisorAgent] Session is already terminated.');
            return this.memory ? this.memory.getSnapshot() : null;
        }

        console.log(`[SupervisorAgent] Terminating session. Reason: [${reason}]`);

        // Stop all timers and activity monitoring
        this._stopTimers();

        // Lock session memory status
        const terminalStatus = reason === 'time_expired' ? 'expired' : 'concluded';
        this.memory.setStatus(this.role, terminalStatus, reason);
        this.memory.finalClinicalDecision = details.decision || 'No explicit decision submitted';

        // Snapshot frozen session memory
        const memorySnapshot = this.memory.getSnapshot();

        // Broadcast termination event to UI to lock mic/inputs
        this.emit('session_terminated', {
            sessionId: this.memory.sessionId,
            reason: reason,
            terminalStatus: terminalStatus,
            memorySnapshot: memorySnapshot
        });

        // Trigger Evaluator and Feedback Agent
        this._triggerEvaluatorAgent(memorySnapshot);

        return memorySnapshot;
    }

    _triggerEvaluatorAgent(memorySnapshot) {
        console.log('[SupervisorAgent] Triggering Evaluator & Feedback Agent...');

        // If a dedicated Evaluator Agent is registered, delegate evaluation
        if (this.agents.evaluatorFeedback && typeof this.agents.evaluatorFeedback.evaluateSession === 'function') {
            this.agents.evaluatorFeedback.evaluateSession(memorySnapshot).then(report => {
                this.memory.setEvaluationReport(this.role, report);
                this.emit('evaluation_ready', report);
            }).catch(err => {
                console.error('[SupervisorAgent] Error in Evaluator Agent execution:', err);
                this._fallbackEvaluation(memorySnapshot);
            });
            return;
        }

        // Built-in Supervisor Fallback Evaluator
        this._fallbackEvaluation(memorySnapshot);
    }

    _fallbackEvaluation(memorySnapshot) {
        const safetyProg = this.memory.getSafetyProgress();
        const stage1Accuracy = safetyProg.s1Total > 0 ? Math.round((safetyProg.s1Cleared / safetyProg.s1Total) * 100) : 100;
        const stage2Accuracy = safetyProg.s2Total > 0 ? Math.round((safetyProg.s2Cleared / safetyProg.s2Total) * 100) : 100;

        let communicationScore = Math.min(100, Math.max(40, this.memory.student.questionsAsked * 10));
        let criticalDeduction = safetyProg.criticalUnclearedCount * 25;
        let overallScore = Math.max(0, Math.round(((stage1Accuracy * 0.4) + (stage2Accuracy * 0.4) + (communicationScore * 0.2)) - criticalDeduction));

        let grade = 'F';
        if (overallScore >= 85) grade = 'A';
        else if (overallScore >= 75) grade = 'B';
        else if (overallScore >= 60) grade = 'C';
        else if (overallScore >= 50) grade = 'D';

        const report = {
            sessionId: memorySnapshot.sessionId,
            caseTitle: memorySnapshot.caseScenario.title,
            studentName: memorySnapshot.student.name,
            matricNo: memorySnapshot.student.matricNo,
            evaluatedAt: new Date().toISOString(),
            overallScore: overallScore,
            grade: grade,
            breakdown: {
                stage1ScreeningAccuracy: stage1Accuracy,
                stage2MetalClearanceAccuracy: stage2Accuracy,
                communicationEngagement: communicationScore,
                criticalViolationsCount: safetyProg.criticalUnclearedCount
            },
            clinicalFeedback: {
                strengths: [
                    `Asked ${memorySnapshot.student.questionsAsked} clinical screening questions.`,
                    `Successfully cleared ${safetyProg.totalCleared} of ${safetyProg.totalItems} safety checklist items.`
                ],
                areasForImprovement: safetyProg.criticalUncleared.length > 0
                    ? [`Missed critical safety screenings: ${safetyProg.criticalUncleared.join(', ')}`]
                    : ['Ensure thorough documentation of implant make and model cards.']
            },
            transcriptSummaryCount: memorySnapshot.transcripts.length
        };

        this.memory.setEvaluationReport(this.role, report);
        this.emit('evaluation_ready', report);
    }
}

// Attach to global window object
window.AGENT_ROLES = AGENT_ROLES;
window.CentralSessionMemory = CentralSessionMemory;
window.SupervisorAgent = SupervisorAgent;
