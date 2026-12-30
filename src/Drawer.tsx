/** @format */

'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { useSafeTheme } from '@xernerx/react-providers';
import { Button, Divider, Heading, ScrollArea, Tooltip } from '@xernerx/react-ui';

export type DrawerSide = 'left' | 'right' | 'top' | 'bottom';
export type DrawerMode = 'overlay' | 'docked';
export type DrawerSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';
export type DrawerShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

const VALID_SIDES: ReadonlySet<string> = new Set(['left', 'right', 'top', 'bottom']);
const VALID_SIZES: ReadonlySet<string> = new Set(['sm', 'md', 'lg', 'xl', 'full']);
const VALID_SHAPES: ReadonlySet<string> = new Set(['square', 'sharp', 'soft', 'rounded', 'deep', 'squircle', 'pill', 'bevel', 'chamfer']);

const DRAWER_WIDTHS: Record<DrawerSize, string> = {
	sm: 'w-[min(92vw,20rem)]',
	md: 'w-[min(92vw,26rem)]',
	lg: 'w-[min(94vw,34rem)]',
	xl: 'w-[min(96vw,44rem)]',
	full: 'w-screen',
};

const DRAWER_HEIGHTS: Record<DrawerSize, string> = {
	sm: 'max-h-[min(45dvh,22rem)]',
	md: 'max-h-[min(65dvh,32rem)]',
	lg: 'max-h-[min(80dvh,42rem)]',
	xl: 'max-h-[min(90dvh,54rem)]',
	full: 'h-[100dvh]',
};

const DRAWER_INNER_RADII_REM: Record<DrawerShape, number> = {
	square: 0,
	sharp: 0.0625,
	soft: 0.25,
	bevel: 0.5,
	chamfer: 0.5,
	rounded: 0.75,
	deep: 1,
	squircle: 0.875,
	pill: 1.25,
};

const DRAWER_EDGE_CORNERS: Record<DrawerSide, Record<DrawerShape, string>> = {
	right: {
		square: 'rounded-none',
		sharp: 'rounded-l-[0.125rem]',
		soft: 'rounded-l-[0.5rem]',
		bevel: 'rounded-l-[0.875rem]',
		chamfer: 'rounded-tl-[0.875rem] rounded-bl-none',
		rounded: 'rounded-l-[1.25rem]',
		deep: 'rounded-l-[1.5rem]',
		squircle: 'rounded-l-[1.25rem]',
		pill: 'rounded-l-[1.75rem]',
	},
	left: {
		square: 'rounded-none',
		sharp: 'rounded-r-[0.125rem]',
		soft: 'rounded-r-[0.5rem]',
		bevel: 'rounded-r-[0.875rem]',
		chamfer: 'rounded-tr-[0.875rem] rounded-br-none',
		rounded: 'rounded-r-[1.25rem]',
		deep: 'rounded-r-[1.5rem]',
		squircle: 'rounded-r-[1.25rem]',
		pill: 'rounded-r-[1.75rem]',
	},
	bottom: {
		square: 'rounded-none',
		sharp: 'rounded-t-[0.125rem]',
		soft: 'rounded-t-[0.5rem]',
		bevel: 'rounded-t-[0.875rem]',
		chamfer: 'rounded-tl-[0.875rem] rounded-tr-none',
		rounded: 'rounded-t-[1.25rem]',
		deep: 'rounded-t-[1.5rem]',
		squircle: 'rounded-t-[1.25rem]',
		pill: 'rounded-t-[1.75rem]',
	},
	top: {
		square: 'rounded-none',
		sharp: 'rounded-b-[0.125rem]',
		soft: 'rounded-b-[0.5rem]',
		bevel: 'rounded-b-[0.875rem]',
		chamfer: 'rounded-bl-[0.875rem] rounded-br-none',
		rounded: 'rounded-b-[1.25rem]',
		deep: 'rounded-b-[1.5rem]',
		squircle: 'rounded-b-[1.25rem]',
		pill: 'rounded-b-[1.75rem]',
	},
};

const HANDLE_CORNERS: Record<DrawerSide, Record<DrawerShape, string>> = {
	right: {
		square: 'rounded-none',
		sharp: 'rounded-l-[0.125rem]',
		soft: 'rounded-l-[0.375rem]',
		bevel: 'rounded-l-[0.75rem] [corner-shape:bevel]',
		chamfer: 'rounded-tl-[0.75rem] rounded-bl-none [corner-shape:bevel]',
		rounded: 'rounded-l-xl',
		deep: 'rounded-l-2xl',
		squircle: 'rounded-l-[0.875rem] [corner-shape:squircle]',
		pill: 'rounded-l-full',
	},
	left: {
		square: 'rounded-none',
		sharp: 'rounded-r-[0.125rem]',
		soft: 'rounded-r-[0.375rem]',
		bevel: 'rounded-r-[0.75rem] [corner-shape:bevel]',
		chamfer: 'rounded-tr-[0.75rem] rounded-br-none [corner-shape:bevel]',
		rounded: 'rounded-r-xl',
		deep: 'rounded-r-2xl',
		squircle: 'rounded-r-[0.875rem] [corner-shape:squircle]',
		pill: 'rounded-r-full',
	},
	bottom: {
		square: 'rounded-none',
		sharp: 'rounded-t-[0.125rem]',
		soft: 'rounded-t-[0.375rem]',
		bevel: 'rounded-t-[0.75rem] [corner-shape:bevel]',
		chamfer: 'rounded-tl-[0.75rem] rounded-tr-none [corner-shape:bevel]',
		rounded: 'rounded-t-xl',
		deep: 'rounded-t-2xl',
		squircle: 'rounded-t-[0.875rem] [corner-shape:squircle]',
		pill: 'rounded-t-full',
	},
	top: {
		square: 'rounded-none',
		sharp: 'rounded-b-[0.125rem]',
		soft: 'rounded-b-[0.375rem]',
		bevel: 'rounded-b-[0.75rem] [corner-shape:bevel]',
		chamfer: 'rounded-bl-[0.75rem] rounded-br-none [corner-shape:bevel]',
		rounded: 'rounded-b-xl',
		deep: 'rounded-b-2xl',
		squircle: 'rounded-b-[0.875rem] [corner-shape:squircle]',
		pill: 'rounded-b-full',
	},
};

const CLOSE_BTN_SHAPES: Record<DrawerShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.375rem]',
	bevel: 'rounded-[0.625rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]',
	rounded: 'rounded-lg',
	deep: 'rounded-xl',
	squircle: 'rounded-[0.625rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

export interface DrawerProps {
	/** Controls drawer visibility */
	open: boolean;
	/** Called when the drawer requests to open or close (Esc, backdrop, close button, or edge handle) */
	onOpenChange?: (open: boolean) => void;
	/** Convenience close callback */
	onClose?: () => void;
	/** Viewport edge the drawer slides in from */
	side?: DrawerSide;
	/** `'overlay'` floats above content with backdrop (default); `'docked'` sits inline like AppShell Sidebar so sibling content scales smoothly beside it on tablet/desktop (`>= sm`). */
	mode?: DrawerMode;
	/** Allow horizontal (`left` / `right`) drawers to collapse into a compact `4.625rem` rail just like AppShell Sidebar (disabled automatically on phones `< 640px`). */
	collapsible?: boolean;
	/** Controlled collapsed state when `collapsible` is enabled */
	collapsed?: boolean;
	/** Initial collapsed state when uncontrolled */
	defaultCollapsed?: boolean;
	/** Called when collapsed state toggles */
	onCollapsedChange?: (collapsed: boolean) => void;
	/** Optional compact content rendered when collapsed into the `4.625rem` rail */
	collapsedContent?: React.ReactNode;
	/** Width (for `left` / `right`) or max height (for `top` / `bottom`) */
	size?: DrawerSize;
	/** Corner geometry; inherits ThemeProvider shape when omitted */
	shape?: DrawerShape;
	/** Header title rendered via `<Heading as="h2">` (never `<h1>`, Rule 16) */
	title?: React.ReactNode;
	/** Optional supporting copy below the title */
	description?: React.ReactNode;
	/** Optional leading icon in the drawer header */
	icon?: React.ReactNode;
	/** Optional badge beside the title */
	badge?: React.ReactNode;
	/** Optional custom header actions rendered beside the close button */
	headerActions?: React.ReactNode;
	/** Optional sticky footer slot rendered below the scrollable body */
	footer?: React.ReactNode;
	/** Accessible dialog name fallback when `title` is omitted */
	ariaLabel?: string;
	/** Close when clicking the backdrop (default `true`) */
	closeOnBackdrop?: boolean;
	/** Close when pressing Escape (default `true`) */
	closeOnEsc?: boolean;
	/** Show the default top-right close button (default `true`) */
	showCloseButton?: boolean;
	/** Optional floating tab pinned along `side` while the drawer is closed. Pass `true` for the default chevron tab or a custom icon/content node. */
	edgeHandle?: boolean | React.ReactNode;
	/** Accessible label and tooltip text for the floating edge handle */
	edgeHandleLabel?: string;
	/** Optional extra classes for the edge handle (e.g. `md:hidden`) */
	edgeHandleClassName?: string;
	/** Z-index utility class for the drawer backdrop/panel (stays below Selector `z-[100050]`, Tooltip `z-[100060]`, and ContextMenu `z-[100100]`) */
	zIndexClass?: string;
	className?: string;
	bodyClassName?: string;
	children: React.ReactNode;
}

/**
 * Edge-anchored slide-over Drawer / Sheet with optional floating `edgeHandle`,
 * safe-area & Dock-offset awareness, keyboard Escape close, and focus restoration.
 */
export function Drawer({
	open,
	onOpenChange,
	onClose,
	side: explicitSide = 'right',
	mode = 'overlay',
	collapsible = false,
	collapsed: controlledCollapsed,
	defaultCollapsed = false,
	onCollapsedChange,
	collapsedContent,
	size: explicitSize = 'md',
	shape: explicitShape,
	title,
	description,
	icon,
	badge,
	headerActions,
	footer,
	ariaLabel,
	closeOnBackdrop = true,
	closeOnEsc = true,
	showCloseButton = true,
	edgeHandle = false,
	edgeHandleLabel = 'Open panel',
	edgeHandleClassName = '',
	zIndexClass = 'z-[100020]',
	className = '',
	bodyClassName = '',
	children,
}: DrawerProps) {
	const { shape: themeShape } = useSafeTheme();
	const prefersReducedMotion = useReducedMotion();
	const titleId = useId();
	const descId = useId();
	const panelRef = useRef<HTMLDivElement>(null);
	const openerRef = useRef<HTMLElement | null>(null);
	const [mounted, setMounted] = useState(false);
	const [internalCollapsed, setInternalCollapsed] = useState(defaultCollapsed);
	const [isPhoneViewport, setIsPhoneViewport] = useState(false);

	const side: DrawerSide = VALID_SIDES.has(explicitSide) ? explicitSide : 'right';
	const size: DrawerSize = VALID_SIZES.has(explicitSize) ? explicitSize : 'md';
	const resolvedShape = explicitShape ?? themeShape;
	const shape: DrawerShape = resolvedShape && VALID_SHAPES.has(resolvedShape) ? resolvedShape : 'squircle';
	const isHorizontal = side === 'left' || side === 'right';
	const isDockedMode = mode === 'docked' && isHorizontal && !isPhoneViewport;
	const isCollapsedControlled = controlledCollapsed !== undefined;
	const rawCollapsed = isCollapsedControlled ? controlledCollapsed : internalCollapsed;
	const isCollapsed = Boolean(collapsible && isHorizontal && !isPhoneViewport && rawCollapsed);

	useEffect(() => {
		setMounted(true);
		if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
		const mq = window.matchMedia('(max-width: 639px)');
		const sync = () => setIsPhoneViewport(mq.matches);
		sync();
		mq.addEventListener?.('change', sync);
		return () => mq.removeEventListener?.('change', sync);
	}, []);

	const handleToggleCollapse = useCallback(() => {
		const next = !rawCollapsed;
		if (!isCollapsedControlled) setInternalCollapsed(next);
		onCollapsedChange?.(next);
	}, [isCollapsedControlled, onCollapsedChange, rawCollapsed]);

	const handleClose = useCallback(() => {
		onOpenChange?.(false);
		onClose?.();
	}, [onClose, onOpenChange]);

	const handleOpen = useCallback(() => {
		onOpenChange?.(true);
	}, [onOpenChange]);

	useEffect(() => {
		if (!open || isDockedMode) return;
		openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		const rafId = window.requestAnimationFrame(() => {
			panelRef.current?.focus({ preventScroll: true });
		});
		return () => {
			window.cancelAnimationFrame(rafId);
			openerRef.current?.focus({ preventScroll: true });
			openerRef.current = null;
		};
	}, [isDockedMode, open]);

	useEffect(() => {
		if (!open || !closeOnEsc || isDockedMode) return;
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key !== 'Escape' || e.defaultPrevented) return;
			// Do not steal Escape if an inner Selector, ColorInput, or nested dialog sits above us.
			if (document.querySelector('[role="listbox"], dialog[open]')) return;
			e.preventDefault();
			handleClose();
		};
		document.addEventListener('keydown', onKeyDown);
		return () => document.removeEventListener('keydown', onKeyDown);
	}, [closeOnEsc, handleClose, isDockedMode, open]);

	const initialOffset = prefersReducedMotion
		? { opacity: 0 }
		: side === 'right'
			? { x: '100%' }
			: side === 'left'
				? { x: '-100%' }
				: side === 'bottom'
					? { y: '100%' }
					: { y: '-100%' };

	const slideTransition = prefersReducedMotion ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const };

	const panelPositionClass =
		side === 'right'
			? `inset-y-0 right-0 border-l ${isCollapsed ? 'w-[4.625rem]' : DRAWER_WIDTHS[size]}`
			: side === 'left'
				? `inset-y-0 left-0 border-r ${isCollapsed ? 'w-[4.625rem]' : DRAWER_WIDTHS[size]}`
				: side === 'bottom'
					? `inset-x-0 bottom-0 border-t ${DRAWER_HEIGHTS[size]}`
					: `inset-x-0 top-0 border-b ${DRAWER_HEIGHTS[size]}`;

	const safePaddingStyle: React.CSSProperties = {
		'--xrx-inner-radius': `${DRAWER_INNER_RADII_REM[shape]}rem`,
		paddingTop: side === 'bottom' ? undefined : 'env(safe-area-inset-top, 0rem)',
		paddingBottom: side === 'top' ? undefined : 'calc(var(--xrx-dock-bottom-offset, 0px) + env(safe-area-inset-bottom, 0rem))',
		paddingLeft: side === 'right' ? undefined : 'env(safe-area-inset-left, 0rem)',
		paddingRight: side === 'left' ? undefined : 'env(safe-area-inset-right, 0rem)',
	} as React.CSSProperties;

	const defaultHandleIcon =
		side === 'right' ? (
			<ChevronLeft className="h-4 w-4" aria-hidden="true" />
		) : side === 'left' ? (
			<ChevronRight className="h-4 w-4" aria-hidden="true" />
		) : side === 'bottom' ? (
			<ChevronUp className="h-4 w-4" aria-hidden="true" />
		) : (
			<ChevronDown className="h-4 w-4" aria-hidden="true" />
		);

	const handlePositionClass =
		side === 'right'
			? 'right-0 top-1/2 -translate-y-1/2 border-y border-l py-3 pl-1.5 pr-1'
			: side === 'left'
				? 'left-0 top-1/2 -translate-y-1/2 border-y border-r py-3 pl-1 pr-1.5'
				: side === 'bottom'
					? 'bottom-[calc(var(--xrx-dock-bottom-offset,0px)+env(safe-area-inset-bottom,0rem))] left-1/2 -translate-x-1/2 border-x border-t px-4 pb-1 pt-1.5'
					: 'top-[env(safe-area-inset-top,0rem)] left-1/2 -translate-x-1/2 border-x border-b px-4 pb-1.5 pt-1';

	const tooltipSide = side === 'right' ? 'left' : side === 'left' ? 'right' : side === 'bottom' ? 'top' : 'bottom';

	const collapseToggleIcon = isCollapsed ? (
		<PanelLeftOpen className={`h-4 w-4 ${side === 'right' ? 'scale-x-[-1]' : ''}`} strokeWidth={2.2} aria-hidden="true" />
	) : (
		<PanelLeftClose className={`h-4 w-4 ${side === 'right' ? 'scale-x-[-1]' : ''}`} strokeWidth={2.2} aria-hidden="true" />
	);

	const hasHeader = title !== undefined || description !== undefined || icon !== undefined || badge !== undefined || headerActions !== undefined || showCloseButton || (collapsible && isHorizontal && !isPhoneViewport);

	const edgeHandleNode = edgeHandle && !open && (
		<div data-xrx-drawer-edge-handle={side} className={`fixed z-[88] ${handlePositionClass.split(' ').slice(0, 3).join(' ')} ${edgeHandleClassName}`.trim()}>
			<Tooltip content={edgeHandleLabel} position={tooltipSide} shape={shape}>
				<Button
					variant="unstyled"
					focusRing="inset"
					type="button"
					aria-label={edgeHandleLabel}
					aria-expanded="false"
					onClick={handleOpen}
					className={`flex items-center justify-center border border-(--border)/18 bg-(--foreground) text-(--text-muted) shadow-md transition-colors hover:border-(--accent)/45 hover:text-(--text) ${HANDLE_CORNERS[side][shape]} ${
						isHorizontal ? 'px-1.5 py-3' : 'px-4 py-1.5'
					} ${
						side === 'right' ? 'border-r-0' : side === 'left' ? 'border-l-0' : side === 'bottom' ? 'border-b-0' : 'border-t-0'
					}`}>
					{edgeHandle === true ? defaultHandleIcon : edgeHandle}
				</Button>
			</Tooltip>
		</div>
	);

	const renderHeader = () =>
		hasHeader ? (
			<>
				<div
					className={`flex shrink-0 gap-2 ${
						isCollapsed
							? 'flex-col items-center px-2 py-3'
							: description !== undefined
								? 'items-start justify-between px-4 py-3'
								: 'h-[3.125rem] items-center justify-between px-4'
					}`}>
					{!isCollapsed && (
						<div className={`flex min-w-0 flex-1 gap-2 ${description !== undefined ? 'items-start' : 'items-center'}`}>
							{icon && <span className={`flex shrink-0 items-center text-(--accent) ${description !== undefined ? 'mt-0.5' : ''}`}>{icon}</span>}
							<div className="flex min-w-0 flex-1 flex-col gap-0.5">
								<div className="flex flex-wrap items-center gap-2">
									{title !== undefined && (
										<Heading
											as="h2"
											size="sm"
											display={false}
											id={titleId}
											className="truncate text-[0.6875rem]! font-extrabold! uppercase leading-none! tracking-wider! text-(--text-muted)!">
											{title}
										</Heading>
									)}
									{badge && <span className="flex shrink-0 items-center">{badge}</span>}
								</div>
								{description !== undefined && (
									<p id={descId} className="text-xs leading-relaxed text-(--text-muted)">
										{description}
									</p>
								)}
							</div>
						</div>
					)}
					{isCollapsed && icon && (
						<Tooltip content={typeof title === 'string' ? title : edgeHandleLabel} position={tooltipSide} shape={shape}>
							<span className="flex h-8 w-8 items-center justify-center text-(--accent)">{icon}</span>
						</Tooltip>
					)}
					<div className={`flex shrink-0 items-center gap-1.5 ${isCollapsed ? 'flex-col' : ''}`}>
						{!isCollapsed && headerActions}
						{collapsible && isHorizontal && !isPhoneViewport && (
							<Tooltip content={isCollapsed ? 'Expand panel' : 'Collapse panel'} position={tooltipSide} shape={shape}>
								<Button
									variant="unstyled"
									focusRing="inset"
									type="button"
									aria-label={isCollapsed ? 'Expand panel' : 'Collapse panel'}
									onClick={handleToggleCollapse}
									className={`flex h-8 w-8 items-center justify-center border border-(--border)/15 bg-(--foreground)/50 text-(--text-muted) transition-colors hover:bg-(--accent)/15 hover:text-(--text) ${CLOSE_BTN_SHAPES[shape]}`}>
									{collapseToggleIcon}
								</Button>
							</Tooltip>
						)}
						{showCloseButton && (
							<Button
								variant="unstyled"
								focusRing="inset"
								type="button"
								aria-label="Close panel"
								onClick={handleClose}
								className={`flex h-8 w-8 items-center justify-center border border-(--border)/15 bg-(--foreground)/50 text-(--text-muted) transition-colors hover:bg-(--accent)/15 hover:text-(--text) ${CLOSE_BTN_SHAPES[shape]}`}>
								<X className="h-4 w-4" aria-hidden="true" />
							</Button>
						)}
					</div>
				</div>
				<Divider variant="muted" size="sm" />
			</>
		) : null;

	if (isDockedMode) {
		return (
			<>
				{edgeHandleNode}
				{open && (
					<aside
						data-xrx-drawer={side}
						data-xrx-drawer-mode="docked"
						data-xrx-drawer-collapsed={isCollapsed ? 'true' : undefined}
						aria-label={typeof title === 'string' ? title : ariaLabel}
						style={{ '--xrx-inner-radius': `${DRAWER_INNER_RADII_REM[shape]}rem` } as React.CSSProperties}
						className={`flex h-full shrink-0 flex-col overflow-hidden bg-(--background) text-(--text) transition-[width] duration-300 ease-in-out ${
							side === 'right' ? 'border-l border-(--border)/12' : 'border-r border-(--border)/12'
						} ${isCollapsed ? 'w-[4.625rem]' : DRAWER_WIDTHS[size]} ${className}`.trim()}>
						{renderHeader()}
						<ScrollArea orientation="vertical" visibility={isCollapsed ? 'hidden' : 'hover'} size="sm" shape={shape} frameless focusable={false} className="min-h-0 flex-1">
							{isCollapsed ? (
								<div className="flex flex-col items-center gap-2 px-2 py-3">{collapsedContent}</div>
							) : (
								<div className={`flex flex-col gap-4 p-4 ${bodyClassName}`.trim()}>{children}</div>
							)}
						</ScrollArea>
						{footer && !isCollapsed && (
							<>
								<Divider variant="muted" size="sm" />
								<div className="shrink-0 px-4 py-3">{footer}</div>
							</>
						)}
					</aside>
				)}
			</>
		);
	}

	const portalContent = (
		<>
			{edgeHandleNode}

			<AnimatePresence>
				{open && (
					<>
						<motion.div
							key="xrx-drawer-backdrop"
							data-xrx-drawer-backdrop=""
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
							onClick={closeOnBackdrop ? handleClose : undefined}
							className={`fixed inset-0 ${zIndexClass} overscroll-contain bg-black/50`}
						/>
						<motion.div
							key="xrx-drawer-panel"
							ref={panelRef}
							role="dialog"
							aria-modal="true"
							aria-labelledby={title !== undefined ? titleId : undefined}
							aria-describedby={description !== undefined ? descId : undefined}
							aria-label={title === undefined ? ariaLabel : undefined}
							tabIndex={-1}
							data-xrx-drawer={side}
							data-xrx-drawer-mode="overlay"
							data-xrx-drawer-collapsed={isCollapsed ? 'true' : undefined}
							initial={initialOffset}
							animate={{ x: 0, y: 0, opacity: 1 }}
							exit={initialOffset}
							transition={slideTransition}
							style={safePaddingStyle}
							className={`fixed ${zIndexClass} flex flex-col overflow-hidden overscroll-contain border-(--border)/15 bg-(--background) text-(--text) shadow-[0_0_1.5rem_rgba(0,0,0,0.38)] outline-none will-change-transform ${panelPositionClass} ${
								isCollapsed ? '' : DRAWER_EDGE_CORNERS[side][shape]
							} ${className}`.trim()}>
							{!isHorizontal && side === 'bottom' && (
								<div aria-hidden="true" className="flex shrink-0 justify-center pt-2">
									<span className="h-1 w-10 rounded-full bg-(--border)/25" />
								</div>
							)}

							{renderHeader()}

							<ScrollArea orientation="vertical" visibility={isCollapsed ? 'hidden' : 'hover'} size="sm" shape={shape} frameless focusable={false} className="min-h-0 flex-1">
								{isCollapsed ? (
									<div className="flex flex-col items-center gap-2 px-2 py-3">{collapsedContent}</div>
								) : (
									<div className={`flex flex-col gap-4 p-4 ${bodyClassName}`.trim()}>{children}</div>
								)}
							</ScrollArea>

							{footer && !isCollapsed && (
								<>
									<Divider variant="muted" size="sm" />
									<div className="shrink-0 px-4 py-3">{footer}</div>
								</>
							)}
						</motion.div>
					</>
				)}
			</AnimatePresence>
		</>
	);

	if (!mounted || typeof document === 'undefined') return null;
	return createPortal(portalContent, document.body);
}
