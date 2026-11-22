// Global Gamepad / Controller support for spatial D-pad UI navigation, Console Mode, and gameplay controls
import { useEffect, useState } from 'react';

export type NavDirection = 'up' | 'down' | 'left' | 'right';

export interface GamepadSnapshot {
  connected: boolean;
  moveX: number;
  moveY: number;
  leftX: number;
  leftY: number;
  rightX: number;
  rightY: number;
  jumpA: boolean;
  backB: boolean;
  buttonX: boolean;
  buttonY: boolean;
  lb: boolean;
  rb: boolean;
  lt: boolean;
  rt: boolean;
  dpadUp: boolean;
  dpadDown: boolean;
  dpadLeft: boolean;
  dpadRight: boolean;
  menu: boolean;
}

const STICK_DEADZONE = 0.24;
const UI_STICK_THRESHOLD = 0.55;
const INITIAL_REPEAT_DELAY_MS = 340;
const REPEAT_INTERVAL_MS = 125;

let currentFocusedEl: HTMLElement | null = null;
let gameplayActiveCount = 0;
let editorCanvasCheck: (() => boolean) | null = null;

export interface ConsoleEditorStatus {
  hasSelected: boolean;
  edge: 'r' | 'b' | 'l' | 't' | null;
  toolLabel: string;
  inUiMode: boolean;
}

let lastDetectedConnected = false;
const controllerListeners = new Set<(connected: boolean) => void>();
let editorStatus: ConsoleEditorStatus = {
  hasSelected: false,
  edge: null,
  toolLabel: 'Grass',
  inUiMode: false,
};
const editorStatusListeners = new Set<(status: ConsoleEditorStatus) => void>();

function syncRootConsoleModeClass(connected: boolean) {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('console-mode', connected);
    document.documentElement.dataset.consoleMode = connected ? 'true' : 'false';
  }
}

function updateControllerConnectedState(nextConnected: boolean) {
  if (lastDetectedConnected === nextConnected) return;
  lastDetectedConnected = nextConnected;
  syncRootConsoleModeClass(nextConnected);
  controllerListeners.forEach((cb) => {
    try {
      cb(nextConnected);
    } catch {}
  });
}

export function isControllerConnected(): boolean {
  if (typeof navigator !== 'undefined' && navigator.getGamepads) {
    const pads = navigator.getGamepads();
    if (pads) {
      for (let i = 0; i < pads.length; i++) {
        if (pads[i]?.connected) {
          return true;
        }
      }
    }
  }
  return lastDetectedConnected;
}

export function subscribeControllerConnected(cb: (connected: boolean) => void): () => void {
  controllerListeners.add(cb);
  cb(isControllerConnected());
  return () => {
    controllerListeners.delete(cb);
  };
}

export function useConsoleMode(): boolean {
  const [connected, setConnected] = useState<boolean>(() => isControllerConnected());
  useEffect(() => {
    return subscribeControllerConnected((next) => setConnected(next));
  }, []);
  return connected;
}

export function setConsoleEditorStatus(next: ConsoleEditorStatus) {
  if (
    editorStatus.hasSelected === next.hasSelected &&
    editorStatus.edge === next.edge &&
    editorStatus.toolLabel === next.toolLabel &&
    editorStatus.inUiMode === next.inUiMode
  ) {
    return;
  }
  editorStatus = next;
  editorStatusListeners.forEach((cb) => {
    try {
      cb(editorStatus);
    } catch {}
  });
}

export function subscribeConsoleEditorStatus(cb: (status: ConsoleEditorStatus) => void): () => void {
  editorStatusListeners.add(cb);
  cb(editorStatus);
  return () => {
    editorStatusListeners.delete(cb);
  };
}

export function registerGameplayActive(active: boolean) {
  if (active) {
    gameplayActiveCount += 1;
  } else {
    gameplayActiveCount = Math.max(0, gameplayActiveCount - 1);
  }
}

export function registerEditorCanvasCheck(check: (() => boolean) | null) {
  editorCanvasCheck = check;
}

function applyAxisDeadzone(val: number): number {
  if (!Number.isFinite(val)) return 0;
  if (Math.abs(val) < STICK_DEADZONE) return 0;
  return val;
}

export function readGamepadSnapshot(): GamepadSnapshot {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let connected = false;
  let moveX = 0;
  let moveY = 0;
  let leftX = 0;
  let leftY = 0;
  let rightX = 0;
  let rightY = 0;
  let jumpA = false;
  let backB = false;
  let buttonX = false;
  let buttonY = false;
  let lb = false;
  let rb = false;
  let lt = false;
  let rt = false;
  let dpadUp = false;
  let dpadDown = false;
  let dpadLeft = false;
  let dpadRight = false;
  let menu = false;

  if (pads) {
    for (let i = 0; i < pads.length; i++) {
      const pad = pads[i];
      if (!pad || !pad.connected) continue;
      connected = true;

      const lx = applyAxisDeadzone(pad.axes[0] ?? 0);
      const ly = applyAxisDeadzone(pad.axes[1] ?? 0);
      const rx = applyAxisDeadzone(pad.axes[2] ?? 0);
      const ry = applyAxisDeadzone(pad.axes[3] ?? 0);

      if (Math.abs(lx) > Math.abs(leftX)) leftX = lx;
      if (Math.abs(ly) > Math.abs(leftY)) leftY = ly;
      if (Math.abs(rx) > Math.abs(rightX)) rightX = rx;
      if (Math.abs(ry) > Math.abs(rightY)) rightY = ry;

      if (Math.abs(lx) > Math.abs(moveX)) moveX = lx;
      if (Math.abs(rx) > Math.abs(moveX)) moveX = rx;
      if (Math.abs(ly) > Math.abs(moveY)) moveY = ly;
      if (Math.abs(ry) > Math.abs(moveY)) moveY = ry;

      const b = pad.buttons;
      if (b[0]?.pressed) jumpA = true;
      if (b[1]?.pressed) backB = true;
      if (b[2]?.pressed) buttonX = true;
      if (b[3]?.pressed) buttonY = true;
      if (b[4]?.pressed) lb = true;
      if (b[5]?.pressed) rb = true;
      if (b[6]?.pressed || (b[6]?.value ?? 0) > 0.35) lt = true;
      if (b[7]?.pressed || (b[7]?.value ?? 0) > 0.35) rt = true;
      if (b[9]?.pressed) menu = true;
      if (b[12]?.pressed) dpadUp = true;
      if (b[13]?.pressed) dpadDown = true;
      if (b[14]?.pressed) dpadLeft = true;
      if (b[15]?.pressed) dpadRight = true;
    }
  }

  return {
    connected,
    moveX,
    moveY,
    leftX,
    leftY,
    rightX,
    rightY,
    jumpA,
    backB,
    buttonX,
    buttonY,
    lb,
    rb,
    lt,
    rt,
    dpadUp,
    dpadDown,
    dpadLeft,
    dpadRight,
    menu,
  };
}

export function hasControllerFocus(): boolean {
  return Boolean(currentFocusedEl && document.body.contains(currentFocusedEl));
}

export function clearControllerFocus() {
  if (currentFocusedEl) {
    currentFocusedEl.removeAttribute('data-gamepad-focused');
    currentFocusedEl = null;
  }
}

export function focusControllerElement(el: HTMLElement | null) {
  if (el && el.dataset.editorCanvas === 'true') {
    clearControllerFocus();
    return;
  }
  setControllerFocus(el);
}

export function focusFirstEditorUiControl(): boolean {
  const scope = getActiveScopeRoot();
  const preferred = scope.querySelector<HTMLElement>('[data-gamepad-editor-start="true"]');
  if (preferred && isElementVisible(preferred)) {
    setControllerFocus(preferred);
    return true;
  }
  const focusables = getFocusableElements(scope).filter((el) => el.dataset.editorCanvas !== 'true');
  if (focusables.length > 0) {
    setControllerFocus(focusables[0]);
    return true;
  }
  return false;
}

export function focusFirstInActiveScope(): boolean {
  const scope = getActiveScopeRoot();
  const preferred = scope.querySelector<HTMLElement>('[data-console-menu-primary="true"]');
  if (preferred && isElementVisible(preferred)) {
    setControllerFocus(preferred);
    return true;
  }
  const focusables = getFocusableElements(scope).filter((el) => el.dataset.editorCanvas !== 'true');
  if (focusables.length > 0) {
    setControllerFocus(focusables[0]);
    return true;
  }
  return false;
}

function setControllerFocus(el: HTMLElement | null) {
  if (el && el.dataset.editorCanvas === 'true') {
    clearControllerFocus();
    return;
  }
  if (currentFocusedEl && currentFocusedEl !== el) {
    currentFocusedEl.removeAttribute('data-gamepad-focused');
  }
  currentFocusedEl = el;
  if (el) {
    el.setAttribute('data-gamepad-focused', 'true');
    try {
      el.focus({ preventScroll: true });
    } catch {}
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    } catch {}
  }
}

function isElementVisible(el: HTMLElement): boolean {
  if (!el || !el.isConnected) return false;
  if ((el as HTMLButtonElement).disabled) return false;
  if (el.getAttribute('aria-disabled') === 'true') return false;
  if (el.closest('[aria-hidden="true"]')) return false;

  const rect = el.getBoundingClientRect();
  if (rect.width <= 1 || rect.height <= 1) return false;

  const style = window.getComputedStyle(el);
  if (
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    style.pointerEvents === 'none' ||
    Number(style.opacity) === 0
  ) {
    return false;
  }

  // Ensure no ancestor container blocks interaction (e.g. blurred background behind slide-in drawer)
  let parent: HTMLElement | null = el.parentElement;
  while (parent && parent !== document.body) {
    const pStyle = window.getComputedStyle(parent);
    if (
      pStyle.display === 'none' ||
      pStyle.visibility === 'hidden' ||
      pStyle.pointerEvents === 'none' ||
      Number(pStyle.opacity) === 0
    ) {
      return false;
    }
    parent = parent.parentElement;
  }
  return true;
}

function getActiveScopeRoot(): HTMLElement {
  // Check for visible topmost modal/overlay/drawer/popover containers
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>('.fixed.inset-0, [data-gamepad-scope="true"]')
  ).filter((el) => {
    if (el.getAttribute('aria-hidden') === 'true') return false;
    const st = window.getComputedStyle(el);
    if (
      st.display === 'none' ||
      st.visibility === 'hidden' ||
      st.pointerEvents === 'none' ||
      Number(st.opacity) === 0
    ) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });

  if (candidates.length > 0) {
    // Pick the highest z-index (or last rendered DOM sibling on tie)
    let best = candidates[candidates.length - 1];
    let bestZ = Number(window.getComputedStyle(best).zIndex) || 0;
    for (const c of candidates) {
      const z = Number(window.getComputedStyle(c).zIndex) || 0;
      if (z >= bestZ) {
        bestZ = z;
        best = c;
      }
    }
    return best;
  }

  return document.body;
}

function isTopmostOverlayOpen(): boolean {
  return getActiveScopeRoot() !== document.body;
}

function getFocusableElements(scope: HTMLElement): HTMLElement[] {
  const selector = [
    'button:not([disabled])',
    'a[href]',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[role="button"]',
    '[data-gamepad-focusable="true"]',
  ].join(',');

  const raw = Array.from(scope.querySelectorAll<HTMLElement>(selector));
  return raw.filter((el) => isElementVisible(el));
}

function moveFocusInDirection(dir: NavDirection) {
  const scope = getActiveScopeRoot();
  const focusables = getFocusableElements(scope);
  if (focusables.length === 0) {
    clearControllerFocus();
    return;
  }

  if (!currentFocusedEl || !focusables.includes(currentFocusedEl)) {
    setControllerFocus(focusables[0]);
    return;
  }

  const currRect = currentFocusedEl.getBoundingClientRect();
  const cx = currRect.left + currRect.width / 2;
  const cy = currRect.top + currRect.height / 2;

  let bestEl: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const cand of focusables) {
    if (cand === currentFocusedEl) continue;
    const r = cand.getBoundingClientRect();
    const tx = r.left + r.width / 2;
    const ty = r.top + r.height / 2;
    const dx = tx - cx;
    const dy = ty - cy;

    let inDirection = false;
    let primary = 0;
    let secondary = 0;

    if (dir === 'right') {
      inDirection = dx > 6;
      primary = dx;
      secondary = Math.abs(dy);
    } else if (dir === 'left') {
      inDirection = dx < -6;
      primary = -dx;
      secondary = Math.abs(dy);
    } else if (dir === 'down') {
      inDirection = dy > 6;
      primary = dy;
      secondary = Math.abs(dx);
    } else if (dir === 'up') {
      inDirection = dy < -6;
      primary = -dy;
      secondary = Math.abs(dx);
    }

    if (!inDirection) continue;

    // Favor aligned candidates in the requested direction
    const score = primary + secondary * 2.4;
    if (score < bestScore) {
      bestScore = score;
      bestEl = cand;
    }
  }

  if (bestEl) {
    setControllerFocus(bestEl);
  }
}

function triggerBackAction(scope: HTMLElement) {
  const focusables = getFocusableElements(scope);
  const backMatch = focusables.find((el) => {
    const label = (
      el.getAttribute('aria-label') ||
      el.getAttribute('title') ||
      el.textContent ||
      ''
    )
      .trim()
      .toLowerCase();
    return (
      label === 'close' ||
      label === 'close menu' ||
      label === 'back' ||
      label.startsWith('back to') ||
      label === 'cancel' ||
      label === 'exit'
    );
  });

  if (backMatch) {
    backMatch.click();
    return;
  }

  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
}

export function startGlobalGamepadNavigator(): () => void {
  let rafId = 0;
  let prevA = false;
  let prevB = false;
  let prevX = false;
  let prevY = false;
  let prevMenu = false;
  let activeDir: NavDirection | null = null;
  let dirHeldSince = 0;
  let lastRepeatAt = 0;

  const onPointerDown = () => {
    clearControllerFocus();
  };
  window.addEventListener('pointerdown', onPointerDown, true);

  const onGamepadConnected = () => {
    updateControllerConnectedState(true);
  };
  const onGamepadDisconnected = () => {
    updateControllerConnectedState(isControllerConnected());
  };
  window.addEventListener('gamepadconnected', onGamepadConnected);
  window.addEventListener('gamepaddisconnected', onGamepadDisconnected);
  syncRootConsoleModeClass(isControllerConnected());

  const tick = (now: number) => {
    const snap = readGamepadSnapshot();
    updateControllerConnectedState(snap.connected);
    const overlayOpen = isTopmostOverlayOpen();
    const consoleMenuOpen = Boolean(document.querySelector('[data-console-menu-open="true"]'));
    const inActiveGameplay = gameplayActiveCount > 0 && !overlayOpen;
    const inEditorCanvas = Boolean(editorCanvasCheck && !overlayOpen && editorCanvasCheck());

    // Clear stale focus if element left DOM
    if (currentFocusedEl && !isElementVisible(currentFocusedEl)) {
      clearControllerFocus();
    }

    if (snap.connected) {
      // Menu / Start button (always) or X/Y shortcuts toggle the full-screen Console Menu
      const menuPressed = snap.menu && !prevMenu;
      const xPressed = snap.buttonX && !prevX;
      const yPressed = snap.buttonY && !prevY;

      if (menuPressed && (!overlayOpen || consoleMenuOpen)) {
        if (editorCanvasCheck && !overlayOpen && !hasControllerFocus()) {
          focusFirstEditorUiControl();
        } else {
          window.dispatchEvent(
            new CustomEvent('cag_console_menu_toggle', { detail: { button: 'menu' } })
          );
        }
      } else if (!inEditorCanvas) {
        if (inActiveGameplay && yPressed) {
          window.dispatchEvent(
            new CustomEvent('cag_console_menu_toggle', { detail: { button: 'y' } })
          );
        } else if (!inActiveGameplay && (!overlayOpen || consoleMenuOpen) && !editorCanvasCheck) {
          if (xPressed || yPressed) {
            window.dispatchEvent(
              new CustomEvent('cag_console_menu_toggle', {
                detail: { button: xPressed ? 'x' : 'y' },
              })
            );
          }
        }
      }

      if (inEditorCanvas) {
        // Yield inputs to LevelEditor's canvas controller loop
        prevA = snap.jumpA;
        prevB = snap.backB;
        prevX = snap.buttonX;
        prevY = snap.buttonY;
        prevMenu = snap.menu;
        activeDir = null;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // Y or Menu button inside LevelEditor UI mode (no modal/popover) jumps right back to Canvas Mode
      if (editorCanvasCheck && !overlayOpen && hasControllerFocus() && (yPressed || menuPressed)) {
        clearControllerFocus();
        prevA = snap.jumpA;
        prevB = snap.backB;
        prevX = snap.buttonX;
        prevY = snap.buttonY;
        prevMenu = snap.menu;
        activeDir = null;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // Determine requested UI direction:
      // - Always allow D-pad to move between on-screen buttons
      // - Outside active gameplay, also allow Left Joystick for menu navigation
      let nextDir: NavDirection | null = null;
      if (snap.dpadUp) nextDir = 'up';
      else if (snap.dpadDown) nextDir = 'down';
      else if (snap.dpadLeft) nextDir = 'left';
      else if (snap.dpadRight) nextDir = 'right';
      else if (!inActiveGameplay) {
        if (snap.moveY < -UI_STICK_THRESHOLD) nextDir = 'up';
        else if (snap.moveY > UI_STICK_THRESHOLD) nextDir = 'down';
        else if (snap.moveX < -UI_STICK_THRESHOLD) nextDir = 'left';
        else if (snap.moveX > UI_STICK_THRESHOLD) nextDir = 'right';
      }

      if (nextDir) {
        if (nextDir !== activeDir) {
          activeDir = nextDir;
          dirHeldSince = now;
          lastRepeatAt = now;
          moveFocusInDirection(nextDir);
        } else if (
          now - dirHeldSince >= INITIAL_REPEAT_DELAY_MS &&
          now - lastRepeatAt >= REPEAT_INTERVAL_MS
        ) {
          lastRepeatAt = now;
          moveFocusInDirection(nextDir);
        }
      } else {
        activeDir = null;
      }

      // If in gameplay and player moves joystick, clear HUD button highlight so A always jumps cleanly
      if (inActiveGameplay && Math.abs(snap.moveX) > STICK_DEADZONE && hasControllerFocus()) {
        clearControllerFocus();
      }

      // A button activates focused button (in menus, or in gameplay if user explicitly selected a HUD button via D-pad)
      if (snap.jumpA && !prevA) {
        const scope = getActiveScopeRoot();
        const shouldActivateUi = !inActiveGameplay || hasControllerFocus();
        if (shouldActivateUi) {
          if (!currentFocusedEl || !isElementVisible(currentFocusedEl)) {
            const focusables = getFocusableElements(scope).filter(
              (el) => el.dataset.editorCanvas !== 'true'
            );
            if (focusables.length > 0) {
              setControllerFocus(focusables[0]);
            }
          }
          if (currentFocusedEl && isElementVisible(currentFocusedEl)) {
            currentFocusedEl.click();
          }
        }
      }

      // B button goes Back / closes modal in menus, returns to Canvas Mode from Editor UI, or clears HUD focus during gameplay
      if (snap.backB && !prevB) {
        if (inActiveGameplay) {
          clearControllerFocus();
        } else if (editorCanvasCheck && !overlayOpen && hasControllerFocus()) {
          clearControllerFocus();
        } else {
          triggerBackAction(getActiveScopeRoot());
        }
      }

      prevA = snap.jumpA;
      prevB = snap.backB;
      prevX = snap.buttonX;
      prevY = snap.buttonY;
      prevMenu = snap.menu;
    } else {
      prevA = false;
      prevB = false;
      prevX = false;
      prevY = false;
      prevMenu = false;
      activeDir = null;
    }

    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);

  return () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('pointerdown', onPointerDown, true);
    window.removeEventListener('gamepadconnected', onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', onGamepadDisconnected);
    clearControllerFocus();
  };
}
