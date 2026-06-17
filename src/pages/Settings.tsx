import React, { useState } from 'react';
import { 
  User, 
  Watch, 
  Bell, 
  ShieldAlert, 
  Database,
  Moon, 
  Sun,
  Activity,
  Sparkles,
  ChevronRight,
  Save,
  Github
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { useTheme } from '../context/ThemeContext';

import { useLocalStorage } from '../hooks/useLocalStorage';

export const Settings: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  
  // Custom switch state configs persisted in local storage
  const [syncAppleWatch, setSyncAppleWatch] = useLocalStorage<boolean>('mindsense_settings_apple_watch', true);
  const [syncFitbit, setSyncFitbit] = useLocalStorage<boolean>('mindsense_settings_fitbit', false);
  const [stressAlerts, setStressAlerts] = useLocalStorage<boolean>('mindsense_settings_stress_alerts', true);
  const [hapticPacingAlerts, setHapticPacingAlerts] = useLocalStorage<boolean>('mindsense_settings_haptic_pacing', true);
  const [weeklyReports, setWeeklyReports] = useLocalStorage<boolean>('mindsense_settings_weekly_reports', true);
  const [anonymizeData, setAnonymizeData] = useLocalStorage<boolean>('mindsense_settings_anonymize_data', true);

  // Profile data — default to Harini; auto-correct any stale old usernames
  const [username, setUsername] = useLocalStorage<string>('mindsense_profile_username', 'Harini');
  const [userEmail, setUserEmail] = useLocalStorage<string>('mindsense_profile_email', 'harini@mindsense.io');

  // Auto-replace legacy placeholder names with Harini
  React.useEffect(() => {
    const stale = ['Alex Mercer', 'Alex', 'Default User', 'Guest', 'alex.mercer@mindsense.io'];
    if (stale.includes(username)) setUsername('Harini');
    if (stale.includes(userEmail)) setUserEmail('harini@mindsense.io');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [saveSuccess, setSaveSuccess] = useState(false);
  const handleSave = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="space-y-8">
      {/* MOBILE HERO HEADER */}
      <div className="lg:hidden">
        <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">MINDSENSE APPLICATION</p>
        <h2 className="text-2xl font-extrabold tracking-tight text-white mt-0.5">Settings</h2>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* PROFILE SETTINGS CARD */}
        <Card className="xl:col-span-1 space-y-6 flex flex-col justify-between" hoverable={false}>
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-bold text-white text-base">User Profile</h4>
                <p className="text-xs text-slate-500">Configure personal accounts parameters</p>
              </div>
            </div>

            {/* Avatar block */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 relative group">
              <div className="h-14 w-14 rounded-full bg-gradient-to-tr from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-purple-500/10 select-none">
                H
              </div>
              <div className="truncate">
                <h5 className="font-extrabold text-sm text-white group-hover:text-purple-300 transition-colors truncate">{username}</h5>
                <p className="text-xs text-slate-400 truncate">{userEmail}</p>
                <Badge variant="purple" className="mt-1">MindSense Premium</Badge>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
                <input 
                  type="text" 
                  value={username} 
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-slate-900/60 border border-white/5 px-4 py-2.5 text-xs font-semibold rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500/50 transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
                <input 
                  type="email" 
                  value={userEmail} 
                  onChange={(e) => setUserEmail(e.target.value)}
                  className="w-full bg-slate-900/60 border border-white/5 px-4 py-2.5 text-xs font-semibold rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500/50 transition-colors"
                />
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-white/5 space-y-3">
            {saveSuccess && (
              <Badge variant="success" className="w-full justify-center py-2 animate-bounce">
                Settings Saved Successfully!
              </Badge>
            )}
            <Button variant="gradient" className="w-full gap-2 text-xs" onClick={handleSave}>
              <Save className="h-4 w-4" />
              <span>Save Account Settings</span>
            </Button>
          </div>
        </Card>

        {/* INTEGRATION SETTINGS BLOCK */}
        <div className="xl:col-span-2 space-y-6">
          
          {/* SMARTWATCH INTEGRATIONS */}
          <Card hoverable={false} className="p-6 space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                <Watch className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-bold text-white text-base">Smartwatch Connectors</h4>
                <p className="text-xs text-slate-500">Manage connections to your physical tracker wearables</p>
              </div>
            </div>

            {/* Apple Watch Toggle */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 hover:border-purple-500/10 transition-colors">
              <div className="space-y-1">
                <h5 className="font-extrabold text-sm text-slate-200">Apple Health / Apple Watch</h5>
                <p className="text-xs text-slate-400 leading-relaxed">Reads live resting HR, HRV parameters, activity, and sleep metrics</p>
              </div>
              <button 
                onClick={() => setSyncAppleWatch(!syncAppleWatch)}
                role="switch"
                aria-checked={syncAppleWatch}
                aria-label="Sync with Apple Health or Apple Watch"
                className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 relative flex items-center ${
                  syncAppleWatch ? 'bg-purple-600 justify-end' : 'bg-white/10 justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-md"></span>
              </button>
            </div>

            {/* Fitbit Toggle */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 hover:border-purple-500/10 transition-colors">
              <div className="space-y-1">
                <h5 className="font-extrabold text-sm text-slate-200">Fitbit Web API Link</h5>
                <p className="text-xs text-slate-400 leading-relaxed">Integrates Garmin / Fitbit activity sync logs in 15 minute interval packets</p>
              </div>
              <button 
                onClick={() => setSyncFitbit(!syncFitbit)}
                role="switch"
                aria-checked={syncFitbit}
                aria-label="Sync with Fitbit Web API"
                className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 relative flex items-center ${
                  syncFitbit ? 'bg-purple-600 justify-end' : 'bg-white/10 justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-md"></span>
              </button>
            </div>
          </Card>

          {/* WELLNESS NOTIFICATIONS & COMPLIANCE */}
          <Card hoverable={false} className="p-6 space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-bold text-white text-base">Alerts & Compliance Controls</h4>
                <p className="text-xs text-slate-500">Configure alert thresholds and privacy parameters</p>
              </div>
            </div>

            {/* Stress Alerts Toggle */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 hover:border-purple-500/10 transition-colors">
              <div className="space-y-1">
                <h5 className="font-extrabold text-sm text-slate-200">High Stress Push Alerts</h5>
                <p className="text-xs text-slate-400 leading-relaxed">Get notified on your device when physiological stress level exceeds 60%</p>
              </div>
              <button 
                onClick={() => setStressAlerts(!stressAlerts)}
                role="switch"
                aria-checked={stressAlerts}
                aria-label="High Stress Push Alerts"
                className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 relative flex items-center ${
                  stressAlerts ? 'bg-purple-600 justify-end' : 'bg-white/10 justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-md"></span>
              </button>
            </div>

            {/* Haptic Pacing Toggles */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 hover:border-purple-500/10 transition-colors">
              <div className="space-y-1">
                <h5 className="font-extrabold text-sm text-slate-200">Watch Haptic Breathing Signals</h5>
                <p className="text-xs text-slate-400 leading-relaxed">Tap watch haptic motor to trigger breathing cadence during panic loops</p>
              </div>
              <button 
                onClick={() => setHapticPacingAlerts(!hapticPacingAlerts)}
                role="switch"
                aria-checked={hapticPacingAlerts}
                aria-label="Watch Haptic Breathing Signals"
                className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 relative flex items-center ${
                  hapticPacingAlerts ? 'bg-purple-600 justify-end' : 'bg-white/10 justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-md"></span>
              </button>
            </div>

            {/* Anonymize data HIPAA */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 hover:border-purple-500/10 transition-colors">
              <div className="space-y-1">
                <h5 className="font-extrabold text-sm text-slate-200">Anonymize Biometric Health Data</h5>
                <p className="text-xs text-slate-400 leading-relaxed">Encrypt health indexes and sync in compliance with HIPAA privacy schemas</p>
              </div>
              <button 
                onClick={() => setAnonymizeData(!anonymizeData)}
                role="switch"
                aria-checked={anonymizeData}
                aria-label="Anonymize Biometric Health Data under HIPAA compliance"
                className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 relative flex items-center ${
                  anonymizeData ? 'bg-purple-600 justify-end' : 'bg-white/10 justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-md"></span>
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Settings;
