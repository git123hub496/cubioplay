import React, { useEffect, useState } from 'react';
import { Gamepad2, Users, Wifi, Globe, ArrowRight } from 'lucide-react';
import { AppView } from '../types';
import { PartyData } from '../services/partyService';
import {
  ConsoleEditorStatus,
  subscribeConsoleEditorStatus,
} from '../services/gamepadService';
import { sounds } from '../services/sound';

interface ConsoleSidebarProps {
  currentView: AppView;
  party: PartyData | null;
  onOpenParty: () => void;
}

interface ControlBinding {
  key: string;
  label: string;
}

export const ConsoleSidebar: React.FC<ConsoleSidebarProps> = ({
  currentView,
  party,
  onOpenParty,
}) => {
  const [editorStatus, setEditorStatus] = useState<ConsoleEditorStatus>({
    hasSelected: false,
    edge: null,
    toolLabel: 'Grass',
    inUiMode: false,
  });

  useEffect(() => {
    return subscribeConsoleEditorStatus(setEditorStatus);
  }, []);

  const getControlsForView = (): { title: string; items: ControlBinding[] } => {
    if (currentView === 'play') {
      return {
        title: 'Gameplay',
        items: [
          { key: 'L-Stick', label: 'Move' },
          { key: 'A', label: 'Jump' },
          { key: 'X', label: 'Reset Start' },
          { key: 'Menu / Y', label: 'Pause Menu' },
          { key: 'D-Pad', label: 'HUD Focus' },
          { key: 'B', label: 'Clear Focus' },
        ],
      };
    }

    if (currentView === 'editor') {
      if (editorStatus.inUiMode) {
        return {
          title: 'Maker UI',
          items: [
            { key: 'D-Pad', label: 'Navigate' },
            { key: 'L-Stick', label: 'Navigate' },
            { key: 'A', label: 'Select' },
            { key: 'Menu / Y / B', label: 'Canvas Mode' },
          ],
        };
      }
      if (editorStatus.hasSelected) {
        const edgeLabel =
          editorStatus.edge === 'r'
            ? 'Right'
            : editorStatus.edge === 'b'
            ? 'Bottom'
            : editorStatus.edge === 'l'
            ? 'Left'
            : editorStatus.edge === 't'
            ? 'Top'
            : 'None';
        return {
          title: 'Edit Block',
          items: [
            { key: 'D-Pad', label: 'Move Block' },
            { key: 'LT / RT', label: `Edge: ${edgeLabel}` },
            {
              key: 'R-Stick',
              label: editorStatus.edge ? 'Scale Edge' : 'Pan Camera',
            },
            { key: 'X', label: 'Delete' },
            { key: 'B', label: 'Deselect' },
            { key: 'Menu / Y', label: 'Toolbar UI' },
          ],
        };
      }
      return {
        title: 'Map Maker',
        items: [
          { key: 'L-Stick', label: 'Move Aim' },
          { key: 'A', label: 'Place / Pick' },
          { key: 'LB / RB', label: editorStatus.toolLabel },
          { key: 'R-Stick', label: 'Pan Camera' },
          { key: 'Menu / Y', label: 'Toolbar UI' },
        ],
      };
    }

    return {
      title: 'Navigation',
      items: [
        { key: 'D-Pad / L-Stick', label: 'Move Focus' },
        { key: 'A', label: 'Confirm' },
        { key: 'Menu / X / Y', label: 'Full Menu' },
        { key: 'B', label: 'Back / Close' },
      ],
    };
  };

  const controlsSection = getControlsForView();
  const players = party ? Object.values(party.players || {}) : [];
  const modeLabel =
    party?.gameMode === 'race'
      ? 'Race'
      : party?.gameMode === 'coop'
      ? 'Co-op'
      : 'Free Play';

  return (
    <aside
      data-console-rail="true"
      className="w-[var(--console-rail-w)] shrink-0 h-full z-[60] flex flex-col justify-between gap-2.5 p-2.5 backdrop-blur-2xl bg-white/65 dark:bg-slate-950/75 border-r border-white/80 dark:border-white/15 text-slate-900 dark:text-white shadow-xl select-none overflow-hidden"
    >
      {/* Top / Main Left 1/7th: Console Controls */}
      <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
        <div className="px-2.5 py-2 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/10 border border-white/80 dark:border-white/15 flex items-center justify-between gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Gamepad2 className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" />
            <span className="text-xs font-black tracking-tight truncate">
              Console
            </span>
          </div>
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
        </div>

        <div className="flex-1 min-h-0 rounded-2xl backdrop-blur-xl bg-white/55 dark:bg-white/[0.07] border border-white/80 dark:border-white/15 p-2.5 flex flex-col gap-2 overflow-y-auto">
          <div className="flex items-center justify-between gap-1 px-0.5 shrink-0">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Controls
            </span>
            <span className="text-[10px] font-bold text-sky-700 dark:text-sky-300 truncate">
              {controlsSection.title}
            </span>
          </div>

          <div className="space-y-1.5">
            {controlsSection.items.map((item) => (
              <div
                key={`${item.key}_${item.label}`}
                className="px-2 py-1.5 rounded-xl backdrop-blur-md bg-white/70 dark:bg-white/10 border border-white/80 dark:border-white/15 flex flex-col gap-0.5"
              >
                <span className="text-[10px] font-black uppercase tracking-wide text-sky-700 dark:text-sky-300 leading-tight">
                  {item.key}
                </span>
                <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight truncate">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Left 1/7th: Party Info */}
      <div className="min-h-[14.2857vh] shrink-0 rounded-2xl backdrop-blur-xl bg-white/60 dark:bg-white/10 border border-white/80 dark:border-white/20 p-2.5 flex flex-col justify-between gap-2 shadow-sm">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <Users
              className={`w-3.5 h-3.5 shrink-0 ${
                party
                  ? 'text-emerald-600 dark:text-emerald-300'
                  : 'text-sky-600 dark:text-sky-300'
              }`}
            />
            <span className="text-[11px] font-black tracking-tight truncate">
              Party
            </span>
          </div>
          {party ? (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-800 dark:text-emerald-200 text-[9px] font-black uppercase shrink-0">
              {party.scope === 'online' ? (
                <Globe className="w-2.5 h-2.5" />
              ) : (
                <Wifi className="w-2.5 h-2.5" />
              )}
              <span>{party.scope === 'online' ? 'Online' : 'Wi-Fi'}</span>
            </span>
          ) : (
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Solo
            </span>
          )}
        </div>

        {party ? (
          <>
            <div className="space-y-1 min-w-0">
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <span className="font-mono font-black text-slate-900 dark:text-white truncate">
                  {party.id}
                </span>
                <span className="font-bold text-slate-600 dark:text-slate-300 shrink-0">
                  {modeLabel}
                </span>
              </div>

              <div className="max-h-20 overflow-y-auto space-y-1 pr-0.5">
                {players.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-1.5 text-[10px] px-1.5 py-0.5 rounded-lg bg-white/60 dark:bg-white/10"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full border border-white/80 shrink-0"
                        style={{ backgroundColor: p.avatar?.color || '#38bdf8' }}
                      />
                      <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                        {p.name || 'Player'}
                      </span>
                    </div>
                    {p.id === party.hostId && (
                      <span className="text-[9px] font-black uppercase text-amber-600 dark:text-amber-300 shrink-0">
                        Host
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {currentView !== 'wifi-party' && (
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  onOpenParty();
                }}
                className="w-full py-1.5 px-2 rounded-xl backdrop-blur-md bg-emerald-600/85 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center justify-center gap-1 transition cursor-pointer"
              >
                <span>Lobby</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </>
        ) : (
          <div className="space-y-1.5">
            <div className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug">
              Not in a party
            </div>
            {currentView !== 'wifi-party' && (
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  onOpenParty();
                }}
                className="w-full py-1.5 px-2 rounded-xl backdrop-blur-md bg-white/80 hover:bg-white dark:bg-white/15 dark:hover:bg-white/25 border border-white/80 dark:border-white/20 text-slate-900 dark:text-white text-[11px] font-black flex items-center justify-center gap-1 transition cursor-pointer"
              >
                <span>Open Party</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
