/** @format */

'use client';

import {
	Bell,
	BellOff,
	ChevronsDown,
	ChevronsUp,
	Columns2,
	Copy,
	CopyPlus,
	Ghost,
	Maximize2,
	Minimize2,
	Minus,
	MonitorUp,
	PanelLeft,
	PanelRight,
	PictureInPicture2,
	Pin,
	RotateCw,
	Square,
	X,
} from 'lucide-react';
import { Button } from '@xernerx/react-ui';
import React, { useEffect, useRef, useState } from 'react';
import { useSafeLocale, useSafeDirtyState, useSafePlatform, useSafeTheme, type WindowControlsStyle } from '@xernerx/react-providers';

export type EffectiveWindowControlsStyle = Exclude<WindowControlsStyle, 'system'>;
export type WindowControlsCollapsible = boolean | 'dot' | 'ribbon';
export type WindowSnapSide = 'left' | 'right' | 'full' | null;

export interface ElectronWindowBridge {
	isXernerxDesktop?: boolean;
	metadata?: { windowControls?: WindowControlsStyle };
	getMetadata?: () => Promise<{ windowControls?: WindowControlsStyle }>;
	onMetadataUpdated?: (cb: (meta: { windowControls?: WindowControlsStyle }) => void) => () => void;
	minimize?: () => void | Promise<void>;
	maximize?: () => void | Promise<void>;
	isMaximized?: () => Promise<boolean>;
	onMaximizedChange?: (cb: (maximized: boolean) => void) => () => void;
	close?: () => void | Promise<void>;
	setDockedMode?: (side?: 'left' | 'right' | null) => Promise<{ side?: 'left' | 'right' | null }>;
	getDockedState?: () => Promise<{ side?: 'left' | 'right' | null }>;
	onDockedStateChange?: (cb: (st: { side?: 'left' | 'right' | null }) => void) => () => void;
	isAlwaysOnTop?: () => Promise<boolean>;
	setAlwaysOnTop?: (enabled: boolean) => Promise<boolean | void> | void;
	isFullscreen?: () => Promise<boolean>;
	setFullscreen?: (enabled: boolean) => Promise<boolean | void> | void;
	setWindowShade?: (shaded: boolean) => Promise<boolean | void> | void;
	setOpacity?: (opacity: number) => Promise<number | void> | void;
	openCompanionWindow?: (targetUrl?: string) => Promise<void> | void;
	moveToNextDisplay?: () => Promise<number | void> | void;
	duplicateWindow?: () => Promise<void> | void;
	reload?: (hard?: boolean) => Promise<void> | void;
	isMuted?: () => Promise<boolean>;
	setMuted?: (muted: boolean) => Promise<boolean | void> | void;
}

/**
 * Resolves the active Electron window bridge: prefers an explicit `bridge` prop,
 * otherwise falls back to the standard `window.electron` global.
 */
export function resolveElectronBridge(customBridge?: ElectronWindowBridge): ElectronWindowBridge | undefined {
	if (customBridge) return customBridge;
	if (typeof window === 'undefined') return undefined;
	return (window as unknown as { electron?: ElectronWindowBridge }).electron;
}

export function useWindowControlsStyle(customBridge?: ElectronWindowBridge): {
	windowControls: WindowControlsStyle;
	effectiveControls: EffectiveWindowControlsStyle;
	effectiveAlignment: 'left' | 'right';
	isRightAligned: boolean;
} {
	const { platform } = useSafePlatform();
	const { preferences } = useSafeTheme();
	const [electronControls, setElectronControls] = useState<WindowControlsStyle>('system');

	useEffect(() => {
		const bridge = resolveElectronBridge(customBridge);
		if (bridge?.metadata?.windowControls) {
			setElectronControls(bridge.metadata.windowControls);
		}
		bridge?.getMetadata?.()?.then?.((meta) => {
			if (meta?.windowControls) setElectronControls(meta.windowControls);
		});

		const handleMetaUpdate = (e: Event) => {
			const detail = (e as CustomEvent<{ windowControls?: WindowControlsStyle }>)?.detail;
			if (detail?.windowControls) setElectronControls(detail.windowControls);
		};
		const unsubscribe = bridge?.onMetadataUpdated?.((meta) => {
			if (meta?.windowControls) setElectronControls(meta.windowControls);
		});
		window.addEventListener('xernerx:metadata-updated', handleMetaUpdate);
		return () => {
			window.removeEventListener('xernerx:metadata-updated', handleMetaUpdate);
			unsubscribe?.();
		};
	}, [customBridge]);

	const windowControls: WindowControlsStyle = preferences.windowControls && preferences.windowControls !== 'system' ? preferences.windowControls : electronControls;
	const effectiveControls: EffectiveWindowControlsStyle = windowControls === 'system' ? (platform === 'macos' ? 'macos' : 'windows') : windowControls;
	const effectiveAlignment: 'left' | 'right' =
		preferences.alignment === 'right' ? 'right' : preferences.alignment === 'left' ? 'left' : effectiveControls === 'macos' || platform === 'macos' ? 'right' : 'left';

	return {
		windowControls,
		effectiveControls,
		effectiveAlignment,
		isRightAligned: effectiveAlignment === 'right',
	};
}

export interface HeaderWindowControlsProps {
	isApp?: boolean;
	effectiveControls?: EffectiveWindowControlsStyle;
	/** Corner side where the controls are mounted (defaults to OS/theme alignment; controls `tab`/`notch` orientation & `collapsible` anchor). */
	align?: 'left' | 'right';
	/** Control strip axis (defaults to `'horizontal'`). `'vertical'` stacks any style along the side edge of the window. */
	alignment?: 'horizontal' | 'vertical';
	/** Override visibility of the quick window snap/dock button (`null` → `'left'` → `'right'`). Defaults to auto-detecting `window.electron.setDockedMode`. */
	showDock?: boolean;
	/** Override visibility of the Always on Top (`Pin`) button. Defaults to auto-detecting `window.electron.setAlwaysOnTop`. */
	showPin?: boolean;
	/** Override visibility of the Zen / Fullscreen toggle. Defaults to auto-detecting `window.electron.setFullscreen`. */
	showFullscreen?: boolean;
	/** Show a Windows-style snap layout picker (`Left` / `Right` / `Full`) on hover/focus of the Maximize button. */
	showSnapLayout?: boolean;
	/** Override visibility of the Window Shade (roll-up) toggle. Defaults to auto-detecting `window.electron.setWindowShade`. */
	showShade?: boolean;
	/** Override visibility of the Ghost / Opacity toggle. Defaults to auto-detecting `window.electron.setOpacity`. */
	showOpacity?: boolean;
	/** Override visibility of the Pop-out / Float (PiP mini-mode) button. Defaults to auto-detecting `window.electron.openCompanionWindow`. */
	showPopout?: boolean;
	/** Override visibility of the Move to Next Display button. Defaults to auto-detecting `window.electron.moveToNextDisplay`. */
	showMoveDisplay?: boolean;
	/** Override visibility of the Duplicate / New Window button. Defaults to auto-detecting `window.electron.duplicateWindow`. */
	showDuplicate?: boolean;
	/** Override visibility of the Reload / Hard Refresh button. Defaults to auto-detecting `window.electron.reload`. */
	showReload?: boolean;
	/** Override visibility of the Mute / Notifications Pause toggle. Defaults to auto-detecting `window.electron.setMuted`. */
	showMute?: boolean;
	/** Collapse any control style down to a single micro-dot node (`true` / `'dot'`) or hairline ribbon dashes (`'ribbon'`) that expand smoothly on hover, focus, or click. */
	collapsible?: WindowControlsCollapsible;
	/** Float expanded `ribbon` collapsible controls cleanly inside the header over sibling items so header buttons never shift or bleed through. */
	overlay?: boolean;
	/** Optional custom Electron window bridge overriding `window.electron`. */
	bridge?: ElectronWindowBridge;
	/** Optional state callbacks for web previews or custom shells without Electron IPC. */
	onPinChange?: (pinned: boolean) => void;
	onFullscreenChange?: (fullscreen: boolean) => void;
	onShadeChange?: (shaded: boolean) => void;
	onOpacityChange?: (ghost: boolean) => void;
	onSnapChange?: (side: WindowSnapSide) => void;
	onPopoutChange?: (poppedOut: boolean) => void;
	onMoveDisplay?: () => void;
	onDuplicate?: () => void;
	onReload?: () => void;
	onMuteChange?: (muted: boolean) => void;
}

interface UtilityActionSpec {
	id: 'pin' | 'opacity' | 'shade' | 'fullscreen' | 'dock' | 'popout' | 'display' | 'duplicate' | 'reload' | 'mute';
	label: string;
	icon: React.ElementType;
	active: boolean;
	cliSymbol: string;
	onClick: () => void;
	iconClassName?: string;
}

function ChamferFrame({ tone = 'default' }: { tone?: 'default' | 'danger' }) {
	const strokeClass = tone === 'danger' ? 'stroke-(--accent-red)/55 group-hover/btn:stroke-(--accent-red)' : 'stroke-(--border)/35 group-hover/btn:stroke-(--accent)/75';
	const fillClass = tone === 'danger' ? 'fill-(--accent-red)/12 group-hover/btn:fill-(--accent-red)/25' : 'fill-(--foreground)/75 group-hover/btn:fill-(--accent)/20';
	return (
		<svg aria-hidden="true" viewBox="0 0 32 32" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
			<polygon
				points="4,1 23,1 31,9 31,28 28,31 9,31 1,23 1,4"
				strokeWidth={1.25}
				vectorEffect="non-scaling-stroke"
				className={`transition-colors ${fillClass} ${strokeClass}`}
			/>
		</svg>
	);
}

function HexDoubleFrame({ tone = 'default' }: { tone?: 'default' | 'danger' }) {
	const strokeClass = tone === 'danger' ? 'stroke-(--accent-red)/70 group-hover/btn:stroke-(--accent-red)' : 'stroke-(--border)/45 group-hover/btn:stroke-(--accent)';
	const fillClass = tone === 'danger' ? 'fill-transparent group-hover/btn:fill-(--accent-red)/12' : 'fill-transparent group-hover/btn:fill-(--accent)/12';
	return (
		<svg aria-hidden="true" viewBox="0 0 32 32" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
			<polygon
				points="16,1.5 29,8.75 29,23.25 16,30.5 3,23.25 3,8.75"
				strokeWidth={1.25}
				vectorEffect="non-scaling-stroke"
				className={`transition-colors ${fillClass} ${strokeClass}`}
			/>
			<polygon
				points="16,4.75 26,10.35 26,21.65 16,27.25 6,21.65 6,10.35"
				fill="none"
				strokeWidth={1}
				vectorEffect="non-scaling-stroke"
				className={`opacity-65 transition-colors ${strokeClass}`}
			/>
		</svg>
	);
}

export function HeaderWindowControls({
	isApp = false,
	effectiveControls: forcedControls,
	align: explicitAlign,
	alignment = 'horizontal',
	showDock,
	showPin,
	showFullscreen,
	showSnapLayout = false,
	showShade,
	showOpacity,
	showPopout,
	showMoveDisplay,
	showDuplicate,
	showReload,
	showMute,
	collapsible = false,
	overlay = false,
	bridge: customBridge,
	onPinChange,
	onFullscreenChange,
	onShadeChange,
	onOpacityChange,
	onSnapChange,
	onPopoutChange,
	onMoveDisplay,
	onDuplicate,
	onReload,
	onMuteChange,
}: HeaderWindowControlsProps) {
	const { t } = useSafeLocale();
	const dirtyState = useSafeDirtyState();
	const { effectiveControls: detectedControls, isRightAligned } = useWindowControlsStyle(customBridge);
	const getActiveBridge = () => resolveElectronBridge(customBridge);
	const effectiveControls = forcedControls ?? detectedControls;
	const controlsOnLeft = explicitAlign ? explicitAlign === 'left' : isRightAligned;
	const isVertical = alignment === 'vertical';

	const [maximized, setMaximized] = useState(false);
	const [dockedSide, setDockedSide] = useState<'left' | 'right' | null>(null);
	const [isWindowPinned, setIsWindowPinned] = useState(false);
	const [isFullscreen, setIsFullscreen] = useState(false);
	const [isShaded, setIsShaded] = useState(false);
	const [isGhost, setIsGhost] = useState(false);
	const [isPoppedOut, setIsPoppedOut] = useState(false);
	const [isMuted, setIsMuted] = useState(false);

	const [hasBridge, setHasBridge] = useState(false);
	const [bridgeFlags, setBridgeFlags] = useState({
		dock: false,
		pin: false,
		fullscreen: false,
		shade: false,
		opacity: false,
		popout: false,
		display: false,
		duplicate: false,
		reload: false,
		mute: false,
	});

	const [isHovered, setIsHovered] = useState(false);
	const [isFocused, setIsFocused] = useState(false);
	const [isNodePinned, setIsNodePinned] = useState(false);
	const [isOverflowOpen, setIsOverflowOpen] = useState(false);

	const [snapOpen, setSnapOpen] = useState(false);
	const snapCloseTimerRef = useRef<number | null>(null);
	const ribbonControlsRef = useRef<HTMLDivElement | null>(null);
	const [ribbonTracks, setRibbonTracks] = useState<Array<{ startRem: number; sizeRem: number; isClose: boolean; isActive: boolean }> | null>(null);

	const isExpanded = isHovered || isFocused || isNodePinned;
	const collapsibleMode: 'dot' | 'ribbon' | null = collapsible === 'ribbon' ? 'ribbon' : collapsible ? 'dot' : null;
	const closeLabelText = t('common.windowControls.close');
	const hasDock = showDock ?? bridgeFlags.dock;
	const hasPin = showPin ?? bridgeFlags.pin;
	const hasFullscreen = showFullscreen ?? bridgeFlags.fullscreen;
	const hasShade = showShade ?? bridgeFlags.shade;
	const hasOpacity = showOpacity ?? bridgeFlags.opacity;
	const hasPopout = showPopout ?? bridgeFlags.popout;
	const hasMoveDisplay = showMoveDisplay ?? bridgeFlags.display;
	const hasDuplicate = showDuplicate ?? bridgeFlags.duplicate;
	const hasReload = showReload ?? bridgeFlags.reload;
	const hasMute = showMute ?? bridgeFlags.mute;
	const ribbonTrackKey = [
		collapsibleMode,
		overlay ? 'V' : '',
		effectiveControls,
		alignment,
		controlsOnLeft ? 'L' : 'R',
		isApp || hasBridge ? '1' : '0',
		showSnapLayout ? 'S' : '',
		hasReload ? 'r' : '',
		hasMute ? (isMuted ? 'M' : 'm') : '',
		hasDuplicate ? 'd' : '',
		hasMoveDisplay ? 'v' : '',
		hasPopout ? (isPoppedOut ? 'O' : 'o') : '',
		hasPin ? (isWindowPinned ? 'P' : 'p') : '',
		hasOpacity ? (isGhost ? 'G' : 'g') : '',
		hasShade ? (isShaded ? 'H' : 'h') : '',
		hasFullscreen ? (isFullscreen ? 'F' : 'f') : '',
		hasDock ? (dockedSide !== null ? 'K' : 'k') : '',
		closeLabelText,
	].join('|');

	useEffect(() => {
		if (!collapsibleMode || !isExpanded) {
			setIsOverflowOpen(false);
			return;
		}
		const timer = window.setTimeout(() => setIsOverflowOpen(true), 200);
		return () => window.clearTimeout(timer);
	}, [collapsibleMode, isExpanded]);

	useEffect(() => {
		if (collapsibleMode !== 'ribbon') {
			setRibbonTracks(null);
			return;
		}
		const container = ribbonControlsRef.current;
		if (!container) return;

		const measure = () => {
			const containerRect = container.getBoundingClientRect();
			if (containerRect.width <= 0 && containerRect.height <= 0) return;
			const rootPx = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
			const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button')).filter((btn) => !btn.closest('[data-window-snap-menu]'));
			const nextTracks = buttons.map((btn) => {
				const rect = btn.getBoundingClientRect();
				const rawStart = isVertical ? rect.top - containerRect.top : rect.left - containerRect.left;
				const rawSize = isVertical ? rect.height : rect.width;
				const inset = rawSize >= 22 ? Math.min(3, Math.floor(rawSize * 0.1)) : 0;
				const startRem = Number(((rawStart + inset) / rootPx).toFixed(4));
				const sizeRem = Number((Math.max(4, rawSize - inset * 2) / rootPx).toFixed(4));
				return {
					startRem,
					sizeRem,
					isClose: btn.getAttribute('aria-label') === closeLabelText,
					isActive: btn.getAttribute('aria-pressed') === 'true',
				};
			});
			setRibbonTracks((prev) => {
				if (
					prev &&
					prev.length === nextTracks.length &&
					prev.every((p, i) => {
						const n = nextTracks[i];
						return n && Math.abs(p.startRem - n.startRem) < 0.005 && Math.abs(p.sizeRem - n.sizeRem) < 0.005 && p.isClose === n.isClose && p.isActive === n.isActive;
					})
				) {
					return prev;
				}
				return nextTracks;
			});
		};

		measure();
		const rafId = window.requestAnimationFrame(measure);
		let ro: ResizeObserver | undefined;
		if (typeof ResizeObserver !== 'undefined') {
			ro = new ResizeObserver(measure);
			ro.observe(container);
		}
		return () => {
			window.cancelAnimationFrame(rafId);
			ro?.disconnect();
		};
	}, [collapsibleMode, isVertical, closeLabelText, ribbonTrackKey]);

	useEffect(() => {
		return () => {
			if (snapCloseTimerRef.current) window.clearTimeout(snapCloseTimerRef.current);
		};
	}, []);

	useEffect(() => {
		const bridge = resolveElectronBridge(customBridge);
		const validBridge = Boolean(bridge && (bridge.isXernerxDesktop || typeof bridge.minimize === 'function' || typeof bridge.close === 'function'));
		setHasBridge(validBridge);
		setBridgeFlags({
			dock: Boolean(bridge?.setDockedMode),
			pin: Boolean(bridge?.setAlwaysOnTop),
			fullscreen: Boolean(bridge?.setFullscreen),
			shade: Boolean(bridge?.setWindowShade),
			opacity: Boolean(bridge?.setOpacity),
			popout: Boolean(bridge?.openCompanionWindow),
			display: Boolean(bridge?.moveToNextDisplay),
			duplicate: Boolean(bridge?.duplicateWindow),
			reload: Boolean(bridge?.reload),
			mute: Boolean(bridge?.setMuted),
		});
		if (!validBridge) return;
		bridge?.isMaximized?.()?.then?.((val) => setMaximized(Boolean(val)));
		bridge?.isAlwaysOnTop?.()?.then?.((val) => setIsWindowPinned(Boolean(val)));
		bridge?.isFullscreen?.()?.then?.((val) => setIsFullscreen(Boolean(val)));
		bridge?.isMuted?.()?.then?.((val) => setIsMuted(Boolean(val)));
		bridge?.getDockedState?.()?.then?.((st) => {
			if (st && typeof st === 'object') setDockedSide(st.side || null);
		});
		const unsubMax = bridge?.onMaximizedChange?.((val) => setMaximized(Boolean(val)));
		const unsubDock = bridge?.onDockedStateChange?.((st) => {
			if (st && typeof st === 'object') setDockedSide(st.side || null);
		});
		return () => {
			unsubMax?.();
			unsubDock?.();
		};
	}, [customBridge]);

	if (!isApp && !hasBridge) return null;

	const handleClose = () => {
		const performClose = () => {
			void getActiveBridge()?.close?.();
		};
		if (dirtyState) {
			dirtyState.guardNavigation(performClose, 'window:close');
		} else {
			performClose();
		}
	};

	const toggleMaximize = async () => {
		const electron = getActiveBridge();
		if (electron?.maximize) {
			await electron.maximize();
			const nextMax = Boolean(await electron.isMaximized?.());
			setMaximized(nextMax);
			onSnapChange?.(nextMax ? 'full' : null);
			return;
		}
		setMaximized((prev) => {
			const next = !prev;
			if (next) setDockedSide(null);
			onSnapChange?.(next ? 'full' : null);
			return next;
		});
	};

	const applySnap = async (side: WindowSnapSide) => {
		setSnapOpen(false);
		const electron = getActiveBridge();
		if (side === 'full') {
			if (electron?.maximize && !maximized) {
				await electron.maximize();
			}
			setDockedSide(null);
			setMaximized(true);
			onSnapChange?.('full');
			return;
		}
		if (electron?.setDockedMode) {
			const res = await electron.setDockedMode(side);
			const nextSide = res && typeof res === 'object' ? (res.side ?? null) : side;
			setDockedSide(nextSide);
			setMaximized(false);
			onSnapChange?.(nextSide);
			return;
		}
		setDockedSide(side);
		setMaximized(false);
		onSnapChange?.(side);
	};

	const cycleDockedMode = async () => {
		const electron = getActiveBridge();
		if (!electron?.setDockedMode) {
			setDockedSide((prev) => {
				const next = prev === null ? 'left' : prev === 'left' ? 'right' : null;
				if (next !== null) setMaximized(false);
				onSnapChange?.(next);
				return next;
			});
			return;
		}
		const res = await electron.setDockedMode();
		if (res && typeof res === 'object') {
			const nextSide = res.side || null;
			setDockedSide(nextSide);
			if (nextSide !== null) setMaximized(false);
			onSnapChange?.(nextSide);
		}
	};

	const togglePin = async () => {
		const next = !isWindowPinned;
		const electron = getActiveBridge();
		if (electron?.setAlwaysOnTop) await electron.setAlwaysOnTop(next);
		setIsWindowPinned(next);
		onPinChange?.(next);
	};

	const toggleOpacity = async () => {
		const next = !isGhost;
		const electron = getActiveBridge();
		if (electron?.setOpacity) await electron.setOpacity(next ? 0.6 : 1);
		setIsGhost(next);
		onOpacityChange?.(next);
	};

	const toggleShade = async () => {
		const next = !isShaded;
		const electron = getActiveBridge();
		if (electron?.setWindowShade) await electron.setWindowShade(next);
		setIsShaded(next);
		onShadeChange?.(next);
	};

	const toggleFullscreen = async () => {
		const next = !isFullscreen;
		const electron = getActiveBridge();
		if (electron?.setFullscreen) {
			await electron.setFullscreen(next);
		} else if (!onFullscreenChange && typeof document !== 'undefined') {
			try {
				if (next && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
				else if (!next && document.fullscreenElement && document.exitFullscreen) await document.exitFullscreen();
			} catch {}
		}
		setIsFullscreen(next);
		onFullscreenChange?.(next);
	};

	const togglePopout = async () => {
		const next = !isPoppedOut;
		const electron = getActiveBridge();
		if (electron?.openCompanionWindow) await electron.openCompanionWindow(typeof window !== 'undefined' ? window.location.href : undefined);
		setIsPoppedOut(next);
		onPopoutChange?.(next);
	};

	const triggerMoveDisplay = async () => {
		const electron = getActiveBridge();
		if (electron?.moveToNextDisplay) await electron.moveToNextDisplay();
		onMoveDisplay?.();
	};

	const triggerDuplicate = async () => {
		const electron = getActiveBridge();
		if (electron?.duplicateWindow) await electron.duplicateWindow();
		onDuplicate?.();
	};

	const triggerReload = async () => {
		const electron = getActiveBridge();
		if (electron?.reload) await electron.reload(false);
		else if (!onReload && typeof window !== 'undefined') window.location.reload();
		onReload?.();
	};

	const toggleMute = async () => {
		const next = !isMuted;
		const electron = getActiveBridge();
		if (electron?.setMuted) await electron.setMuted(next);
		setIsMuted(next);
		onMuteChange?.(next);
	};

	const openSnapMenu = () => {
		if (!showSnapLayout) return;
		if (snapCloseTimerRef.current) {
			window.clearTimeout(snapCloseTimerRef.current);
			snapCloseTimerRef.current = null;
		}
		setSnapOpen(true);
	};

	const scheduleCloseSnapMenu = () => {
		if (!showSnapLayout) return;
		if (snapCloseTimerRef.current) window.clearTimeout(snapCloseTimerRef.current);
		snapCloseTimerRef.current = window.setTimeout(() => setSnapOpen(false), 140);
	};

	const dockTitle = t('common.windowControls.dock');
	const DockIcon = dockedSide === 'left' ? PanelLeft : dockedSide === 'right' ? PanelRight : Columns2;
	const isGlassPill = effectiveControls === 'circle' || effectiveControls === 'capsule' || effectiveControls === 'squircle';
	const shapeClass = effectiveControls === 'squircle' ? 'rounded-[0.625rem] [corner-shape:squircle]' : 'rounded-full';
	const btnSizeClass = effectiveControls === 'capsule' ? 'h-7 w-7' : 'h-8 w-8';
	const keycapBaseClass =
		'inline-flex h-8 w-8 items-center justify-center rounded-[0.5rem] border border-(--border)/25 border-b-[0.1875rem] border-b-black/45 bg-[radial-gradient(circle_at_50%_38%,color-mix(in_srgb,var(--foreground)_75%,black_25%)_0%,color-mix(in_srgb,var(--foreground)_96%,white_4%)_78%)] p-0 leading-none shadow-[inset_0_0.0625rem_0_rgba(255,255,255,0.14),0_0.125rem_0.25rem_rgba(0,0,0,0.32)] transition-all active:translate-y-[0.0625rem] active:border-b-[0.0625rem]';

	const utilityActions: UtilityActionSpec[] = [
		...(hasReload
			? [
					{
						id: 'reload' as const,
						label: 'Reload window',
						icon: RotateCw,
						active: false,
						cliSymbol: 'R',
						onClick: () => void triggerReload(),
					},
				]
			: []),
		...(hasMute
			? [
					{
						id: 'mute' as const,
						label: isMuted ? 'Unmute notifications' : 'Mute notifications',
						icon: isMuted ? BellOff : Bell,
						active: isMuted,
						cliSymbol: isMuted ? '!' : 'M',
						onClick: () => void toggleMute(),
					},
				]
			: []),
		...(hasDuplicate
			? [
					{
						id: 'duplicate' as const,
						label: 'Duplicate window',
						icon: CopyPlus,
						active: false,
						cliSymbol: '+',
						onClick: () => void triggerDuplicate(),
					},
				]
			: []),
		...(hasMoveDisplay
			? [
					{
						id: 'display' as const,
						label: 'Move to next display',
						icon: MonitorUp,
						active: false,
						cliSymbol: 'D',
						onClick: () => void triggerMoveDisplay(),
					},
				]
			: []),
		...(hasPopout
			? [
					{
						id: 'popout' as const,
						label: isPoppedOut ? 'Dock mini window' : 'Pop out mini window',
						icon: PictureInPicture2,
						active: isPoppedOut,
						cliSymbol: 'o',
						onClick: () => void togglePopout(),
					},
				]
			: []),
		...(hasPin
			? [
					{
						id: 'pin' as const,
						label: isWindowPinned ? 'Unpin window' : 'Pin window on top',
						icon: Pin,
						active: isWindowPinned,
						cliSymbol: isWindowPinned ? '*' : '^',
						onClick: () => void togglePin(),
						iconClassName: isWindowPinned ? '' : '-rotate-45',
					},
				]
			: []),
		...(hasOpacity
			? [
					{
						id: 'opacity' as const,
						label: isGhost ? 'Disable ghost opacity' : 'Toggle ghost opacity',
						icon: Ghost,
						active: isGhost,
						cliSymbol: '~',
						onClick: () => void toggleOpacity(),
					},
				]
			: []),
		...(hasShade
			? [
					{
						id: 'shade' as const,
						label: isShaded ? 'Unroll window' : 'Roll up window',
						icon: isShaded ? ChevronsDown : ChevronsUp,
						active: isShaded,
						cliSymbol: isShaded ? 'v' : 'n',
						onClick: () => void toggleShade(),
					},
				]
			: []),
		...(hasFullscreen
			? [
					{
						id: 'fullscreen' as const,
						label: isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen',
						icon: isFullscreen ? Minimize2 : Maximize2,
						active: isFullscreen,
						cliSymbol: 'F',
						onClick: () => void toggleFullscreen(),
					},
				]
			: []),
		...(hasDock
			? [
					{
						id: 'dock' as const,
						label: dockTitle,
						icon: DockIcon,
						active: dockedSide !== null,
						cliSymbol: dockedSide === 'left' ? '<' : dockedSide === 'right' ? '>' : '|',
						onClick: () => void cycleDockedMode(),
					},
				]
			: []),
	];

	const hasUtilities = utilityActions.length > 0;

	const renderUtilityCell = (action: UtilityActionSpec, isFirstCell: boolean) => {
		const Icon = action.icon;
		const iconExtra = action.iconClassName ?? '';
		const commonProps = {
			variant: 'unstyled' as const,
			focusRing: 'inset' as const,
			type: 'button' as const,
			'aria-label': action.label,
			'aria-pressed': action.active,
			title: action.label,
			onClick: action.onClick,
		};

		switch (effectiveControls) {
			case 'chamfer':
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={`group/btn relative inline-flex h-8 w-8 items-center justify-center p-0 leading-none transition-colors ${action.active ? 'text-(--accent)' : 'text-(--text-muted) hover:text-(--accent)'}`}>
						<ChamferFrame />
						<Icon size={13} strokeWidth={2} className={`relative z-10 block shrink-0 transition-transform ${iconExtra}`} />
					</Button>
				);
			case 'hex':
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={`group/btn relative inline-flex h-8 w-8 items-center justify-center p-0 leading-none transition-colors ${action.active ? 'text-(--accent)' : 'text-(--text-muted) hover:text-(--accent)'}`}>
						<HexDoubleFrame />
						<Icon size={12} strokeWidth={2} className={`relative z-10 block shrink-0 transition-transform ${iconExtra}`} />
					</Button>
				);
			case 'keycap':
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={`${keycapBaseClass} ${action.active ? 'border-(--accent)/45 text-(--accent)' : 'text-(--text-muted) hover:border-(--accent)/35 hover:text-(--accent)'}`}>
						<Icon size={13} strokeWidth={2} className={`block shrink-0 transition-transform ${iconExtra}`} />
					</Button>
				);
			case 'slanted':
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={`inline-flex h-7 w-8 -skew-x-12 items-center justify-center rounded-[0.1875rem] border p-0 leading-none transition-all ${
							action.active
								? 'border-(--accent)/50 bg-(--accent)/22 text-(--accent)'
								: 'border-(--border)/22 bg-(--foreground)/60 text-(--text-muted) hover:border-(--accent)/45 hover:bg-(--accent)/18 hover:text-(--text)'
						}`}>
						<Icon size={12} strokeWidth={2} className={`block shrink-0 skew-x-12 transition-transform ${iconExtra}`} />
					</Button>
				);
			case 'led':
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={`group/btn inline-flex items-center justify-center p-0 leading-none ${isVertical ? 'h-8 w-7' : 'h-7 w-8'}`}>
						<span
							className={`inline-flex items-center justify-center rounded-full transition-all ${isVertical ? 'h-full w-2.5' : 'h-2.5 w-full'} ${
								action.active ? 'bg-(--accent) text-(--accent-contrast,white) shadow-[0_0_0.5rem_color-mix(in_srgb,var(--accent)_50%,transparent)]' : 'bg-(--border)/35 text-(--text) group-hover/btn:bg-(--accent)/75'
							}`}>
							<Icon size={7} strokeWidth={2.75} className={`block shrink-0 opacity-0 transition-opacity group-hover/controls:opacity-100 group-focus-visible/btn:opacity-100 ${iconExtra}`} />
						</span>
					</Button>
				);
			case 'cli':
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={`inline-flex h-7 items-center justify-center rounded-[0.25rem] px-1 font-mono text-[0.75rem] leading-none transition-colors ${
							action.active ? 'text-(--accent)' : 'text-(--text-muted) hover:bg-(--foreground)/50 hover:text-(--accent)'
						}`}>
						<span aria-hidden="true" className="opacity-50">[</span>
						<span aria-hidden="true" className="px-0.5">{action.cliSymbol}</span>
						<span aria-hidden="true" className="opacity-50">]</span>
					</Button>
				);
			case 'notch':
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={`inline-flex h-6 w-6 items-center justify-center rounded-[0.25rem] p-0 leading-none transition-colors ${action.active ? 'text-(--accent)' : 'text-(--text-muted) hover:text-(--accent)'}`}>
						<Icon size={11} strokeWidth={1.85} className={`block shrink-0 transition-transform ${iconExtra}`} />
					</Button>
				);
			case 'inline':
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={`inline-flex h-7 w-7 items-center justify-center rounded-md p-0 leading-none transition-colors ${
							action.active ? 'bg-(--accent)/15 text-(--accent)' : 'text-(--text-muted) hover:bg-(--foreground)/60 hover:text-(--text)'
						}`}>
						<Icon size={13} strokeWidth={2} className={`block shrink-0 transition-transform ${iconExtra}`} />
					</Button>
				);
			case 'chip':
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={`inline-flex items-center justify-center p-0 leading-none transition-colors ${
							isVertical
								? `h-8 w-full ${isFirstCell ? 'rounded-b-[0.55rem]' : ''}`
								: `h-full w-8 ${isFirstCell ? 'rounded-l-[0.55rem]' : ''}`
						} ${action.active ? 'bg-(--accent)/18 text-(--accent)' : 'text-(--text-muted) hover:bg-(--accent)/12 hover:text-(--accent)'}`}>
						<Icon size={12} strokeWidth={2} className={`block shrink-0 transition-transform ${iconExtra}`} />
					</Button>
				);
			case 'endcap':
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={`inline-flex items-center justify-center p-0 leading-none transition-colors ${
							isVertical
								? `h-8 w-full ${isFirstCell ? 'rounded-b-[0.425rem]' : ''}`
								: `h-full w-8 ${isFirstCell ? 'rounded-l-[0.425rem]' : ''}`
						} ${action.active ? 'bg-(--accent)/15 text-(--accent)' : 'text-(--text-muted) hover:bg-(--foreground)/65 hover:text-(--text)'}`}>
						<Icon size={12} strokeWidth={2} className={`block shrink-0 transition-transform ${iconExtra}`} />
					</Button>
				);
			case 'corner-notch':
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={`inline-flex h-7 w-7 items-center justify-center rounded-[0.375rem] border p-0 leading-none transition-colors ${
							action.active
								? 'border-(--accent)/45 bg-(--accent)/15 text-(--accent)'
								: 'border-transparent text-(--text-muted) hover:border-(--border)/25 hover:bg-(--foreground)/75 hover:text-(--text)'
						}`}>
						<Icon size={12} strokeWidth={1.85} className={`block shrink-0 transition-transform ${iconExtra}`} />
					</Button>
				);
			case 'split':
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={`inline-flex h-7 w-7 items-center justify-center rounded-[0.375rem] border p-0 leading-none transition-colors ${
							action.active
								? 'border-(--accent)/45 bg-(--accent)/15 text-(--accent)'
								: 'border-transparent text-(--text-muted) hover:border-(--border)/22 hover:bg-(--foreground)/70 hover:text-(--text)'
						}`}>
						<Icon size={12} strokeWidth={1.85} className={`block shrink-0 transition-transform ${iconExtra}`} />
					</Button>
				);
			case 'tab':
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={`inline-flex items-center justify-center p-0 leading-none transition-colors ${
							isVertical
								? `h-8 w-full ${isFirstCell ? (controlsOnLeft ? 'rounded-br-[0.7rem]' : 'rounded-bl-[0.7rem]') : ''}`
								: `h-full w-9 ${isFirstCell && !controlsOnLeft ? 'rounded-bl-[0.7rem]' : ''}`
						} ${action.active ? 'bg-(--accent)/18 text-(--accent)' : 'text-(--text-muted) hover:bg-(--accent)/12 hover:text-(--accent)'}`}>
						<Icon size={13} strokeWidth={2} className={`block shrink-0 transition-transform ${iconExtra}`} />
					</Button>
				);
			default:
				return (
					<Button
						key={action.id}
						{...commonProps}
						className={
							isGlassPill
								? `${btnSizeClass} ${shapeClass} ${effectiveControls === 'capsule' ? '' : 'border'} inline-flex items-center justify-center p-0 leading-none transition-all ${
										action.active
											? 'border-(--accent)/40 bg-(--accent)/20 text-(--accent)'
											: effectiveControls === 'capsule'
												? 'text-(--text-muted) hover:bg-(--accent)/20 hover:text-(--accent)'
												: 'border-(--border)/15 bg-(--foreground)/50 text-(--text-muted) hover:border-(--accent)/40 hover:bg-(--accent)/20 hover:text-(--accent)'
									}`
								: effectiveControls === 'macos' || effectiveControls === 'minimal'
									? `inline-flex h-6 w-6 items-center justify-center rounded-full p-0 leading-none transition-all ${
											action.active ? 'border border-(--accent)/40 bg-(--accent)/20 text-(--accent)' : 'text-(--text-muted) hover:bg-(--foreground)/50 hover:text-(--accent)'
										}`
									: `inline-flex h-8 w-8 items-center justify-center p-0 leading-none transition-colors ${action.active ? 'text-(--accent)' : 'text-(--text) hover:text-(--accent)'}`
						}>
						<Icon size={effectiveControls === 'windows' ? 15 : isGlassPill ? 13 : 12} className={`block shrink-0 transition-transform ${iconExtra}`} />
					</Button>
				);
		}
	};

	const renderUtilities = () => utilityActions.map((action, idx) => renderUtilityCell(action, idx === 0));

	const wrapSnapMaximize = (maxButton: React.ReactNode) => {
		if (!showSnapLayout) return maxButton;
		const isJoined = effectiveControls === 'tab' || effectiveControls === 'chip' || effectiveControls === 'endcap';
		const posClass = isVertical
			? controlsOnLeft
				? 'left-full top-0 ml-2'
				: 'right-full top-0 mr-2'
			: controlsOnLeft
				? 'left-0 top-full mt-2'
				: 'right-0 top-full mt-2';

		return (
			<div
				className={`relative ${isJoined ? 'inline-flex items-stretch' : 'inline-flex items-center'}`}
				onMouseEnter={openSnapMenu}
				onMouseLeave={scheduleCloseSnapMenu}
				onFocusCapture={openSnapMenu}
				onBlurCapture={(e) => {
					if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSnapOpen(false);
				}}
				onKeyDown={(e) => {
					if (e.key === 'Escape') setSnapOpen(false);
				}}>
				{maxButton}
				{snapOpen && (
					<div
						role="menu"
						aria-label="Snap layouts"
						data-window-snap-menu=""
						onMouseEnter={openSnapMenu}
						onMouseLeave={scheduleCloseSnapMenu}
						className={`absolute z-50 flex items-center gap-1.5 rounded-[0.75rem] border border-(--border)/20 bg-(--background)/95 p-1.5 shadow-xl backdrop-blur-md [corner-shape:squircle] ${posClass}`}>
						{[
							{ side: 'left' as const, label: 'Snap left half', active: dockedSide === 'left' },
							{ side: 'right' as const, label: 'Snap right half', active: dockedSide === 'right' },
							{ side: 'full' as const, label: 'Maximize full window', active: maximized && dockedSide === null },
						].map((opt) => (
							<Button
								key={opt.side}
								variant="unstyled"
								focusRing="inset"
								type="button"
								role="menuitem"
								aria-label={opt.label}
								title={opt.label}
								onClick={() => void applySnap(opt.side)}
								className={`flex h-8 w-11 cursor-pointer items-center justify-center rounded-[0.4375rem] border p-1 transition-colors ${
									opt.active ? 'border-(--accent)/65 bg-(--accent)/18' : 'border-(--border)/18 bg-(--foreground)/65 hover:border-(--accent)/50 hover:bg-(--accent)/12'
								}`}>
								<span aria-hidden="true" className="flex h-full w-full gap-0.5">
									{opt.side === 'left' ? (
										<>
											<span className="h-full flex-1 rounded-[0.125rem] bg-(--accent)" />
											<span className="h-full flex-1 rounded-[0.125rem] bg-(--border)/25" />
										</>
									) : opt.side === 'right' ? (
										<>
											<span className="h-full flex-1 rounded-[0.125rem] bg-(--border)/25" />
											<span className="h-full flex-1 rounded-[0.125rem] bg-(--accent)" />
										</>
									) : (
										<span className="h-full w-full rounded-[0.125rem] bg-(--accent)" />
									)}
								</span>
							</Button>
						))}
					</div>
				)}
			</div>
		);
	};

	const wrapCollapsible = (controlsNode: React.ReactNode) => {
		if (!collapsibleMode) return controlsNode;
		const isFramedStyle = effectiveControls === 'tab' || effectiveControls === 'notch' || effectiveControls === 'corner-notch';
		const overlaySurfaceClass = overlay
			? isFramedStyle
				? 'bg-(--background)/95 backdrop-blur-md'
				: 'rounded-lg bg-(--background)/95 px-1 py-0.5 backdrop-blur-md'
			: '';

		if (collapsibleMode === 'ribbon') {
			const fallbackBarCount = Math.min(utilityActions.length + 3, 6);
			const hasActiveUtility = utilityActions.some((action) => action.active);
			const fallbackBars = Array.from({ length: fallbackBarCount }, (_, idx) => {
				const isCloseHint = isVertical ? idx === 0 : idx === fallbackBarCount - 1;
				const isUtilityHint = hasActiveUtility && (isVertical ? idx === fallbackBarCount - 1 : idx === 0);
				return { idx, isCloseHint, isUtilityHint };
			});

			return (
				<div
					data-window-controls-collapsible=""
					data-collapsible-variant="ribbon"
					data-alignment={alignment}
					data-expanded={isExpanded ? 'true' : 'false'}
					onMouseEnter={() => setIsHovered(true)}
					onMouseLeave={() => setIsHovered(false)}
					onFocusCapture={() => setIsFocused(true)}
					onBlurCapture={(e) => {
						if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsFocused(false);
					}}
					onKeyDown={(e) => {
						if (e.key === 'Escape') {
							setIsNodePinned(false);
							setIsHovered(false);
							setIsFocused(false);
						}
					}}
					className={`app-no-drag relative inline-flex ${overlay && !isExpanded ? 'pointer-events-none' : 'pointer-events-auto'} ${isVertical ? `items-stretch ${controlsOnLeft ? 'pl-1.5' : 'pr-1.5'}` : `flex-col items-stretch ${overlay ? 'pt-1' : 'pt-1.5'}`}`}>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						data-window-controls-node=""
						aria-label={isExpanded ? 'Collapse window controls' : 'Expand window controls'}
						aria-expanded={isExpanded}
						onClick={() => setIsNodePinned((prev) => !prev)}
						className={`group/ribbon pointer-events-auto absolute z-10 flex cursor-pointer p-0 transition-opacity duration-150 motion-reduce:transition-none ${
							isVertical
								? `inset-y-0 flex-col justify-start ${ribbonTracks ? '' : 'gap-1 py-1'} ${controlsOnLeft ? 'left-0 items-start pl-0' : 'right-0 items-end pr-0'} ${isExpanded ? 'w-1.5 opacity-85 hover:opacity-100' : overlay ? 'w-2.5 opacity-100' : 'w-full opacity-100'}`
								: `inset-x-0 top-0 flex-row items-start ${ribbonTracks ? '' : 'gap-1 px-0.5'} pt-0 ${controlsOnLeft ? 'justify-start' : 'justify-end'} ${isExpanded ? 'h-1.5 opacity-85 hover:opacity-100' : overlay ? 'h-2.5 opacity-100' : 'h-full opacity-100'}`
						}`}>
						{ribbonTracks
							? ribbonTracks.map((track, idx) => (
									<span
										key={idx}
										aria-hidden="true"
										style={
											isVertical
												? { top: `${track.startRem}rem`, height: `${track.sizeRem}rem` }
												: { left: `${track.startRem}rem`, width: `${track.sizeRem}rem` }
										}
										className={`block rounded-full transition-colors duration-200 motion-reduce:transition-none ${
											isVertical ? `absolute w-[0.1875rem] ${controlsOnLeft ? 'left-0' : 'right-0'}` : 'absolute top-0 h-[0.1875rem]'
										} ${
											track.isActive
												? 'bg-(--accent) shadow-[0_0_0.5rem_color-mix(in_srgb,var(--accent)_55%,transparent)] motion-reduce:shadow-none'
												: track.isClose
													? isExpanded
														? 'bg-(--accent-red)/75 group-hover/ribbon:bg-(--accent-red)'
														: 'bg-(--border)/50 group-hover/ribbon:bg-(--accent-red)/85'
													: isExpanded
														? 'bg-(--accent)/55 group-hover/ribbon:bg-(--accent)'
														: 'bg-(--border)/50 group-hover/ribbon:bg-(--accent)/75'
										}`}
									/>
								))
							: fallbackBars.map(({ idx, isCloseHint, isUtilityHint }) => (
									<span
										key={idx}
										aria-hidden="true"
										className={`block flex-1 rounded-full transition-colors duration-200 motion-reduce:transition-none ${
											isVertical ? 'min-h-2 max-h-6 w-[0.1875rem]' : 'min-w-2 max-w-6 h-[0.1875rem]'
										} ${
											isUtilityHint
												? 'bg-(--accent) shadow-[0_0_0.5rem_color-mix(in_srgb,var(--accent)_55%,transparent)] motion-reduce:shadow-none'
												: isCloseHint
													? isExpanded
														? 'bg-(--accent-red)/75 group-hover/ribbon:bg-(--accent-red)'
														: 'bg-(--border)/50 group-hover/ribbon:bg-(--accent-red)/85'
													: isExpanded
														? 'bg-(--accent)/55 group-hover/ribbon:bg-(--accent)'
														: 'bg-(--border)/50 group-hover/ribbon:bg-(--accent)/75'
										}`}
									/>
								))}
					</Button>
					<div className={`inline-flex ${isOverflowOpen || snapOpen ? 'overflow-visible' : 'overflow-hidden'}`}>
						<div
							ref={ribbonControlsRef}
							aria-hidden={!isExpanded}
							className={`inline-flex transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none ${overlaySurfaceClass} ${
								isExpanded
									? 'visible translate-x-0 translate-y-0 opacity-100'
									: `invisible pointer-events-none opacity-0 ${isVertical ? (controlsOnLeft ? '-translate-x-full' : 'translate-x-full') : '-translate-y-full'}`
							}`}>
							{controlsNode}
						</div>
					</div>
				</div>
			);
		}
		return (
			<div
				data-window-controls-collapsible=""
				data-collapsible-variant="dot"
				data-alignment={alignment}
				data-expanded={isExpanded ? 'true' : 'false'}
				onMouseEnter={() => setIsHovered(true)}
				onMouseLeave={() => setIsHovered(false)}
				onFocusCapture={() => setIsFocused(true)}
				onBlurCapture={(e) => {
					if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsFocused(false);
				}}
				onKeyDown={(e) => {
					if (e.key === 'Escape') {
						setIsNodePinned(false);
						setIsHovered(false);
						setIsFocused(false);
					}
				}}
				className={`app-no-drag relative inline-flex ${isVertical ? 'flex-col-reverse items-center justify-end' : `h-8 items-center ${controlsOnLeft ? 'flex-row-reverse justify-start' : 'justify-end'}`}`}>
				<div
					className={`flex items-center transition-[max-width,max-height,opacity,transform] duration-200 ease-out motion-reduce:transition-none ${
						isOverflowOpen || snapOpen ? 'overflow-visible' : 'overflow-hidden'
					} ${
						isVertical
							? isExpanded
								? 'max-h-[40rem] translate-y-0 pt-1 opacity-100'
								: 'pointer-events-none max-h-0 opacity-0'
							: isExpanded
								? `max-w-[48rem] translate-x-0 opacity-100 ${controlsOnLeft ? 'pl-1' : 'pr-1'}`
								: 'pointer-events-none max-w-0 opacity-0'
					}`}>
					{controlsNode}
				</div>
				<Button
					variant="unstyled"
					focusRing="inset"
					type="button"
					data-window-controls-node=""
					aria-label={isExpanded ? 'Collapse window controls' : 'Expand window controls'}
					aria-expanded={isExpanded}
					onClick={() => setIsNodePinned((prev) => !prev)}
					className={`inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full p-0 transition-opacity duration-150 motion-reduce:transition-none ${
						isExpanded ? 'opacity-45 hover:opacity-100' : 'opacity-100'
					}`}>
					<span
						aria-hidden="true"
						className={`block rounded-full bg-(--accent) transition-all duration-200 motion-reduce:shadow-none motion-reduce:transition-none ${
							isExpanded ? 'h-1.5 w-1.5 opacity-80' : 'h-2.5 w-2.5 shadow-[0_0_0.625rem_color-mix(in_srgb,var(--accent)_65%,transparent)]'
						}`}
					/>
				</Button>
			</div>
		);
	};

	const minLabel = t('common.windowControls.minimize');
	const maxLabel = t('common.windowControls.maximize');
	const closeLabel = t('common.windowControls.close');

	if (effectiveControls === 'corner-notch') {
		return wrapCollapsible(
			<div
				data-window-controls="corner-notch"
				data-alignment={alignment}
				className={`app-no-drag group/controls relative inline-flex items-center gap-0.5 border border-(--border)/22 bg-transparent p-0.5 ${
					isVertical ? 'flex-col-reverse' : ''
				} ${controlsOnLeft ? 'rounded-br-[0.75rem]' : 'rounded-bl-[0.75rem]'}`}>
				<svg
					aria-hidden="true"
					viewBox="0 0 10 10"
					className={`pointer-events-none absolute top-0 h-2.5 w-2.5 ${controlsOnLeft ? '-right-2.5 scale-x-[-1]' : '-left-2.5'}`}>
					<path d="M0,0 A10,10 0 0,1 10,10" fill="none" strokeWidth={1} className="stroke-(--border)/22" />
				</svg>
				{renderUtilities()}
				<Button
					variant="unstyled"
					focusRing="inset"
					type="button"
					aria-label={minLabel}
					title={minLabel}
					onClick={() => getActiveBridge()?.minimize?.()}
					className="inline-flex h-7 w-7 items-center justify-center rounded-[0.375rem] border border-transparent p-0 leading-none text-(--text-muted) transition-colors hover:border-(--border)/25 hover:bg-(--foreground)/75 hover:text-(--text)">
					<Minus size={12} strokeWidth={1.85} className="block shrink-0" />
				</Button>
				{wrapSnapMaximize(
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={maxLabel}
						title={maxLabel}
						aria-haspopup={showSnapLayout ? 'menu' : undefined}
						onClick={toggleMaximize}
						className="inline-flex h-7 w-7 items-center justify-center rounded-[0.375rem] border border-transparent p-0 leading-none text-(--text-muted) transition-colors hover:border-(--border)/25 hover:bg-(--foreground)/75 hover:text-(--text)">
						{maximized ? <Copy size={10} strokeWidth={1.85} className="block shrink-0" /> : <Square size={10} strokeWidth={1.85} className="block shrink-0" />}
					</Button>
				)}
				<Button
					variant="unstyled"
					focusRing="inset"
					type="button"
					aria-label={closeLabel}
					title={closeLabel}
					onClick={handleClose}
					className="inline-flex h-7 w-7 items-center justify-center rounded-[0.375rem] border border-transparent p-0 leading-none text-(--text-muted) transition-colors hover:border-(--accent-red)/40 hover:bg-(--accent-red)/18 hover:text-(--accent-red)">
					<X size={12} strokeWidth={1.85} className="block shrink-0" />
				</Button>
			</div>
		);
	}

	if (effectiveControls === 'split') {
		const rule = <span aria-hidden="true" className={`shrink-0 bg-(--border)/22 ${isVertical ? 'h-px w-3' : 'h-3 w-px'}`} />;
		const splitItems: React.ReactNode[] = [
			...utilityActions.map((action, idx) => renderUtilityCell(action, idx === 0)),
			<Button
				key="min"
				variant="unstyled"
				focusRing="inset"
				type="button"
				aria-label={minLabel}
				title={minLabel}
				onClick={() => getActiveBridge()?.minimize?.()}
				className="inline-flex h-7 w-7 items-center justify-center rounded-[0.375rem] border border-transparent p-0 leading-none text-(--text-muted) transition-colors hover:border-(--border)/22 hover:bg-(--foreground)/70 hover:text-(--text)">
				<Minus size={12} strokeWidth={1.85} className="block shrink-0" />
			</Button>,
			<React.Fragment key="max">
				{wrapSnapMaximize(
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={maxLabel}
						title={maxLabel}
						aria-haspopup={showSnapLayout ? 'menu' : undefined}
						onClick={toggleMaximize}
						className="inline-flex h-7 w-7 items-center justify-center rounded-[0.375rem] border border-transparent p-0 leading-none text-(--text-muted) transition-colors hover:border-(--border)/22 hover:bg-(--foreground)/70 hover:text-(--text)">
						{maximized ? <Copy size={10} strokeWidth={1.85} className="block shrink-0" /> : <Square size={10} strokeWidth={1.85} className="block shrink-0" />}
					</Button>
				)}
			</React.Fragment>,
			<Button
				key="close"
				variant="unstyled"
				focusRing="inset"
				type="button"
				aria-label={closeLabel}
				title={closeLabel}
				onClick={handleClose}
				className="inline-flex h-7 w-7 items-center justify-center rounded-[0.375rem] border border-transparent p-0 leading-none text-(--text-muted) transition-colors hover:border-(--accent-red)/40 hover:bg-(--accent-red)/18 hover:text-(--accent-red)">
				<X size={12} strokeWidth={1.85} className="block shrink-0" />
			</Button>,
		];

		return wrapCollapsible(
			<div data-window-controls="split" data-alignment={alignment} className={`app-no-drag group/controls inline-flex items-center gap-1 ${isVertical ? 'flex-col-reverse' : ''}`}>
				{splitItems.map((node, idx) => (
					<React.Fragment key={idx}>
						{idx > 0 && rule}
						{node}
					</React.Fragment>
				))}
			</div>
		);
	}

	if (effectiveControls === 'tab') {
		return wrapCollapsible(
			<div
				data-window-controls="tab"
				data-alignment={alignment}
				className={`app-no-drag group/controls relative inline-flex items-stretch border border-(--border)/20 bg-(--foreground)/75 ${
					isVertical ? 'w-8 flex-col-reverse divide-y divide-y-reverse divide-(--border)/15' : 'h-8 divide-x divide-(--border)/15'
				} ${controlsOnLeft ? 'rounded-br-[0.75rem]' : 'rounded-bl-[0.75rem]'}`}>
				<svg
					aria-hidden="true"
					viewBox="0 0 10 10"
					className={`pointer-events-none absolute h-2.5 w-2.5 ${
						isVertical
							? controlsOnLeft
								? 'top-0 -right-2.5 scale-x-[-1]'
								: 'top-0 -left-2.5'
							: controlsOnLeft
								? 'top-0 -right-2.5 scale-x-[-1]'
								: 'top-0 -left-2.5'
					}`}>
					<path d="M0,0 L10,0 L10,10 A10,10 0 0,0 0,0 Z" className="fill-(--foreground)/75" />
					<path d="M0,0 A10,10 0 0,1 10,10" fill="none" strokeWidth={1} className="stroke-(--border)/20" />
				</svg>
				{renderUtilities()}
				<Button
					variant="unstyled"
					focusRing="inset"
					type="button"
					aria-label={minLabel}
					title={minLabel}
					onClick={() => getActiveBridge()?.minimize?.()}
					className={`inline-flex items-center justify-center p-0 leading-none text-(--text-muted) transition-colors hover:bg-(--accent)/12 hover:text-(--accent) ${
						isVertical
							? `h-8 w-full ${!hasUtilities ? (controlsOnLeft ? 'rounded-br-[0.7rem]' : 'rounded-bl-[0.7rem]') : ''}`
							: `h-full w-9 ${!hasUtilities && !controlsOnLeft ? 'rounded-bl-[0.7rem]' : ''}`
					}`}>
					<Minus size={14} strokeWidth={2} className="block shrink-0" />
				</Button>
				{wrapSnapMaximize(
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={maxLabel}
						title={maxLabel}
						aria-haspopup={showSnapLayout ? 'menu' : undefined}
						onClick={toggleMaximize}
						className={`inline-flex items-center justify-center p-0 leading-none text-(--text-muted) transition-colors hover:bg-(--accent)/12 hover:text-(--accent) ${
							isVertical ? 'h-8 w-full' : 'h-full w-9'
						}`}>
						{maximized ? <Copy size={12} strokeWidth={2} className="block shrink-0" /> : <Square size={12} strokeWidth={2} className="block shrink-0" />}
					</Button>
				)}
				<Button
					variant="unstyled"
					focusRing="inset"
					type="button"
					aria-label={closeLabel}
					title={closeLabel}
					onClick={handleClose}
					className={`inline-flex items-center justify-center bg-(--accent-red)/10 p-0 leading-none text-(--text-muted) transition-colors hover:bg-(--accent-red)/28 hover:text-(--accent-red) ${
						isVertical ? 'h-8 w-full' : `h-full w-9 ${controlsOnLeft ? 'rounded-br-[0.7rem]' : ''}`
					}`}>
					<X size={14} strokeWidth={2} className="block shrink-0" />
				</Button>
			</div>
		);
	}

	if (effectiveControls === 'notch') {
		return wrapCollapsible(
			<div
				data-window-controls="notch"
				data-alignment={alignment}
				className={`app-no-drag group/controls relative inline-flex items-center gap-0.5 ${isVertical ? 'w-7 flex-col py-3' : 'h-7 px-3'}`}>
				<svg
					aria-hidden="true"
					viewBox={isVertical ? '0 0 28 120' : '0 0 120 28'}
					preserveAspectRatio="none"
					className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible ${isVertical && controlsOnLeft ? 'scale-x-[-1]' : ''}`}>
					<path
						d={isVertical ? 'M27,0 C27,8 1,8 1,16 L1,104 C1,112 27,112 27,120' : 'M0,1 C8,1 8,27 16,27 L104,27 C112,27 112,1 120,1'}
						fill="none"
						strokeWidth={1}
						vectorEffect="non-scaling-stroke"
						className="stroke-(--border)/35"
					/>
				</svg>
				<div className={`relative z-10 inline-flex items-center gap-1 ${isVertical ? 'flex-col-reverse' : ''}`}>
					{renderUtilities()}
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={minLabel}
						title={minLabel}
						onClick={() => getActiveBridge()?.minimize?.()}
						className="inline-flex h-6 w-6 items-center justify-center rounded-[0.25rem] p-0 leading-none text-(--text-muted) transition-colors hover:text-(--accent)">
						<Minus size={12} strokeWidth={1.75} className="block shrink-0" />
					</Button>
					{wrapSnapMaximize(
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							aria-label={maxLabel}
							title={maxLabel}
							aria-haspopup={showSnapLayout ? 'menu' : undefined}
							onClick={toggleMaximize}
							className="inline-flex h-6 w-6 items-center justify-center rounded-[0.25rem] p-0 leading-none text-(--text-muted) transition-colors hover:text-(--accent)">
							{maximized ? <Copy size={10} strokeWidth={1.75} className="block shrink-0" /> : <Square size={10} strokeWidth={1.75} className="block shrink-0" />}
						</Button>
					)}
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={closeLabel}
						title={closeLabel}
						onClick={handleClose}
						className="inline-flex h-6 w-6 items-center justify-center rounded-[0.25rem] p-0 leading-none text-(--text-muted) transition-colors hover:text-(--accent-red)">
						<X size={12} strokeWidth={1.75} className="block shrink-0" />
					</Button>
				</div>
			</div>
		);
	}

	if (effectiveControls === 'chip') {
		return wrapCollapsible(
			<div
				data-window-controls="chip"
				data-alignment={alignment}
				className={`app-no-drag group/controls inline-flex items-stretch rounded-[0.625rem] border border-(--border)/20 bg-(--foreground)/75 shadow-xs backdrop-blur-md [corner-shape:squircle] ${
					isVertical ? 'w-8 flex-col-reverse divide-y divide-y-reverse divide-(--border)/12' : 'h-7 divide-x divide-(--border)/12'
				}`}>
				{renderUtilities()}
				<Button
					variant="unstyled"
					focusRing="inset"
					type="button"
					aria-label={minLabel}
					title={minLabel}
					onClick={() => getActiveBridge()?.minimize?.()}
					className={`inline-flex items-center justify-center p-0 leading-none text-(--text-muted) transition-colors hover:bg-(--accent)/12 hover:text-(--text) ${
						isVertical ? `h-8 w-full ${hasUtilities ? '' : 'rounded-b-[0.55rem]'}` : `h-full w-8 ${hasUtilities ? '' : 'rounded-l-[0.55rem]'}`
					}`}>
					<Minus size={12} strokeWidth={2} className="block shrink-0" />
				</Button>
				{wrapSnapMaximize(
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={maxLabel}
						title={maxLabel}
						aria-haspopup={showSnapLayout ? 'menu' : undefined}
						onClick={toggleMaximize}
						className={`inline-flex items-center justify-center p-0 leading-none text-(--text-muted) transition-colors hover:bg-(--accent)/12 hover:text-(--accent) ${
							isVertical ? 'h-8 w-full' : 'h-full w-8'
						}`}>
						{maximized ? <Copy size={10} strokeWidth={2} className="block shrink-0" /> : <Square size={10} strokeWidth={2} className="block shrink-0" />}
					</Button>
				)}
				<Button
					variant="unstyled"
					focusRing="inset"
					type="button"
					aria-label={closeLabel}
					title={closeLabel}
					onClick={handleClose}
					className={`inline-flex items-center justify-center p-0 leading-none text-(--text-muted) transition-colors hover:bg-(--accent-red)/18 hover:text-(--accent-red) ${
						isVertical ? 'h-8 w-full rounded-t-[0.55rem]' : 'h-full w-8 rounded-r-[0.55rem]'
					}`}>
					<X size={12} strokeWidth={2} className="block shrink-0" />
				</Button>
			</div>
		);
	}

	if (effectiveControls === 'endcap') {
		return wrapCollapsible(
			<div
				data-window-controls="endcap"
				data-alignment={alignment}
				className={`app-no-drag group/controls inline-flex items-stretch rounded-[0.5rem] border border-(--border)/18 bg-(--background)/55 ${
					isVertical ? 'w-8 flex-col-reverse divide-y divide-y-reverse divide-(--border)/12' : 'h-7 divide-x divide-(--border)/12'
				}`}>
				{renderUtilities()}
				<Button
					variant="unstyled"
					focusRing="inset"
					type="button"
					aria-label={minLabel}
					title={minLabel}
					onClick={() => getActiveBridge()?.minimize?.()}
					className={`inline-flex items-center justify-center p-0 leading-none text-(--text-muted) transition-colors hover:bg-(--foreground)/65 hover:text-(--text) ${
						isVertical ? `h-8 w-full ${hasUtilities ? '' : 'rounded-b-[0.425rem]'}` : `h-full w-8 ${hasUtilities ? '' : 'rounded-l-[0.425rem]'}`
					}`}>
					<Minus size={12} strokeWidth={2} className="block shrink-0" />
				</Button>
				{wrapSnapMaximize(
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={maxLabel}
						title={maxLabel}
						aria-haspopup={showSnapLayout ? 'menu' : undefined}
						onClick={toggleMaximize}
						className={`inline-flex items-center justify-center p-0 leading-none text-(--text-muted) transition-colors hover:bg-(--foreground)/65 hover:text-(--text) ${
							isVertical ? 'h-8 w-full' : 'h-full w-8'
						}`}>
						{maximized ? <Copy size={10} strokeWidth={2} className="block shrink-0" /> : <Square size={10} strokeWidth={2} className="block shrink-0" />}
					</Button>
				)}
				<Button
					variant="unstyled"
					focusRing="inset"
					type="button"
					aria-label={closeLabel}
					title={closeLabel}
					onClick={handleClose}
					className={`inline-flex items-center justify-center p-0 leading-none text-(--text-muted) transition-colors hover:bg-(--accent-red)/16 hover:text-(--accent-red) ${
						isVertical ? 'h-8 w-full rounded-t-[0.425rem]' : 'h-full w-8 rounded-r-[0.425rem]'
					}`}>
					<X size={12} strokeWidth={2} className="block shrink-0" />
				</Button>
			</div>
		);
	}

	if (effectiveControls === 'inline') {
		return wrapCollapsible(
			<div
				data-window-controls="inline"
				data-alignment={alignment}
				className={`app-no-drag group/controls inline-flex items-center gap-0.5 border-(--border)/18 ${
					isVertical ? 'flex-col-reverse border-t pt-2' : controlsOnLeft ? 'border-r pr-2' : 'border-l pl-2'
				}`}>
				{renderUtilities()}
				<Button
					variant="unstyled"
					focusRing="inset"
					type="button"
					aria-label={minLabel}
					title={minLabel}
					onClick={() => getActiveBridge()?.minimize?.()}
					className="inline-flex h-7 w-7 items-center justify-center rounded-md p-0 leading-none text-(--text-muted) transition-colors hover:bg-(--foreground)/60 hover:text-(--text)">
					<Minus size={14} strokeWidth={2} className="block shrink-0" />
				</Button>
				{wrapSnapMaximize(
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={maxLabel}
						title={maxLabel}
						aria-haspopup={showSnapLayout ? 'menu' : undefined}
						onClick={toggleMaximize}
						className="inline-flex h-7 w-7 items-center justify-center rounded-md p-0 leading-none text-(--text-muted) transition-colors hover:bg-(--foreground)/60 hover:text-(--text)">
						{maximized ? <Copy size={12} strokeWidth={2} className="block shrink-0" /> : <Square size={12} strokeWidth={2} className="block shrink-0" />}
					</Button>
				)}
				<Button
					variant="unstyled"
					focusRing="inset"
					type="button"
					aria-label={closeLabel}
					title={closeLabel}
					onClick={handleClose}
					className="inline-flex h-7 w-7 items-center justify-center rounded-md p-0 leading-none text-(--text-muted) transition-colors hover:bg-(--accent-red)/15 hover:text-(--accent-red)">
					<X size={14} strokeWidth={2} className="block shrink-0" />
				</Button>
			</div>
		);
	}

	return wrapCollapsible(
		<div
			data-window-controls={effectiveControls}
			data-alignment={alignment}
			className={`app-no-drag group/controls inline-flex items-center justify-center ${isVertical ? 'flex-col-reverse' : ''} ${
				effectiveControls === 'capsule'
					? 'gap-1 rounded-full border border-(--border)/15 bg-(--foreground)/50 p-1'
					: effectiveControls === 'slanted' || effectiveControls === 'led'
						? 'gap-1.5'
						: effectiveControls === 'cli'
							? 'gap-0.5'
							: 'gap-2'
			}`}>
			{renderUtilities()}

			{effectiveControls === 'cli' ? (
				<>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={minLabel}
						title={minLabel}
						onClick={() => getActiveBridge()?.minimize?.()}
						className="inline-flex h-7 items-center justify-center rounded-[0.25rem] px-1 font-mono text-[0.75rem] leading-none text-(--text-muted) transition-colors hover:bg-(--foreground)/50 hover:text-(--text)">
						<span aria-hidden="true" className="opacity-50">[</span>
						<span aria-hidden="true" className="px-0.5">_</span>
						<span aria-hidden="true" className="opacity-50">]</span>
					</Button>
					{wrapSnapMaximize(
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							aria-label={maxLabel}
							title={maxLabel}
							aria-haspopup={showSnapLayout ? 'menu' : undefined}
							onClick={toggleMaximize}
							className="inline-flex h-7 items-center justify-center rounded-[0.25rem] px-1 font-mono text-[0.75rem] leading-none text-(--text-muted) transition-colors hover:bg-(--foreground)/50 hover:text-(--accent)">
							<span aria-hidden="true" className="opacity-50">[</span>
							<span aria-hidden="true" className="px-0.5">{maximized ? '-' : '#'}</span>
							<span aria-hidden="true" className="opacity-50">]</span>
						</Button>
					)}
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={closeLabel}
						title={closeLabel}
						onClick={handleClose}
						className="inline-flex h-7 items-center justify-center rounded-[0.25rem] px-1 font-mono text-[0.75rem] leading-none text-(--text-muted) transition-colors hover:bg-(--accent-red)/15 hover:text-(--accent-red)">
						<span aria-hidden="true" className="opacity-50">[</span>
						<span aria-hidden="true" className="px-0.5">×</span>
						<span aria-hidden="true" className="opacity-50">]</span>
					</Button>
				</>
			) : effectiveControls === 'chamfer' ? (
				<>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={minLabel}
						title={minLabel}
						onClick={() => getActiveBridge()?.minimize?.()}
						className="group/btn relative inline-flex h-8 w-8 items-center justify-center p-0 leading-none text-(--text-muted) transition-colors hover:text-(--accent)">
						<ChamferFrame />
						<Minus size={13} strokeWidth={2.2} className="relative z-10 block shrink-0" />
					</Button>
					{wrapSnapMaximize(
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							aria-label={maxLabel}
							title={maxLabel}
							aria-haspopup={showSnapLayout ? 'menu' : undefined}
							onClick={toggleMaximize}
							className="group/btn relative inline-flex h-8 w-8 items-center justify-center p-0 leading-none text-(--text-muted) transition-colors hover:text-(--accent)">
							<ChamferFrame />
							{maximized ? <Copy size={11} strokeWidth={2.2} className="relative z-10 block shrink-0" /> : <Square size={11} strokeWidth={2.2} className="relative z-10 block shrink-0" />}
						</Button>
					)}
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={closeLabel}
						title={closeLabel}
						onClick={handleClose}
						className="group/btn relative inline-flex h-8 w-8 items-center justify-center p-0 leading-none text-(--accent-red)/85 transition-colors hover:text-(--accent-red)">
						<ChamferFrame tone="danger" />
						<X size={13} strokeWidth={2.2} className="relative z-10 block shrink-0" />
					</Button>
				</>
			) : effectiveControls === 'led' ? (
				<>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={minLabel}
						title={minLabel}
						onClick={() => getActiveBridge()?.minimize?.()}
						className={`group/btn inline-flex items-center justify-center rounded-full p-0 leading-none ${isVertical ? 'h-9 w-7' : 'h-7 w-9'}`}>
						<span className={`inline-flex items-center justify-center rounded-full bg-(--border)/40 text-(--text) transition-all group-hover/btn:bg-(--text-muted)/70 ${isVertical ? 'h-full w-2.5' : 'h-2.5 w-full'}`}>
							<Minus size={7} strokeWidth={3} className="block shrink-0 opacity-0 transition-opacity group-hover/controls:opacity-100 group-focus-visible/btn:opacity-100" />
						</span>
					</Button>
					{wrapSnapMaximize(
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							aria-label={maxLabel}
							title={maxLabel}
							aria-haspopup={showSnapLayout ? 'menu' : undefined}
							onClick={toggleMaximize}
							className={`group/btn inline-flex items-center justify-center rounded-full p-0 leading-none ${isVertical ? 'h-9 w-7' : 'h-7 w-9'}`}>
							<span className={`inline-flex items-center justify-center rounded-full bg-(--accent) text-(--accent-contrast,white) shadow-[0_0_0.5rem_color-mix(in_srgb,var(--accent)_55%,transparent)] transition-all motion-reduce:shadow-none group-hover/btn:shadow-[0_0_0.75rem_color-mix(in_srgb,var(--accent)_75%,transparent)] ${isVertical ? 'h-full w-2.5' : 'h-2.5 w-full'}`}>
								{maximized ? (
									<Copy size={6.5} strokeWidth={2.75} className="block shrink-0 opacity-0 transition-opacity group-hover/controls:opacity-100 group-focus-visible/btn:opacity-100" />
								) : (
									<Square size={6.5} strokeWidth={2.75} className="block shrink-0 opacity-0 transition-opacity group-hover/controls:opacity-100 group-focus-visible/btn:opacity-100" />
								)}
							</span>
						</Button>
					)}
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={closeLabel}
						title={closeLabel}
						onClick={handleClose}
						className={`group/btn inline-flex items-center justify-center rounded-full p-0 leading-none ${isVertical ? 'h-9 w-7' : 'h-7 w-9'}`}>
						<span className={`inline-flex items-center justify-center rounded-full bg-(--accent-red) text-white shadow-[0_0_0.5rem_color-mix(in_srgb,var(--accent-red)_55%,transparent)] transition-all motion-reduce:shadow-none group-hover/btn:shadow-[0_0_0.75rem_color-mix(in_srgb,var(--accent-red)_75%,transparent)] ${isVertical ? 'h-full w-2.5' : 'h-2.5 w-full'}`}>
							<X size={7} strokeWidth={3} className="block shrink-0 opacity-0 transition-opacity group-hover/controls:opacity-100 group-focus-visible/btn:opacity-100" />
						</span>
					</Button>
				</>
			) : effectiveControls === 'keycap' ? (
				<>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={minLabel}
						title={minLabel}
						onClick={() => getActiveBridge()?.minimize?.()}
						className={`${keycapBaseClass} text-(--text-muted) hover:border-(--accent)/40 hover:text-(--text)`}>
						<Minus size={13} strokeWidth={2.25} className="block shrink-0" />
					</Button>
					{wrapSnapMaximize(
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							aria-label={maxLabel}
							title={maxLabel}
							aria-haspopup={showSnapLayout ? 'menu' : undefined}
							onClick={toggleMaximize}
							className={`${keycapBaseClass} text-(--text-muted) hover:border-(--accent)/40 hover:text-(--accent)`}>
							{maximized ? <Copy size={11} strokeWidth={2.2} className="block shrink-0" /> : <Square size={11} strokeWidth={2.2} className="block shrink-0" />}
						</Button>
					)}
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={closeLabel}
						title={closeLabel}
						onClick={handleClose}
						className={`${keycapBaseClass} text-(--text-muted) hover:border-(--accent-red)/50 hover:text-(--accent-red)`}>
						<X size={13} strokeWidth={2.25} className="block shrink-0" />
					</Button>
				</>
			) : effectiveControls === 'slanted' ? (
				<>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={minLabel}
						title={minLabel}
						onClick={() => getActiveBridge()?.minimize?.()}
						className="inline-flex h-7 w-9 -skew-x-12 items-center justify-center rounded-[0.1875rem] border border-(--border)/22 bg-(--foreground)/65 p-0 leading-none text-(--text-muted) transition-all hover:border-(--accent)/45 hover:bg-(--accent)/18 hover:text-(--text)">
						<Minus size={13} strokeWidth={2.25} className="block shrink-0 skew-x-12" />
					</Button>
					{wrapSnapMaximize(
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							aria-label={maxLabel}
							title={maxLabel}
							aria-haspopup={showSnapLayout ? 'menu' : undefined}
							onClick={toggleMaximize}
							className="inline-flex h-7 w-9 -skew-x-12 items-center justify-center rounded-[0.1875rem] border border-(--accent)/55 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_78%,var(--background)),var(--accent))] p-0 leading-none text-(--accent-contrast,white) shadow-[0_0_0.625rem_color-mix(in_srgb,var(--accent)_35%,transparent)] transition-all hover:brightness-110 motion-reduce:shadow-none">
							{maximized ? <Copy size={11} strokeWidth={2.2} className="block shrink-0 skew-x-12" /> : <Square size={11} strokeWidth={2.2} className="block shrink-0 skew-x-12" />}
						</Button>
					)}
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={closeLabel}
						title={closeLabel}
						onClick={handleClose}
						className="inline-flex h-7 w-9 -skew-x-12 items-center justify-center rounded-[0.1875rem] border border-(--accent-red)/55 bg-[linear-gradient(135deg,var(--accent)_0%,var(--accent-red)_100%)] p-0 leading-none text-white shadow-[0_0_0.625rem_color-mix(in_srgb,var(--accent-red)_38%,transparent)] transition-all hover:brightness-110 motion-reduce:shadow-none">
						<X size={13} strokeWidth={2.25} className="block shrink-0 skew-x-12" />
					</Button>
				</>
			) : effectiveControls === 'hex' ? (
				<>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={minLabel}
						title={minLabel}
						onClick={() => getActiveBridge()?.minimize?.()}
						className="group/btn relative inline-flex h-8 w-8 items-center justify-center p-0 leading-none text-(--text-muted) transition-colors hover:text-(--accent)">
						<HexDoubleFrame />
						<Minus size={11} strokeWidth={2.25} className="relative z-10 block shrink-0" />
					</Button>
					{wrapSnapMaximize(
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							aria-label={maxLabel}
							title={maxLabel}
							aria-haspopup={showSnapLayout ? 'menu' : undefined}
							onClick={toggleMaximize}
							className="group/btn relative inline-flex h-8 w-8 items-center justify-center p-0 leading-none text-(--text-muted) transition-colors hover:text-(--accent)">
							<HexDoubleFrame />
							{maximized ? <Copy size={10} strokeWidth={2.2} className="relative z-10 block shrink-0" /> : <Square size={10} strokeWidth={2.2} className="relative z-10 block shrink-0" />}
						</Button>
					)}
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={closeLabel}
						title={closeLabel}
						onClick={handleClose}
						className="group/btn relative inline-flex h-8 w-8 items-center justify-center p-0 leading-none text-(--accent-red)/85 transition-colors hover:text-(--accent-red)">
						<HexDoubleFrame tone="danger" />
						<X size={11} strokeWidth={2.25} className="relative z-10 block shrink-0" />
					</Button>
				</>
			) : effectiveControls === 'macos' || effectiveControls === 'minimal' ? (
				<>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={minLabel}
						title={minLabel}
						onClick={() => getActiveBridge()?.minimize?.()}
						className={`group/btn inline-flex h-3.5 w-3.5 items-center justify-center rounded-full p-0 leading-none text-(--background) transition-all hover:scale-110 ${
							effectiveControls === 'minimal' ? 'bg-(--accent)/35 hover:bg-(--accent)' : 'bg-(--border)/35 hover:bg-(--accent-orange)'
						}`}>
						<Minus size={8} strokeWidth={3} className="block shrink-0 opacity-0 transition-opacity group-hover/btn:opacity-100" />
					</Button>
					{wrapSnapMaximize(
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							aria-label={maxLabel}
							title={maxLabel}
							aria-haspopup={showSnapLayout ? 'menu' : undefined}
							onClick={toggleMaximize}
							className={`group/btn inline-flex h-3.5 w-3.5 items-center justify-center rounded-full p-0 leading-none text-(--background) transition-all hover:scale-110 ${
								effectiveControls === 'minimal' ? 'bg-(--accent)/55 hover:bg-(--accent)' : 'bg-(--border)/35 hover:bg-(--accent-green)'
							}`}>
							{maximized ? (
								<Copy size={8} strokeWidth={2.5} className="block shrink-0 opacity-0 transition-opacity group-hover/btn:opacity-100" />
							) : (
								<Square size={8} strokeWidth={2.5} className="block shrink-0 opacity-0 transition-opacity group-hover/btn:opacity-100" />
							)}
						</Button>
					)}
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={closeLabel}
						title={closeLabel}
						onClick={handleClose}
						className="group/btn inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-(--accent-red)/60 p-0 leading-none text-(--background) transition-all hover:scale-110 hover:bg-(--accent-red)">
						<X size={8} strokeWidth={3} className="block shrink-0 opacity-0 transition-opacity group-hover/btn:opacity-100" />
					</Button>
				</>
			) : isGlassPill ? (
				<>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={minLabel}
						title={minLabel}
						onClick={() => getActiveBridge()?.minimize?.()}
						className={`${btnSizeClass} ${shapeClass} ${
							effectiveControls === 'capsule' ? 'hover:bg-(--accent)/20' : 'border border-(--border)/15 bg-(--foreground)/50 hover:border-(--accent)/40 hover:bg-(--accent)/20'
						} inline-flex items-center justify-center p-0 leading-none text-(--text-muted) transition-all hover:text-(--accent)`}>
						<Minus size={14} strokeWidth={2.25} className="block shrink-0" />
					</Button>
					{wrapSnapMaximize(
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							aria-label={maxLabel}
							title={maxLabel}
							aria-haspopup={showSnapLayout ? 'menu' : undefined}
							onClick={toggleMaximize}
							className={`${btnSizeClass} ${shapeClass} ${
								effectiveControls === 'capsule' ? 'hover:bg-(--accent)/20' : 'border border-(--border)/15 bg-(--foreground)/50 hover:border-(--accent)/40 hover:bg-(--accent)/20'
							} inline-flex items-center justify-center p-0 leading-none text-(--text-muted) transition-all hover:text-(--accent)`}>
							{maximized ? <Copy size={12} strokeWidth={2} className="block shrink-0" /> : <Square size={12} strokeWidth={2} className="block shrink-0" />}
						</Button>
					)}
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={closeLabel}
						title={closeLabel}
						onClick={handleClose}
						className={`${btnSizeClass} ${shapeClass} ${
							effectiveControls === 'capsule' ? 'hover:bg-(--accent-red)/20' : 'border border-(--border)/15 bg-(--foreground)/50 hover:border-(--accent-red)/40 hover:bg-(--accent-red)/20'
						} inline-flex items-center justify-center p-0 leading-none text-(--text-muted) transition-all hover:text-(--accent-red)`}>
						<X size={14} strokeWidth={2.25} className="block shrink-0" />
					</Button>
				</>
			) : (
				<>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={minLabel}
						title={minLabel}
						className="inline-flex h-8 w-8 items-center justify-center rounded-lg p-0 leading-none text-(--text) transition-colors hover:bg-(--foreground)/50 hover:text-(--accent)"
						onClick={() => getActiveBridge()?.minimize?.()}>
						<Minus size={16} strokeWidth={2} className="block shrink-0" />
					</Button>
					{wrapSnapMaximize(
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							aria-label={maxLabel}
							title={maxLabel}
							aria-haspopup={showSnapLayout ? 'menu' : undefined}
							className="inline-flex h-8 w-8 items-center justify-center rounded-lg p-0 leading-none text-(--text) transition-colors hover:bg-(--foreground)/50 hover:text-(--accent)"
							onClick={toggleMaximize}>
							{maximized ? <Copy size={14} strokeWidth={2} className="block shrink-0" /> : <Square size={14} strokeWidth={2} className="block shrink-0" />}
						</Button>
					)}
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={closeLabel}
						title={closeLabel}
						className="inline-flex h-8 w-8 items-center justify-center rounded-lg p-0 leading-none text-(--text) transition-colors hover:bg-(--accent-red)/15 hover:text-(--accent-red)"
						onClick={handleClose}>
						<X size={16} strokeWidth={2} className="block shrink-0" />
					</Button>
				</>
			)}
		</div>
	);
}
