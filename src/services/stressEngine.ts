/**
 * stressEngine.ts
 * 
 * Stress analysis engine for MINDSENSE.
 * Computes stress levels, wellness scores, and recommendations based on:
 * - Heart Rate (BPM)
 * - Sleep Hours (Hours)
 * - Step Count (Daily steps)
 */

export type StressLevel = 'Low' | 'Medium' | 'High';

export interface StressAnalysisResult {
  stressLevel: StressLevel;
  stressScore: number; // 0 - 100 index
  wellnessScore: number; // 0 - 100 index
  recommendation: string;
}

/**
 * Calculates stress level, stress score, wellness score, and generates recommendations.
 * 
 * Rules:
 * - Heart Rate > 100: High Stress
 * - Heart Rate between 85 and 100: Medium Stress
 * - Heart Rate below 85: Low Stress
 * - Sleep below 5 hours: Increase stress severity (Low -> Medium, Medium -> High)
 */
export function analyzeStress(
  heartRate: number,
  sleepHours: number,
  steps: number
): StressAnalysisResult {
  // 1. Initial Stress Level based on Heart Rate
  let level: StressLevel = 'Low';
  let baseStressScore = 20; // Default Low stress base

  if (heartRate > 100) {
    level = 'High';
    baseStressScore = 85;
  } else if (heartRate >= 85) {
    level = 'Medium';
    baseStressScore = 55;
  } else {
    level = 'Low';
    baseStressScore = 20;
  }

  // Adjust base score slightly based on precise heart rate within ranges
  if (level === 'Low') {
    // scale between 50 and 85 BPM (normal resting range)
    const factor = Math.max(0, Math.min(1, (heartRate - 50) / 35));
    baseStressScore = 10 + factor * 20; // 10 to 30
  } else if (level === 'Medium') {
    const factor = Math.max(0, Math.min(1, (heartRate - 85) / 15));
    baseStressScore = 35 + factor * 30; // 35 to 65
  } else {
    const factor = Math.max(0, Math.min(1, (heartRate - 100) / 40));
    baseStressScore = 70 + factor * 30; // 70 to 100
  }

  // 2. Adjust for sleep (Sleep below 5 hours increases severity)
  if (sleepHours < 5) {
    if (level === 'Low') {
      level = 'Medium';
      baseStressScore = Math.max(baseStressScore + 25, 45); // bump to medium range
    } else if (level === 'Medium') {
      level = 'High';
      baseStressScore = Math.max(baseStressScore + 25, 75); // bump to high range
    } else {
      // Already High, push score closer to 100
      baseStressScore = Math.min(100, baseStressScore + 15);
    }
  }

  // Clamp stress score between 0 and 100
  const finalStressScore = Math.round(Math.max(0, Math.min(100, baseStressScore)));

  // 3. Wellness Score Calculation (0-100)
  // Heart rate factor: penalty for high heart rates (resting bpm of 60 is optimal, 100+ is bad)
  let hrWellness = 100;
  if (heartRate > 60) {
    hrWellness = Math.max(0, 100 - (heartRate - 60) * 1.5);
  }

  // Sleep factor: 8 hours is optimal. 100% at 8, penalty for less or more.
  let sleepWellness = 100;
  if (sleepHours < 8) {
    sleepWellness = Math.max(0, 100 - (8 - sleepHours) * 15); // -15 per hour under 8
  } else if (sleepHours > 9) {
    sleepWellness = Math.max(60, 100 - (sleepHours - 9) * 10); // minor penalty for oversleeping
  }

  // Steps factor: 10,000 steps is optimal (100% score). Linear scaling.
  const stepGoal = 10000;
  const stepsWellness = Math.min(100, (steps / stepGoal) * 100);

  // Combine Wellness Score (weights: 40% Sleep, 30% Stress Recovery, 30% Activity)
  const combinedWellness = (sleepWellness * 0.40) + ((100 - finalStressScore) * 0.30) + (stepsWellness * 0.30);
  const finalWellnessScore = Math.round(Math.max(0, Math.min(100, combinedWellness)));

  // 4. Generate recommendations based on level
  let recommendation = '';
  switch (level) {
    case 'Low':
      recommendation = 'Keep maintaining healthy habits.';
      break;
    case 'Medium':
      recommendation = 'Take a short break and practice breathing exercises.';
      break;
    case 'High':
      recommendation = 'Listen to calming music and reduce workload.';
      break;
  }

  return {
    stressLevel: level,
    stressScore: finalStressScore,
    wellnessScore: finalWellnessScore,
    recommendation,
  };
}
