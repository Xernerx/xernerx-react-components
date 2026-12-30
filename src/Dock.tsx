/** @format */

'use client';

import { Search, X } from 'lucide-react';
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useSafeDirtyState, useSafeTheme } from '@xernerx/react-providers';
import { Badge, Button, Divider, Input, Tooltip } from '@xernerx/react-ui';
import { CommandPalette, type CommandPaletteItem } from './CommandPalette';

export type DockShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';
export type DockPlacement = 'bottom' | 'top';
export type DockPosition = 'fixed' | 'inline';

export interface DockItem {
	id: string;
	label: string;
	icon?: React.ElementType;
	href?: string;
	active?: boolean;
	badge?: React.ReactNode;
	disabled?: boolean;
	external?: boolean;
	onClick?: () => void;
}

export interface DockProps {
	/** Primary navigation items rendered inside the compact dock pill */
	items: readonly DockItem[];
	/** Active item ID (sets `aria-current="page"`) */
	activeId?: string;
	/** Called when a dock item is activated */
	onSelect?: (item: DockItem) => void;
	/** Client router callback for internal `href` navigation (always routed through `DirtyStateProvider`) */
	onNavigate?: (href: string, item?: DockItem | CommandPaletteItem) => void;
	/** Optional searchable commands; when supplied, adds a search trigger that morphs the Dock into a CommandPalette searchbar */
	commands?: readonly CommandPaletteItem[];
	/** Placeholder for the expanded search input */
	searchPlaceholder?: string;
	/** Accessible label for the dock `<nav>` landmark */
	ariaLabel?: string;
	/** Global Cmd/Ctrl shortcut key to toggle search (default `'K'`; pass `false` to disable) */
	shortcut?: string | false;
	/** Viewport edge when `position="fixed"` (default `'bottom'`) */
	placement?: DockPlacement;
	/** `'fixed'` floats over the viewport and coordinates `--xrx-dock-bottom-offset` / `--xrx-dock-top-offset`; `'inline'` embeds inside cards/previews */
	position?: DockPosition;
	/** Show or slide the dock smoothly out of view (default `true`; useful for hero intro reveals) */
	visible?: boolean;
	/** Dim backdrop behind the expanded search tray when `position="fixed"` (default `true`) */
	backdrop?: boolean;
	/** Hide outer border and background fill */
	ghost?: boolean;
	/** Corner geometry matching the rest of the Xernerx Design System (defaults to ThemeProvider shape, or `'pill'`) */
	shape?: DockShape;
	/** Hide item text labels on compact viewports (default `true`, matching Dummi.me) */
	compactLabels?: boolean;
	/** Controlled open state for the morphing command search tray */
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	className?: string;
}

const VALID_SHAPES: ReadonlySet<string> = new Set(['square', 'sharp', 'soft', 'rounded', 'deep', 'squircle', 'pill', 'bevel', 'chamfer']);

const DOCK_SHAPES: Record<DockShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.5rem]',
	bevel: 'rounded-[0.75rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.75rem] rounded-bl-[0.75rem] [corner-shape:bevel]',
	rounded: 'rounded-2xl',
	deep: 'rounded-[1.5rem]',
	squircle: 'rounded-[1.25rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

const ITEM_SHAPES: Record<DockShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[1rem]',
	squircle: 'rounded-[0.75rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

const activeDockOffsets: Record<DockPlacement, Map<string, number>> = {
	bottom: new Map(),
	top: new Map(),
};

function syncDockCssOffsets() {
	if (typeof document === 'undefined') return;
	const root = document.documentElement;
	for (const edge of ['bottom', 'top'] as const) {
		let maxPx = 0;
		activeDockOffsets[edge].forEach((px) => {
			if (px > maxPx) maxPx = px;
		});
		const varName = edge === 'bottom' ? '--xrx-dock-bottom-offset' : '--xrx-dock-top-offset';
		if (maxPx > 0) {
			root.style.setProperty(varName, `${((maxPx + 12) / 16).toFixed(3)}rem`);
			root.setAttribute(`data-xrx-dock-${edge}`, 'true');
		} else {
			root.style.removeProperty(varName);
			root.removeAttribute(`data-xrx-dock-${edge}`);
		}
	}
}

export function Dock({
	items,
	activeId,
	onSelect,
	onNavigate,
	commands,
	searchPlaceholder = 'Jump to a page, link, or action...',
	ariaLabel = 'Primary dock navigation',
	shortcut = 'K',
	placement = 'bottom',
	position = 'fixed',
	visible = true,
	backdrop = true,
	ghost = false,
	shape: explicitShape,
	compactLabels = true,
	open: controlledOpen,
	onOpenChange,
	className = '',
}: DockProps) {
	const dockId = useId();
	const { shape: themeShape } = useSafeTheme();
	const dirtyState = useSafeDirtyState();
	const prefersReducedMotion = useReducedMotion();

	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: DockShape = resolvedShapeInput && VALID_SHAPES.has(resolvedShapeInput) ? resolvedShapeInput : 'pill';

	const [internalOpen, setInternalOpen] = useState(false);
	const isControlled = controlledOpen !== undefined;
	const isOpen = isControlled ? controlledOpen : internalOpen;

	const setOpen = useCallback(
		(next: boolean) => {
			if (!isControlled) setInternalOpen(next);
			onOpenChange?.(next);
		},
		[isControlled, onOpenChange]
	);

	const [query, setQuery] = useState('');
	const [activeIndex, setActiveIndex] = useState(0);
	const [mounted, setMounted] = useState(false);
	const shellRef = useRef<HTMLDivElement>(null);
	const pillRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
	const searchBtnRef = useRef<HTMLButtonElement | HTMLAnchorElement | null>(null);

	const hasSearch = Boolean(commands && commands.length > 0);
	const isFixed = position === 'fixed';
	const isTop = placement === 'top';

	useEffect(() => {
		setMounted(true);
	}, []);

	// Publish dock offset CSS custom properties so DirtyStateProvider & ToastProvider stay cleanly stacked with zero collision.
	useEffect(() => {
		if (!isFixed || !visible || !mounted) return;
		const map = activeDockOffsets[placement];
		const updateHeight = () => {
			const h = pillRef.current?.getBoundingClientRect().height || 46;
			map.set(dockId, Math.max(46, Math.round(h)));
			syncDockCssOffsets();
		};
		updateHeight();
		const el = pillRef.current;
		let observer: ResizeObserver | undefined;
		if (el && typeof ResizeObserver !== 'undefined') {
			observer = new ResizeObserver(updateHeight);
			observer.observe(el);
		}
		return () => {
			observer?.disconnect();
			map.delete(dockId);
			syncDockCssOffsets();
		};
	}, [dockId, isFixed, mounted, placement, visible]);

	const filteredCommands = useMemo(() => {
		if (!commands || commands.length === 0) return [];
		const q = query.trim().toLowerCase();
		if (!q) return commands.filter((c) => !c.disabled);
		return commands.filter((item) => {
			if (item.disabled) return false;
			const hay = `${item.label} ${item.subtitle ?? ''} ${item.description ?? ''} ${item.keywords ?? ''} ${item.group ?? ''}`.toLowerCase();
			return hay.includes(q);
		});
	}, [commands, query]);

	const safeActiveIndex = filteredCommands.length > 0 ? Math.min(activeIndex, filteredCommands.length - 1) : 0;

	const openSearch = useCallback(() => {
		if (!hasSearch) return;
		setQuery('');
		setActiveIndex(0);
		setOpen(true);
		window.requestAnimationFrame(() => inputRef.current?.focus());
	}, [hasSearch, setOpen]);

	const closeSearch = useCallback(
		(restoreFocus = false) => {
			setOpen(false);
			setQuery('');
			if (restoreFocus) {
				window.requestAnimationFrame(() => (searchBtnRef.current as HTMLButtonElement | null)?.focus());
			}
		},
		[setOpen]
	);

	// Cmd/Ctrl+<shortcut> + Escape + click-outside dismissal
	useEffect(() => {
		if (!hasSearch) return;
		const keyLower = shortcut === false ? null : shortcut.toLowerCase();

		const onKeyDown = (e: KeyboardEvent) => {
			if (isFixed && keyLower && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === keyLower) {
				e.preventDefault();
				if (isOpen) closeSearch(true);
				else openSearch();
			} else if (e.key === 'Escape' && isOpen) {
				e.preventDefault();
				closeSearch(true);
			}
		};

		const onPointerDown = (e: PointerEvent) => {
			if (!isOpen) return;
			const target = e.target;
			if (target instanceof Node && shellRef.current && !shellRef.current.contains(target)) {
				closeSearch(false);
			}
		};

		window.addEventListener('keydown', onKeyDown);
		document.addEventListener('pointerdown', onPointerDown);
		return () => {
			window.removeEventListener('keydown', onKeyDown);
			document.removeEventListener('pointerdown', onPointerDown);
		};
	}, [closeSearch, hasSearch, isFixed, isOpen, openSearch, shortcut]);

	const guardAndRun = useCallback(
		(proceed: () => void, destination?: string) => {
			if (dirtyState) dirtyState.guardNavigation(proceed, destination);
			else proceed();
		},
		[dirtyState]
	);

	const handleItemActivate = (item: DockItem, e?: React.MouseEvent) => {
		if (item.disabled) {
			e?.preventDefault();
			return;
		}
		if (item.external && item.href) {
			onSelect?.(item);
			return;
		}
		if (item.href) {
			const run = () => {
				item.onClick?.();
				onSelect?.(item);
				if (onNavigate) onNavigate(item.href!, item);
				else if (typeof window !== 'undefined') window.location.assign(item.href!);
			};
			if (dirtyState) {
				const allowed = dirtyState.guardNavigation(run, item.href);
				if (!allowed) e?.preventDefault();
			} else if (onNavigate || item.onClick) {
				e?.preventDefault();
				run();
			}
			return;
		}
		item.onClick?.();
		onSelect?.(item);
	};

	const executeCommand = useCallback(
		async (item: CommandPaletteItem) => {
			if (item.disabled) return;
			if (item.external && item.href) {
				closeSearch(false);
				window.open(item.href, '_blank', 'noopener,noreferrer');
				return;
			}
			if (item.href) {
				const run = () => {
					closeSearch(false);
					if (onNavigate) onNavigate(item.href!, item);
					else if (typeof window !== 'undefined') window.location.assign(item.href!);
				};
				guardAndRun(run, item.href);
				return;
			}
			if (item.onSelect) {
				await item.onSelect(item);
				closeSearch(false);
			}
		},
		[closeSearch, guardAndRun, onNavigate]
	);

	const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			setActiveIndex((i) => (filteredCommands.length ? (i + 1) % filteredCommands.length : 0));
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			setActiveIndex((i) => (filteredCommands.length ? (i - 1 + filteredCommands.length) % filteredCommands.length : 0));
		} else if (e.key === 'Enter' && filteredCommands[safeActiveIndex]) {
			e.preventDefault();
			void executeCommand(filteredCommands[safeActiveIndex]!);
		}
	};

	const dockPillSurface = ghost
		? 'border border-transparent bg-transparent shadow-none'
		: isOpen
			? 'xrx-overlay-surface border border-(--accent)/65 bg-(--background)/94 ring-2 ring-(--accent)/20 shadow-lg backdrop-blur-xl'
			: 'xrx-overlay-surface border border-(--border)/18 bg-(--background)/88 shadow-lg backdrop-blur-xl';

	const navContent = (
		<div
			ref={shellRef}
			data-xrx-dock=""
			data-xrx-dock-position={position}
			data-xrx-dock-placement={placement}
			data-xrx-dock-open={isOpen ? 'true' : 'false'}
			className={`relative transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
				visible ? 'pointer-events-auto translate-y-0 opacity-100' : `pointer-events-none ${isTop ? '-translate-y-5' : 'translate-y-5'} opacity-0`
			} ${isOpen ? 'w-[min(92vw,33.75rem)]' : 'w-fit max-w-[calc(100vw-2rem)]'}`}>
			<AnimatePresence>
				{hasSearch && isOpen && (
					<motion.div
						initial={prefersReducedMotion ? false : { opacity: 0, y: isTop ? -6 : 6, scale: 0.98 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={prefersReducedMotion ? undefined : { opacity: 0, y: isTop ? -6 : 6, scale: 0.98 }}
						transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: 'easeOut' }}
						className={`absolute inset-x-0 z-10 ${isTop ? 'top-full mt-2.5' : 'bottom-full mb-2.5'}`}>
						<CommandPalette
							variant="inline"
							showSearch={false}
							open={isOpen}
							onOpenChange={(next) => {
								if (!next) closeSearch(false);
							}}
							query={query}
							onQueryChange={setQuery}
							activeIndex={safeActiveIndex}
							onActiveIndexChange={setActiveIndex}
							items={commands!}
							onNavigate={(href, cmd) => {
								guardAndRun(() => {
									closeSearch(false);
									if (onNavigate) onNavigate(href, cmd);
									else if (typeof window !== 'undefined') window.location.assign(href);
								}, href);
							}}
							onSelect={(cmd) => {
								if (!cmd.href && cmd.onSelect) {
									closeSearch(false);
								}
							}}
							shape={shape === 'pill' ? 'rounded' : shape}
							size="sm"
							maxListHeight="18rem"
							footerLabel={shortcut === false ? undefined : `Ctrl + ${shortcut.toUpperCase()}`}
						/>
					</motion.div>
				)}
			</AnimatePresence>

			<div ref={pillRef} className={`relative flex min-h-[2.875rem] w-full items-center overflow-hidden p-1.5 transition-colors duration-200 ${DOCK_SHAPES[shape]} ${dockPillSurface}`}>
				{hasSearch && isOpen ? (
					<div className="flex w-full min-w-0 items-center gap-2.5 px-2">
						<Search className="h-4 w-4 shrink-0 text-(--accent)" aria-hidden="true" />
						<Input
							ref={inputRef}
							bare
							variant="search"
							role="combobox"
							aria-expanded={isOpen}
							aria-label={searchPlaceholder}
							value={query}
							onChange={(e) => {
								setQuery(e.target.value);
								setActiveIndex(0);
							}}
							onKeyDown={handleInputKeyDown}
							placeholder={searchPlaceholder}
							className="h-8 min-w-0 flex-1 text-sm text-(--text) placeholder:text-(--text-muted)"
						/>
						<Button
							type="button"
							variant="secondary"
							ghost
							size="icon-sm"
							shape={shape}
							focusRing="inset"
							aria-label="Close search"
							onClick={() => closeSearch(true)}
							className="text-(--text-muted) hover:bg-(--border)/12 hover:text-(--text)">
							<X className="h-3.5 w-3.5" aria-hidden="true" />
						</Button>
					</div>
				) : (
					<div className="flex w-full items-center justify-between gap-1">
						<div className="flex items-center gap-1">
							{items.map((item) => {
								const Icon = item.icon;
								const isActive = item.active ?? (activeId !== undefined && item.id === activeId);
								const itemClasses = `inline-flex min-h-8 items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${ITEM_SHAPES[shape]} ${
									isActive
										? 'bg-(--accent) text-(--accent-contrast) shadow-xs'
										: 'text-(--text-muted) hover:bg-(--border)/12 hover:text-(--text)'
								}`;

								const content = (
									<>
										{Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
										<span className={compactLabels ? 'hidden sm:inline' : 'inline'}>{item.label}</span>
										{item.badge && <Badge size="sm" variant={isActive ? 'secondary' : 'accent'}>{item.badge}</Badge>}
									</>
								);

								const btnEl = (
									<Button
										key={item.id}
										variant="unstyled"
										focusRing="inset"
										href={item.href}
										target={item.external ? '_blank' : undefined}
										rel={item.external ? 'noopener noreferrer' : undefined}
										linkIcon={false}
										disabled={item.disabled}
										aria-current={isActive ? 'page' : undefined}
										aria-label={compactLabels ? item.label : undefined}
										onClick={(e) => handleItemActivate(item, e)}
										className={itemClasses}>
										{content}
									</Button>
								);

								return compactLabels ? (
									<Tooltip key={item.id} content={item.label} size="sm" position={isTop ? 'bottom' : 'top'} shape={shape}>
										{btnEl}
									</Tooltip>
								) : (
									btnEl
								);
							})}
						</div>

						{hasSearch && (
							<>
								<Divider orientation="vertical" variant="solid" size="sm" className="mx-0.5 h-5 self-center opacity-60" />
								<Tooltip content={shortcut === false ? 'Search' : `Search (Ctrl + ${shortcut.toUpperCase()})`} size="sm" position={isTop ? 'bottom' : 'top'} shape={shape}>
									<Button
										ref={searchBtnRef}
										variant="secondary"
										ghost
										size="icon-sm"
										shape={shape}
										focusRing="inset"
										aria-label="Open command search"
										aria-expanded={isOpen}
										onClick={openSearch}
										className="h-8! w-8! text-(--text-muted) hover:bg-(--border)/12 hover:text-(--text)">
										<Search className="h-3.5 w-3.5" aria-hidden="true" />
									</Button>
								</Tooltip>
							</>
						)}
					</div>
				)}
			</div>
		</div>
	);

	if (!isFixed) {
		return <nav aria-label={ariaLabel} className={`flex justify-center ${className}`.trim()}>{navContent}</nav>;
	}

	if (!mounted || typeof document === 'undefined') return null;

	return createPortal(
		<>
			<AnimatePresence>
				{backdrop && isOpen && (
					<motion.div
						key="xrx-dock-backdrop"
						aria-hidden="true"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
						onClick={() => closeSearch(false)}
						className="fixed inset-0 z-[85] bg-black/40"
					/>
				)}
			</AnimatePresence>
			<nav
				aria-label={ariaLabel}
				className={`pointer-events-none fixed inset-x-0 z-[90] flex justify-center bg-transparent px-4 print:hidden ${
					isTop ? 'top-[calc(1.25rem+env(safe-area-inset-top,0rem))]' : 'bottom-[calc(1.25rem+env(safe-area-inset-bottom,0rem))]'
				} ${className}`.trim()}>
				{navContent}
			</nav>
		</>,
		document.body
	);
}
