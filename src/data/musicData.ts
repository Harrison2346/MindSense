export interface SoundscapeTrack {
  id: string;
  title: string;
  category: 'Binaural Beats' | 'Nature' | 'Meditation' | 'Ambient';
  duration: string;
  description: string;
  frequency?: string;
  intensity: 'Low' | 'Medium' | 'High';
}

export const soundscapes: SoundscapeTrack[] = [
  {
    id: 'track-1',
    title: 'Binaural Alpha Waves (8Hz - 12Hz)',
    category: 'Binaural Beats',
    duration: '45:00',
    description: 'Increases relaxation, reduces anxiety, and supports creative problem-solving.',
    frequency: '10Hz Alpha',
    intensity: 'Low'
  },
  {
    id: 'track-2',
    title: 'Forest Rainfall & Gentle Wind',
    category: 'Nature',
    duration: '60:00',
    description: 'Real-world binaural recording of a secluded forest. Ideal for stress mitigation and sleep induction.',
    intensity: 'Low'
  },
  {
    id: 'track-3',
    title: 'Deep Mind Transcendence',
    category: 'Meditation',
    duration: '30:00',
    description: 'Warm synthetic ambient tones with high-frequency chimes. Good for daily mindfulness pacing.',
    intensity: 'Medium'
  },
  {
    id: 'track-4',
    title: 'Theta Waves Focus Companion',
    category: 'Binaural Beats',
    duration: '50:00',
    description: 'Promotes deep state meditation, REM sleep pathways, and creative brain states.',
    frequency: '6Hz Theta',
    intensity: 'Medium'
  },
  {
    id: 'track-5',
    title: 'Ocean Tide Breath Guide',
    category: 'Nature',
    duration: '40:00',
    description: 'Periodic ocean wave crests timed to a 4-4-4-4 box breathing cadence.',
    intensity: 'Low'
  },
  {
    id: 'track-6',
    title: 'Cosmic Drift Focus Space',
    category: 'Ambient',
    duration: '90:00',
    description: 'Deep spatial background sounds designed to mask office/workspace distractions.',
    intensity: 'High'
  }
];
