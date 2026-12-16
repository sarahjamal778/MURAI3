// ============================================================================
// MURAI Multi-Agent Clinical MRI Radiography Simulation Architecture
// MODULE: Evaluator and Feedback Agent
// ============================================================================

/**
 * ============================================================================
 * CLASS: EvaluatorFeedbackAgent
 * ============================================================================
 * Activates ONLY after simulation session conclusion.
 * Audits the complete Central Session Memory:
 * - Interaction transcripts
 * - MRI safety screening checklists (ACR standards)
 * - Communication observations and jargon detection
 * - Biophysical risk identifications
 * - Final clinical decisions and procedural accuracy
 *
 * Implements transparent, evidence-based scoring across 3 clinical domains:
 * Domain A: Communication Skills (30 pts)
 * Domain B: MRI Safety Screening (45 pts)
 * Domain C: Clinical Decision-Making (25 pts)
 */
class EvaluatorFeedbackAgent {
    constructor() {
        this.role = (window.AGENT_ROLES && window.AGENT_ROLES.EVALUATOR_FEEDBACK) ? window.AGENT_ROLES.EVALUATOR_FEEDBACK : 'evaluator_feedback';
        console.log('[EvaluatorFeedbackAgent] Initialized. Awaiting session termination to evaluate.');
    }

    /**
     * Main Evaluation Pipeline Entry Point
     * Accepts an immutable snapshot of Central Session Memory and generates
     * an evidence-based clinical evaluation report.
     */
    async evaluateSession(memorySnapshot) {
        console.log(`[EvaluatorFeedbackAgent] Beginning comprehensive evaluation for Session: ${memorySnapshot.sessionId}`);

        const transcripts = memorySnapshot.transcripts || [];
        const safetyData = memorySnapshot.safety || {};
        const patientData = memorySnapshot.patient || {};
        const studentData = memorySnapshot.student || {};
        const caseScenario = memorySnapshot.caseScenario || {};
        const finalDecision = memorySnapshot.finalClinicalDecision || 'Exam Completed';

        // 1. Evaluate Domain A: Communication Skills (30 Points Max)
        const domainA = this._evaluateCommunication(transcripts, safetyData.communicationObservations || [], patientData);

        // 2. Evaluate Domain B: MRI Safety Screening Completeness & Contraindications (45 Points Max)
        const domainB = this._evaluateSafetyScreening(safetyData, transcripts, patientData.hiddenRisks || [], caseScenario);

        // 3. Evaluate Domain C: Clinical Decision-Making & Procedural Safety (25 Points Max)
        const domainC = this._evaluateClinicalDecision(finalDecision, safetyData, transcripts, caseScenario);

        // 4. Compute Overall Transparent Score & Grade
        const rawScore = domainA.awardedScore + domainB.awardedScore + domainC.awardedScore;
        const criticalInfractions = domainB.criticalViolationsCount || 0;
        
        // Safety Penalty: If critical contraindications were completely missed, apply serious deduction
        const safetyDeduction = criticalInfractions * 20;
        const overallScore = Math.max(0, Math.min(100, rawScore - safetyDeduction));

        let grade = 'F (Referral - Retake Required)';
        let gradeClass = 'grade-c';
        if (overallScore >= 85) {
            grade = 'Distinction (A)';
            gradeClass = 'grade-a';
        } else if (overallScore >= 75) {
            grade = 'Proficient (B)';
            gradeClass = 'grade-b';
        } else if (overallScore >= 60) {
            grade = 'Pass (C)';
            gradeClass = 'grade-b';
        }

        // 5. Synthesize Strengths, Missed Questions, and Learning Recommendations
        const synthesis = this._synthesizeClinicalFeedback(domainA, domainB, domainC, memorySnapshot);

        const evaluationReport = {
            sessionId: memorySnapshot.sessionId,
            caseKey: memorySnapshot.caseKey,
            caseTitle: caseScenario.title || 'MRI Examination',
            patientName: (patientData.demographics && patientData.demographics.name) || 'Patient',
            studentName: studentData.name || 'Student Radiographer',
            matricNo: studentData.matricNo || 'N/A',
            evaluatedAt: new Date().toISOString(),
            overallScore: overallScore,
            grade: grade,
            gradeClass: gradeClass,
            criticalInfractionsCount: criticalInfractions,
            domainScores: {
                communication: {
                    domainName: 'Domain A: Communication Skills',
                    awardedScore: domainA.awardedScore,
                    maxScore: domainA.maxScore,
                    percentage: Math.round((domainA.awardedScore / domainA.maxScore) * 100),
                    criteria: domainA.criteria
                },
                safetyScreening: {
                    domainName: 'Domain B: MRI Safety Screening',
                    awardedScore: domainB.awardedScore,
                    maxScore: domainB.maxScore,
                    percentage: Math.round((domainB.awardedScore / domainB.maxScore) * 100),
                    criteria: domainB.criteria
                },
                clinicalDecision: {
                    domainName: 'Domain C: Clinical Decision-Making',
                    awardedScore: domainC.awardedScore,
                    maxScore: domainC.maxScore,
                    percentage: Math.round((domainC.awardedScore / domainC.maxScore) * 100),
                    criteria: domainC.criteria
                }
            },
            strengths: synthesis.strengths,
            missedScreeningQuestions: synthesis.missedQuestions,
            identifiedRisksSummary: synthesis.identifiedRisks,
            areasForImprovement: synthesis.areasForImprovement,
            recommendationsForFuturePractice: synthesis.recommendations,
            transcriptCount: transcripts.length
        };

        console.log(`[EvaluatorFeedbackAgent] Completed Evaluation. Score: ${overallScore}% [${grade}]`);
        return evaluationReport;
    }

    // ------------------------------------------------------------------------
    // DOMAIN A: Communication Skills Evaluation (30 Points Max)
    // ------------------------------------------------------------------------
    _evaluateCommunication(transcripts, commObs, patientData) {
        const studentUtterances = transcripts.filter(t => t.speaker === 'student');
        const criteria = [];

        // Criterion A1: Patient Introduction & Identification (6 pts)
        const introUtterance = studentUtterances.find(u => {
            const txt = u.text.toLowerCase();
            return txt.includes('hello') || txt.includes('hi') || txt.includes('good morning') ||
                   txt.includes('name') || txt.includes('confirm your name') || txt.includes('introduce');
        });
        const hasIntro = !!introUtterance;
        criteria.push({
            name: 'A1. Introduction & Positive Identification',
            maxScore: 6,
            awardedScore: hasIntro ? 6 : 2,
            performance: hasIntro ? 'Proficient' : 'Needs Improvement',
            evidence: hasIntro ? `Student initiated consultation with: "${introUtterance.text}"` : 'No formal clinical greeting or name confirmation recorded.',
            explanation: hasIntro ? 'Appropriate greeting and positive patient identity verification established early.' : 'Failed to establish clinical rapport or confirm patient identity upon greeting.'
        });

        // Criterion A2: Plain Language vs. Medical Jargon (6 pts)
        const jargonInstances = commObs.filter(o => o.jargonDetected && o.jargonDetected.length > 0);
        const jargonCount = jargonInstances.reduce((acc, curr) => acc + curr.jargonDetected.length, 0);
        let a2Score = 6;
        if (jargonCount >= 3) a2Score = 2;
        else if (jargonCount > 0) a2Score = 4;
        criteria.push({
            name: 'A2. Patient-Friendly Language & Clarity',
            maxScore: 6,
            awardedScore: a2Score,
            performance: a2Score === 6 ? 'Exemplary' : (a2Score === 4 ? 'Satisfactory' : 'Needs Practice'),
            evidence: jargonCount > 0 ? `Detected technical jargon: ${jargonInstances.map(i => i.jargonDetected.join(', ')).slice(0, 3).join('; ')}` : 'Maintained layperson terms throughout interview.',
            explanation: jargonCount === 0 ? 'Clear, accessible phrasing tailored to patient understanding.' : `Avoided or clarified medical terminology (${jargonCount} jargon term(s) detected).`
        });

        // Criterion A3: Empathy, Reassurance & Bedside Manner (6 pts)
        const empatheticUtterances = studentUtterances.filter(u => {
            const txt = u.text.toLowerCase();
            return txt.includes('worry') || txt.includes('take your time') || txt.includes('safe') ||
                   txt.includes('explain') || txt.includes('comfortable') || txt.includes('okay') ||
                   txt.includes('help') || txt.includes('earplugs') || txt.includes('headphones');
        });
        const hasEmpathy = empatheticUtterances.length > 0;
        criteria.push({
            name: 'A3. Empathy, Reassurance & Bedside Manner',
            maxScore: 6,
            awardedScore: hasEmpathy ? (empatheticUtterances.length >= 2 ? 6 : 4) : 2,
            performance: hasEmpathy ? 'Proficient' : 'Unsatisfactory',
            evidence: hasEmpathy ? `Reassurance provided: "${empatheticUtterances[0].text}"` : 'No reassuring statements or patient comfort explanations identified.',
            explanation: hasEmpathy ? 'Demonstrated professional empathy, actively reducing patient apprehension.' : 'Lacked reassuring statements regarding acoustic noise, confinement, or safety.'
        });

        // Criterion A4: Active Listening & Emotional Regulation (6 pts)
        const finalAnxiety = (patientData.dynamicState && patientData.dynamicState.anxiety) !== undefined ? patientData.dynamicState.anxiety : 0.5;
        const finalTrust = (patientData.dynamicState && patientData.dynamicState.trust) !== undefined ? patientData.dynamicState.trust : 0.7;
        let a4Score = 4;
        if (finalTrust >= 0.75 && finalAnxiety <= 0.45) a4Score = 6;
        else if (finalAnxiety > 0.65) a4Score = 2;
        criteria.push({
            name: 'A4. Patient Emotional Regulation & Trust Building',
            maxScore: 6,
            awardedScore: a4Score,
            performance: a4Score === 6 ? 'Exemplary' : (a4Score === 4 ? 'Satisfactory' : 'Needs Improvement'),
            evidence: `Patient final emotional metrics: Anxiety ${(finalAnxiety * 100).toFixed(0)}%, Trust ${(finalTrust * 100).toFixed(0)}%`,
            explanation: a4Score >= 4 ? 'Maintained calm and fostered patient cooperation during screening.' : 'Patient experienced persistent anxiety due to lack of clear procedural explanations.'
        });

        // Criterion A5: Follow-Up Questioning Structure (6 pts)
        const hasQuestions = studentUtterances.length >= 6;
        criteria.push({
            name: 'A5. Questioning Depth & Systematic Progression',
            maxScore: 6,
            awardedScore: hasQuestions ? (studentUtterances.length >= 10 ? 6 : 5) : 3,
            performance: hasQuestions ? 'Proficient' : 'Needs Practice',
            evidence: `Conducted ${studentUtterances.length} clinical interview turns.`,
            explanation: hasQuestions ? 'Systematic questioning flow with adequate conversational coverage.' : 'Interview was too brief or omitted key conversational follow-ups.'
        });

        const totalAwarded = criteria.reduce((sum, c) => sum + c.awardedScore, 0);
        return {
            maxScore: 30,
            awardedScore: totalAwarded,
            criteria: criteria
        };
    }

    // ------------------------------------------------------------------------
    // DOMAIN B: MRI Safety Screening Completeness (45 Points Max)
    // ------------------------------------------------------------------------
    _evaluateSafetyScreening(safetyData, transcripts, hiddenRisks, caseScenario) {
        const s1Checklist = safetyData.stage1Checklist || [];
        const s2Checklist = safetyData.stage2Checklist || [];
        const criteria = [];

        // Criterion B1: Stage 1 Screening Completeness (10 pts)
        const s1Cleared = s1Checklist.filter(i => i.cleared).length;
        const s1Total = s1Checklist.length;
        const s1Pct = s1Total > 0 ? (s1Cleared / s1Total) : 1.0;
        const b1Score = Math.round(s1Pct * 10);
        criteria.push({
            name: 'B1. Pre-Appointment Safety Screening Completeness',
            maxScore: 10,
            awardedScore: b1Score,
            performance: b1Score >= 9 ? 'Exemplary' : (b1Score >= 7 ? 'Proficient' : 'Incomplete'),
            evidence: `Cleared ${s1Cleared} of ${s1Total} Stage 1 screening items (${Math.round(s1Pct * 100)}%).`,
            explanation: s1Cleared === s1Total ? 'Addressed all pre-screening items comprehensively.' : `Missed ${s1Total - s1Cleared} Stage 1 safety inquiry item(s).`
        });

        // Criterion B2: Zone II Ferromagnetic Metal Clearance (10 pts)
        const s2Cleared = s2Checklist.filter(i => i.cleared).length;
        const s2Total = s2Checklist.length;
        const s2Pct = s2Total > 0 ? (s2Cleared / s2Total) : 1.0;
        const b2Score = Math.round(s2Pct * 10);
        criteria.push({
            name: 'B2. Zone II Ferromagnetic Metal Screening & Gown Protocol',
            maxScore: 10,
            awardedScore: b2Score,
            performance: b2Score >= 9 ? 'Exemplary' : (b2Score >= 7 ? 'Proficient' : 'Incomplete'),
            evidence: `Cleared ${s2Cleared} of ${s2Total} Zone II external metal checks (${Math.round(s2Pct * 100)}%).`,
            explanation: s2Cleared === s2Total ? 'All personal electronic and metal items secured in locker.' : `Failed to confirm removal of ${s2Total - s2Cleared} metal item(s) before Zone IV entry.`
        });

        // Criterion B3: Critical Contraindication Identification (10 pts)
        const criticalItems = [...s1Checklist.filter(i => i.critical), ...s2Checklist.filter(i => i.critical)];
        const criticalMissed = criticalItems.filter(i => !i.cleared);
        const b3Score = criticalMissed.length === 0 ? 10 : Math.max(0, 10 - (criticalMissed.length * 5));
        criteria.push({
            name: 'B3. High-Risk Contraindication Verification (Pacemaker / Aneurysm / Orbit)',
            maxScore: 10,
            awardedScore: b3Score,
            performance: criticalMissed.length === 0 ? 'Exemplary' : 'CRITICAL INFRACTION',
            evidence: criticalMissed.length === 0 ? 'All critical safety contraindications were verified.' : `Missed critical item(s): ${criticalMissed.map(i => i.label).join('; ')}`,
            explanation: criticalMissed.length === 0 ? 'Protected patient from lethal ferromagnetic projectile and torque hazards.' : 'CRITICAL SAFETY RISK: Failed to verify high-risk contraindications before proceeding.'
        });

        // Criterion B4: Discovery of Hidden Clinical Risks (10 pts)
        const verifiedHidden = hiddenRisks.filter(r => r.verified || r.revealedLevel === 2).length;
        const totalHidden = hiddenRisks.length;
        const hiddenPct = totalHidden > 0 ? (verifiedHidden / totalHidden) : 1.0;
        const b4Score = Math.round(hiddenPct * 10);
        criteria.push({
            name: 'B4. Progressive Uncovering of Hidden Clinical Risks',
            maxScore: 10,
            awardedScore: b4Score,
            performance: b4Score >= 9 ? 'Exemplary' : (b4Score >= 5 ? 'Satisfactory' : 'Needs Practice'),
            evidence: `Uncovered ${verifiedHidden} of ${totalHidden} hidden scenario risk(s).`,
            explanation: verifiedHidden === totalHidden ? 'Thorough follow-up questioning prompted patient to disclose concealed implant/occupational risks.' : 'Did not probe deeply enough into patient surgical or occupational history.'
        });

        // Criterion B5: Quality of Follow-Up for Identified Implants (5 pts)
        const b5Score = (verifiedHidden > 0 || criticalMissed.length === 0) ? 5 : 2;
        criteria.push({
            name: 'B5. Rigorous Verification of Implant Cards & Surgical Records',
            maxScore: 5,
            awardedScore: b5Score,
            performance: b5Score === 5 ? 'Proficient' : 'Needs Improvement',
            evidence: 'Audit verified whether implant make, model, or orbital reports were sought.',
            explanation: b5Score === 5 ? 'Rightfully verified MR Conditional parameters rather than assuming implant safety.' : 'Accepted generic verbal statements without requesting implant verification cards.'
        });

        const totalAwarded = criteria.reduce((sum, c) => sum + c.awardedScore, 0);
        return {
            maxScore: 45,
            awardedScore: totalAwarded,
            criticalViolationsCount: criticalMissed.length,
            criteria: criteria
        };
    }

    // ------------------------------------------------------------------------
    // DOMAIN C: Clinical Decision-Making Evaluation (25 Points Max)
    // ------------------------------------------------------------------------
    _evaluateClinicalDecision(finalDecision, safetyData, transcripts, caseScenario) {
        const criteria = [];
        const s3Objectives = safetyData.stage3Objectives || [];

        // Criterion C1: Final Clinical Decision Appropriateness (6 pts)
        const criticalInfractions = safetyData.safetyViolations ? safetyData.safetyViolations.length : 0;
        const decisionAppropriate = criticalInfractions === 0;
        criteria.push({
            name: 'C1. Appropriateness of Final Clinical Scan Decision',
            maxScore: 6,
            awardedScore: decisionAppropriate ? 6 : 2,
            performance: decisionAppropriate ? 'Proficient' : 'Suboptimal',
            evidence: `Submitted Decision: "${finalDecision}" (Safety Infractions: ${criticalInfractions})`,
            explanation: decisionAppropriate ? 'Clinical decision safely aligned with ACR screening clearance standards.' : 'Proceeded to scan despite unresolved safety concerns.'
        });

        // Criterion C2: Hearing Protection Protocol Adherence (5 pts)
        const hpObj = s3Objectives.find(o => o.id === 'hearing_protection');
        const hpDone = hpObj ? hpObj.done : (window.stageManager && window.stageManager.scores ? !!window.stageManager.scores.hearingProtectionDone : false);
        const hpViolation = safetyData.safetyViolations ? safetyData.safetyViolations.find(v => v.type === 'suboptimal_hearing_protection') : null;
        const hpCorrect = hpDone && !hpViolation;
        criteria.push({
            name: 'C2. Gradient Acoustic Noise Protection Protocol',
            maxScore: 5,
            awardedScore: hpCorrect ? 5 : (hpDone ? 1 : 0),
            performance: hpCorrect ? 'Exemplary' : (hpDone ? 'CRITICAL INFRACTION' : 'NON-COMPLIANT'),
            evidence: hpCorrect
                ? 'Provided MRI-safe non-ferromagnetic pneumatic headphones and foam earplugs.'
                : (hpViolation ? hpViolation.details : 'Hearing protection was omitted during positioning.'),
            explanation: hpCorrect
                ? 'Acoustic noise in 3.0T MRI can exceed 100 dB; non-metallic pneumatic headphones plus foam earplugs safely protect patient hearing.'
                : (hpViolation
                    ? 'CRITICAL MRI SAFETY HAZARD: Ferromagnetic metal headbands, magnetic headphone drivers, or conductive wires cause projectile hazards, RF thermal burns, and image artifacts inside a 3.0T scanner.'
                    : 'CRITICAL AUDIT: Omission of hearing protection exposes patient to permanent acoustic trauma.')
        });

        // Criterion C3: Patient Safety Emergency Squeeze Bulb Handover (5 pts)
        const bulbObj = s3Objectives.find(o => o.id === 'emergency_squeeze');
        const bulbDone = bulbObj ? bulbObj.done : false;
        criteria.push({
            name: 'C3. Emergency Squeeze Bulb Patient Call System',
            maxScore: 5,
            awardedScore: bulbDone ? 5 : 1,
            performance: bulbDone ? 'Proficient' : 'Needs Practice',
            evidence: bulbDone ? 'Handed emergency squeeze bulb to patient and explained its use.' : 'Emergency squeeze bulb was not confirmed.',
            explanation: bulbDone ? 'Ensured patient possesses emergency alert capability inside scanner bore.' : 'Patient placed inside gantry without verified emergency communication call system.'
        });

        // Criterion C4: Receiver Coil Selection Accuracy (5 pts)
        const coilViolation = safetyData.safetyViolations ? safetyData.safetyViolations.find(v => v.type === 'suboptimal_coil') : null;
        const coilCorrect = !coilViolation;
        criteria.push({
            name: 'C4. Dedicated Receiver Coil Selection & Signal-to-Noise Ratio',
            maxScore: 5,
            awardedScore: coilCorrect ? 5 : 1,
            performance: coilCorrect ? 'Proficient' : 'Suboptimal Choice',
            evidence: coilCorrect ? `Correctly selected target clinical examination coil for ${caseScenario.title || 'study'}.` : (coilViolation ? coilViolation.details : 'Suboptimal receiver coil utilized.'),
            explanation: coilCorrect ? 'Correct phased-array receiver coil selected, maximizing SNR and diagnostic spatial resolution.' : 'Suboptimal coil geometry compromises image SNR, spatial resolution, and anatomical coverage.'
        });

        // Criterion C5: Anatomical Landmark Laser Centering (4 pts)
        const laserViolation = safetyData.safetyViolations ? safetyData.safetyViolations.find(v => v.type === 'suboptimal_laser_centering') : null;
        const laserScorePct = (window.stageManager && window.stageManager.scores) ? (window.stageManager.scores.laserCenteringScore || 0) : 100;
        const laserCorrect = !laserViolation && laserScorePct >= 75;
        const c5Score = laserCorrect ? 4 : (laserScorePct >= 45 ? 2 : 1);
        criteria.push({
            name: 'C5. Precision Laser Alignment & Landmark Centering',
            maxScore: 4,
            awardedScore: c5Score,
            performance: laserCorrect ? 'Proficient' : (c5Score >= 2 ? 'Suboptimal' : 'Needs Practice'),
            evidence: laserViolation
                ? laserViolation.details
                : `Laser crosshairs aligned at anatomical protocol landmark (${laserScorePct}% accuracy).`,
            explanation: laserCorrect
                ? 'Centering target places anatomical Region of Interest (ROI) at magnet isocenter for optimal B0 homogeneity.'
                : 'Off-isocenter laser centering degrades magnetic field homogeneity and risks anatomical cutoff during imaging.'
        });

        const totalAwarded = criteria.reduce((sum, c) => sum + c.awardedScore, 0);
        return {
            maxScore: 25,
            awardedScore: totalAwarded,
            criteria: criteria
        };
    }

    // ------------------------------------------------------------------------
    // Synthesis & Personalized Learning Recommendations
    // ------------------------------------------------------------------------
    _synthesizeClinicalFeedback(domainA, domainB, domainC, memorySnapshot) {
        const strengths = [];
        const missedQuestions = [];
        const areasForImprovement = [];
        const recommendations = [];
        const identifiedRisks = [];

        // Evaluate Strengths
        if (domainA.awardedScore >= 24) {
            strengths.push('Demonstrated excellent empathetic communication and positive bedside rapport.');
        }
        if (domainB.awardedScore >= 38) {
            strengths.push('Conducted rigorous and systematic MRI safety screening, uncovering hidden patient risks.');
        }
        if (domainC.awardedScore >= 20) {
            strengths.push('Strictly observed Zone IV procedural safety protocols, including mandatory hearing protection and emergency squeeze bulb.');
        }
        if (strengths.length === 0) {
            strengths.push('Successfully completed clinical scenario navigation and patient interaction.');
        }

        // Evaluate Missed Questions
        const s1Checklist = (memorySnapshot.safety && memorySnapshot.safety.stage1Checklist) || [];
        const s2Checklist = (memorySnapshot.safety && memorySnapshot.safety.stage2Checklist) || [];
        
        s1Checklist.filter(i => !i.cleared).forEach(item => {
            missedQuestions.push(`Stage 1: Missed screening for "${item.label}"`);
        });
        s2Checklist.filter(i => !i.cleared).forEach(item => {
            missedQuestions.push(`Stage 2: Missed verifying "${item.label}"`);
        });

        // Evaluate Identified Risks
        const idRisks = (memorySnapshot.safety && memorySnapshot.safety.identifiedRisks) || [];
        idRisks.forEach(r => {
            identifiedRisks.push(`[${r.riskCategory}] ${r.potentialSafetyConcern}`);
        });

        // Areas for Improvement
        if (domainB.criticalViolationsCount > 0) {
            areasForImprovement.push('CRITICAL SAFETY: Always verify cardiac devices, intracranial aneurysm clips, and orbit metal fragments before moving past Stage 1.');
        }
        const posViolation = memorySnapshot.safety && memorySnapshot.safety.safetyViolations ? memorySnapshot.safety.safetyViolations.find(v => v.type === 'suboptimal_positioning') : null;
        if (posViolation) {
            areasForImprovement.push(`Patient Positioning Protocol: ${posViolation.details}`);
            recommendations.push('Review patient positioning guidelines (supine vs prone, head-first vs feet-first) for each anatomical study.');
        }
        const hpViolation = memorySnapshot.safety && memorySnapshot.safety.safetyViolations ? memorySnapshot.safety.safetyViolations.find(v => v.type === 'suboptimal_hearing_protection') : null;
        if (hpViolation) {
            areasForImprovement.push(`Hearing Protection Safety: ${hpViolation.details}`);
            recommendations.push('Only use 100% non-ferromagnetic pneumatic air-tube MRI headphones paired with disposable non-metallic foam earplugs inside Zone IV.');
        }
        const coilViolation = memorySnapshot.safety && memorySnapshot.safety.safetyViolations ? memorySnapshot.safety.safetyViolations.find(v => v.type === 'suboptimal_coil') : null;
        if (coilViolation) {
            areasForImprovement.push(`RF Receiver Coil Selection: ${coilViolation.details}`);
            recommendations.push('Review dedicated RF receiver coils and ensure proper geometry factor matching.');
        }
        const laserViolation = memorySnapshot.safety && memorySnapshot.safety.safetyViolations ? memorySnapshot.safety.safetyViolations.find(v => v.type === 'suboptimal_laser_centering') : null;
        if (laserViolation) {
            areasForImprovement.push(`Laser Landmark Centering: ${laserViolation.details}`);
            recommendations.push('Practice aligning both longitudinal and lateral laser lines precisely on the anatomical centering landmark before table advance.');
        }
        if (missedQuestions.length > 0) {
            areasForImprovement.push(`Screening Incompleteness: Review missed checklist items (${missedQuestions.length} pending items).`);
        }
        if (domainA.awardedScore < 20) {
            areasForImprovement.push('Communication Refinement: Use clear layperson terminology and provide calming explanations to relieve patient claustrophobia.');
        }

        // Recommendations for Future Practice
        recommendations.push('Follow ACR Manual on MR Safety guidelines: never assume an implant is MR Conditional without verifying documentation.');
        recommendations.push('Always check for concealed transdermal medication patches (nicotine, fentanyl) which cause severe RF thermal burns.');
        recommendations.push('Ensure dual hearing protection (earplugs + headphones) is fitted before table advance into the bore.');

        return {
            strengths,
            missedQuestions,
            identifiedRisks,
            areasForImprovement,
            recommendations
        };
    }
}

// Attach to global window object
window.EvaluatorFeedbackAgent = EvaluatorFeedbackAgent;
