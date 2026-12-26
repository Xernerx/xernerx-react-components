/** @format */

'use client';

import { Columns2, Copy, Minus, PanelLeft, PanelRight, Square, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useOptionalDictionary, useOptionalPlatform, useOptionalTheme, type WindowControlsStyle } from '@xernerx/react-providers';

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
	const { platform } = useOptionalPlatform();
	const { preferences } = useOptionalTheme();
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
	const { t } = useOptionalDictionary();
	const { effectiveControls: detectedControls } = useWindowControlsStyle();
	const effectiveControls = forcedControls ?? detectedControls;

	const [maximized, setMaximized] = useState(false);
	const [dockedSide, setDockedSide] = useState<'left' | 'right' | null>(null);
	const [hasBridge, setHasBridge] = useState(false);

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

	const hasDock = Boolean(getElectronBridge()?.setDockedMode);
	const dockTitle = t('common.windowControls.dock');
	const DockIcon = dockedSide === 'left' ? PanelLeft : dockedSide === 'right' ? PanelRight : Columns2;
	const isGlassPill = effectiveControls === 'xernerx' || effectiveControls === 'capsule' || effectiveControls === 'squircle';
	const shapeClass = effectiveControls === 'squircle' ? 'rounded-xl' : 'rounded-full';
	const btnSizeClass = effectiveControls === 'capsule' ? 'h-7 w-7' : 'h-8 w-8';

	return (
		<div
			className={`app-no-drag group/controls flex items-center ${
				effectiveControls === 'windows' ? 'gap-4' : effectiveControls === 'capsule' ? 'gap-1 rounded-full border border-(--border)/15 bg-(--foreground)/50 px-1.5 py-0.5' : 'gap-2'
			}`}>
			{hasDock && (
				<button
					type="button"
					aria-label={dockTitle}
					title={dockTitle}
					onClick={cycleDockedMode}
					className={
						isGlassPill
							? `${btnSizeClass} ${shapeClass} ${effectiveControls === 'capsule' ? '' : 'border'} flex cursor-pointer items-center justify-center transition-all ${
									dockedSide
										? 'border-(--accent)/40 bg-(--accent)/20 text-(--accent)'
										: effectiveControls === 'capsule'
											? 'text-(--text-muted) hover:bg-(--accent)/20 hover:text-(--accent)'
											: 'border-(--border)/15 bg-(--foreground)/50 text-(--text-muted) hover:border-(--accent)/40 hover:bg-(--accent)/20 hover:text-(--accent)'
								}`
							: effectiveControls === 'macos' || effectiveControls === 'minimal'
								? `flex h-6 w-6 cursor-pointer items-center justify-center rounded-full transition-all ${
										dockedSide ? 'border border-(--accent)/40 bg-(--accent)/20 text-(--accent)' : 'text-(--text-muted) hover:bg-(--foreground)/50 hover:text-(--accent)'
									}`
								: `flex cursor-pointer items-center justify-center transition-colors ${dockedSide ? 'text-(--accent)' : 'text-(--text) hover:text-(--accent)'}`
					}>
					<DockIcon size={effectiveControls === 'windows' ? 18 : isGlassPill ? 15 : 13} />
				</button>
			)}

			{effectiveControls === 'macos' || effectiveControls === 'minimal' ? (
				<>
					<button
						type="button"
						aria-label={t('common.windowControls.minimize')}
						title={t('common.windowControls.minimize')}
						onClick={() => getElectronBridge()?.minimize?.()}
						className={`group/btn flex h-3.5 w-3.5 cursor-pointer items-center justify-center rounded-full text-(--background) transition-all hover:scale-110 ${
							effectiveControls === 'minimal' ? 'bg-(--accent)/35 hover:bg-(--accent)' : 'bg-(--border)/35 hover:bg-(--accent-orange)'
						}`}>
						<Minus size={9} strokeWidth={3} className="opacity-0 transition-opacity group-hover/btn:opacity-100" />
					</button>
					<button
						type="button"
						aria-label={t('common.windowControls.maximize')}
						title={t('common.windowControls.maximize')}
						onClick={toggleMaximize}
						className={`group/btn flex h-3.5 w-3.5 cursor-pointer items-center justify-center rounded-full text-(--background) transition-all hover:scale-110 ${
							effectiveControls === 'minimal' ? 'bg-(--accent)/55 hover:bg-(--accent)' : 'bg-(--border)/35 hover:bg-(--accent-green)'
						}`}>
						{maximized ? (
							<Copy size={7} strokeWidth={3} className="opacity-0 transition-opacity group-hover/btn:opacity-100" />
						) : (
							<Square size={7} strokeWidth={3} className="opacity-0 transition-opacity group-hover/btn:opacity-100" />
						)}
					</button>
					<button
						type="button"
						aria-label={t('common.windowControls.close')}
						title={t('common.windowControls.close')}
						onClick={() => getElectronBridge()?.close?.()}
						className="group/btn flex h-3.5 w-3.5 cursor-pointer items-center justify-center rounded-full bg-(--accent-red)/60 text-(--background) transition-all hover:scale-110 hover:bg-(--accent-red)">
						<X size={9} strokeWidth={3} className="opacity-0 transition-opacity group-hover/btn:opacity-100" />
					</button>
				</>
			) : isGlassPill ? (
				<>
					<button
						type="button"
						aria-label={t('common.windowControls.minimize')}
						title={t('common.windowControls.minimize')}
						onClick={() => getElectronBridge()?.minimize?.()}
						className={`${btnSizeClass} ${shapeClass} ${
							effectiveControls === 'capsule' ? 'hover:bg-(--accent)/20' : 'border border-(--border)/15 bg-(--foreground)/50 hover:border-(--accent)/40 hover:bg-(--accent)/20'
						} flex cursor-pointer items-center justify-center text-(--text-muted) transition-all hover:text-(--accent)`}>
						<Minus size={14} strokeWidth={2.5} />
					</button>
					<button
						type="button"
						aria-label={t('common.windowControls.maximize')}
						title={t('common.windowControls.maximize')}
						onClick={toggleMaximize}
						className={`${btnSizeClass} ${shapeClass} ${
							effectiveControls === 'capsule' ? 'hover:bg-(--accent)/20' : 'border border-(--border)/15 bg-(--foreground)/50 hover:border-(--accent)/40 hover:bg-(--accent)/20'
						} flex cursor-pointer items-center justify-center text-(--text-muted) transition-all hover:text-(--accent)`}>
						{maximized ? <Copy size={13} /> : <Square size={11} />}
					</button>
					<button
						type="button"
						aria-label={t('common.windowControls.close')}
						title={t('common.windowControls.close')}
						onClick={() => getElectronBridge()?.close?.()}
						className={`${btnSizeClass} ${shapeClass} ${
							effectiveControls === 'capsule' ? 'hover:bg-(--accent-red)/20' : 'border border-(--border)/15 bg-(--foreground)/50 hover:border-(--accent-red)/40 hover:bg-(--accent-red)/20'
						} flex cursor-pointer items-center justify-center text-(--text-muted) transition-all hover:text-(--accent-red)`}>
						<X size={14} strokeWidth={2.5} />
					</button>
				</>
			) : (
				<>
					<button
						type="button"
						aria-label={t('common.windowControls.minimize')}
						title={t('common.windowControls.minimize')}
						className="cursor-pointer text-(--text) hover:text-(--accent)"
						onClick={() => getElectronBridge()?.minimize?.()}>
						<Minus size={20} />
					</button>
					<button
						type="button"
						aria-label={t('common.windowControls.maximize')}
						title={t('common.windowControls.maximize')}
						className="cursor-pointer text-(--text) hover:text-(--accent)"
						onClick={toggleMaximize}>
						{maximized ? <Copy size={20} /> : <Square size={14} />}
					</button>
					<button
						type="button"
						aria-label={t('common.windowControls.close')}
						title={t('common.windowControls.close')}
						className="cursor-pointer text-(--text) hover:text-(--accent-red)"
						onClick={() => getElectronBridge()?.close?.()}>
						<X size={20} />
					</button>
				</>
			)}
		</div>
	);
}
