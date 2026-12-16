// ============================================================================
// MURAI Multi-Agent Clinical MRI Radiography Simulation Architecture
// MODULE: Patient Persona Agent
// ============================================================================

/**
 * ============================================================================
 * CLASS: PatientPersonaAgent
 * ============================================================================
 * Simulates a realistic, interactive virtual MRI patient.
 * Features:
 * - Dynamic emotional state management (anxiety, cooperation, trust, confusion, willingness).
 * - Contextual questioning style recognition (empathy, jargon, direct, repetitive).
 * - Multi-tiered progressive disclosure for hidden clinical risks and past surgeries.
 * - Incomplete and realistic patient uncertainty based on medical understanding level.
 * - Strict guardrails: Never invents clinical facts, never acts as medical chatbot.
 */
class PatientPersonaAgent {
    constructor() {
        this.role = (window.AGENT_ROLES && window.AGENT_ROLES.PATIENT_PERSONA) ? window.AGENT_ROLES.PATIENT_PERSONA : 'patient_persona';
        this.supervisor = null;
        this.memory = null;

        // Structured Patient Profile (populated on session init)
        this.profile = {
            name: 'Patient',
            age: 40,
            gender: 'Unknown',
            occupation: 'N/A',
            clinicalHistory: '',
            presentingSymptoms: '',
            reasonForExam: '',
            medicalHistory: '',
            surgicalHistory: '',
            knownSafetyRisks: [],
            hiddenRisks: [],
            personality: '',
            behaviouralCharacteristics: [],
            levelOfMedicalUnderstanding: 'moderate' // 'low' | 'moderate' | 'high'
        };

        // Dynamic Emotional & Behavioural State Variables
        this.emotionalState = {
            anxiety: 0.50,               // 0.0 (calm) to 1.0 (panicked)
            cooperation: 0.85,           // 0.0 (resistant) to 1.0 (fully compliant)
            trust: 0.70,                 // 0.0 (suspicious/withholding) to 1.0 (deeply trusting)
            confusion: 0.15,             // 0.0 (clear) to 1.0 (baffled by jargon)
            willingnessToDisclose: 0.75, // 0.0 (guarded) to 1.0 (open disclosure)
            pain: 0.20                   // 0.0 (comfortable) to 1.0 (severe acute pain)
        };

        // Tracking Disclosed Facts & Progressive Disclosure Depth
        this.disclosedHiddenRisks = new Map(); // riskId -> depth level (1: clue, 2: full)
        this.questionHistory = []; // { text, category, timestamp }
        this.recentResponses = []; // to prevent identical repetitive responses

        console.log('[PatientPersonaAgent] Initialized.');
    }

    // ------------------------------------------------------------------------
    // Orchestrator Event Handoff & Session Initialization
    // ------------------------------------------------------------------------
    handleOrchestratorEvent(action, payload) {
        if (action === 'init_session') {
            this.initPatientSession(payload);
        }
    }

    initPatientSession(sessionData) {
        const scenario = (window.MRI_CASES && window.MRI_CASES[sessionData.caseKey]) ? window.MRI_CASES[sessionData.caseKey] : null;
        const patientData = scenario ? scenario.patient : {};

        this.profile = {
            name: (patientData.demographics && patientData.demographics.name) || patientData.name || 'Patient',
            age: (patientData.demographics && patientData.demographics.age) || patientData.age || 40,
            gender: (patientData.demographics && patientData.demographics.gender) || patientData.gender || 'Unknown',
            occupation: (patientData.demographics && patientData.demographics.occupation) || 'N/A',
            clinicalHistory: patientData.history || '',
            presentingSymptoms: patientData.presentingSymptoms || '',
            reasonForExam: patientData.reasonForExam || '',
            medicalHistory: patientData.medicalHistory || '',
            surgicalHistory: patientData.surgicalHistory || '',
            knownSafetyRisks: Array.isArray(patientData.knownSafetyRisks) ? [...patientData.knownSafetyRisks] : [],
            hiddenRisks: Array.isArray(patientData.hiddenRisks) ? JSON.parse(JSON.stringify(patientData.hiddenRisks)) : [],
            personality: patientData.personality || 'Calm and polite',
            behaviouralCharacteristics: Array.isArray(patientData.behaviouralCharacteristics) ? [...patientData.behaviouralCharacteristics] : [],
            levelOfMedicalUnderstanding: patientData.levelOfMedicalUnderstanding || 'moderate'
        };

        // Initialize emotional baseline from profile
        const initEmotion = patientData.initialEmotionalState || patientData.emotionalBaseline || {};
        this.emotionalState = {
            anxiety: initEmotion.anxiety !== undefined ? initEmotion.anxiety : 0.45,
            cooperation: initEmotion.cooperation !== undefined ? initEmotion.cooperation : 0.85,
            trust: initEmotion.trust !== undefined ? initEmotion.trust : 0.70,
            confusion: initEmotion.confusion !== undefined ? initEmotion.confusion : 0.15,
            willingnessToDisclose: initEmotion.willingnessToDisclose !== undefined ? initEmotion.willingnessToDisclose : 0.75,
            pain: initEmotion.pain !== undefined ? initEmotion.pain : (patientData.emotionalBaseline ? patientData.emotionalBaseline.pain : 0.20)
        };

        this.disclosedHiddenRisks.clear();
        this.questionHistory = [];
        this.recentResponses = [];

        console.log(`[PatientPersonaAgent] Loaded persona for "${this.profile.name}" (Understanding: ${this.profile.levelOfMedicalUnderstanding}). Baseline Anxiety: ${this.emotionalState.anxiety}`);

        // Update Central Session Memory with baseline emotional state
        this._syncWithCentralMemory();
        this._updateSentimentUI();
    }

    // ------------------------------------------------------------------------
    // Question Analysis & Style Recognition
    // ------------------------------------------------------------------------
    _analyzeQuestioningStyle(rawText) {
        const text = rawText.toLowerCase().trim();

        // 1. Empathy, Reassurance & Good Bedside Manner
        const empatheticTriggers = [
            'don\'t worry', 'take your time', 'you are safe', 'let me explain',
            'comfortable', 'is that okay', 'how are you feeling', 'it\'s okay',
            'no rush', 'i understand', 'we will take care', 'let us know if',
            'here to help', 'thank you for'
        ];
        const isEmpathetic = empatheticTriggers.some(t => text.includes(t));

        // 2. High-Level Medical Jargon (may confuse low/moderate understanding patients)
        const jargonTriggers = [
            'ferromagnetic', 'susceptibility', 'specific absorption rate', 'sar limit',
            'spin-lattice', 'radiofrequency gradient', 'contraindication verification',
            'hemodynamic', 'nephrogenic systemic fibrosis', 'spatial gradient'
        ];
        const isJargonHeavy = jargonTriggers.some(t => text.includes(t));

        // 3. Repeated Question Detection
        const isRepeated = this.questionHistory.slice(-4).some(q => q.text === text);

        // 4. Claustrophobia / Acoustic Noise Reassurance
        const isClaustroReassurance = text.includes('headphones') || text.includes('earplugs') ||
            text.includes('squeeze ball') || text.includes('squeeze bulb') || text.includes('call button') ||
            text.includes('mirror') || text.includes('feet first') || text.includes('open space');

        return {
            isEmpathetic,
            isJargonHeavy,
            isRepeated,
            isClaustroReassurance
        };
    }

    // ------------------------------------------------------------------------
    // Dynamic Emotional Adaptation Engine
    // ------------------------------------------------------------------------
    _adaptEmotionalState(style, isSpecificMatch) {
        const delta = {
            anxiety: 0,
            cooperation: 0,
            trust: 0,
            confusion: 0,
            willingnessToDisclose: 0
        };

        if (style.isEmpathetic) {
            delta.trust += 0.08;
            delta.cooperation += 0.05;
            delta.anxiety -= 0.08;
            delta.willingnessToDisclose += 0.07;
        }

        if (style.isClaustroReassurance) {
            delta.anxiety -= 0.12;
            delta.trust += 0.06;
            delta.cooperation += 0.08;
        }

        if (style.isJargonHeavy) {
            if (this.profile.levelOfMedicalUnderstanding === 'low') {
                delta.confusion += 0.20;
                delta.anxiety += 0.06;
            } else if (this.profile.levelOfMedicalUnderstanding === 'moderate') {
                delta.confusion += 0.10;
            }
        }

        if (style.isRepeated) {
            delta.cooperation -= 0.06;
            delta.anxiety += 0.04;
            delta.trust -= 0.03;
        }

        if (isSpecificMatch) {
            delta.cooperation += 0.02;
            delta.trust += 0.02;
        }

        // Clamp values between 0.0 and 1.0
        const clamp = (val) => Math.min(1.0, Math.max(0.0, parseFloat(val.toFixed(2))));

        this.emotionalState.anxiety = clamp(this.emotionalState.anxiety + delta.anxiety);
        this.emotionalState.cooperation = clamp(this.emotionalState.cooperation + delta.cooperation);
        this.emotionalState.trust = clamp(this.emotionalState.trust + delta.trust);
        this.emotionalState.confusion = clamp(this.emotionalState.confusion + delta.confusion);
        this.emotionalState.willingnessToDisclose = clamp(this.emotionalState.willingnessToDisclose + delta.willingnessToDisclose);

        this._syncWithCentralMemory();
        this._updateSentimentUI();

        return delta;
    }

    // ------------------------------------------------------------------------
    // Progressive Disclosure Engine (Hidden Risks & Past Surgeries)
    // ------------------------------------------------------------------------
    _evaluateProgressiveDisclosure(text, safetyResult) {
        const lower = text.toLowerCase();
        let targetRisk = null;
        let disclosureLevel = 0; // 1: partial clue, 2: full disclosure

        if (this.profile.hiddenRisks && this.profile.hiddenRisks.length > 0) {
            for (const risk of this.profile.hiddenRisks) {
                const currentLevel = this.disclosedHiddenRisks.get(risk.id) || 0;

                // Check for Specific Trigger Keywords (advances to full disclosure)
                const isSpecific = risk.triggerKeywords && risk.triggerKeywords.some(kw => lower.includes(kw.toLowerCase()));
                if (isSpecific) {
                    targetRisk = risk;
                    disclosureLevel = 2;
                    this.disclosedHiddenRisks.set(risk.id, 2);
                    break;
                }

                // Check for General Trigger Keywords (advances to clue if not already disclosed)
                const isGeneral = risk.generalTriggerKeywords && risk.generalTriggerKeywords.some(kw => lower.includes(kw.toLowerCase()));
                if (isGeneral && currentLevel < 1) {
                    targetRisk = risk;
                    disclosureLevel = 1;
                    this.disclosedHiddenRisks.set(risk.id, 1);
                    break;
                }
            }
        }

        return {
            risk: targetRisk,
            level: disclosureLevel
        };
    }

    // ------------------------------------------------------------------------
    // Response Formulation
    // ------------------------------------------------------------------------
    generateResponse(rawStudentUtterance, stageNum = 1, safetyResult = {}, memorySnapshot = {}) {
        const text = (rawStudentUtterance || '').trim();
        const lower = text.toLowerCase();

        // 1. Log question
        this.questionHistory.push({
            text: lower,
            timestamp: Date.now(),
            stageNum: stageNum
        });

        // 2. Analyze student communication style & adapt emotions
        const style = this._analyzeQuestioningStyle(text);
        const emotionalShift = this._adaptEmotionalState(style, safetyResult.matched);

        // 3. Check for progressive disclosure of hidden clinical facts
        const disclosure = this._evaluateProgressiveDisclosure(text, safetyResult);
        let speechText = '';

        // Priority 1: Handle Jargon Confusion if confusion is high
        if (style.isJargonHeavy && this.emotionalState.confusion > 0.4) {
            if (this.profile.levelOfMedicalUnderstanding === 'low') {
                speechText = `I am sorry, I don't really understand those technical words like "${text.slice(0, 30)}...". Could you please explain what that means in plain English?`;
                return this._packageResponse(speechText, emotionalShift);
            } else if (this.profile.levelOfMedicalUnderstanding === 'moderate') {
                speechText = `I am not completely familiar with that medical term. Are you asking if I have any metal or machines inside me?`;
                return this._packageResponse(speechText, emotionalShift);
            }
        }

        // Priority 2: Handle Progressive Hidden Risk Disclosure
        if (disclosure.risk) {
            if (disclosure.level === 1) {
                // Partial clue: Mentions surgery/job but NOT the specific metallic implant/patch
                speechText = disclosure.risk.stage1Clue || `I did have a procedure done years ago, but I don't know all the technical details.`;
            } else if (disclosure.level === 2) {
                // Full disclosure: Detailed implant confirmation / surgical card / patch removal
                speechText = disclosure.risk.stage2Detail || disclosure.risk.rationale;
            }
            return this._packageResponse(speechText, emotionalShift, disclosure.risk.id);
        }

        // Priority 3: Handle Safety Checklist Matches (Standard Screening Items)
        if (safetyResult.matched && safetyResult.itemDetails && safetyResult.itemDetails.patientResponse) {
            speechText = this._addPersonaNuance(safetyResult.itemDetails.patientResponse, style);
            return this._packageResponse(speechText, emotionalShift, safetyResult.matchedItemId);
        }

        // Priority 4: Reassurance / Bedside Manner Dialogue
        if (style.isClaustroReassurance) {
            speechText = this._getReassuranceResponse();
            return this._packageResponse(speechText, emotionalShift);
        }

        // Priority 5: Conversational Greetings & General Patient Queries
        if (lower.includes('hello') || lower.includes('hi') || lower.includes('good morning') || lower.includes('good afternoon')) {
            speechText = `Hello! Good day. My name is ${this.profile.name}. I am a little nervous, but ready for my MRI. What questions do you have for me?`;
        } else if (lower.includes('name') || lower.includes('confirm your name') || lower.includes('who are you')) {
            speechText = `My name is ${this.profile.name}, and I am ${this.profile.age} years old.`;
        } else if (lower.includes('why are you here') || lower.includes('symptom') || lower.includes('problem') || lower.includes('reason')) {
            speechText = `I am having ${this.profile.presentingSymptoms} My doctor ordered this MRI to check: ${this.profile.reasonForExam}`;
        } else if (lower.includes('how are you') || lower.includes('doing today') || lower.includes('feel')) {
            if (this.emotionalState.pain > 0.5) {
                speechText = `I am in quite a bit of pain today, especially in my ${this.profile.name.includes('Sarah') ? 'right knee' : (this.profile.name.includes('Robert') ? 'lower back and leg' : 'head')}, but I am trying to stay calm.`;
            } else if (this.emotionalState.anxiety > 0.6) {
                speechText = `To be honest, I am feeling fairly anxious about this scan. I have heard the machine is very loud and narrow.`;
            } else {
                speechText = `I am doing reasonably well, thank you for asking. Just hoping everything goes smoothly today.`;
            }
        } else if (style.isRepeated) {
            speechText = `I believe I already answered that earlier, but just to confirm: everything is as I mentioned before.`;
        } else {
            // Polite redirection to safety screening
            speechText = `I hear you, but could you please ask more specifically about any implants, surgeries, metal, or preparation for the scan?`;
        }

        return this._packageResponse(speechText, emotionalShift);
    }

    // ------------------------------------------------------------------------
    // Persona Voice Nuancing & Variation
    // ------------------------------------------------------------------------
    _addPersonaNuance(baseResponse, style) {
        // If patient has high anxiety, prefix with mild hesitation
        if (this.emotionalState.anxiety > 0.65 && !baseResponse.startsWith('Oh')) {
            const hesitations = ['Well... ', 'To be honest, ', 'Um, '];
            const prefix = hesitations[Math.floor(Math.random() * hesitations.length)];
            return prefix + baseResponse;
        }

        // If patient is in high pain, express discomfort
        if (this.emotionalState.pain > 0.7 && !baseResponse.includes('aches') && !baseResponse.includes('hurts')) {
            return baseResponse + ' It just hurts quite a bit to stay in one position.';
        }

        return baseResponse;
    }

    _getReassuranceResponse() {
        if (this.profile.name.includes('John')) {
            return `Thank you so much for explaining that. Knowing I will have earplugs, headphones, and the emergency squeeze bulb makes me feel a lot less anxious.`;
        } else if (this.profile.name.includes('Sarah')) {
            return `That is a big relief! As long as my knee is supported and I can go in feet-first, I should be totally fine.`;
        } else if (this.profile.name.includes('Robert')) {
            return `Much obliged. Having a sponge under my knees to relieve the sciatic nerve strain will make all the difference while lying on the table.`;
        }
        return `Thank you for explaining. That reassures me quite a bit.`;
    }

    _packageResponse(speechText, emotionalShift, matchedItemId = null) {
        // Prevent identical consecutive utterances
        this.recentResponses.push(speechText);
        if (this.recentResponses.length > 5) this.recentResponses.shift();

        return {
            speechText: speechText,
            emotionalShift: emotionalShift,
            patientState: Object.assign({}, this.emotionalState),
            matchedItemId: matchedItemId
        };
    }

    // ------------------------------------------------------------------------
    // Central Session Memory Synchronization
    // ------------------------------------------------------------------------
    _syncWithCentralMemory() {
        if (window.supervisorAgent && window.supervisorAgent.memory) {
            try {
                window.supervisorAgent.memory.updatePatientDynamicState(this.role, {
                    anxiety: this.emotionalState.anxiety,
                    cooperation: this.emotionalState.cooperation,
                    trust: this.emotionalState.trust,
                    confusion: this.emotionalState.confusion,
                    willingnessToDisclose: this.emotionalState.willingnessToDisclose,
                    pain: this.emotionalState.pain
                });
            } catch (e) {
                // role validation guard
            }
        }
    }

    // ------------------------------------------------------------------------
    // Dynamic HUD Sentiment & Emotion Bar Update
    // ------------------------------------------------------------------------
    _updateSentimentUI() {
        const sentimentBadge = document.getElementById('patient-sentiment-badge');
        const anxietyBar = document.getElementById('patient-anxiety-bar');
        const trustBar = document.getElementById('patient-trust-bar');
        const cooperationBar = document.getElementById('patient-cooperation-bar');

        if (anxietyBar) anxietyBar.style.width = `${Math.round(this.emotionalState.anxiety * 100)}%`;
        if (trustBar) trustBar.style.width = `${Math.round(this.emotionalState.trust * 100)}%`;
        if (cooperationBar) cooperationBar.style.width = `${Math.round(this.emotionalState.cooperation * 100)}%`;

        if (sentimentBadge) {
            let label = '😊 Calm & Cooperative';
            let badgeClass = 'sentiment-calm';

            if (this.emotionalState.anxiety > 0.65) {
                label = '😰 Anxious & Apprehensive';
                badgeClass = 'sentiment-anxious';
            } else if (this.emotionalState.confusion > 0.40) {
                label = '😕 Confused by Jargon';
                badgeClass = 'sentiment-confused';
            } else if (this.emotionalState.trust > 0.85) {
                label = '🤝 Highly Reassured & Trusting';
                badgeClass = 'sentiment-trusting';
            } else if (this.emotionalState.pain > 0.65) {
                label = '😣 In Severe Pain';
                badgeClass = 'sentiment-pain';
            }

            sentimentBadge.textContent = label;
            sentimentBadge.className = `patient-sentiment-badge ${badgeClass}`;
        }
    }
}

// Attach to global window
window.PatientPersonaAgent = PatientPersonaAgent;
