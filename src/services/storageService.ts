/**
 * storageService.ts
 * 
 * LocalStorage sync service for MINDSENSE.
 * Persists heart rate history, stress data, wellness scores, and chatbot logs.
 */

import { HeartRateResult, SleepResult, StepsResult } from './healthService';

export const STORAGE_KEYS = {
  HEALTH_DATA: 'mindsense_health_data',
  STRESS_DATA: 'mindsense_stress_data',
  CHAT_HISTORY: 'mindsense-chat-history',
};

export interface SavedHealthData {
  latestHr: HeartRateResult | null;
  latestSleep: SleepResult | null;
  latestSteps: StepsResult | null;
  heartRateHistory: { time: string; bpm: number }[];
  lastUpdated: string;
}

export interface SavedStressData {
  stressScore: number;
  stressLevel: 'Low' | 'Medium' | 'High';
  wellnessScore: number;
  wellnessHistory: { day: string; score: number }[];
  lastUpdated: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

/**
 * Saves biometric health data (including heart rate trend history) to LocalStorage.
 */
export function saveHealthData(data: SavedHealthData): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.HEALTH_DATA, JSON.stringify(data));
  } catch (error) {
    console.error('Error saving health data to localStorage:', error);
  }
}

/**
 * Retrieves biometric health data from LocalStorage. Returns null if empty.
 */
export function getHealthData(): SavedHealthData | null {
  try {
    const data = window.localStorage.getItem(STORAGE_KEYS.HEALTH_DATA);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error reading health data from localStorage:', error);
    return null;
  }
}

/**
 * Saves stress analysis and wellness score trend history to LocalStorage.
 */
export function saveStressData(data: SavedStressData): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.STRESS_DATA, JSON.stringify(data));
  } catch (error) {
    console.error('Error saving stress data to localStorage:', error);
  }
}

/**
 * Retrieves stress history and wellness scores from LocalStorage. Returns null if empty.
 */
export function getStressData(): SavedStressData | null {
  try {
    const data = window.localStorage.getItem(STORAGE_KEYS.STRESS_DATA);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error reading stress data from localStorage:', error);
    return null;
  }
}

/**
 * Saves chatbot conversation logs to LocalStorage.
 */
export function saveChatHistory(history: ChatMessage[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.CHAT_HISTORY, JSON.stringify(history));
  } catch (error) {
    console.error('Error saving chat history to localStorage:', error);
  }
}

/**
 * Retrieves chatbot conversation history from LocalStorage. Returns null if empty.
 */
export function getChatHistory(): ChatMessage[] | null {
  try {
    const data = window.localStorage.getItem(STORAGE_KEYS.CHAT_HISTORY);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error reading chat history from localStorage:', error);
    return null;
  }
}
