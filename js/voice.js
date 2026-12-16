// js/voice.js - Web Speech API Voice Interaction Engine for MRI Simulation
class VoiceEngine {
    constructor() {
        this.recognition = null;
        this.isListening = false;
        this.synthesis = window.speechSynthesis;
        this.currentPatient = null;
        this.activeChecklist = [];
        this.voiceObjectives = [];
        this.onChecklistMatch = null;
        this.onObjectiveMatch = null;
        this.onSpeechResult = null;
        this.onSpeechStart = null;
        this.onSpeechEnd = null;
        this.supported = false;

        this.initRecognition();
    }

    initRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            this.supported = true;
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = true;
            this.recognition.interimResults = true;
            this.recognition.lang = 'en-US';

            this.recognition.onstart = () => {
                this.isListening = true;
                if (this.onSpeechStart) this.onSpeechStart();
                if (window.soundManager) window.soundManager.playMicOpen();
            };

            this.recognition.onresult = (event) => {
                let interimTranscript = '';
                let finalTranscript = '';

                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }

                if (interimTranscript && this.onSpeechResult) {
                    this.onSpeechResult(interimTranscript, false);
                }

                if (finalTranscript) {
                    if (this.onSpeechResult) {
                        this.onSpeechResult(finalTranscript, true);
                    }
                    this.processTranscript(finalTranscript);
                }
            };

            this.recognition.onerror = (event) => {
                console.warn('Speech recognition status/error:', event.error);
                if (event.error === 'not-allowed') {
                    this.isListening = false;
                    if (this.onSpeechEnd) this.onSpeechEnd('Microphone permission blocked. Click Quick-Chips or allow mic in browser address bar.');
                }
            };

            this.recognition.onend = () => {
                // Keep listening if user kept it active
                if (this.isListening) {
                    try {
                        this.recognition.start();
                    } catch (e) {
                        this.isListening = false;
                        if (this.onSpeechEnd) this.onSpeechEnd();
                    }
                } else {
                    if (this.onSpeechEnd) this.onSpeechEnd();
                    if (window.soundManager) window.soundManager.playMicClose();
                }
            };
        } else {
            console.warn('Web Speech API Recognition not supported in this browser engine.');
            this.supported = false;
        }
    }

    startListening() {
        if (!this.supported || !this.recognition) {
            alert('Web Speech API is not supported in this browser. Please use Google Chrome or Microsoft Edge, or use the Clinical Voice Assistant chips below!');
            return false;
        }
        if (this.isListening) return true;
        try {
            this.isListening = true;
            this.recognition.start();
            return true;
        } catch (e) {
            console.error('Failed to start recognition:', e);
            this.isListening = false;
            return false;
        }
    }

    stopListening() {
        if (!this.recognition) return;
        this.isListening = false;
        try {
            this.recognition.stop();
        } catch (e) {
            // ignore
        }
    }

    toggleListening() {
        if (this.isListening) {
            this.stopListening();
            return false;
        } else {
            return this.startListening();
        }
    }

    setPatient(patientAvatar, patientBio) {
        this.currentPatientAvatar = patientAvatar;
        this.currentPatientBio = patientBio;
    }

    setStageChecklist(checklist, objectives = []) {
        this.activeChecklist = checklist;
        this.voiceObjectives = objectives;
    }

    processTranscript(text) {
        const lower = text.toLowerCase().trim();
        console.log('Voice Transcribed:', lower);

        // Weight & Height Inquiry: Respond directly with patient's exact weight (kg) and height (cm)
        if (/\b(weight|weigh|heavy|kg|kilogram|height|tall|cm|centimeter|centimetre|how tall|how heavy)\b/i.test(lower)) {
            const sm = window.stageManager;
            const c = sm ? sm.currentCase : null;
            const demo = (c && c.patient && c.patient.demographics) ? c.patient.demographics : null;
            if (demo && demo.weightKg && demo.heightCm) {
                const isPaed = !!(c && c.isPaediatric && c.guardian);
                const resp = isPaed
                    ? `${c.guardian.name} (${c.guardian.relation}): "${c.patient.name}'s weight is ${demo.weightKg} kg and height is ${demo.heightCm} cm."`
                    : `My weight is ${demo.weightKg} kg and my height is ${demo.heightCm} cm.`;
                this.speakPatientResponse(resp);
                if (isPaed && sm.guardian && sm.guardian.group.visible) {
                    sm.guardian.showSpeechBubble(`${demo.weightKg} kg, ${demo.heightCm} cm!`, 4500);
                }
                return;
            }
        }

        // Contrast Cases (Case 2, Case 5, Case 9): Immediately pop up Doctor's Blood Test Result (eGFR)
        // whenever the student asks about eGFR, serum creatinine, kidney/renal function, or blood test!
        if (window.stageManager && window.stageManager.currentCase && window.stageManager.currentCase.isContrast) {
            const asksRenal = /\b(egfr|gfr|creatinine|blood test|renal|kidney|lab result|lab report)\b/i.test(lower);
            if (asksRenal) {
                setTimeout(() => {
                    if (window.stageManager && typeof window.stageManager.openBloodTestModal === 'function') {
                        window.stageManager.openBloodTestModal();
                    }
                }, 450);
            }
        }

        // Notify Supervisor Agent and enforce session state boundaries
        if (window.supervisorAgent && window.supervisorAgent.memory) {
            if (window.supervisorAgent.memory.status !== 'active') {
                console.warn('[VoiceEngine] Input rejected: Simulation session is concluded or expired.');
                if (window.showBanner) {
                    window.showBanner('Interview session has concluded. Further inputs are locked.', 'banner-warning', 3000);
                }
                return;
            }
            const stageNum = window.stageManager ? window.stageManager.currentStageNum : 1;
            const result = window.supervisorAgent.processStudentUtterance(text, stageNum);

            if (result && result.status === 'processed') {
                // If safety orchestrator detected a match, trigger StageManager callbacks
                if (result.safetyResult && result.safetyResult.matched && result.safetyResult.itemDetails) {
                    const item = result.safetyResult.itemDetails;
                    if (stageNum === 3 && this.onObjectiveMatch) {
                        this.onObjectiveMatch(item);
                    } else if (this.onChecklistMatch) {
                        this.onChecklistMatch(item);
                    }
                }
                // Speak the persona-generated nuanced dialogue response
                if (result.personaResponse && result.personaResponse.speechText) {
                    this.speakPatientResponse(result.personaResponse.speechText);
                }
                return;
            }
        }

        let matchedAny = false;

        // 1. Check Voice Objectives (Stage 3 positioning actions)
        if (this.voiceObjectives && this.voiceObjectives.length > 0) {
            for (const obj of this.voiceObjectives) {
                if (!obj.done) {
                    const match = obj.keywords.some(kw => lower.includes(kw.toLowerCase()));
                    if (match) {
                        obj.done = true;
                        matchedAny = true;
                        if (this.onObjectiveMatch) {
                            this.onObjectiveMatch(obj);
                        }
                        this.speakPatientResponse(obj.patientResponse);
                        break;
                    }
                }
            }
        }

        // 2. Check Stage Checklist items (Safety & Zone II metal screening)
        if (!matchedAny && this.activeChecklist && this.activeChecklist.length > 0) {
            for (const item of this.activeChecklist) {
                if (!item.cleared) {
                    const match = item.keywords.some(kw => lower.includes(kw.toLowerCase()));
                    if (match) {
                        item.cleared = true;
                        matchedAny = true;
                        if (this.onChecklistMatch) {
                            this.onChecklistMatch(item);
                        }
                        this.speakPatientResponse(item.patientResponse);
                        break;
                    }
                }
            }
        }

        // 3. Fallback conversation if patient was greeted or asked something not on checklist
        if (!matchedAny) {
            if (lower.includes('hello') || lower.includes('hi') || lower.includes('good morning') || lower.includes('good afternoon')) {
                const greeting = `Hello! Good day. I am ready for my examination. What questions do you have for me?`;
                this.speakPatientResponse(greeting);
            } else if (lower.includes('name') || lower.includes('who are you') || lower.includes('confirm your name') || lower.includes('date of birth') || lower.includes('dob')) {
                const pName = this.currentPatientBio ? this.currentPatientBio.name : 'the patient';
                const pDob = (this.currentPatientBio && this.currentPatientBio.dob) ? ` and my date of birth is ${this.currentPatientBio.dob}` : '';
                const nameResp = `Yes, my name is ${pName}${pDob}.`;
                this.speakPatientResponse(nameResp);
            } else if (lower.includes('ready') || lower.includes('how are you') || lower.includes('doing today')) {
                this.speakPatientResponse('I am feeling alright, just hoping everything goes smoothly and safely today.');
            } else {
                // Polite prompt to ask specific safety screening questions
                this.speakPatientResponse("I heard you, but could you please ask more specifically about any implants, metal, or procedures?");
            }
        }
    }

    speakPatientResponse(text) {
        if (!text) return;
        const patientName = (this.currentPatientBio && this.currentPatientBio.name) ? this.currentPatientBio.name : 'Patient';

        console.log(`[VoiceEngine] Patient speaking: "${text}"`);
        const displayDuration = Math.max(5500, Math.min(11000, text.length * 85));

        // 1. Immediately show 3D Speech Bubble floating right above patient avatar in the scene
        if (this.currentPatientAvatar) {
            this.currentPatientAvatar.setSpeaking(true);
            this.currentPatientAvatar.showSpeechBubble(text, displayDuration);
        }

        // 2. Immediately show the on-screen Subtitle Caption Box
        if (window.showSubtitle) {
            window.showSubtitle(`Patient: ${patientName}`, text);
        }

        // 3. Immediately display on the HUD live transcript
        const transcriptEl = document.getElementById('live-transcript-text');
        if (transcriptEl) {
            transcriptEl.innerHTML = `<span class="speaker-tag" style="color: #38bdf8;">Patient (${patientName}):</span> "${text}"`;
            transcriptEl.className = 'transcript-content transcript-final';
        }

        // 4. Speak audibly via SpeechSynthesis
        if (!this.synthesis) {
            return;
        }

        try {
            // Cancel previous speaking
            this.synthesis.cancel();
            if (this.synthesis.paused) {
                this.synthesis.resume();
            }

            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 1.0;
            utterance.pitch = (this.currentPatientBio && this.currentPatientBio.gender === 'Female') ? 1.15 : 0.95;

            // Try to pick an appropriate English voice
            const voices = this.synthesis.getVoices();
            const preferredVoice = voices.find(v =>
                v.lang.startsWith('en') &&
                ((this.currentPatientBio && this.currentPatientBio.gender === 'Female') ?
                    (v.name.includes('Female') || v.name.includes('Zira') || v.name.includes('Samantha') || v.name.includes('Victoria')) :
                    (v.name.includes('Male') || v.name.includes('David') || v.name.includes('George') || v.name.includes('Alex')))
            ) || voices.find(v => v.lang.startsWith('en'));

            if (preferredVoice) {
                utterance.voice = preferredVoice;
            }

            utterance.onend = () => {
                if (this.currentPatientAvatar) {
                    this.currentPatientAvatar.setSpeaking(false);
                }
            };

            utterance.onerror = (e) => {
                console.warn('Speech synthesis note:', e);
                if (this.currentPatientAvatar) {
                    this.currentPatientAvatar.setSpeaking(false);
                }
            };

            this.synthesis.speak(utterance);
        } catch (e) {
            console.warn('Speech synthesis call failed:', e);
        }
    }
}

window.VoiceEngine = VoiceEngine;
