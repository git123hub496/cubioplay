import React, { useState } from 'react';
import {
  Gamepad2,
  Hammer,
  Shield,
  ArrowRight,
  ArrowLeft,
  Check,
} from 'lucide-react';
import { sounds } from '../services/sound';
import { FullScreenGlassShell } from './FullScreenGlassShell';

interface TutorialModalProps {
  onClose: () => void;
}

interface TutorialStep {
  title: string;
  tag: string;
  description: string;
  details: string[];
  icon: React.ElementType;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Welcome to LevelCraft',
    tag: 'Platformer Sandbox',
    description:
      'LevelCraft lets you design treacherous courses, test play and beat your own levels to verify them, and publish your creations worldwide.',
    details: [
      'Jump across obstacles, avoid deadly hazards, and reach the checkered flag.',
      'Play official featured stages or dive into hundreds of community maps.',
      'Explore community courses or test your skills in speedruns.',
    ],
    icon: Gamepad2,
  },
  {
    title: 'Controls & Movement',
    tag: 'Quick Navigation',
    description:
      'Smooth, responsive platforming controls designed for speedruns and precision navigation.',
    details: [
      'Move: Use A / D or Left / Right arrow keys.',
      'Jump: Press W, Up arrow key, or Spacebar.',
      'Instant Map: Press K at any time on the title screen to jump into a random community map.',
      'Restart: Press R in play mode to instantly respawn at the starting spawn point.',
    ],
    icon: Gamepad2,
  },
  {
    title: 'Level Editor & Verification',
    tag: 'Build & Publish',
    description:
      'An intuitive tile-based editor where you place terrain, spikes, springs, and goal posts.',
    details: [
      'Select elements from the top palette and click or drag onto the canvas.',
      'Place bouncy springs, deadly spikes, lava pools, and animated barriers.',
      'Anti-Cheating Verification: You must complete your map from start to finish before publishing.',
      'Once verified, publish to the explore feed with your custom title and theme.',
    ],
    icon: Hammer,
  },
  {
    title: 'Add-on Studio & Account Security',
    tag: 'Customization & Protection',
    description:
      'Customize your character skin, craft add-on blocks and accessories, and keep your data safe.',
    details: [
      'Equip custom hats, eye styles, motion aura trails, and colors.',
      'Craft custom blocks, themes, and items in the full-screen Add-on Studio.',
      'Password Protection: All accounts require a password saved to Firebase to keep your progress and records secure.',
    ],
    icon: Shield,
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({ onClose }) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  const step = TUTORIAL_STEPS[currentStepIndex];
  const StepIcon = step.icon;
  const isLast = currentStepIndex === TUTORIAL_STEPS.length - 1;

  const handleNext = () => {
    sounds.playClick();
    if (isLast) {
      handleComplete();
    } else {
      setCurrentStepIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    sounds.playClick();
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  const handleComplete = () => {
    sounds.playClick();
    try {
      localStorage.setItem('cag_tutorial_seen', 'true');
    } catch {}
    onClose();
  };

  const handleSkip = () => {
    sounds.playClick();
    try {
      localStorage.setItem('cag_tutorial_seen', 'true');
    } catch {}
    onClose();
  };

  return (
    <FullScreenGlassShell
      title={step.title}
      subtitle={`Tutorial · Step ${currentStepIndex + 1} of ${TUTORIAL_STEPS.length}`}
      icon={<StepIcon className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />}
      onBack={handleSkip}
      backLabel="Skip Tutorial"
      zIndexClass="z-65"
      maxWidthClass="max-w-3xl"
    >
      <div className="p-6 sm:p-8 rounded-3xl backdrop-blur-2xl bg-white/60 dark:bg-white/[0.08] border border-white/85 dark:border-white/20 shadow-xl space-y-6">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            {step.tag}
          </span>
          <div className="flex items-center gap-1.5">
            {TUTORIAL_STEPS.map((_, idx) => (
              <button
                key={idx}
                onClick={() => {
                  sounds.playClick();
                  setCurrentStepIndex(idx);
                }}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === currentStepIndex
                    ? 'w-7 bg-indigo-600'
                    : 'w-2.5 bg-slate-300 dark:bg-white/25 hover:bg-slate-400 dark:hover:bg-white/40'
                }`}
                aria-label={`Go to step ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        <p className="text-base text-slate-800 dark:text-slate-100 leading-relaxed font-semibold">
          {step.description}
        </p>

        <div className="p-5 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/10 border border-white/85 dark:border-white/15 space-y-3">
          {step.details.map((item, idx) => (
            <div key={idx} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
              <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
              <span className="leading-relaxed">{item}</span>
            </div>
          ))}
        </div>

        <div className="pt-2 flex items-center justify-between gap-3">
          <button
            onClick={handlePrev}
            disabled={currentStepIndex === 0}
            className={`px-5 py-2.5 rounded-2xl backdrop-blur-xl bg-white/75 dark:bg-white/10 border border-white/90 dark:border-white/20 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition flex items-center gap-1.5 ${
              currentStepIndex === 0 ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer hover:bg-white dark:hover:bg-white/20 shadow-sm'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>

          <button
            onClick={handleNext}
            className="px-6 py-2.5 rounded-2xl backdrop-blur-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-black text-white shadow-lg transition flex items-center gap-1.5 cursor-pointer"
          >
            <span>{isLast ? 'Finish Tutorial' : 'Next Step'}</span>
            {isLast ? <Check className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </FullScreenGlassShell>
  );
};
