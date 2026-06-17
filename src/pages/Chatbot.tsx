import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Sparkles, 
  BrainCircuit, 
  Activity, 
  Trash2,
  Heart,
  Moon,
  Zap,
  MessageSquare,
  Compass,
  ArrowRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { useHealthData } from '../hooks/useHealthData';
import { analyzeStress } from '../services/stressEngine';
import { saveChatHistory, getChatHistory } from '../services/storageService';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

interface BotEngineInput {
  text: string;
  heartRate: number;
  minBpm: number;
  maxBpm: number;
  sleepDuration: string;
  sleepQuality: number;
  sleepHours: number;
  stepsCount: number;
  stepsGoal: number;
  stepsProgress: number;
  stressLevel: string;
  stressScore: number;
  wellnessScore: number;
}

/**
 * Rule-based wellness response engine.
 * Tailors advice to keywords and user biometrics.
 */
function getBotResponse(input: BotEngineInput): string {
  const query = input.text.toLowerCase();

  const rules = [
    {
      keywords: ['stress', 'stressed', 'overwhelm', 'pressure', 'burnout', 'heavy', 'tight'],
      responses: [
        `I see your physiological stress level is currently **${input.stressLevel}** (stress score: ${input.stressScore}/100). Please visit the Relaxation Center and try some Rain Sounds or Piano music while doing the breathing exercise. Let's reduce your workload for a bit.`,
        `Your physiological stress level is currently **${input.stressLevel}** (${input.stressScore}/100). Take a 5-minute break. I suggest trying the breathing guide in the Relaxation Center (4s inhale, 4s hold, 4s exhale).`,
        `Your physiological stress is **${input.stressLevel}** right now (${input.stressScore}/100). Excellent! Keep maintaining your healthy habits. If you feel stress building up, remember to take deep breaths.`
      ]
    },
    {
      keywords: ['anxious', 'anxiety', 'worry', 'nervous', 'panic', 'fear', 'scared', 'dread'],
      responses: [
        "When anxiety hits, grounding yourself is highly effective. Try the 5-4-3-2-1 technique: list 5 things you see, 4 things you can touch, 3 things you hear, 2 things you smell, and 1 thing you taste. This shifts your brain's focus from anxious thoughts back to the physical world.",
        "Slow, deliberate breathing activates the vagus nerve to calm anxiety. In our Relaxation Center, the circular breathing guide paces you through an optimal 12-second cycle (4s inhale, 4s hold, 4s exhale). It is a fantastic tool to lower anxiety quickly.",
        "It is completely okay to feel anxious. Your body is just in a temporary alert state. Try drinking a glass of water, slowing your exhalations, or playing a calming ambient track like Nature Sounds in our Relaxation Center."
      ]
    },
    {
      keywords: ['sleep', 'tired', 'insomnia', 'rest', 'fatigue', 'exhausted', 'cant sleep', 'bedtime', 'asleep', 'wake up'],
      responses: [
        `I see your sleep last night was **${input.sleepDuration}** with a quality score of ${input.sleepQuality}%. Poor sleep amplifies stress. Try listening to Rain or Nature Sounds in the Relaxation Center before bed — they help your brain transition to deep sleep mode.`,
        "To improve sleep quality, try creating a wind-down routine: avoid screens 30-60 minutes before bed, keep your room cool, and listen to some soothing Piano music. Our Relaxation Center synthesizes soft, ambient piano notes in real-time.",
        `Sleep is essential for cognitive recovery. If you are feeling fatigued, prioritize getting 7-9 hours tonight. Your wellness score (${input.wellnessScore}/100) will benefit greatly from consistent rest.`
      ]
    },
    {
      keywords: ['motivation', 'lazy', 'unmotivated', 'energy', 'focus', 'productive', 'procrastinat', 'bored'],
      responses: [
        `Your wellness score is **${input.wellnessScore}/100** today. When motivation is low, it is often a sign of fatigue or overload rather than laziness. Start by doing one small task for just 2 minutes. Action breeds motivation, not the other way around!`,
        "Feeling unmotivated can mean your nervous system needs a reset. Try a quick 1-minute breathing exercise in the Relaxation Center to refresh your mind, and then focus on your highest priority item.",
        `Don't be too hard on yourself. Mental energy fluctuates naturally. Try drinking some water, taking a brief walk (you've taken ${input.stepsCount.toLocaleString()} steps today), and starting with the smallest possible task.`
      ]
    },
    {
      keywords: ['heart rate', 'bpm', 'pulse', 'heartbeat', 'beats per minute'],
      responses: [
        `Your current heart rate is **${input.heartRate} BPM**. Resting heart rate between 60 and 85 BPM is typically optimal. Since it is currently at ${input.heartRate} BPM, you are in a **${input.stressLevel.toLowerCase()}** stress zone. Deep breathing can help regulate your pulse further.`,
        `Smartwatch data shows your heart rate is ${input.heartRate} BPM (Daily range: ${input.minBpm} - ${input.maxBpm} BPM). If you feel it beating fast, try the breathing orb in the Relaxation Center to stimulate your parasympathetic nervous system.`
      ]
    },
    {
      keywords: ['step', 'steps', 'walk', 'walking', 'activity', 'exercise', 'movement'],
      responses: [
        `You have taken **${input.stepsCount.toLocaleString()} steps** today out of your goal of ${input.stepsGoal} (${input.stepsProgress}% complete). Keep it up! Movement is a natural stress reliever.`,
        `Getting active helps burn off cortisol. You're at ${input.stepsCount.toLocaleString()} steps. Try taking a short walk outside to refresh your mind and boost your wellness score, which is currently ${input.wellnessScore}/100.`
      ]
    },
    {
      keywords: ['hello', 'hi', 'hey', 'greetings', 'yo', 'sup', 'morning', 'afternoon'],
      responses: [
        "Hello! I am MindSense AI, your wellness companion. How are you feeling today? We can chat about stress, anxiety, sleep, motivation, or your biometric trends.",
        "Hi there! I hope you are having a peaceful day. How can I help you manage your mental wellness today?",
        "Hello! I'm here to support you. What's on your mind? We can focus on stress, sleep, anxiety, or motivation."
      ]
    },
    {
      keywords: ['bye', 'goodbye', 'thanks', 'thank you', 'appreciate', 'great', 'awesome', 'nice'],
      responses: [
        "You're very welcome! Remember, I'm always here to check your biometrics and offer wellness tips. Take care!",
        "I'm glad I could help. Be kind to yourself today, and don't hesitate to reach out if you need support or a calming breath!",
        "Have a wonderful, stress-free day! Feel free to visit the Relaxation Center whenever you need a mental break."
      ]
    }
  ];

  // Search for matching rules
  for (const rule of rules) {
    const hasMatch = rule.keywords.some(keyword => query.includes(keyword));
    if (hasMatch) {
      const index = Math.floor(Math.random() * rule.responses.length);
      return rule.responses[index];
    }
  }

  // Fallback responses
  const fallbacks = [
    "I'm here for you. Can you tell me more about how you're feeling? I can help with stress, anxiety, sleep, or motivation.",
    "I understand. Mental wellness is a journey. Would you like tips on stress management, better sleep, or finding motivation?",
    `Thank you for sharing. Based on your current stats (Heart Rate: ${input.heartRate} BPM, Steps: ${input.stepsCount.toLocaleString()}), I'm ready to support you. What would you like to explore?`
  ];
  const fallbackIndex = Math.floor(Math.random() * fallbacks.length);
  return fallbacks[fallbackIndex];
}

export const Chatbot: React.FC = () => {
  const healthData = useHealthData();
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  const hrVal = healthData.heartRate.data?.bpm ?? 72;
  const minBpm = healthData.heartRate.data?.minBpm ?? 60;
  const maxBpm = healthData.heartRate.data?.maxBpm ?? 120;
  const sleepDuration = healthData.sleep.data?.duration ?? '7h 00m';
  const sleepQuality = healthData.sleep.data?.quality ?? 80;
  const sleepHours = healthData.sleep.data ? (healthData.sleep.data.totalMinutes / 60) : 7;
  const stepsCount = healthData.steps.data?.count ?? 5000;
  const stepsGoal = healthData.steps.data?.goal ?? 10000;
  const stepsProgress = healthData.steps.data?.progress ?? 50;

  const stressResult = analyzeStress(hrVal, sleepHours, stepsCount);

  // Initialize conversation from local storage
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = getChatHistory();
    return saved && saved.length > 0 ? saved : [
      {
        id: 'msg-1',
        sender: 'ai',
        text: "Hello! I am MindSense AI, your personal mental health and biometric companion. I am synced with your smartwatch data to tailor emotional wellness support. How can I help you manage stress, anxiety, sleep, or motivation today?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ];
  });

  // Sync conversation to LocalStorage
  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  const [inputText, setInputText] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);

  // Suggested prompts for the 4 core topics
  const suggestions = [
    { text: "I feel stressed", label: "Stress" },
    { text: "I'm anxious", label: "Anxiety" },
    { text: "Help me sleep better", label: "Sleep" },
    { text: "I need motivation", label: "Motivation" }
  ];

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendMessage = (text: string) => {
    if (!text.trim()) return;

    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    // Add user message
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: text,
      timestamp: currentTime
    };
    
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    const botInput: BotEngineInput = {
      text,
      heartRate: hrVal,
      minBpm,
      maxBpm,
      sleepDuration,
      sleepQuality,
      sleepHours,
      stepsCount,
      stepsGoal,
      stepsProgress,
      stressLevel: stressResult.stressLevel,
      stressScore: stressResult.stressScore,
      wellnessScore: stressResult.wellnessScore
    };

    // Simulate natural coach delay
    setTimeout(() => {
      const replyText = getBotResponse(botInput);

      const aiMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'ai',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiMsg]);
      setIsTyping(false);
    }, 1200);
  };

  const handleClearChat = () => {
    if (window.confirm("Are you sure you want to clear your conversation history?")) {
      setMessages([
        {
          id: `msg-${Date.now()}`,
          sender: 'ai',
          text: "Conversation history cleared. I'm ready to support you. Let me know if you are feeling stressed, anxious, need motivation, or want to look into your sleep patterns.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  };

  // Determine wellness score styling
  const scoreColorClass = stressResult.wellnessScore >= 80 
    ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5' 
    : stressResult.wellnessScore >= 50 
    ? 'text-amber-400 border-amber-500/30 bg-amber-500/5' 
    : 'text-rose-400 border-rose-500/30 bg-rose-500/5';

  return (
    <div className="space-y-6">
      {/* MOBILE HERO HEADER */}
      <div className="lg:hidden">
        <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">MINDSENSE APPLICATION</p>
        <h2 className="text-2xl font-extrabold tracking-tight text-white mt-0.5">AI Companion</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* LEFT COLUMN: ACTIVE BIOFEEDBACK ANALYSIS PANNEL */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Wellness Score Card */}
          <Card className="p-5 flex flex-col items-center justify-center text-center relative overflow-hidden" hoverable={false}>
            <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-purple-500/5 blur-2xl"></div>
            
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-3">Wellness Score</p>
            <div className={`relative flex items-center justify-center w-24 h-24 rounded-full border-4 border-white/5 ${scoreColorClass} mb-3 shadow-inner`}>
              <div className="text-center">
                <span className="text-3xl font-black tracking-tight">{stressResult.wellnessScore}</span>
                <span className="text-xs text-slate-500 block -mt-1">/100</span>
              </div>
            </div>
            
            <Badge variant={
              stressResult.stressLevel === 'Low' 
                ? 'success' 
                : stressResult.stressLevel === 'Medium' 
                ? 'warning' 
                : 'error'
            }>
              {stressResult.stressLevel} Stress
            </Badge>
          </Card>

          {/* Biometrics Card */}
          <Card className="p-5 space-y-4" hoverable={false}>
            <h4 className="font-bold text-white text-sm flex items-center gap-2 pb-2 border-b border-white/5">
              <Activity className="h-4.5 w-4.5 text-indigo-400 animate-pulse" />
              <span>Biometric Feed</span>
            </h4>
            
            <div className="space-y-3.5">
              {/* Heart Rate */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20">
                    <Heart className="h-4 w-4 animate-pulse" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Heart Rate</p>
                    <p className="text-[11px] text-slate-400 font-medium">Range: {minBpm}-{maxBpm} BPM</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-white">{hrVal}</span>
                  <span className="text-[10px] text-slate-500 ml-0.5">BPM</span>
                </div>
              </div>

              {/* Sleep */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    <Moon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Sleep Duration</p>
                    <p className="text-[11px] text-slate-400 font-medium">Quality: {sleepQuality}%</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-white">{sleepDuration}</span>
                </div>
              </div>

              {/* Steps */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    <Zap className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Daily Steps</p>
                    <p className="text-[11px] text-slate-400 font-medium">Goal: {stepsGoal.toLocaleString()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-white">{stepsCount.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Topics Card */}
          <Card className="p-5 space-y-3.5" hoverable={false}>
            <h4 className="font-bold text-white text-sm flex items-center gap-2 pb-2 border-b border-white/5">
              <BrainCircuit className="h-4.5 w-4.5 text-purple-400" />
              <span>Wellness Topics</span>
            </h4>
            
            <div className="space-y-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-ping"></span>
                  <span className="text-xs font-bold text-white">Stress & Overwhelm</span>
                </div>
                <p className="text-[11px] text-slate-400 pl-3 leading-relaxed">Box breathing, ambient rain sounds.</p>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-ping"></span>
                  <span className="text-xs font-bold text-white">Anxiety & Worry</span>
                </div>
                <p className="text-[11px] text-slate-400 pl-3 leading-relaxed">Grounding rules, calming pacing.</p>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-ping"></span>
                  <span className="text-xs font-bold text-white">Sleep & Fatigue</span>
                </div>
                <p className="text-[11px] text-slate-400 pl-3 leading-relaxed">Bedtime prep, ambient piano tracks.</p>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  <span className="text-xs font-bold text-white">Motivation & Focus</span>
                </div>
                <p className="text-[11px] text-slate-400 pl-3 leading-relaxed">Short resets, step coaching.</p>
              </div>
            </div>
          </Card>

          {/* Clear History Trigger */}
          <Button 
            variant="danger" 
            size="md"
            className="w-full flex items-center justify-center gap-2 border border-red-500/20"
            onClick={handleClearChat}
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear History</span>
          </Button>
        </div>

        {/* CHAT SCREEN BLOCK */}
        <div className="lg:col-span-3 flex flex-col h-[78vh] glass-card rounded-2xl border border-white/5 overflow-hidden">
          
          {/* Chat Header */}
          <div className="p-4 border-b border-white/5 flex items-center justify-between bg-slate-900/40 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-md shadow-indigo-500/20">
                <Sparkles className="h-4.5 w-4.5 text-white" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-white flex items-center gap-1.5">
                  <span>MindSense Coach</span>
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" title="Biometric sync active"></span>
                </h4>
                <p className="text-[10px] text-slate-500 font-semibold tracking-wider uppercase">
                  Connected via Local Sync
                </p>
              </div>
            </div>
            
            <Badge variant="purple" className="flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" />
              <span>Offline Guide</span>
            </Badge>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 p-4 overflow-y-auto space-y-5 bg-gradient-to-b from-transparent to-slate-950/20">
            {messages.map((msg) => {
              const isAi = msg.sender === 'ai';
              return (
                <div 
                  key={msg.id}
                  className={`flex flex-col max-w-[85%] sm:max-w-[75%] ${
                    isAi ? 'self-start mr-auto' : 'self-end ml-auto items-end'
                  }`}
                  style={{ animation: 'fadeIn 0.3s ease-out' }}
                >
                  {/* Sender title */}
                  <span className="text-[10px] font-bold text-slate-500 mb-1 px-1 flex items-center gap-1">
                    {isAi ? 'MindSense AI' : 'You'} • {msg.timestamp}
                  </span>
                  
                  {/* Bubble */}
                  <div className={`p-3.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                    isAi 
                      ? 'bg-white/[0.04] text-slate-200 rounded-tl-sm border border-white/5 shadow-[0_4px_12px_-5px_rgba(0,0,0,0.15)]' 
                      : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-tr-sm shadow-md shadow-purple-500/10'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {/* AI Typing Loader Indicator */}
            {isTyping && (
              <div className="flex flex-col max-w-[75%] self-start mr-auto">
                <span className="text-[10px] font-bold text-slate-500 mb-1 px-1">MindSense Coach is typing...</span>
                <div className="p-3.5 bg-white/5 border border-white/5 rounded-2xl rounded-tl-sm flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="h-2 w-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="h-2 w-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Quick Floating Suggestions Overlay */}
          <div className="px-4 py-2.5 border-t border-white/5 bg-slate-900/25 flex flex-wrap gap-2 items-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 mr-1">
              <Compass className="h-3.5 w-3.5 text-purple-400" /> Topics:
            </span>
            {suggestions.map((sug, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(sug.text)}
                aria-label={`Ask coach about ${sug.label}: "${sug.text}"`}
                className="px-3 py-1.5 text-xs rounded-xl bg-white/5 hover:bg-purple-500/10 border border-white/5 hover:border-purple-500/20 text-slate-300 hover:text-purple-300 transition-all duration-300 flex items-center gap-1 hover:scale-105 active:scale-95"
              >
                <span>{sug.text}</span>
                <ArrowRight className="h-2.5 w-2.5 opacity-60" />
              </button>
            ))}
          </div>

          {/* Message input area */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputText);
            }}
            aria-label="Send message to MindSense AI Coach"
            className="p-3 border-t border-white/5 flex gap-2 items-center bg-slate-900/40 backdrop-blur-sm"
          >
            <input
              type="text"
              aria-label="Type your message"
              placeholder="Ask about stress, anxiety, sleep, motivation or your heart rate..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 bg-slate-900/60 border border-white/5 px-4 py-3 text-sm rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/20 transition-all duration-300"
            />
            <Button
              type="submit"
              variant="gradient"
              aria-label="Send"
              title="Send message"
              className="p-3.5 h-11 w-11 rounded-xl flex-shrink-0 flex items-center justify-center shadow-lg"
              disabled={!inputText.trim() || isTyping}
            >
              <Send className="h-4.5 w-4.5 text-white" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;
