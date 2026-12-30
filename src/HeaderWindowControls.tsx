/** @format */

'use client';

import { Columns2, Copy, Minus, PanelLeft, PanelRight, Square, X } from 'lucide-react';
import { Button } from '@xernerx/react-ui';
import React, { useEffect, useState } from 'react';
import { useSafeLocale, useSafeDirtyState, useSafePlatform, useSafeTheme, type WindowControlsStyle } from '@xernerx/react-providers';

export type EffectiveWindowControlsStyle = Exclude<WindowControlsStyle, 'system'>;

interface ElectronWindowBridge {
	isXernerxDesktop?: boolean;
	metadata?: { windowControls?: WindowControlsStyle };
	getMetadata?: () => Promise<{ windowControls?: WindowControlsStyle }>;
	onMetadataUpdated?: (cb: (meta: { windowControls?: WindowControlsStyle }) => void) => () => void;
	minimize?: () => void | Promise<void>;
	maximize?: () => void | Promise<void>;
	isMaximized?: () => Promise<boolean>;
	close?: () => void | Promise<void>;
	setDockedMode?: () => Promise<{ side?: 'left' | 'right' | null }>;
	getDockedState?: () => Promise<{ side?: 'left' | 'right' | null }>;
	onDockedStateChange?: (cb: (st: { side?: 'left' | 'right' | null }) => void) => () => void;
}

function getElectronBridge(): ElectronWindowBridge | undefined {
	if (typeof window === 'undefined') return undefined;
	return (window as unknown as { electron?: ElectronWindowBridge }).electron;
}

export function useWindowControlsStyle(): {
	windowControls: WindowControlsStyle;
	effectiveControls: EffectiveWindowControlsStyle;
	effectiveAlignment: 'left' | 'right';
	isRightAligned: boolean;
} {
	const { platform } = useSafePlatform();
	const { preferences } = useSafeTheme();
	const [electronControls, setElectronControls] = useState<WindowControlsStyle>('system');

	useEffect(() => {
		const bridge = getElectronBridge();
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
	}, []);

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
}

export function HeaderWindowControls({ isApp = false, effectiveControls: forcedControls }: HeaderWindowControlsProps) {
	const { t } = useSafeLocale();
	const dirtyState = useSafeDirtyState();
	const { effectiveControls: detectedControls } = useWindowControlsStyle();
	const effectiveControls = forcedControls ?? detectedControls;

	const [maximized, setMaximized] = useState(false);
	const [dockedSide, setDockedSide] = useState<'left' | 'right' | null>(null);
	const [hasBridge, setHasBridge] = useState(false);
	const [hasDock, setHasDock] = useState(false);

	const handleClose = () => {
		const performClose = () => {
			void getElectronBridge()?.close?.();
		};
		if (dirtyState) {
			dirtyState.guardNavigation(performClose, 'window:close');
		} else {
			performClose();
		}
	};

	async function toggleMaximize() {
		const electron = getElectronBridge();
		await electron?.maximize?.();
		setMaximized(Boolean(await electron?.isMaximized?.()));
	}

	async function cycleDockedMode() {
		const electron = getElectronBridge();
		if (!electron?.setDockedMode) return;
		const res = await electron.setDockedMode();
		if (res && typeof res === 'object') {
			setDockedSide(res.side || null);
		}
	}

	useEffect(() => {
		const bridge = getElectronBridge();
		const validBridge = Boolean(bridge && (bridge.isXernerxDesktop || typeof bridge.minimize === 'function' || typeof bridge.close === 'function'));
		setHasBridge(validBridge);
		setHasDock(Boolean(bridge?.setDockedMode));
		if (!validBridge) return;
		bridge?.isMaximized?.()?.then?.((val) => setMaximized(Boolean(val)));
		bridge?.getDockedState?.()?.then?.((st) => {
			if (st && typeof st === 'object') setDockedSide(st.side || null);
		});
		const unsubDock = bridge?.onDockedStateChange?.((st) => {
			if (st && typeof st === 'object') setDockedSide(st.side || null);
		});
		return () => {
			unsubDock?.();
		};
	}, []);

	if (!isApp && !hasBridge) return null;

	const dockTitle = t('common.windowControls.dock');
	const DockIcon = dockedSide === 'left' ? PanelLeft : dockedSide === 'right' ? PanelRight : Columns2;
	const isGlassPill = effectiveControls === 'xernerx' || effectiveControls === 'capsule' || effectiveControls === 'squircle';
	const shapeClass = effectiveControls === 'squircle' ? 'rounded-[0.625rem] [corner-shape:squircle]' : 'rounded-full';
	const btnSizeClass = effectiveControls === 'capsule' ? 'h-7 w-7' : 'h-8 w-8';

	return (
		<div
			data-window-controls={effectiveControls}
			className={`app-no-drag group/controls inline-flex items-center justify-center ${
				effectiveControls === 'windows'
					? 'gap-2'
					: effectiveControls === 'capsule'
						? 'gap-1 rounded-full border border-(--border)/15 bg-(--foreground)/50 p-1'
						: 'gap-2'
			}`}>
			{hasDock && (
				<Button
					variant="unstyled"
					focusRing="inset"
					type="button"
					aria-label={dockTitle}
					title={dockTitle}
					onClick={cycleDockedMode}
					className={
						isGlassPill
							? `${btnSizeClass} ${shapeClass} ${effectiveControls === 'capsule' ? '' : 'border'} inline-flex items-center justify-center p-0 leading-none transition-all ${
									dockedSide
										? 'border-(--accent)/40 bg-(--accent)/20 text-(--accent)'
										: effectiveControls === 'capsule'
											? 'text-(--text-muted) hover:bg-(--accent)/20 hover:text-(--accent)'
											: 'border-(--border)/15 bg-(--foreground)/50 text-(--text-muted) hover:border-(--accent)/40 hover:bg-(--accent)/20 hover:text-(--accent)'
								}`
							: effectiveControls === 'macos' || effectiveControls === 'minimal'
								? `inline-flex h-6 w-6 items-center justify-center rounded-full p-0 leading-none transition-all ${
										dockedSide ? 'border border-(--accent)/40 bg-(--accent)/20 text-(--accent)' : 'text-(--text-muted) hover:bg-(--foreground)/50 hover:text-(--accent)'
									}`
								: `inline-flex h-8 w-8 items-center justify-center p-0 leading-none transition-colors ${dockedSide ? 'text-(--accent)' : 'text-(--text) hover:text-(--accent)'}`
					}>
					<DockIcon size={effectiveControls === 'windows' ? 16 : isGlassPill ? 14 : 12} className="block shrink-0" />
				</Button>
			)}

			{effectiveControls === 'macos' || effectiveControls === 'minimal' ? (
				<>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={t('common.windowControls.minimize')}
						title={t('common.windowControls.minimize')}
						onClick={() => getElectronBridge()?.minimize?.()}
						className={`group/btn inline-flex h-3.5 w-3.5 items-center justify-center rounded-full p-0 leading-none text-(--background) transition-all hover:scale-110 ${
							effectiveControls === 'minimal' ? 'bg-(--accent)/35 hover:bg-(--accent)' : 'bg-(--border)/35 hover:bg-(--accent-orange)'
						}`}>
						<Minus size={8} strokeWidth={3} className="block shrink-0 opacity-0 transition-opacity group-hover/btn:opacity-100" />
					</Button>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={t('common.windowControls.maximize')}
						title={t('common.windowControls.maximize')}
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
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={t('common.windowControls.close')}
						title={t('common.windowControls.close')}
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
						aria-label={t('common.windowControls.minimize')}
						title={t('common.windowControls.minimize')}
						onClick={() => getElectronBridge()?.minimize?.()}
						className={`${btnSizeClass} ${shapeClass} ${
							effectiveControls === 'capsule' ? 'hover:bg-(--accent)/20' : 'border border-(--border)/15 bg-(--foreground)/50 hover:border-(--accent)/40 hover:bg-(--accent)/20'
						} inline-flex items-center justify-center p-0 leading-none text-(--text-muted) transition-all hover:text-(--accent)`}>
						<Minus size={14} strokeWidth={2.25} className="block shrink-0" />
					</Button>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={t('common.windowControls.maximize')}
						title={t('common.windowControls.maximize')}
						onClick={toggleMaximize}
						className={`${btnSizeClass} ${shapeClass} ${
							effectiveControls === 'capsule' ? 'hover:bg-(--accent)/20' : 'border border-(--border)/15 bg-(--foreground)/50 hover:border-(--accent)/40 hover:bg-(--accent)/20'
						} inline-flex items-center justify-center p-0 leading-none text-(--text-muted) transition-all hover:text-(--accent)`}>
						{maximized ? <Copy size={12} strokeWidth={2} className="block shrink-0" /> : <Square size={12} strokeWidth={2} className="block shrink-0" />}
					</Button>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={t('common.windowControls.close')}
						title={t('common.windowControls.close')}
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
						aria-label={t('common.windowControls.minimize')}
						title={t('common.windowControls.minimize')}
						className="inline-flex h-8 w-8 items-center justify-center rounded-lg p-0 leading-none text-(--text) transition-colors hover:bg-(--foreground)/50 hover:text-(--accent)"
						onClick={() => getElectronBridge()?.minimize?.()}>
						<Minus size={16} strokeWidth={2} className="block shrink-0" />
					</Button>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={t('common.windowControls.maximize')}
						title={t('common.windowControls.maximize')}
						className="inline-flex h-8 w-8 items-center justify-center rounded-lg p-0 leading-none text-(--text) transition-colors hover:bg-(--foreground)/50 hover:text-(--accent)"
						onClick={toggleMaximize}>
						{maximized ? <Copy size={14} strokeWidth={2} className="block shrink-0" /> : <Square size={14} strokeWidth={2} className="block shrink-0" />}
					</Button>
					<Button
						variant="unstyled"
						focusRing="inset"
						type="button"
						aria-label={t('common.windowControls.close')}
						title={t('common.windowControls.close')}
						className="inline-flex h-8 w-8 items-center justify-center rounded-lg p-0 leading-none text-(--text) transition-colors hover:bg-(--accent-red)/15 hover:text-(--accent-red)"
						onClick={handleClose}>
						<X size={16} strokeWidth={2} className="block shrink-0" />
					</Button>
				</>
			)}
		</div>
	);
}
