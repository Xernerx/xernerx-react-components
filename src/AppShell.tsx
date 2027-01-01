/** @format */

'use client';

import { useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowUp, ChevronDown, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import React, { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ShortcutKeycap, useEffectiveAlignment, useSafeDirtyState, useSafeShortcuts, useSafeSidebar, useSafeTheme, useShortcut, type XernerxGlow } from '@xernerx/react-providers';
import { Badge, Button, Divider, Kbd, ScrollArea, Tooltip, resolveXernerxAnimation, type XernerxAnimation } from '@xernerx/react-ui';
import { FooterShell } from './FooterShell';
import { HeaderWindowControls, useWindowControlsStyle, type ElectronWindowBridge, type WindowControlsCollapsible } from './HeaderWindowControls';
import { ReadingProgressBar } from './ReadingProgressBar';
import { XernerxBanner } from './XernerxLogo';

export type AppShellShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface AppShellNavItem {
	id: string;
	label: string;
	category?: string;
	icon?: React.ElementType;
	href?: string;
	badge?: React.ReactNode;
	shortcut?: string;
	disabled?: boolean;
	onClick?: () => void;
	/** Nested sub-items rendered beneath this item (e.g. servers under `Servers`). Supports arbitrary nesting. */
	children?: AppShellNavItem[];
	/** Default expanded state when `children` are present (defaults to `true`). */
	defaultExpanded?: boolean;
}

interface FlattenedNavEntry {
	item: AppShellNavItem;
	ancestorIds: string[];
	rootCategory?: string;
}

function flattenNavItems(items: readonly AppShellNavItem[], ancestorIds: string[] = [], rootCategory?: string): FlattenedNavEntry[] {
	const result: FlattenedNavEntry[] = [];
	for (const item of items) {
		const cat = rootCategory ?? item.category;
		result.push({ item, ancestorIds, rootCategory: cat });
		if (item.children && item.children.length > 0) {
			result.push(...flattenNavItems(item.children, [...ancestorIds, item.id], cat));
		}
	}
	return result;
}

function hasActiveNavDescendant(item: AppShellNavItem, activeNavId?: string): boolean {
	if (!activeNavId || !item.children || item.children.length === 0) return false;
	return item.children.some((child) => child.id === activeNavId || hasActiveNavDescendant(child, activeNavId));
}

export const XERNERX_INSET_VIEWPORT_STYLE: React.CSSProperties = {
	WebkitOverflowScrolling: 'touch',
	backgroundColor: 'var(--foreground)',
	backgroundImage:
		'radial-gradient(circle at 50% 15%, color-mix(in srgb, var(--accent) 30%, var(--foreground)) 0%, var(--foreground) 75%), linear-gradient(135deg, color-mix(in srgb, var(--accent) 20%, var(--foreground)) 0%, var(--foreground) 50%, color-mix(in srgb, var(--accent) 20%, var(--foreground)) 100%)',
};

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const SIDEBAR_SCROLL_STORAGE_KEY = 'xernerx_sidebar_scroll_top';
const SIDEBAR_COLLAPSED_CATS_KEY = 'xernerx_sidebar_collapsed_cats';

let memorySidebarScrollTop: number | null = null;
let memoryCollapsedCategories: Record<string, boolean> | null = null;

function readSidebarScrollTop(): number {
	if (memorySidebarScrollTop !== null) return memorySidebarScrollTop;
	if (typeof window === 'undefined') return 0;
	try {
		const raw = window.sessionStorage.getItem(SIDEBAR_SCROLL_STORAGE_KEY);
		const parsed = raw ? Number(raw) : 0;
		const safe = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
		memorySidebarScrollTop = safe;
		return safe;
	} catch {
		return 0;
	}
}

function writeSidebarScrollTop(top: number) {
	const safe = Number.isFinite(top) && top > 0 ? top : 0;
	memorySidebarScrollTop = safe;
	if (typeof window === 'undefined') return;
	try {
		window.sessionStorage.setItem(SIDEBAR_SCROLL_STORAGE_KEY, String(safe));
	} catch {}
}

function readCollapsedCategories(): Record<string, boolean> {
	if (memoryCollapsedCategories !== null) return memoryCollapsedCategories;
	if (typeof window === 'undefined') return {};
	try {
		const raw = window.sessionStorage.getItem(SIDEBAR_COLLAPSED_CATS_KEY);
		const parsed = raw ? (JSON.parse(raw) as unknown) : null;
		const safe = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, boolean>) : {};
		memoryCollapsedCategories = safe;
		return safe;
	} catch {
		return {};
	}
}

function writeCollapsedCategories(next: Record<string, boolean>) {
	memoryCollapsedCategories = next;
	if (typeof window === 'undefined') return;
	try {
		window.sessionStorage.setItem(SIDEBAR_COLLAPSED_CATS_KEY, JSON.stringify(next));
	} catch {}
}

const VALID_SHAPES: ReadonlySet<string> = new Set(['square', 'sharp', 'soft', 'rounded', 'deep', 'squircle', 'pill', 'bevel', 'chamfer']);

const NAV_ITEM_SHAPES: Record<AppShellShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.375rem]',
	bevel: 'rounded-[0.5rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[1.25rem]',
	squircle: 'rounded-[0.875rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

const TOGGLE_BTN_SHAPES: Record<AppShellShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[1rem]',
	squircle: 'rounded-[0.6875rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

function getInsetRadiusClass(shape: AppShellShape, hasAnySidebar: boolean, isRightAligned: boolean): string {
	if (shape === 'square') return 'rounded-none';
	if (shape === 'sharp') {
		if (!hasAnySidebar) return 'rounded-t-[0.125rem]';
		return isRightAligned ? 'md:rounded-tr-[0.125rem] max-md:rounded-t-[0.125rem]' : 'md:rounded-tl-[0.125rem] max-md:rounded-t-[0.125rem]';
	}
	if (shape === 'soft') {
		if (!hasAnySidebar) return 'rounded-t-[0.5rem]';
		return isRightAligned ? 'md:rounded-tr-[0.5rem] max-md:rounded-t-[0.5rem]' : 'md:rounded-tl-[0.5rem] max-md:rounded-t-[0.5rem]';
	}
	if (shape === 'bevel') {
		if (!hasAnySidebar) return 'rounded-t-[0.875rem] [corner-shape:bevel]';
		return isRightAligned
			? 'md:rounded-tr-[0.875rem] max-md:rounded-t-[0.875rem] [corner-shape:bevel]'
			: 'md:rounded-tl-[0.875rem] max-md:rounded-t-[0.875rem] [corner-shape:bevel]';
	}
	if (shape === 'chamfer') {
		if (!hasAnySidebar) return 'rounded-tl-none rounded-tr-[0.875rem] [corner-shape:bevel]';
		return isRightAligned
			? 'md:rounded-tr-[0.875rem] max-md:rounded-tr-[0.875rem] max-md:rounded-tl-none [corner-shape:bevel]'
			: 'md:rounded-tl-none max-md:rounded-tr-[0.875rem] max-md:rounded-tl-none [corner-shape:bevel]';
	}
	if (shape === 'squircle') {
		if (!hasAnySidebar) return 'rounded-t-[1.5rem] [corner-shape:squircle]';
		return isRightAligned
			? 'md:rounded-tr-[1.5rem] max-md:rounded-t-[1.5rem] [corner-shape:squircle]'
			: 'md:rounded-tl-[1.5rem] max-md:rounded-t-[1.5rem] [corner-shape:squircle]';
	}
	if (shape === 'deep') {
		if (!hasAnySidebar) return 'rounded-t-[1.25rem]';
		return isRightAligned ? 'md:rounded-tr-[1.25rem] max-md:rounded-t-[1.25rem]' : 'md:rounded-tl-[1.25rem] max-md:rounded-t-[1.25rem]';
	}
	if (shape === 'pill') {
		if (!hasAnySidebar) return 'rounded-t-3xl';
		return isRightAligned ? 'md:rounded-tr-3xl max-md:rounded-t-3xl' : 'md:rounded-tl-3xl max-md:rounded-t-3xl';
	}
	if (!hasAnySidebar) return 'rounded-t-2xl';
	return isRightAligned ? 'md:rounded-tr-2xl max-md:rounded-t-2xl' : 'md:rounded-tl-2xl max-md:rounded-t-2xl';
}

export interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
	children: React.ReactNode;
}

export function PageContainer({ className = '', style, children, ...props }: PageContainerProps) {
	return (
		<div
			data-xrx-page-container=""
			className={`mx-auto flex w-full max-w-(--page-width) flex-col ${className}`.trim()}
			style={{ padding: 'var(--ui-gap)', gap: 'var(--ui-gap)', ...style }}
			{...props}
		>
			{children}
		</div>
	);
}

export interface HeaderShellProps extends React.HTMLAttributes<HTMLElement> {
	left?: React.ReactNode;
	center?: React.ReactNode;
	right?: React.ReactNode;
	overlay?: React.ReactNode;
	accentStripe?: boolean;
	/** Use var(--accent-gradient) on the top accent stripe */
	gradient?: boolean;
	/** Animate the top accent stripe (`true` / `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`) */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura on the top accent stripe (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`) */
	glow?: boolean | XernerxGlow;
	rightAligned?: boolean;
	/** Extra classes applied to the left slot container */
	leftClassName?: string;
}

export function HeaderShell({ left, center, right, overlay, accentStripe = true, gradient = false, animate = false, glow = false, rightAligned, leftClassName = '', className = '', style, ...props }: HeaderShellProps) {
	const { isRightAligned: themeRightAligned } = useEffectiveAlignment();
	const { animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();
	const isRightAligned = rightAligned ?? themeRightAligned;
	const effectiveGradient = Boolean(gradient && gradientsEnabled);
	const stripeAnim = resolveXernerxAnimation(animate, { isGradient: effectiveGradient, defaultNonGradient: 'glow', globalAnimate: themeAnimate, glow, globalGlow: themeGlow });

	return (
		<div data-xrx-header="" className="relative z-40 flex w-full shrink-0 flex-col bg-(--background)" style={{ paddingTop: 'env(safe-area-inset-top, 0rem)' }}>
			{accentStripe && (
				<div
					aria-hidden="true"
					data-animate={stripeAnim.mode ?? undefined}
					data-glow={stripeAnim.glowMode ?? undefined}
					className={`h-[0.125rem] w-full shadow-[0_0_0.75rem_color-mix(in_srgb,var(--accent)_45%,transparent)] ${
						effectiveGradient ? '' : 'bg-gradient-to-r from-(--accent) via-(--hover-accent) to-(--accent)/70'
					} ${stripeAnim.className}`.trim()}
					style={effectiveGradient ? { backgroundImage: stripeAnim.backgroundImage ?? 'var(--accent-gradient)' } : undefined}
				/>
			)}
			<header
				className={`relative flex h-[3.125rem] w-full shrink-0 items-center justify-between gap-3 bg-(--background) transition-colors duration-200 ${isRightAligned ? 'flex-row-reverse' : ''} ${className}`.trim()}
				style={{
					paddingLeft: 'calc(var(--ui-gap) + env(safe-area-inset-left, 0rem))',
					paddingRight: 'calc(var(--ui-gap) + env(safe-area-inset-right, 0rem))',
					fontSize: 'var(--text-scale, 1rem)',
					...style,
				}}
				{...props}
			>
				<div className={`flex min-w-0 shrink-0 items-center ${leftClassName || 'gap-3'} ${isRightAligned ? 'flex-row-reverse' : ''}`.trim()}>{left}</div>
				{center && <div className="flex min-w-0 flex-1 items-center justify-center">{center}</div>}
				<div className={`flex shrink-0 items-center gap-2 ${isRightAligned ? 'flex-row-reverse' : ''}`}>{right}</div>
				{overlay}
			</header>
		</div>
	);
}

export interface SidebarShellProps extends React.HTMLAttributes<HTMLElement> {
	collapsed?: boolean;
	/** Independent mobile collapse state (shrinks mobile drawer into the compact icon rail without setting SidebarProvider to `'hidden'`). */
	mobileCollapsed?: boolean;
	mobileOpen?: boolean;
	/** Temporarily closed desktop state (distinct from SidebarProvider `'hidden'`). */
	desktopClosed?: boolean;
	/** Whether AppShell has a top header (adjusts mobile overlay top offset). */
	hasHeader?: boolean;
	/** Internal viewport hint from AppShell so desktop accessibility trees omit the mobile-only close bar. */
	isMobileViewport?: boolean;
	onToggleCollapse?: () => void;
	onMobileClose?: () => void;
	/** Optional close callback shown on desktop beside collapse when sidebar can be temporarily closed. */
	onDesktopClose?: () => void;
	rightAligned?: boolean;
	shape?: AppShellShape;
	gradient?: boolean;
	topSlot?: React.ReactNode;
	footer?: React.ReactNode;
	header?: React.ReactNode;
	children: React.ReactNode;
	ref?: React.Ref<HTMLElement>;
}

export function SidebarShell({
	collapsed = false,
	mobileCollapsed = false,
	mobileOpen = false,
	desktopClosed = false,
	hasHeader = true,
	isMobileViewport = true,
	onToggleCollapse,
	onMobileClose,
	onDesktopClose,
	rightAligned,
	shape: explicitShape,
	gradient = false,
	topSlot,
	header,
	footer,
	className = '',
	style,
	children,
	ref,
	...props
}: SidebarShellProps) {
	const { isRightAligned: themeRightAligned } = useEffectiveAlignment();
	const { shape: themeShape } = useSafeTheme();
	const prefersReducedMotion = useReducedMotion();
	const isRightAligned = rightAligned ?? themeRightAligned;
	const shape: AppShellShape = explicitShape && VALID_SHAPES.has(explicitShape) ? explicitShape : themeShape;
	const resolvedTop = topSlot ?? header;
	const scrollViewportId = `xrx-sidebar-scroll-${useId().replace(/:/g, '')}`;

	useIsomorphicLayoutEffect(() => {
		if (typeof window === 'undefined') return;
		const vp = document.getElementById(scrollViewportId);
		if (!vp) return;

		const saved = readSidebarScrollTop();
		let isRestoring = saved > 0;
		let rafId = 0;

		if (saved > 0) {
			vp.scrollTop = saved;
			rafId = window.requestAnimationFrame(() => {
				if (Math.abs(vp.scrollTop - saved) > 1) {
					vp.scrollTop = saved;
				}
				isRestoring = false;
			});
		}

		const handleScroll = () => {
			if (isRestoring) return;
			writeSidebarScrollTop(vp.scrollTop);
		};

		vp.addEventListener('scroll', handleScroll, { passive: true });
		return () => {
			if (rafId) window.cancelAnimationFrame(rafId);
			vp.removeEventListener('scroll', handleScroll);
		};
	}, [scrollViewportId]);

	const horizontalInsetStyle: React.CSSProperties = {
		paddingLeft: collapsed ? '0.625rem' : 'calc(var(--ui-gap) * 0.5 + env(safe-area-inset-left, 0rem))',
		paddingRight: collapsed ? '0.625rem' : 'calc(var(--ui-gap) * 0.5 + env(safe-area-inset-right, 0rem))',
	};

	const isTabletDocked = mobileOpen && mobileCollapsed;
	const slideDuration = prefersReducedMotion ? '0ms' : '240ms';
	const fadeDuration = prefersReducedMotion ? '0ms' : '220ms';
	const easeCurve = 'cubic-bezier(0.22, 1, 0.36, 1)';
	const showMobileOverlayChrome = isMobileViewport && !isTabletDocked;

	return (
		<>
			{!isTabletDocked && (
				<div
					data-xrx-sidebar-backdrop=""
					aria-hidden="true"
					onClick={onMobileClose}
					style={{
						transitionProperty: 'opacity, visibility',
						transitionDuration: `${fadeDuration}, 0ms`,
						transitionTimingFunction: `${easeCurve}, linear`,
						transitionDelay: mobileOpen ? '0ms, 0ms' : `0ms, ${fadeDuration}`,
					}}
					className={`fixed inset-0 z-[100019] bg-black/50 overscroll-contain md:hidden ${
						mobileOpen ? 'pointer-events-auto visible opacity-100' : 'pointer-events-none invisible opacity-0'
					}`}
				/>
			)}
			<aside
				ref={ref}
				data-xrx-sidebar=""
				data-xrx-sidebar-closed={desktopClosed ? 'true' : undefined}
				data-xrx-tablet-docked={isTabletDocked ? 'true' : undefined}
				className={`inset-y-0 flex shrink-0 flex-col overscroll-contain bg-(--background) md:static md:z-auto md:h-full md:max-w-none md:translate-x-0 md:border-0 md:pb-3 md:pt-1 md:shadow-none ${
					isTabletDocked
						? 'fixed z-40 w-[4.625rem] pb-4 pt-2 sm:static sm:z-auto sm:h-full sm:translate-x-0 sm:border-0 sm:shadow-none'
						: `fixed z-[100020] w-[min(82vw,18.75rem)] max-md:pt-[env(safe-area-inset-top,0rem)] max-md:pb-[calc(1rem+env(safe-area-inset-bottom,0rem))] max-md:will-change-transform ${
								mobileOpen ? 'max-md:shadow-[0_0_1.5rem_rgba(0,0,0,0.38)]' : 'max-md:pointer-events-none max-md:shadow-none'
							}`
				} ${
					isRightAligned
						? isTabletDocked
							? 'right-0 max-sm:border-l max-sm:border-(--border)/15'
							: 'right-0 max-md:border-l max-md:border-(--border)/15'
						: isTabletDocked
							? 'left-0 max-sm:border-r max-sm:border-(--border)/15'
							: 'left-0 max-md:border-r max-md:border-(--border)/15'
				} ${mobileOpen ? 'translate-x-0' : isRightAligned ? 'translate-x-full' : '-translate-x-full'} ${
					desktopClosed ? 'md:hidden' : collapsed ? 'md:w-[4.625rem]' : 'md:w-[17rem]'
				} ${className}`.trim()}
				style={{
					fontSize: 'var(--text-scale, 1rem)',
					transitionProperty: 'width, transform, translate',
					transitionDuration: slideDuration,
					transitionTimingFunction: easeCurve,
					...style,
				}}
				{...props}
			>
				{showMobileOverlayChrome && (onMobileClose || onToggleCollapse) && (
					<div className="shrink-0 md:hidden">
						<div className="flex h-[3.125rem] items-center justify-between gap-2 px-4">
							<span className="text-[0.6875rem] font-extrabold uppercase tracking-wider text-(--text-muted)">Navigation</span>
							<div className="flex items-center gap-1.5">
								{onToggleCollapse && (
									<Button
										variant="unstyled"
										focusRing="inset"
										type="button"
										onClick={onToggleCollapse}
										aria-label="Collapse sidebar"
										className={`hidden h-8 w-8 items-center justify-center border border-(--border)/15 bg-(--foreground)/50 text-(--text-muted) transition-colors hover:bg-(--accent)/15 hover:text-(--text) sm:flex ${TOGGLE_BTN_SHAPES[shape]}`}
									>
										<PanelLeftClose className={`h-4 w-4 ${isRightAligned ? 'scale-x-[-1]' : ''}`} strokeWidth={2.2} />
									</Button>
								)}
								{onMobileClose && (
									<Button
										variant="unstyled"
										focusRing="inset"
										type="button"
										onClick={onMobileClose}
										aria-label="Close sidebar"
										className={`flex h-8 w-8 items-center justify-center border border-(--border)/15 bg-(--foreground)/50 text-(--text-muted) transition-colors hover:bg-(--accent)/15 hover:text-(--text) ${TOGGLE_BTN_SHAPES[shape]}`}
									>
										<X size={16} />
									</Button>
								)}
							</div>
						</div>
						<Divider variant="muted" size="sm" />
					</div>
				)}
				{isTabletDocked && (onMobileClose || onToggleCollapse) && (
					<div className="hidden flex-col items-center gap-1.5 px-2 pb-1 pt-1 sm:flex md:hidden">
						{onToggleCollapse && (
							<Button
								variant="unstyled"
								focusRing="inset"
								type="button"
								onClick={onToggleCollapse}
								aria-label="Expand sidebar"
								className={`flex h-8 w-8 items-center justify-center border border-(--border)/15 bg-(--foreground)/50 text-(--text-muted) transition-colors hover:bg-(--accent)/15 hover:text-(--text) ${TOGGLE_BTN_SHAPES[shape]}`}
							>
								<PanelLeftOpen className={`h-4 w-4 ${isRightAligned ? 'scale-x-[-1]' : ''}`} strokeWidth={2.2} />
							</Button>
						)}
						{!hasHeader && onMobileClose && (
							<Button
								variant="unstyled"
								focusRing="inset"
								type="button"
								onClick={onMobileClose}
								aria-label="Close sidebar"
								className={`flex h-8 w-8 items-center justify-center border border-(--border)/15 bg-(--foreground)/50 text-(--text-muted) transition-colors hover:bg-(--accent)/15 hover:text-(--text) ${TOGGLE_BTN_SHAPES[shape]}`}
							>
								<X size={16} />
							</Button>
						)}
					</div>
				)}
				{onDesktopClose && (
					<div className={`hidden items-center pb-1 pt-1 md:flex ${collapsed ? 'justify-center px-2' : 'justify-between'}`} style={collapsed ? undefined : horizontalInsetStyle}>
						{!collapsed && <span className="text-[0.6875rem] font-extrabold uppercase tracking-wider text-(--text-muted)">Navigation</span>}
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							onClick={onDesktopClose}
							aria-label="Close sidebar"
							className={`flex h-7 w-7 items-center justify-center border border-(--border)/15 bg-(--foreground)/45 text-(--text-muted) transition-colors hover:bg-(--accent)/15 hover:text-(--text) ${TOGGLE_BTN_SHAPES[shape]}`}
						>
							<X size={14} />
						</Button>
					</div>
				)}

				{resolvedTop && (
					<div className="shrink-0 pb-2 pt-2" style={horizontalInsetStyle}>
						{resolvedTop}
					</div>
				)}

				<ScrollArea
					viewportId={scrollViewportId}
					orientation="vertical"
					visibility={collapsed ? 'hidden' : 'hover'}
					size="sm"
					shape={shape}
					gradient
					scrollbarSide={isRightAligned ? 'right' : 'left'}
					focusable={false}
					frameless
					className="min-h-0 flex-1"
					viewportClassName="pt-2">
					<nav className="flex flex-col gap-1" style={horizontalInsetStyle}>
						{children}
					</nav>
				</ScrollArea>

				{footer && (
					<div className="mt-2 shrink-0 pt-2" style={horizontalInsetStyle}>
						<Divider className="mb-3" />
						{footer}
					</div>
				)}
			</aside>
		</>
	);
}

export type AppShellSidebarMode = 'collapse' | 'close' | 'hidden';

export interface AppShellProps {
	/** Product banner label displayed in the default Xernerx Header (e.g. "PANEL", "PULSE", "SUITE") */
	bannerLabel?: string;
	/** Custom brand node rendered in the default Header instead of <XernerxBanner /> */
	brand?: React.ReactNode;
	/** Callback when clicking the brand/logo in the default Header */
	onBrandClick?: () => void;
	/** Center slot in the default Header (e.g. search bar or omnibar) */
	headerCenter?: React.ReactNode;
	/** Right slot in the default Header (e.g. status badges, theme toggle, user button) */
	headerRight?: React.ReactNode;
	/** Show the 0.125rem top accent gradient stripe on the default Header */
	accentStripe?: boolean;
	/** Apply var(--accent-gradient) to the top accent stripe and active sidebar rail */
	gradient?: boolean;
	/** Animate the top accent stripe, active sidebar rail, and reading progress bar (`true` / `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`) */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura on the top accent stripe and reading progress bar (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`) */
	glow?: boolean | XernerxGlow;
	/** Corner geometry for the inset viewport, sidebar nav items, and toggle button ('square' | 'rounded' | 'squircle' | 'pill') */
	shape?: AppShellShape;
	/** Render the signature radial/diagonal Xernerx accent glow inside the inset viewport (default true; set false for flat neutral canvas) */
	insetGlow?: boolean;
	/** Allow sidebar category headers to fold/unfold their item groups (default false) */
	collapsibleCategories?: boolean;
	/** Show Electron window controls in the default Header when running inside Electron (or forced) */
	showWindowControls?: boolean;
	/** Collapse window controls inside the default Header into a micro-dot (`true` / `'dot'`, expands inline) or top-edge hairline ribbon (`'ribbon'`, default; overlays `headerRight` inside the header). */
	windowControlsCollapsible?: WindowControlsCollapsible;
	/** Optional custom Electron window bridge forwarded to `<HeaderWindowControls>` (overrides `window.electron`). */
	windowControlsBridge?: ElectronWindowBridge;
	/** Navigation items rendered inside the built-in Xernerx Sidebar */
	navItems?: AppShellNavItem[];
	/** Active navigation item ID */
	activeNavId?: string;
	/** Callback when a navigation item is selected */
	onSelectNav?: (id: string) => void;
	/** Optional slot above navigation items inside the built-in Sidebar */
	sidebarTop?: React.ReactNode | ((opts: { isCollapsed: boolean }) => React.ReactNode);
	/** Optional slot below navigation items inside the built-in Sidebar (e.g. account card & legal links) */
	sidebarFooter?: React.ReactNode | ((opts: { isCollapsed: boolean }) => React.ReactNode);
	/** Developer-configured desktop sidebar toggle mode: `'collapse'` (Open ↔ icon rail, default), `'close'` (Open ↔ temporarily closed), or `'hidden'` (no sidebar/toggle). */
	sidebarMode?: AppShellSidebarMode;
	/** Opt-in: show the built-in ReadingProgressBar at the top of the inset viewport (defaults to false; long-form pages can pass true or mount <ReadingProgressBar />) */
	showReadingProgress?: boolean;
	/** Automatically wrap children in <PageContainer> (defaults to false for full flexibility) */
	padded?: boolean;
	/** Show a slim floating edge handle to reopen the sidebar when temporarily closed (works on mobile & desktop, even when `header={false}`). */
	sidebarEdgeHandle?: boolean;
	/** Optional extra classes for the sidebar edge handle (e.g. `md:hidden`). */
	sidebarEdgeHandleClassName?: string;
	/** Custom full Header override (replaces built-in Xernerx Header). Pass `false` or `null` to omit the header completely (ideal for full-viewport sites like Dummi.me). */
	header?: React.ReactNode | boolean;
	/** Custom full Sidebar override (replaces built-in Xernerx Sidebar) */
	sidebar?: React.ReactNode;
	/** Optional Footer rendered inside the bottom of the scroll viewport when no sidebar is visible (pass true for default <FooterShell />, a custom node, or false to hide) */
	footer?: React.ReactNode | boolean;
	/** Render the footer even when a sidebar is visible (defaults to false, matching Xernerx Suite where sidebar pages omit the footer) */
	alwaysShowFooter?: boolean;
	className?: string;
	children: React.ReactNode;
}

export function AppShell({
	bannerLabel,
	brand,
	onBrandClick,
	headerCenter,
	headerRight,
	accentStripe = true,
	gradient = false,
	animate = false,
	glow = false,
	shape: explicitShape,
	insetGlow = true,
	collapsibleCategories = false,
	showWindowControls = true,
	windowControlsCollapsible = 'ribbon',
	windowControlsBridge,
	navItems,
	activeNavId,
	onSelectNav,
	sidebarTop,
	sidebarFooter,
	sidebarMode = 'collapse',
	sidebarEdgeHandle = false,
	sidebarEdgeHandleClassName = '',
	showReadingProgress = false,
	padded = false,
	header,
	sidebar,
	footer,
	alwaysShowFooter = false,
	className = '',
	children,
}: AppShellProps) {
	const sidebarCtx = useSafeSidebar();
	const shortcutsCtx = useSafeShortcuts();
	const dirtyStateCtx = useSafeDirtyState();
	const { preferences, shape: themeShape } = useSafeTheme();
	const { isRightAligned } = useEffectiveAlignment();
	const { effectiveControls } = useWindowControlsStyle(windowControlsBridge);

	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: AppShellShape = resolvedShapeInput && VALID_SHAPES.has(resolvedShapeInput) ? resolvedShapeInput : 'squircle';
	const [localCollapsed, setLocalCollapsed] = useState(false);
	const [localMobileOpen, setLocalMobileOpen] = useState(false);
	const [mobileCollapsed, setMobileCollapsed] = useState(false);
	const [desktopClosed, setDesktopClosed] = useState(false);
	const [isMobileViewport, setIsMobileViewport] = useState(false);
	const [isTabletViewport, setIsTabletViewport] = useState(false);
	const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
	const [expandedNavItems, setExpandedNavItems] = useState<Record<string, boolean>>({});
	const sidebarRef = useRef<HTMLElement | null>(null);

	const toggleNavExpanded = useCallback((id: string, defaultExpanded = true) => {
		setExpandedNavItems((prev) => ({ ...prev, [id]: !(prev[id] ?? defaultExpanded) }));
	}, []);

	useIsomorphicLayoutEffect(() => {
		if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
		const mqMobile = window.matchMedia('(max-width: 767px)');
		const mqPhone = window.matchMedia('(max-width: 639px)');
		const sync = () => {
			setIsMobileViewport(mqMobile.matches);
			setIsTabletViewport(mqMobile.matches && !mqPhone.matches);
			if (mqPhone.matches) setMobileCollapsed(false);
		};
		sync();
		mqMobile.addEventListener?.('change', sync);
		mqPhone.addEventListener?.('change', sync);
		return () => {
			mqMobile.removeEventListener?.('change', sync);
			mqPhone.removeEventListener?.('change', sync);
		};
	}, []);

	useIsomorphicLayoutEffect(() => {
		const saved = readCollapsedCategories();
		if (Object.keys(saved).length > 0) {
			setCollapsedCategories(saved);
		}
	}, []);

	const hasBuiltInSidebar = Boolean(navItems && navItems.length > 0);
	const hasAnySidebar = sidebarMode !== 'hidden' && (Boolean(sidebar) || (hasBuiltInSidebar && sidebarCtx?.state !== 'hidden'));

	const desktopCollapsed = sidebarMode === 'collapse' && (sidebarCtx ? sidebarCtx.state === 'closed' : localCollapsed);
	const effectiveMobileCollapsed = isTabletViewport && mobileCollapsed && sidebarMode === 'collapse';
	const isCollapsed = isMobileViewport ? effectiveMobileCollapsed : desktopCollapsed;
	const isMobileOpen = sidebarCtx ? sidebarCtx.isMobileOpen : localMobileOpen;

	const handleToggleSidebar = () => {
		if (typeof window !== 'undefined' && window.innerWidth < 768) {
			if (sidebarCtx) sidebarCtx.setMobileOpen(!sidebarCtx.isMobileOpen);
			else setLocalMobileOpen((v) => !v);
			return;
		}
		if (sidebarMode === 'close') {
			setDesktopClosed((v) => !v);
			return;
		}
		if (desktopClosed) {
			setDesktopClosed(false);
			return;
		}
		if (sidebarCtx) sidebarCtx.toggle();
		else setLocalCollapsed((v) => !v);
	};

	const handleOpenFromEdge = () => {
		if (typeof window !== 'undefined' && window.innerWidth < 768) {
			if (sidebarCtx) sidebarCtx.setMobileOpen(true);
			else setLocalMobileOpen(true);
			return;
		}
		setDesktopClosed(false);
	};

	const closeMobile = useCallback(() => {
		if (sidebarCtx) sidebarCtx.setMobileOpen(false);
		else setLocalMobileOpen(false);
	}, [sidebarCtx]);

	// Close mobile overlay sidebar on Escape (mirrors Drawer behavior)
	useEffect(() => {
		if (!isMobileViewport || !isMobileOpen || effectiveMobileCollapsed) return;
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key !== 'Escape' || e.defaultPrevented) return;
			if (document.querySelector('[role="listbox"], dialog[open], [data-xrx-drawer-mode="overlay"]')) return;
			e.preventDefault();
			closeMobile();
		};
		document.addEventListener('keydown', onKeyDown);
		return () => document.removeEventListener('keydown', onKeyDown);
	}, [closeMobile, effectiveMobileCollapsed, isMobileOpen, isMobileViewport]);

	const stepSidebarNav = useCallback(
		(direction: -1 | 1) => {
			if (!hasBuiltInSidebar || !navItems) return;
			const enabledEntries = flattenNavItems(navItems).filter((entry) => !entry.item.disabled);
			if (enabledEntries.length === 0) return;

			const currentIdx = activeNavId ? enabledEntries.findIndex((entry) => entry.item.id === activeNavId) : -1;
			let targetIdx: number;
			if (currentIdx === -1) {
				targetIdx = direction === 1 ? 0 : enabledEntries.length - 1;
			} else {
				targetIdx = (currentIdx + direction + enabledEntries.length) % enabledEntries.length;
			}

			const targetEntry = enabledEntries[targetIdx];
			if (!targetEntry) return;
			const { item: target, ancestorIds, rootCategory } = targetEntry;

			const runStep = () => {
				if (rootCategory) {
					setCollapsedCategories((prev) => {
						if (!prev[rootCategory]) return prev;
						const next = { ...prev, [rootCategory]: false };
						writeCollapsedCategories(next);
						return next;
					});
				}
				if (ancestorIds.length > 0) {
					setExpandedNavItems((prev) => {
						let changed = false;
						const next = { ...prev };
						for (const id of ancestorIds) {
							if (next[id] !== true) {
								next[id] = true;
								changed = true;
							}
						}
						return changed ? next : prev;
					});
				}

				target.onClick?.();
				onSelectNav?.(target.id);
				if (target.href && !onSelectNav && typeof window !== 'undefined') {
					window.location.assign(target.href);
				}
				closeMobile();

				if (typeof window !== 'undefined') {
					window.requestAnimationFrame(() => {
						const el = sidebarRef.current?.querySelector<HTMLElement>(`[data-xrx-nav-id="${CSS.escape ? CSS.escape(target.id) : target.id.replace(/"/g, '\\"')}"]`);
						el?.scrollIntoView?.({ block: 'nearest' });
					});
				}
			};

			if (dirtyStateCtx) {
				dirtyStateCtx.guardNavigation(runStep, target.href ?? target.id);
			} else {
				runStep();
			}
		},
		[activeNavId, closeMobile, dirtyStateCtx, hasBuiltInSidebar, navItems, onSelectNav]
	);

	// Register Alt + ArrowUp / Alt + ArrowDown with ShortcutsProvider when mounted
	const sidebarNavShortcutEnabled = Boolean(hasBuiltInSidebar && hasAnySidebar && preferences.showShortcutHints);
	useShortcut('Alt + ArrowUp', () => stepSidebarNav(-1), {
		description: 'Previous sidebar item',
		icon: ArrowUp,
		category: 'Navigation',
		scope: 'custom',
		enabled: sidebarNavShortcutEnabled,
	});
	useShortcut('Alt + ArrowDown', () => stepSidebarNav(1), {
		description: 'Next sidebar item',
		icon: ArrowDown,
		category: 'Navigation',
		scope: 'custom',
		enabled: sidebarNavShortcutEnabled,
	});

	// Standalone fallback when AppShell is rendered without ShortcutsProvider
	useEffect(() => {
		if (!sidebarNavShortcutEnabled || shortcutsCtx) return;
		const handleKeyDown = (e: KeyboardEvent) => {
			if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
			if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
			const target = e.target as HTMLElement | null;
			if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
				return;
			}
			e.preventDefault();
			stepSidebarNav(e.key === 'ArrowDown' ? 1 : -1);
		};
		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [shortcutsCtx, sidebarNavShortcutEnabled, stepSidebarNav]);

	const toggleCategory = (cat: string) => {
		setCollapsedCategories((prev) => {
			const next = { ...prev, [cat]: !prev[cat] };
			writeCollapsedCategories(next);
			return next;
		});
	};

	const toggleBtnClass = `flex h-8 min-w-8 cursor-pointer items-center justify-center border border-transparent bg-transparent px-2 text-(--text-muted) transition-colors hover:bg-(--accent)/15 hover:text-(--accent) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--accent) ${TOGGLE_BTN_SHAPES[shape]}`;

	const hasHeader = header !== false && header !== null;

	const resolvedHeader =
		!hasHeader ? null : header !== undefined && header !== true ? (
			header
		) : (
			<HeaderShell
				accentStripe={accentStripe}
				gradient={gradient}
				animate={animate}
				glow={glow}
				rightAligned={isRightAligned}
				className={
					hasAnySidebar
						? isCollapsed
							? isRightAligned
								? 'md:pr-[env(safe-area-inset-right,0rem)]!'
								: 'md:pl-[env(safe-area-inset-left,0rem)]!'
							: isRightAligned
								? 'md:pr-[calc(var(--ui-gap)*0.5+0.25rem+env(safe-area-inset-right,0rem))]!'
								: 'md:pl-[calc(var(--ui-gap)*0.5+0.25rem+env(safe-area-inset-left,0rem))]!'
						: ''
				}
				leftClassName={hasAnySidebar && isCollapsed ? 'gap-3 md:gap-0' : 'gap-3'}
				left={
					<>
						{hasAnySidebar && (
				<div
					data-xrx-sidebar-toggle=""
					className={`flex shrink-0 items-center ${!desktopClosed && desktopCollapsed ? 'md:w-[4.625rem] md:justify-center' : ''}`.trim()}>
					<Tooltip
						content={
							isMobileViewport
								? isMobileOpen
									? 'Close sidebar'
									: 'Open sidebar'
								: sidebarMode === 'close'
									? desktopClosed
										? 'Open sidebar'
										: 'Close sidebar'
									: desktopClosed
										? 'Open sidebar'
										: desktopCollapsed
											? 'Expand sidebar'
											: 'Collapse sidebar'
						}
						shortcut={isMobileViewport ? undefined : 'Ctrl + B'}
						position="bottom"
						shape={shape}>
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							onClick={handleToggleSidebar}
							aria-label={
								isMobileViewport
									? isMobileOpen
										? 'Close sidebar'
										: 'Open sidebar'
									: sidebarMode === 'close'
										? desktopClosed
											? 'Open sidebar'
											: 'Close sidebar'
										: desktopClosed
											? 'Open sidebar'
											: desktopCollapsed
												? 'Expand sidebar'
												: 'Collapse sidebar'
							}
							className={toggleBtnClass}
						>
							{isMobileViewport ? (
								isMobileOpen ? (
									<X className="h-4 w-4" strokeWidth={2.2} />
								) : (
									<PanelLeftOpen className={`h-4 w-4 ${isRightAligned ? 'scale-x-[-1]' : ''}`} strokeWidth={2.2} />
								)
							) : sidebarMode === 'close' ? (
								desktopClosed ? (
									<PanelLeftOpen className={`h-4 w-4 ${isRightAligned ? 'scale-x-[-1]' : ''}`} strokeWidth={2.2} />
								) : (
									<PanelLeftClose className={`h-4 w-4 ${isRightAligned ? 'scale-x-[-1]' : ''}`} strokeWidth={2.2} />
								)
							) : desktopClosed || desktopCollapsed ? (
								<PanelLeftOpen className={`h-4 w-4 ${isRightAligned ? 'scale-x-[-1]' : ''}`} strokeWidth={2.2} />
							) : (
								<PanelLeftClose className={`h-4 w-4 ${isRightAligned ? 'scale-x-[-1]' : ''}`} strokeWidth={2.2} />
							)}
							<ShortcutKeycap shortcut="Ctrl + B" scope="universal" />
						</Button>
					</Tooltip>
				</div>
						)}
						{brand ? (
							brand
						) : onBrandClick ? (
							<Button
								variant="unstyled"
								focusRing="inset"
								type="button"
								onClick={() => (dirtyStateCtx ? dirtyStateCtx.guardNavigation(onBrandClick, '/') : onBrandClick())}
								className="flex items-center select-none">
								<XernerxBanner label={bannerLabel} className="h-7 w-auto text-(--accent) transition-colors hover:text-(--hover-accent)" />
							</Button>
						) : (
							<div className="flex items-center select-none">
								<XernerxBanner label={bannerLabel} className="h-7 w-auto text-(--accent)" />
							</div>
						)}
					</>
				}
				center={headerCenter}
				right={
					<>
						{headerRight}
						{showWindowControls && !(windowControlsCollapsible === 'ribbon' && headerRight) && (
							<HeaderWindowControls effectiveControls={effectiveControls} collapsible={windowControlsCollapsible} bridge={windowControlsBridge} />
						)}
					</>
				}
				overlay={
					showWindowControls && windowControlsCollapsible === 'ribbon' && headerRight ? (
						<div className={`pointer-events-none absolute top-0.5 z-40 ${isRightAligned ? 'left-4' : 'right-4'}`}>
							<HeaderWindowControls effectiveControls={effectiveControls} collapsible="ribbon" overlay bridge={windowControlsBridge} />
						</div>
					) : undefined
				}
			/>
		);

	const resolvedSidebar =
		sidebarMode === 'hidden' ? null : sidebar !== undefined ? (
			sidebar
		) : hasBuiltInSidebar && sidebarCtx?.state !== 'hidden' ? (
			<SidebarShell
				ref={sidebarRef}
				collapsed={desktopCollapsed}
				mobileCollapsed={effectiveMobileCollapsed}
				mobileOpen={isMobileOpen}
				desktopClosed={desktopClosed}
				hasHeader={hasHeader}
				isMobileViewport={isMobileViewport}
				onToggleCollapse={isTabletViewport && sidebarMode === 'collapse' ? () => setMobileCollapsed((v) => !v) : undefined}
				onMobileClose={closeMobile}
				onDesktopClose={!hasHeader && sidebarMode === 'close' ? () => setDesktopClosed(true) : undefined}
				rightAligned={isRightAligned}
				shape={shape}
				gradient={gradient}
				topSlot={typeof sidebarTop === 'function' ? sidebarTop({ isCollapsed }) : sidebarTop}
				footer={typeof sidebarFooter === 'function' ? sidebarFooter({ isCollapsed }) : sidebarFooter}
			>
				{(() => {
					const enabledNavIds = flattenNavItems(navItems!).filter((entry) => !entry.item.disabled).map((entry) => entry.item.id);
					const activeEnabledIdx = activeNavId ? enabledNavIds.indexOf(activeNavId) : -1;
					const prevNavId = activeEnabledIdx >= 0 && enabledNavIds.length > 1 ? enabledNavIds[(activeEnabledIdx - 1 + enabledNavIds.length) % enabledNavIds.length] : null;
					const nextNavId = activeEnabledIdx >= 0 && enabledNavIds.length > 1 ? enabledNavIds[(activeEnabledIdx + 1) % enabledNavIds.length] : null;
					const showAltSidebarHints = Boolean(shortcutsCtx?.activeModifier === 'alt' && preferences.showShortcutHints);

					const renderNavItem = (item: AppShellNavItem, depth = 0): React.ReactNode => {
						const Icon = item.icon;
						const active = activeNavId === item.id;
						const hasChildren = Boolean(item.children && item.children.length > 0);
						const defaultExpanded = item.defaultExpanded ?? true;
						const isExpanded = hasChildren ? (expandedNavItems[item.id] ?? defaultExpanded) : false;
						const childActive = hasChildren && hasActiveNavDescendant(item, activeNavId);
						const shortcutHint = item.shortcut;
						const stepArrowHint = showAltSidebarHints && !item.disabled ? (item.id === prevNavId ? '↑' : item.id === nextNavId ? '↓' : null) : null;
						const showInlineChevron = hasChildren && !isCollapsed;

						const badgeNode =
							item.badge !== undefined && item.badge !== null ? (
								typeof item.badge === 'string' || typeof item.badge === 'number' ? (
									<Badge size="sm" variant="muted" shape={shape}>
										{item.badge}
									</Badge>
								) : (
									<span className="shrink-0">{item.badge}</span>
								)
							) : null;

						const content = (
							<>
								{active && !isCollapsed && (
									<div
										aria-hidden="true"
										className={`absolute h-5 w-1 ${gradient ? '' : 'bg-(--accent-readable,var(--accent))'} ${
											shape === 'square'
												? isRightAligned
													? 'right-0'
													: 'left-0'
												: isRightAligned
													? 'right-0 rounded-l-full'
													: 'left-0 rounded-r-full'
										}`}
										style={gradient ? { backgroundImage: 'var(--accent-gradient)' } : undefined}
									/>
								)}
								{Icon && <Icon size={depth > 0 ? 14 : 16} strokeWidth={2} className={`shrink-0 transition-transform group-hover:scale-110 ${active || (isCollapsed && childActive) ? 'text-(--accent)' : ''}`} />}
								{!isCollapsed && (
									<span title={item.label} className={`min-w-0 flex-1 truncate ${depth > 0 ? 'text-[0.8125rem]' : 'text-[0.875rem]'}`}>
										{item.label}
									</span>
								)}
								{!isCollapsed && !stepArrowHint && badgeNode}
								{!isCollapsed && stepArrowHint && (
									<Kbd
										size="sm"
										shape={shape}
										data-xrx-shortcut-keycap=""
										className="pointer-events-none h-[1.125rem]! min-w-[1.125rem]! shrink-0 border-(--accent)/45! bg-(--background)! px-1! text-[0.625rem]! leading-none text-(--accent)! shadow-2xs">
										{stepArrowHint}
									</Kbd>
								)}
								{!isCollapsed && !stepArrowHint && !badgeNode && shortcutHint && (
									<>
										<ShortcutKeycap shortcut={shortcutHint} placement="inline" />
										{!showAltSidebarHints && (
											<span className="pointer-events-none hidden shrink-0 md:group-hover:inline-flex">
												<Kbd size="sm" shape={shape}>
													{shortcutHint}
												</Kbd>
											</span>
										)}
									</>
								)}
							</>
						);

						const rowToneClasses = item.disabled
							? 'pointer-events-none cursor-not-allowed opacity-40 text-(--text-muted)'
							: active
								? 'bg-(--active-accent)/50 font-semibold text-(--text) shadow-xs'
								: isCollapsed && childActive
									? 'bg-(--active-accent)/28 font-semibold text-(--text)'
									: 'font-medium text-(--text-muted) hover:bg-(--foreground)/35 hover:text-(--text)';

						const itemClasses = showInlineChevron
							? `relative flex min-w-0 flex-1 items-center text-left transition-all duration-200 ${NAV_ITEM_SHAPES[shape]} ${item.disabled ? 'pointer-events-none cursor-not-allowed' : 'cursor-pointer'} ${depth > 0 ? 'justify-start gap-2 px-2.5 py-1.5' : 'justify-start gap-2.5 px-3 py-2.5'}`
							: `group relative flex w-full min-w-0 items-center text-left transition-all duration-200 ${NAV_ITEM_SHAPES[shape]} ${rowToneClasses} ${
									isCollapsed ? 'justify-center px-0 py-2.5' : depth > 0 ? 'justify-start gap-2 px-2.5 py-1.5' : 'justify-start gap-2.5 px-3 py-2.5'
								} ${item.disabled ? '' : 'cursor-pointer'}`;

						const handleActivateNav = (e?: React.MouseEvent) => {
							if (item.disabled) {
								e?.preventDefault();
								return;
							}
							if (active) {
								closeMobile();
								return;
							}
							const runNav = () => {
								item.onClick?.();
								onSelectNav?.(item.id);
								closeMobile();
							};
							if (dirtyStateCtx) {
								const allowed = dirtyStateCtx.guardNavigation(runNav, item.href ?? item.id);
								if (!allowed) {
									e?.preventDefault();
								}
							} else {
								runNav();
							}
						};

						const navElement = item.href ? (
							<Button
								variant="unstyled"
								focusRing="inset"
								data-xrx-nav-id={item.id}
								href={item.disabled ? undefined : item.href}
								disabled={item.disabled}
								aria-current={active ? 'page' : undefined}
								tabIndex={item.disabled ? -1 : undefined}
								onClick={(e) => handleActivateNav(e as unknown as React.MouseEvent<HTMLAnchorElement>)}
								className={itemClasses}
							>
								{content}
							</Button>
						) : (
							<Button
								variant="unstyled"
								focusRing="inset"
								data-xrx-nav-id={item.id}
								type="button"
								disabled={item.disabled}
								aria-current={active ? 'page' : undefined}
								onClick={() => handleActivateNav()}
								className={itemClasses}
							>
								{content}
							</Button>
						);

						const wrappedNav = showInlineChevron ? (
							<div className={`group relative flex w-full min-w-0 items-center transition-all duration-200 ${NAV_ITEM_SHAPES[shape]} ${rowToneClasses}`}>
								{navElement}
								<Button
									variant="unstyled"
									focusRing="inset"
									type="button"
									aria-expanded={isExpanded}
									aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${item.label}`}
									onClick={() => toggleNavExpanded(item.id, defaultExpanded)}
									className={`mr-1 flex h-7 w-7 shrink-0 items-center justify-center text-(--text-muted) transition-colors hover:bg-(--foreground)/40 hover:text-(--text) ${TOGGLE_BTN_SHAPES[shape]}`}
								>
									<ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${isExpanded ? '' : '-rotate-90'}`} aria-hidden="true" />
								</Button>
							</div>
						) : isCollapsed ? (
							<Tooltip content={item.label} shortcut={shortcutHint} position={isRightAligned ? 'left' : 'right'} shape={shape} className="w-full">
								{navElement}
							</Tooltip>
						) : (
							navElement
						);

						return (
							<Fragment key={item.id}>
								{wrappedNav}
								{hasChildren && !isCollapsed && isExpanded && (
									<div
										role="group"
										aria-label={item.label}
										data-xrx-nav-children={item.id}
										className={`mt-0.5 flex flex-col gap-0.5 border-(--border)/12 ${isRightAligned ? 'mr-4 border-r pr-2' : 'ml-4 border-l pl-2'}`}
									>
										{item.children!.map((child) => renderNavItem(child, depth + 1))}
									</div>
								)}
							</Fragment>
						);
					};

					return navItems!.map((item, idx) => {
						const prevItem = idx > 0 ? navItems![idx - 1] : null;
						const showCategory = Boolean(item.category) && item.category !== prevItem?.category;
						const isCategoryFolded = Boolean(collapsibleCategories && !isCollapsed && item.category && collapsedCategories[item.category]);

						return (
							<Fragment key={item.id}>
								{showCategory && (
									<div className={`mb-1 mt-3 min-w-0 transition-all duration-300 ${isCollapsed ? 'flex justify-center' : 'px-3'}`}>
										{isCollapsed ? (
											<Divider variant="muted" size="sm" className="w-7" />
										) : collapsibleCategories && item.category ? (
											<Button
												variant="unstyled"
												focusRing="inset"
												type="button"
												title={item.category}
												aria-expanded={!isCategoryFolded}
												onClick={() => toggleCategory(item.category!)}
												className="flex w-full items-center justify-between gap-2 text-left text-[0.625rem] font-bold uppercase tracking-[0.1em] text-(--text-muted) transition-colors hover:text-(--text)"
											>
												<span className="truncate">{item.category}</span>
												<ChevronDown className={`h-3 w-3 shrink-0 transition-transform duration-200 ${isCategoryFolded ? '-rotate-90' : ''}`} />
											</Button>
										) : (
											<span title={item.category} className="block truncate text-[0.625rem] font-bold uppercase tracking-[0.1em] text-(--text-muted)">
												{item.category}
											</span>
										)}
									</div>
								)}

								{!isCategoryFolded && renderNavItem(item, 0)}
							</Fragment>
						);
					});
				})()}
			</SidebarShell>
		) : null;

	const insetRadiusClass = hasHeader ? getInsetRadiusClass(shape, hasAnySidebar && !desktopClosed, isRightAligned) : 'rounded-none';
	const shouldShowFooter = (alwaysShowFooter || !hasAnySidebar || desktopClosed) && footer !== false && footer !== null && footer !== undefined;
	const resolvedFooter = shouldShowFooter ? (footer === true ? <FooterShell /> : footer) : null;
	const showSidebarEdgeTab = sidebarEdgeHandle && hasAnySidebar && ((!isMobileOpen && isMobileViewport) || (!isMobileViewport && desktopClosed));

	return (
		<div
			data-xrx-app-shell=""
			data-xrx-header={hasHeader ? 'true' : 'false'}
			className={`flex h-screen w-full flex-col overflow-hidden bg-(--background) text-(--text) ${className}`.trim()}>
			{resolvedHeader}
			{showSidebarEdgeTab && (
				<div
					data-xrx-sidebar-edge-handle={isRightAligned ? 'right' : 'left'}
					className={`fixed top-1/2 z-[88] -translate-y-1/2 ${isRightAligned ? 'right-0' : 'left-0'} ${sidebarEdgeHandleClassName}`.trim()}>
					<Tooltip content="Open sidebar" position={isRightAligned ? 'left' : 'right'} shape={shape}>
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							aria-label="Open sidebar"
							onClick={handleOpenFromEdge}
							className={`flex items-center justify-center border border-(--border)/18 bg-(--foreground)/90 py-3 text-(--text-muted) shadow-lg backdrop-blur-xl transition-all hover:border-(--accent)/45 hover:bg-(--foreground) hover:text-(--text) ${
								isRightAligned ? 'rounded-l-[0.875rem] border-r-0 pl-1.5 pr-1 [corner-shape:squircle]' : 'rounded-r-[0.875rem] border-l-0 pl-1 pr-1.5 [corner-shape:squircle]'
							}`}>
							<PanelLeftOpen className={`h-4 w-4 ${isRightAligned ? 'scale-x-[-1]' : ''}`} strokeWidth={2.2} aria-hidden="true" />
						</Button>
					</Tooltip>
				</div>
			)}
			<div
				data-xrx-shell-body=""
				className={`flex min-h-0 flex-1 overflow-hidden bg-(--background) ${!hasHeader ? 'pt-[env(safe-area-inset-top,0rem)]' : ''} ${isRightAligned ? 'flex-row-reverse' : ''}`.trim()}>
				{resolvedSidebar}
				<div data-xrx-inset-frame="" className={`relative isolate h-full min-h-0 min-w-0 flex-1 overflow-clip bg-(--foreground) shadow-inner ${insetRadiusClass}`}>
					{insetGlow && <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={XERNERX_INSET_VIEWPORT_STYLE} />}
					<ScrollArea
						orientation="vertical"
						visibility="scroll"
						size="md"
						shape={shape}
						gradient
						focusable={false}
						frameless
						viewportId="main-scroll-container"
						className="relative z-10 h-full w-full"
						viewportClassName={`relative ${insetGlow ? '' : 'bg-(--foreground)/55'}`}
						viewportStyle={{ WebkitOverflowScrolling: 'touch' }}
						contentClassName={resolvedFooter ? 'min-h-full flex flex-col justify-between' : undefined}
					>
						<div id="page-progress-slot" className="pointer-events-none sticky left-0 right-0 top-0 z-50 h-0 w-full overflow-visible" />
						{showReadingProgress && <ReadingProgressBar gradient={gradient} animate={animate} glow={glow} />}
						<div className={`relative z-10 flex min-w-0 flex-col ${resolvedFooter ? 'min-h-full flex-1 justify-between' : ''}`}>
							<main className="relative z-10 min-w-0 flex-1">{padded ? <PageContainer>{children}</PageContainer> : children}</main>
							{resolvedFooter}
						</div>
					</ScrollArea>
				</div>
			</div>
		</div>
	);
}
