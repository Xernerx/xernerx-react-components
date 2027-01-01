/** @format */

'use client';

import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useSafeTheme } from '@xernerx/react-providers';
import { Button, Selector, Tooltip, type SelectorOption } from '@xernerx/react-ui';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const COLLAPSE_HYSTERESIS_PX = 16;

export type TabsVariant = 'primary' | 'secondary' | 'underline';
export type TabsSize = 'sm' | 'md' | 'lg';
export type TabsShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';
export type TabsOrientation = 'horizontal' | 'vertical';

export type TabItem = {
	id: string;
	label: string;
	/** Optional `id` of the matching `role="tabpanel"` element wired via `aria-controls` */
	panelId?: string;
	icon?: React.ReactNode;
	count?: number;
	badge?: React.ReactNode;
	disabled?: boolean;
};

export interface TabsProps {
	tabs: TabItem[];
	activeTab: string;
	onChange: (id: string) => void;
	/** Visual style: 'primary' (accent pill), 'secondary' (neutral elevated pill), or 'underline' (minimal bottom/side indicator) */
	variant?: TabsVariant;
	/** Inherits density controlSize ('sm' | 'md' | 'lg') when omitted */
	size?: TabsSize;
	/** Corner geometry matching Button, Input, Selector, Toggle & Badge */
	shape?: TabsShape;
	/** Hide the outer tablist fill/border at rest while keeping the active indicator & hover tint */
	ghost?: boolean;
	/** Layout direction: 'horizontal' (default) or 'vertical' */
	orientation?: TabsOrientation;
	/** Render compact icon-only square buttons with Xernerx `<Tooltip>` labels and accessible `aria-label` */
	iconOnly?: boolean;
	/** Optional prefix for deterministic tab `id` (`${idPrefix}-tab-${tab.id}`) and `aria-controls` (`${idPrefix}-panel-${tab.id}`) wiring */
	idPrefix?: string;
	/** Automatically collapse horizontal non-icon tabs into a `<Selector>` when the container is too narrow to fit every tab cleanly. */
	collapseToSelector?: boolean;
	/** Optional accessible label forwarded to `role="tablist"` and the collapsed `<Selector>` */
	ariaLabel?: string;
	fullWidth?: boolean;
	disabled?: boolean;
	className?: string;
}

const TAB_SIZES: Record<TabsSize, { container: string; horizontalHeight: string; button: string; iconButton: string; count: string }> = {
	sm: { container: 'p-1 gap-1', horizontalHeight: 'h-8', button: 'h-full px-3 text-xs gap-1.5', iconButton: 'h-full aspect-square p-0', count: 'px-1.5 py-0.5 text-[0.625rem] tabular-nums' },
	md: { container: 'p-1 gap-1', horizontalHeight: 'h-10', button: 'h-full px-4 text-sm gap-2', iconButton: 'h-full aspect-square p-0', count: 'px-1.5 py-0.5 text-[0.625rem] tabular-nums' },
	lg: { container: 'p-1.5 gap-1.5', horizontalHeight: 'h-12', button: 'h-full px-5 text-base gap-2.5', iconButton: 'h-full aspect-square p-0', count: 'px-2 py-0.5 text-[0.6875rem] tabular-nums' },
};

const CONTAINER_SHAPES: Record<TabsShape, Record<TabsSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.125rem]', md: 'rounded-[0.125rem]', lg: 'rounded-[0.1875rem]' },
	soft: { sm: 'rounded-[0.375rem]', md: 'rounded-[0.5rem]', lg: 'rounded-[0.5rem]' },
	bevel: { sm: 'rounded-[0.625rem] [corner-shape:bevel]', md: 'rounded-[0.875rem] [corner-shape:bevel]', lg: 'rounded-[1rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-[0.625rem] [corner-shape:bevel]', md: 'rounded-[0.875rem] [corner-shape:bevel]', lg: 'rounded-[1rem] [corner-shape:bevel]' },
	rounded: { sm: 'rounded-xl', md: 'rounded-2xl', lg: 'rounded-2xl' },
	deep: { sm: 'rounded-[1rem]', md: 'rounded-[1.25rem]', lg: 'rounded-[1.5rem]' },
	squircle: {
		sm: 'rounded-[0.875rem] [corner-shape:squircle]',
		md: 'rounded-[1.125rem] [corner-shape:squircle]',
		lg: 'rounded-[1.375rem] [corner-shape:squircle]',
	},
	pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
};

const PILL_SHAPES: Record<TabsShape, Record<TabsSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.0625rem]', md: 'rounded-[0.125rem]', lg: 'rounded-[0.125rem]' },
	soft: { sm: 'rounded-[0.25rem]', md: 'rounded-[0.375rem]', lg: 'rounded-[0.375rem]' },
	bevel: { sm: 'rounded-[0.375rem] [corner-shape:bevel]', md: 'rounded-[0.5rem] [corner-shape:bevel]', lg: 'rounded-[0.5rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-[0.375rem] [corner-shape:bevel]', md: 'rounded-[0.5rem] [corner-shape:bevel]', lg: 'rounded-[0.5rem] [corner-shape:bevel]' },
	rounded: { sm: 'rounded-lg', md: 'rounded-xl', lg: 'rounded-xl' },
	deep: { sm: 'rounded-[0.75rem]', md: 'rounded-[1rem]', lg: 'rounded-[1rem]' },
	squircle: {
		sm: 'rounded-[0.625rem] [corner-shape:squircle]',
		md: 'rounded-[0.8125rem] [corner-shape:squircle]',
		lg: 'rounded-[1rem] [corner-shape:squircle]',
	},
	pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
};

export function Tabs({
	tabs,
	activeTab,
	onChange,
	variant: explicitVariant = 'primary',
	size: explicitSize,
	shape: explicitShape,
	ghost = false,
	orientation: explicitOrientation = 'horizontal',
	iconOnly = false,
	idPrefix,
	collapseToSelector,
	ariaLabel,
	fullWidth = true,
	disabled = false,
	className = '',
}: TabsProps) {
	const layoutGroupId = useId();
	const { controlSize, shape: themeShape } = useSafeTheme();
	const containerRef = useRef<HTMLDivElement>(null);
	const tablistRef = useRef<HTMLDivElement>(null);
	const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
	const requiredWidthRef = useRef(0);
	const collapsedAtWidthRef = useRef(0);
	const [isCollapsed, setIsCollapsed] = useState(false);

	const variant: TabsVariant = explicitVariant === 'secondary' || explicitVariant === 'underline' || explicitVariant === 'primary' ? explicitVariant : 'primary';
	const size: TabsSize = explicitSize === 'sm' || explicitSize === 'md' || explicitSize === 'lg' ? explicitSize : controlSize;
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: TabsShape = resolvedShapeInput && resolvedShapeInput in CONTAINER_SHAPES ? resolvedShapeInput : 'squircle';
	const orientation: TabsOrientation = explicitOrientation === 'vertical' ? 'vertical' : 'horizontal';

	const isVertical = orientation === 'vertical';
	const isUnderline = variant === 'underline';
	const canCollapse = (collapseToSelector ?? (!isVertical && !iconOnly)) && !isVertical && tabs.length > 1;
	const sizeSpec = TAB_SIZES[size];
	const containerRadius = isUnderline ? '' : isVertical && shape === 'pill' ? 'rounded-3xl' : CONTAINER_SHAPES[shape][size];
	const pillRadius = PILL_SHAPES[shape][size];

	const tabsSignature = useMemo(
		() => `${size}|${variant}|${fullWidth ? '1' : '0'}|${iconOnly ? '1' : '0'}|${tabs.map((t) => `${t.id}:${t.label}:${t.count ?? ''}:${t.icon ? '1' : '0'}`).join(',')}`,
		[tabs, size, variant, fullWidth, iconOnly]
	);

	const selectorOptions: SelectorOption<string>[] = useMemo(
		() =>
			tabs.map((tab) => ({
				value: tab.id,
				label: tab.label,
				icon: tab.icon,
				badge:
					tab.badge ??
					(typeof tab.count === 'number' ? (
						<span className={`rounded-full bg-(--background)/60 font-extrabold leading-none text-(--text-muted) ${sizeSpec.count}`}>{tab.count}</span>
					) : undefined),
				disabled: Boolean(disabled || tab.disabled),
			})),
		[tabs, disabled, sizeSpec.count]
	);

	useIsomorphicLayoutEffect(() => {
		requiredWidthRef.current = 0;
		collapsedAtWidthRef.current = 0;
		setIsCollapsed(false);
	}, [tabsSignature, canCollapse]);

	useIsomorphicLayoutEffect(() => {
		if (!canCollapse) {
			if (isCollapsed) setIsCollapsed(false);
			return;
		}
		const containerEl = containerRef.current;
		if (!containerEl) return;

		const getAvailableWidth = (): number => {
			if (!isCollapsed || fullWidth) return containerEl.clientWidth;
			const parentEl = containerEl.parentElement;
			if (!parentEl) return containerEl.clientWidth;
			const style = window.getComputedStyle(parentEl);
			const isWrappingOrBlock = style.display !== 'flex' && style.display !== 'inline-flex' ? true : style.flexWrap === 'wrap';
			if (!isWrappingOrBlock) return containerEl.clientWidth;
			const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
			return Math.max(containerEl.clientWidth, parentEl.clientWidth - padX);
		};

		const measureIntrinsicWidth = (listEl: HTMLDivElement): number => {
			const listStyle = window.getComputedStyle(listEl);
			const padX =
				(parseFloat(listStyle.paddingLeft) || 0) +
				(parseFloat(listStyle.paddingRight) || 0) +
				(parseFloat(listStyle.borderLeftWidth) || 0) +
				(parseFloat(listStyle.borderRightWidth) || 0);
			const gap = parseFloat(listStyle.columnGap || listStyle.gap) || 0;
			const buttons = tabRefs.current.filter((el): el is HTMLButtonElement => Boolean(el));
			let measuredContentTotal = 0;

			const totalButtonsWidth = buttons.reduce((sum, btn) => {
				const btnStyle = window.getComputedStyle(btn);
				const btnPadX =
					(parseFloat(btnStyle.paddingLeft) || 0) +
					(parseFloat(btnStyle.paddingRight) || 0) +
					(parseFloat(btnStyle.borderLeftWidth) || 0) +
					(parseFloat(btnStyle.borderRightWidth) || 0);
				const btnGap = parseFloat(btnStyle.columnGap || btnStyle.gap) || 0;
				const contentChildren = Array.from(btn.children).filter((child) => child.getAttribute('aria-hidden') !== 'true') as HTMLElement[];
				const contentWidth = contentChildren.reduce((cSum, ch) => cSum + ch.getBoundingClientRect().width, 0) + btnGap * Math.max(0, contentChildren.length - 1);
				measuredContentTotal += contentWidth;
				return sum + btnPadX + contentWidth;
			}, 0);

			// Real browsers measure intrinsic content widths (immune to Framer Motion layoutId overshoot & sidebar width transitions).
			// jsdom returns 0 for getBoundingClientRect(), so fall back to scrollWidth for unit tests.
			if (measuredContentTotal > 0) {
				return Math.ceil(padX + gap * Math.max(0, buttons.length - 1) + totalButtonsWidth);
			}
			return Math.ceil(listEl.scrollWidth);
		};

		const measure = (allowExpand: boolean) => {
			const available = getAvailableWidth();
			if (available <= 0) return;

			if (!isCollapsed) {
				const listEl = tablistRef.current;
				if (!listEl) return;
				const needed = measureIntrinsicWidth(listEl);
				if (needed > available + 1) {
					requiredWidthRef.current = needed;
					collapsedAtWidthRef.current = available;
					setIsCollapsed(true);
				}
				return;
			}

			if (!allowExpand) return;
			if (requiredWidthRef.current > 0 && available >= requiredWidthRef.current + COLLAPSE_HYSTERESIS_PX) {
				setIsCollapsed(false);
			}
		};

		if (!isCollapsed) measure(false);

		let rafId: number | null = null;
		const scheduleMeasure = () => {
			if (rafId !== null) window.cancelAnimationFrame(rafId);
			rafId = window.requestAnimationFrame(() => {
				rafId = null;
				measure(true);
			});
		};

		const observers: ResizeObserver[] = [];
		if (typeof ResizeObserver !== 'undefined') {
			const ro = new ResizeObserver(scheduleMeasure);
			ro.observe(containerEl);
			if (!fullWidth && containerEl.parentElement) ro.observe(containerEl.parentElement);
			observers.push(ro);
		}
		window.addEventListener('resize', scheduleMeasure);
		const fontsReady = typeof document !== 'undefined' ? document.fonts?.ready : undefined;
		let cancelled = false;
		fontsReady?.then(() => {
			if (!cancelled) scheduleMeasure();
		});

		return () => {
			cancelled = true;
			if (rafId !== null) window.cancelAnimationFrame(rafId);
			for (const ro of observers) ro.disconnect();
			window.removeEventListener('resize', scheduleMeasure);
		};
	}, [canCollapse, isCollapsed, fullWidth, tabsSignature]);

	const containerSurface = isUnderline
		? isVertical
			? ghost
				? 'border-l border-transparent'
				: 'border-l border-(--border)/12'
			: ghost
				? 'border-b border-transparent'
				: 'border-b border-(--border)/12'
		: ghost
			? 'border border-transparent bg-transparent'
			: 'border border-(--border)/10 bg-(--foreground)/30 backdrop-blur-md';

	const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
		const enabledIndices = tabs.map((tab, i) => (disabled || tab.disabled ? -1 : i)).filter((i) => i >= 0);
		if (enabledIndices.length === 0) return;

		const prevKey = isVertical ? 'ArrowUp' : 'ArrowLeft';
		const nextKey = isVertical ? 'ArrowDown' : 'ArrowRight';
		let targetIdx: number | null = null;

		if (e.key === nextKey) {
			const pos = enabledIndices.indexOf(currentIdx);
			targetIdx = enabledIndices[(pos + 1) % enabledIndices.length] ?? null;
		} else if (e.key === prevKey) {
			const pos = enabledIndices.indexOf(currentIdx);
			targetIdx = enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length] ?? null;
		} else if (e.key === 'Home') {
			targetIdx = enabledIndices[0] ?? null;
		} else if (e.key === 'End') {
			targetIdx = enabledIndices[enabledIndices.length - 1] ?? null;
		}

		if (targetIdx !== null && tabs[targetIdx]) {
			e.preventDefault();
			onChange(tabs[targetIdx].id);
			tabRefs.current[targetIdx]?.focus();
		}
	};

	const wrapperWidthClass = isVertical
		? fullWidth
			? 'w-full min-w-0'
			: 'w-fit max-w-full'
		: fullWidth
			? 'w-full min-w-0'
			: isCollapsed
				? 'w-full min-w-0'
				: 'w-fit max-w-full min-w-0';

	const listElement = (
		<div
			ref={tablistRef}
			role="tablist"
			aria-orientation={orientation}
			aria-label={ariaLabel}
			data-tabs-shape={shape}
			onWheel={(e) => {
				if (isVertical || canCollapse) return;
				if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && !e.shiftKey) return;
				if (e.shiftKey && e.deltaY !== 0) {
					e.currentTarget.scrollLeft += e.deltaY;
				}
			}}
			className={`flex ${isVertical ? 'flex-col items-stretch' : canCollapse ? 'items-center overflow-clip' : 'items-center overflow-x-auto overflow-y-hidden no-scrollbar'} ${
				isUnderline ? (isVertical ? 'gap-0.5 pl-1' : 'gap-1') : `${sizeSpec.container} ${!isVertical ? sizeSpec.horizontalHeight : ''}`
			} ${containerRadius} ${containerSurface} ${fullWidth && !isVertical ? 'w-full' : isVertical ? (fullWidth ? 'w-full' : 'w-fit') : 'w-fit max-w-full'} ${className}`.trim()}>
			{tabs.map((tab, idx) => {
				const isActive = activeTab === tab.id;
				const isTabDisabled = Boolean(disabled || tab.disabled);
				const tabElementId = `${idPrefix ?? layoutGroupId}-tab-${tab.id}`;
				const panelControlsId = tab.panelId ?? (idPrefix ? `${idPrefix}-panel-${tab.id}` : undefined);

				const textClasses = isActive
					? variant === 'primary'
						? 'text-(--accent-contrast)'
						: variant === 'underline'
							? 'text-(--accent)'
							: 'text-(--text)'
					: isUnderline && ghost
						? 'text-(--text-muted) hover:text-(--text)'
						: 'text-(--text-muted) hover:bg-(--border)/6 hover:text-(--text)';

				const countClasses = isActive
					? variant === 'primary'
						? 'bg-(--background)/25 text-(--accent-contrast)'
						: variant === 'underline'
							? 'bg-(--accent)/15 text-(--accent)'
							: 'bg-(--accent)/15 text-(--accent)'
					: 'bg-(--background)/60 text-(--text-muted)';

				const buttonEl = (
					<Button
						key={iconOnly ? undefined : tab.id}
						ref={(el) => {
							tabRefs.current[idx] = el as HTMLButtonElement | null;
						}}
						id={tabElementId}
						type="button"
						variant="unstyled"
						focusRing="inset"
						role="tab"
						aria-selected={isActive}
						aria-controls={panelControlsId}
						aria-label={iconOnly ? tab.label : undefined}
						disabled={isTabDisabled}
						tabIndex={isActive ? 0 : -1}
						onClick={() => {
							if (!isTabDisabled) onChange(tab.id);
						}}
						onKeyDown={(e) => handleKeyDown(e, idx)}
						className={`relative z-10 ${fullWidth && !isVertical && !iconOnly ? 'flex-1' : ''} flex items-center ${
							isVertical && !iconOnly ? 'justify-start text-left' : 'justify-center'
						} whitespace-nowrap font-bold transition-colors duration-200 disabled:pointer-events-none disabled:opacity-40 ${pillRadius} ${
							isVertical || isUnderline
								? iconOnly
									? size === 'sm'
										? 'h-6 w-6 p-0'
										: size === 'lg'
											? 'h-9 w-9 p-0'
											: 'h-8 w-8 p-0'
									: size === 'sm'
										? 'px-3 py-1 text-xs gap-1.5'
										: size === 'lg'
											? 'px-5 py-2.5 text-base gap-2.5'
											: 'px-4 py-1.5 text-sm gap-2'
								: iconOnly
									? sizeSpec.iconButton
									: sizeSpec.button
						} ${textClasses}`}>
						{isActive &&
							(isUnderline ? (
								<motion.div
									aria-hidden="true"
									layoutId={`activeTabBg-${layoutGroupId}`}
									className={
										isVertical
											? 'absolute bottom-1 -left-1 top-1 w-0.5 rounded-full bg-(--accent)'
											: 'absolute bottom-0 left-1.5 right-1.5 h-0.5 rounded-full bg-(--accent)'
									}
									transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
								/>
							) : (
								<motion.div
									aria-hidden="true"
									layoutId={`activeTabBg-${layoutGroupId}`}
									className={`absolute inset-0 ${pillRadius} ${
										variant === 'secondary'
											? 'border border-(--border)/15 bg-(--background)/90 shadow-xs'
											: 'bg-(--accent) shadow-[0_0_0.9375rem_color-mix(in_srgb,var(--accent)_30%,transparent)]'
									}`}
									style={{ zIndex: -1 }}
									transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }}
								/>
							))}
						{tab.icon && (
							<span className={`relative z-10 flex items-center justify-center ${isActive ? (variant === 'primary' ? 'text-(--accent-contrast)' : 'text-(--accent)') : 'opacity-70'}`}>
								{tab.icon}
							</span>
						)}
						{!iconOnly && <span className="relative z-10">{tab.label}</span>}
						{!iconOnly && typeof tab.count === 'number' && (
							<span className={`relative z-10 rounded-full font-extrabold leading-none ${sizeSpec.count} ${countClasses}`}>{tab.count}</span>
						)}
						{!iconOnly && tab.badge && <span className="relative z-10 flex items-center">{tab.badge}</span>}
					</Button>
				);

				return iconOnly ? (
					<Tooltip key={tab.id} content={tab.label} position={isVertical ? 'right' : 'bottom'} shape={shape} disabled={isTabDisabled} className={isVertical ? '' : 'h-full shrink-0'}>
						{buttonEl}
					</Tooltip>
				) : (
					buttonEl
				);
			})}
		</div>
	);

	if (!canCollapse) return listElement;

	return (
		<div ref={containerRef} data-xrx-tabs-collapsed={isCollapsed ? 'true' : undefined} className={wrapperWidthClass}>
			{isCollapsed ? (
				<Selector<string>
					variant="single"
					size={size}
					shape={shape}
					ghost={ghost && variant !== 'underline'}
					disabled={disabled}
					aria-label={ariaLabel}
					value={activeTab}
					onChange={onChange}
					options={selectorOptions}
					className="w-full"
				/>
			) : (
				listElement
			)}
		</div>
	);
}
