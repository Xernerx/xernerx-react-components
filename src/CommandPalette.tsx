/** @format */

'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, CornerDownLeft, Search, X } from 'lucide-react';
import { useSafePlatform, useSafeTheme } from '@xernerx/react-providers';
import { Button, Input, Kbd } from '@xernerx/react-ui';
import { EmptyState } from './EmptyState';
import { Modal } from './Modal';

export type CommandPaletteVariant = 'modal' | 'inline';
export type CommandPaletteSize = 'sm' | 'md' | 'lg';
export type CommandPaletteShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface CommandPaletteItem {
	id: string;
	label: string;
	/** Secondary line below the label */
	subtitle?: string;
	/** Alias for `subtitle` */
	description?: string;
	/** Optional section group heading (e.g. `'Navigation'`, `'Theme'`, `'Actions'`) */
	group?: string;
	/** Extra searchable terms (space-separated string or array) */
	keywords?: string | string[];
	/** Leading icon slot */
	icon?: React.ReactNode;
	/** Trailing shortcut keycap(s) rendered via `<Kbd>` */
	shortcut?: string | string[];
	/** Optional badge displayed beside the shortcut/group */
	badge?: React.ReactNode;
	/** Navigation URL triggered on select when `onSelect` is omitted (or alongside it) */
	href?: string;
	/** Opens `href` in a new tab with `noopener noreferrer` and shows an external arrow */
	external?: boolean;
	disabled?: boolean;
	/** Callback run when selected. Return a string to display it temporarily in the status bar. */
	onSelect?: (item: CommandPaletteItem) => void | string | Promise<void | string>;
}

export interface CommandPaletteFilter {
	id: string;
	label: string;
	/** Optional leading icon rendered inside the chip */
	icon?: React.ReactNode;
	/** Optional query prefix inserted/appended when clicked (e.g. `'site:'`, `'type:'`, `'os:'`). */
	prefix?: string;
	/** Optional count badge shown beside the chip label */
	count?: number;
	/** Optional explicit active override (defaults to matching `activeFilters` or `prefix` presence in the query). */
	active?: boolean;
	disabled?: boolean;
}

export interface CommandPaletteProps {
	/** Searchable list of commands */
	items: readonly CommandPaletteItem[];
	/** Controls visibility in `variant="modal"` (and `aria-hidden`/interactivity in `variant="inline"`) */
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	onClose?: () => void;
	/** `'modal'` (native `<dialog>` overlay via `<Modal>`) or `'inline'` (embeddable results tray, e.g. inside a card or above a dock) */
	variant?: CommandPaletteVariant;
	/** Show the built-in search combobox input (default `true`) */
	showSearch?: boolean;
	/** Controlled search query */
	query?: string;
	onQueryChange?: (query: string) => void;
	/** Optional filter chips displayed beneath the search bar (supports both query-prefix quick-inserts and toggleable filters). */
	filters?: readonly CommandPaletteFilter[];
	/** Controlled active toggleable filter IDs. */
	activeFilters?: readonly string[];
	/** Fired when active toggleable filter IDs change. */
	onActiveFiltersChange?: (activeIds: string[]) => void;
	/** Optional callback fired when a filter chip is clicked (return `false` to prevent default prefix insertion / toggling). */
	onFilterSelect?: (filter: CommandPaletteFilter) => boolean | void;
	/** Optional custom predicate replacing the default substring/prefix matcher. */
	filterFn?: (item: CommandPaletteItem, query: string, activeFilterIds: readonly string[]) => boolean;
	/** Controlled highlighted option index across filtered items */
	activeIndex?: number;
	onActiveIndexChange?: (index: number) => void;
	/** Global shortcut trigger in `variant="modal"` (default `'Ctrl + K'`; pass `false` to disable) */
	shortcut?: string | false;
	/** Also bind `Alt + <key>` alongside `Ctrl/Cmd + <key>` when `shortcut` is enabled (default `true`) */
	altMirror?: boolean;
	/** Close automatically after selecting an item in `variant="modal"` (default `true`) */
	closeOnSelect?: boolean;
	/** Callback fired when any item is selected */
	onSelect?: (item: CommandPaletteItem) => void | string | Promise<void | string>;
	/** Optional client router callback for non-external `href` items */
	onNavigate?: (href: string, item: CommandPaletteItem) => void;
	/** Placeholder text for the search input */
	placeholder?: string;
	/** Accessible name for the palette dialog/region and listbox */
	ariaLabel?: string;
	/** Persistent or controlled live status message shown in the footer bar */
	statusMessage?: string;
	/** Default hint displayed in the status bar when no live status message is active */
	statusHint?: string;
	/** Right-hand footer label (defaults to matching item count) */
	footerLabel?: React.ReactNode;
	/** Size scale (inherits `controlSize` when omitted) */
	size?: CommandPaletteSize;
	/** Corner geometry (inherits `--shape` when omitted) */
	shape?: CommandPaletteShape;
	/** Hide outer border/fill in `variant="inline"` */
	ghost?: boolean;
	/** Maximum scrollable height of the listbox (default `'22rem'`) */
	maxListHeight?: string;
	className?: string;
}

const VALID_SHAPES: ReadonlySet<string> = new Set(['square', 'sharp', 'soft', 'rounded', 'deep', 'squircle', 'pill', 'bevel', 'chamfer']);
const VALID_SIZES: ReadonlySet<string> = new Set(['sm', 'md', 'lg']);

const PANEL_SHAPES: Record<CommandPaletteShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.5rem]',
	bevel: 'rounded-[1rem] [corner-shape:bevel]',
	chamfer: 'rounded-[1rem] [corner-shape:bevel]',
	rounded: 'rounded-3xl',
	deep: 'rounded-[1.75rem]',
	squircle: 'rounded-[1.75rem] [corner-shape:squircle]',
	pill: 'rounded-[2rem]',
};

const ITEM_SHAPES: Record<CommandPaletteShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.5rem] [corner-shape:bevel]',
	chamfer: 'rounded-[0.5rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[1rem]',
	squircle: 'rounded-[0.875rem] [corner-shape:squircle]',
	pill: 'rounded-2xl',
};

const ICON_SHAPES: Record<CommandPaletteShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[0.875rem]',
	squircle: 'rounded-[0.625rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

const ROW_PADDING: Record<CommandPaletteSize, string> = {
	sm: 'px-3 py-2 gap-2.5 text-xs',
	md: 'px-3.5 py-2.5 gap-3 text-sm',
	lg: 'px-4 py-3 gap-3.5 text-base',
};

function matchesShortcut(e: KeyboardEvent, combo: string, altMirror: boolean): boolean {
	const parts = combo
		.toLowerCase()
		.split('+')
		.map((p) => p.trim())
		.filter(Boolean);
	const keyPart = parts.find((p) => !['ctrl', 'control', 'cmd', 'meta', 'mod', 'alt', 'option', 'shift'].includes(p));
	if (!keyPart || e.key.toLowerCase() !== keyPart) return false;

	const wantsCtrl = parts.some((p) => ['ctrl', 'control', 'cmd', 'meta', 'mod'].includes(p));
	const wantsAlt = parts.some((p) => ['alt', 'option'].includes(p));
	const wantsShift = parts.includes('shift');

	if (e.shiftKey !== wantsShift) return false;
	if (wantsCtrl && !wantsAlt && (e.ctrlKey || e.metaKey) && !e.altKey) return true;
	if (altMirror && wantsCtrl && !wantsAlt && e.altKey && !e.ctrlKey && !e.metaKey) return true;
	if (wantsAlt && !wantsCtrl && e.altKey && !e.ctrlKey && !e.metaKey) return true;
	return !wantsCtrl && !wantsAlt && !e.ctrlKey && !e.metaKey && !e.altKey;
}

const CHIP_SHAPES: Record<CommandPaletteShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-lg',
	deep: 'rounded-xl',
	squircle: 'rounded-[0.75rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

function defaultFilter(item: CommandPaletteItem, normalizedQuery: string, activeFilterIds: readonly string[]): boolean {
	const kw = Array.isArray(item.keywords) ? item.keywords.join(' ') : (item.keywords ?? '');
	const haystack = [item.label, item.subtitle ?? '', item.description ?? '', item.group ?? '', kw].join(' ').toLowerCase();

	if (activeFilterIds.length > 0) {
		const groupLower = (item.group ?? '').toLowerCase();
		const kwLower = kw.toLowerCase();
		const matchesFilter = activeFilterIds.some((id) => {
			const token = id.toLowerCase();
			return groupLower === token || groupLower.includes(token) || kwLower.includes(token);
		});
		if (!matchesFilter) return false;
	}

	if (!normalizedQuery) return true;
	const terms = normalizedQuery.split(/\s+/).filter((term) => term && !/^[a-z0-9_-]+:$/i.test(term));
	if (terms.length === 0) return true;
	return terms.every((term) => haystack.includes(term));
}

function findNextEnabledIndex(items: readonly CommandPaletteItem[], start: number, step: 1 | -1): number {
	if (items.length === 0) return -1;
	for (let offset = 0; offset < items.length; offset += 1) {
		const idx = (start + step * offset + items.length) % items.length;
		if (!items[idx]?.disabled) return idx;
	}
	return -1;
}

/**
 * Searchable keyboard-first command palette with grouped `role="listbox"` results, `↑↓`/`Home`/`End`/`↵`/`Esc` navigation,
 * shortcut keycaps, live `role="status"` feedback bar, and both `'modal'` (native `<dialog>`) and `'inline'` tray variants.
 */
export function CommandPalette({
	items,
	open = true,
	onOpenChange,
	onClose,
	variant = 'modal',
	showSearch = true,
	query: controlledQuery,
	onQueryChange,
	filters,
	activeFilters: controlledActiveFilters,
	onActiveFiltersChange,
	onFilterSelect,
	filterFn,
	activeIndex: controlledActiveIndex,
	onActiveIndexChange,
	shortcut = 'Ctrl + K',
	altMirror = true,
	closeOnSelect = true,
	onSelect,
	onNavigate,
	placeholder = 'Search commands, pages, or actions...',
	ariaLabel = 'Command palette',
	statusMessage,
	statusHint = '↑↓ Navigate · ↵ Select · Esc Close',
	footerLabel,
	size: explicitSize,
	shape: explicitShape,
	ghost = false,
	maxListHeight = '22rem',
	className = '',
}: CommandPaletteProps) {
	const uid = useId();
	const listboxId = `${uid}-listbox`;
	const inputRef = useRef<HTMLInputElement>(null);
	const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
	const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const { platform } = useSafePlatform();
	const { controlSize, shape: themeShape } = useSafeTheme();
	const isMac = platform === 'macos';
	const size: CommandPaletteSize = explicitSize && VALID_SIZES.has(explicitSize) ? explicitSize : controlSize;
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: CommandPaletteShape = resolvedShapeInput && VALID_SHAPES.has(resolvedShapeInput) ? resolvedShapeInput : 'squircle';
	const isModal = variant === 'modal';

	const isQueryControlled = controlledQuery !== undefined;
	const [internalQuery, setInternalQuery] = useState('');
	const activeQuery = isQueryControlled ? controlledQuery : internalQuery;

	const isFiltersControlled = controlledActiveFilters !== undefined;
	const [internalActiveFilters, setInternalActiveFilters] = useState<string[]>([]);
	const activeFilterIds = isFiltersControlled ? controlledActiveFilters : internalActiveFilters;

	const isIndexControlled = controlledActiveIndex !== undefined;
	const [internalActiveIndex, setInternalActiveIndex] = useState(0);
	const rawActiveIndex = isIndexControlled ? controlledActiveIndex : internalActiveIndex;

	const [internalStatus, setInternalStatus] = useState('');

	const setQuery = useCallback(
		(next: string) => {
			if (!isQueryControlled) setInternalQuery(next);
			onQueryChange?.(next);
		},
		[isQueryControlled, onQueryChange]
	);

	const setActiveFilters = useCallback(
		(next: string[]) => {
			if (!isFiltersControlled) setInternalActiveFilters(next);
			onActiveFiltersChange?.(next);
		},
		[isFiltersControlled, onActiveFiltersChange]
	);

	const setActiveIndex = useCallback(
		(next: number) => {
			if (!isIndexControlled) setInternalActiveIndex(next);
			onActiveIndexChange?.(next);
		},
		[isIndexControlled, onActiveIndexChange]
	);

	const flashStatus = useCallback((message: string) => {
		if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
		setInternalStatus(message);
		statusTimerRef.current = setTimeout(() => setInternalStatus(''), 2400);
	}, []);

	useEffect(() => {
		return () => {
			if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
		};
	}, []);

	const closePalette = useCallback(() => {
		onClose?.();
		onOpenChange?.(false);
	}, [onClose, onOpenChange]);

	// Global keyboard trigger (default Ctrl/Cmd+K + pseudo-Alt mirror) in modal mode
	useEffect(() => {
		if (!isModal || !shortcut) return;
		const onKeyDown = (e: KeyboardEvent) => {
			if (matchesShortcut(e, shortcut, altMirror)) {
				e.preventDefault();
				onOpenChange?.(!open);
			}
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [isModal, shortcut, altMirror, open, onOpenChange]);

	// Reset query & focus combobox when modal opens
	useEffect(() => {
		if (!isModal) return;
		if (open) {
			if (!isQueryControlled) setInternalQuery('');
			if (!isFiltersControlled) setInternalActiveFilters([]);
			if (!isIndexControlled) setInternalActiveIndex(0);
			setInternalStatus('');
			const timer = window.setTimeout(() => {
				inputRef.current?.focus({ preventScroll: true });
			}, 20);
			return () => window.clearTimeout(timer);
		}
	}, [isModal, open, isQueryControlled, isFiltersControlled, isIndexControlled]);

	const normalizedQuery = activeQuery.trim().toLowerCase();

	const filteredItems = useMemo(() => {
		return items.filter((item) => (filterFn ? filterFn(item, activeQuery, activeFilterIds) : defaultFilter(item, normalizedQuery, activeFilterIds)));
	}, [items, filterFn, activeQuery, activeFilterIds, normalizedQuery]);

	const groupedSections = useMemo(() => {
		const groups = new Map<string, Array<{ item: CommandPaletteItem; flatIndex: number }>>();
		filteredItems.forEach((item, flatIndex) => {
			const groupKey = item.group ?? '';
			const list = groups.get(groupKey) ?? [];
			list.push({ item, flatIndex });
			groups.set(groupKey, list);
		});
		return Array.from(groups.entries()).map(([name, entries], gIdx) => ({
			id: `${uid}-group-${gIdx}`,
			name,
			entries,
		}));
	}, [filteredItems, uid]);

	const activeIndex = useMemo(() => {
		if (filteredItems.length === 0) return -1;
		if (rawActiveIndex >= 0 && rawActiveIndex < filteredItems.length && !filteredItems[rawActiveIndex]?.disabled) {
			return rawActiveIndex;
		}
		return findNextEnabledIndex(filteredItems, 0, 1);
	}, [filteredItems, rawActiveIndex]);

	useEffect(() => {
		if (activeIndex >= 0) {
			optionRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
		}
	}, [activeIndex]);

	const executeItem = useCallback(
		async (item: CommandPaletteItem) => {
			if (item.disabled) return;
			let feedback: string | void = undefined;
			if (item.onSelect) {
				feedback = await item.onSelect(item);
			}
			if (onSelect) {
				const parentFeedback = await onSelect(item);
				if (typeof parentFeedback === 'string') feedback = parentFeedback;
			}
			if (item.href) {
				if (item.external) {
					window.open(item.href, '_blank', 'noopener,noreferrer');
				} else if (onNavigate) {
					onNavigate(item.href, item);
				} else if (typeof window !== 'undefined') {
					window.location.assign(item.href);
				}
			}
			if (typeof feedback === 'string' && feedback.trim()) {
				flashStatus(feedback);
			}
			if (isModal && closeOnSelect) {
				closePalette();
			}
		},
		[closeOnSelect, closePalette, flashStatus, isModal, onNavigate, onSelect]
	);

	const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
		if (e.nativeEvent.isComposing || e.keyCode === 229) return;
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			const start = activeIndex < 0 ? 0 : activeIndex + 1;
			const next = findNextEnabledIndex(filteredItems, start, 1);
			if (next >= 0) setActiveIndex(next);
			return;
		}
		if (e.key === 'ArrowUp') {
			e.preventDefault();
			const start = activeIndex < 0 ? filteredItems.length - 1 : activeIndex - 1;
			const next = findNextEnabledIndex(filteredItems, start, -1);
			if (next >= 0) setActiveIndex(next);
			return;
		}
		if (e.key === 'Home') {
			e.preventDefault();
			const next = findNextEnabledIndex(filteredItems, 0, 1);
			if (next >= 0) setActiveIndex(next);
			return;
		}
		if (e.key === 'End') {
			e.preventDefault();
			const next = findNextEnabledIndex(filteredItems, filteredItems.length - 1, -1);
			if (next >= 0) setActiveIndex(next);
			return;
		}
		if (e.key === 'Enter') {
			if (activeIndex >= 0 && filteredItems[activeIndex]) {
				e.preventDefault();
				void executeItem(filteredItems[activeIndex]);
			}
			return;
		}
		if (e.key === 'Backspace' && !activeQuery && activeFilterIds.length > 0 && (!isFiltersControlled || onActiveFiltersChange)) {
			setActiveFilters(activeFilterIds.slice(0, -1));
			setActiveIndex(0);
			return;
		}
		if (e.key === 'Escape' && !isModal) {
			e.preventDefault();
			closePalette();
		}
	};

	const handleFilterClick = useCallback(
		(filter: CommandPaletteFilter) => {
			if (filter.disabled) return;
			const result = onFilterSelect?.(filter);
			if (result === false) return;

			if (filter.prefix) {
				const trimmed = activeQuery.trim();
				const prefixLower = filter.prefix.toLowerCase();
				const hasTrailingPrefix = trimmed.toLowerCase().endsWith(prefixLower);
				const next = hasTrailingPrefix ? `${trimmed}${activeQuery.endsWith(' ') ? ' ' : ''}` : trimmed ? `${trimmed} ${filter.prefix}` : filter.prefix;
				setQuery(next);
				setActiveIndex(0);
				inputRef.current?.focus();
				return;
			}

			const exists = activeFilterIds.includes(filter.id);
			const next = exists ? activeFilterIds.filter((id) => id !== filter.id) : [...activeFilterIds, filter.id];
			setActiveFilters(next);
			setActiveIndex(0);
			inputRef.current?.focus();
		},
		[activeFilterIds, activeQuery, onFilterSelect, setActiveFilters, setActiveIndex, setQuery]
	);

	const activeOptionId = activeIndex >= 0 && filteredItems[activeIndex] ? `${listboxId}-${filteredItems[activeIndex].id}` : undefined;
	const displayedStatus = statusMessage || internalStatus;
	const resolvedFooterLabel = footerLabel ?? `${filteredItems.length} ${filteredItems.length === 1 ? 'command' : 'commands'}`;
	const itemShapeClass = ITEM_SHAPES[shape];
	const panelShapeClass = PANEL_SHAPES[shape];
	const iconShapeClass = ICON_SHAPES[shape];
	const chipShapeClass = CHIP_SHAPES[shape];
	const hasAnyFilter = Boolean(activeQuery) || activeFilterIds.length > 0;

	const paletteBody = (
		<div
			data-command-palette={variant}
			data-command-palette-shape={shape}
			tabIndex={!showSearch ? 0 : undefined}
			onKeyDown={!showSearch ? handleKeyDown : undefined}
			className={`flex min-h-0 w-full flex-col overflow-hidden text-(--text) ${
				isModal
					? ''
					: ghost
						? 'bg-transparent shadow-none'
						: `border border-(--border)/12 bg-(--foreground)/85 shadow-xl backdrop-blur-xl ${panelShapeClass}`
			} ${className}`.trim()}>
			{showSearch && (
				<div className={`flex shrink-0 items-center gap-2.5 border-b border-(--border)/12 ${isModal ? 'pb-3' : 'px-3.5 py-2.5'}`}>
					<Search className="h-4 w-4 shrink-0 text-(--text-muted)" aria-hidden="true" />
					<Input
						ref={inputRef}
						bare
						variant="search"
						role="combobox"
						aria-expanded={open}
						aria-autocomplete="list"
						aria-controls={listboxId}
						aria-activedescendant={activeOptionId}
						aria-label={ariaLabel}
						autoCorrect="off"
						autoCapitalize="none"
						spellCheck={false}
						value={activeQuery}
						onChange={(e) => {
							setQuery(e.target.value);
							setActiveIndex(0);
						}}
						onKeyDown={handleKeyDown}
						placeholder={placeholder}
						className="h-9 min-w-0 flex-1 text-sm text-(--text) placeholder:text-(--text-muted)"
					/>
					{hasAnyFilter && (
						<Button
							type="button"
							variant="secondary"
							ghost
							size="icon-sm"
							shape={shape}
							focusRing="inset"
							aria-label="Clear search"
							onClick={() => {
								setQuery('');
								if (!isFiltersControlled || onActiveFiltersChange) setActiveFilters([]);
								setActiveIndex(0);
								inputRef.current?.focus();
							}}
							className="text-(--text-muted) hover:bg-(--border)/10 hover:text-(--text)">
							<X className="h-3.5 w-3.5" aria-hidden="true" />
						</Button>
					)}
					{isModal && (
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							onClick={closePalette}
							aria-label="Close command palette"
							className="hidden shrink-0 items-center sm:inline-flex">
							<Kbd size="sm">Esc</Kbd>
						</Button>
					)}
				</div>
			)}

			{filters && filters.length > 0 && (
				<div
					role="toolbar"
					aria-label="Command palette filters"
					data-command-palette-filters=""
					className={`flex min-w-0 shrink-0 items-center gap-1.5 overflow-x-auto border-b border-(--border)/10 ${isModal ? 'py-2' : 'px-3.5 py-2'}`}>
					{filters.map((filter) => {
						const prefixMatch = Boolean(filter.prefix && normalizedQuery.split(/\s+/).some((term) => term.startsWith(filter.prefix!.toLowerCase())));
						const isActive = filter.active ?? (filter.prefix ? prefixMatch : activeFilterIds.includes(filter.id));
						return (
							<Button
								key={filter.id}
								type="button"
								variant="unstyled"
								focusRing="inset"
								aria-pressed={isActive}
								disabled={filter.disabled}
								onClick={() => handleFilterClick(filter)}
								className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${chipShapeClass} ${
									isActive
										? 'border-(--accent)/45 bg-(--accent)/15 text-(--accent-readable,var(--accent))'
										: 'border-(--border)/15 bg-(--background)/55 text-(--text-muted) hover:border-(--accent)/35 hover:text-(--text)'
								}`}>
								{filter.icon && <span aria-hidden="true" className="shrink-0">{filter.icon}</span>}
								<span className="truncate">{filter.label}</span>
								{filter.count !== undefined && <span className="font-mono text-[0.6875rem] tabular-nums opacity-80">{filter.count}</span>}
							</Button>
						);
					})}
				</div>
			)}

			<div
				id={listboxId}
				role="listbox"
				aria-label={ariaLabel}
				style={{ maxHeight: maxListHeight }}
				className={`flex min-h-0 flex-1 flex-col gap-1 overflow-x-hidden overflow-y-auto overscroll-contain ${isModal ? 'py-2' : ghost ? 'py-1 pr-1.5' : 'p-2 pr-2.5'}`}>
				{filteredItems.length === 0 ? (
					<EmptyState
						reason="search"
						query={activeQuery}
						ghost
						size="sm"
						shape={shape}
						onClear={
							hasAnyFilter
								? () => {
										setQuery('');
										if (!isFiltersControlled || onActiveFiltersChange) setActiveFilters([]);
										setActiveIndex(0);
									}
								: undefined
						}
						title={activeQuery ? `No commands for "${activeQuery}"` : activeFilterIds.length > 0 ? 'No commands match active filters' : 'No commands available'}
						description={hasAnyFilter ? 'Try a different keyword or clear the active filters.' : undefined}
					/>
				) : (
					groupedSections.map((group) => (
						<div key={group.id} role={group.name ? 'group' : undefined} aria-labelledby={group.name ? group.id : undefined} className="flex flex-col gap-0.5">
							{group.name && (
								<div id={group.id} role="presentation" className="select-none px-3 pb-1 pt-2 text-[0.6875rem] font-bold uppercase tracking-wider text-(--text-muted)">
									{group.name}
								</div>
							)}
							{group.entries.map(({ item, flatIndex }) => {
								const isSelected = flatIndex === activeIndex;
								const subtitle = item.subtitle ?? item.description;
								const shortcutKeys = typeof item.shortcut === 'string' ? [item.shortcut] : Array.isArray(item.shortcut) ? item.shortcut : [];

								return (
									<Button
										key={item.id}
										ref={(el) => {
											optionRefs.current[flatIndex] = el as HTMLButtonElement | null;
										}}
										id={`${listboxId}-${item.id}`}
										type="button"
										variant="unstyled"
										focusRing="inset"
										role="option"
										tabIndex={-1}
										aria-selected={isSelected}
										disabled={item.disabled}
										onMouseEnter={() => {
											if (!item.disabled) setActiveIndex(flatIndex);
										}}
										onClick={() => void executeItem(item)}
										className={`group/cmd flex w-full items-center justify-between text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${ROW_PADDING[size]} ${itemShapeClass} ${
											isSelected
												? 'bg-(--accent)/14 text-(--text) ring-1 ring-inset ring-(--accent)/35'
												: 'text-(--text-muted) hover:bg-(--border)/8 hover:text-(--text)'
										}`}>
										<div className="flex min-w-0 flex-1 items-center gap-3">
											{item.icon && (
												<span
													aria-hidden="true"
													className={`inline-flex h-8 w-8 shrink-0 items-center justify-center border transition-colors ${iconShapeClass} ${
														isSelected
															? 'border-(--accent)/35 bg-(--accent)/15 text-(--accent)'
															: 'border-(--border)/12 bg-(--background)/65 text-(--text-muted)'
													}`}>
													{item.icon}
												</span>
											)}
											<div className="min-w-0 flex-1">
												<div className="flex items-center gap-2">
													<span className="truncate font-semibold text-(--text)">{item.label}</span>
													{item.badge && <span className="flex shrink-0 items-center">{item.badge}</span>}
												</div>
												{subtitle && <div className="truncate text-xs text-(--text-muted)">{subtitle}</div>}
											</div>
										</div>

										<div className="flex shrink-0 items-center gap-2">
											{shortcutKeys.length > 0 && (
												<span aria-hidden="true" className="hidden items-center gap-1 sm:inline-flex">
													{shortcutKeys.map((combo, kIdx) => (
														<Kbd key={`${item.id}-k-${kIdx}`} size="sm">
															{isMac ? combo.replace(/ctrl/gi, '⌘').replace(/alt/gi, '⌥') : combo}
														</Kbd>
													))}
												</span>
											)}
											{item.external ? (
												<ArrowUpRight className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-(--accent)' : 'text-(--text-muted)'}`} aria-hidden="true" />
											) : isSelected ? (
												<CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-(--accent)" aria-hidden="true" />
											) : null}
										</div>
									</Button>
								);
							})}
						</div>
					))
				)}
			</div>

			<div
				className={`flex shrink-0 items-center justify-between gap-3 border-t border-(--border)/12 text-[0.6875rem] font-medium text-(--text-muted) ${
					isModal ? 'pt-2.5' : ghost ? 'px-1 pt-2' : 'px-4 py-2'
				}`}>
				<span role="status" aria-live="polite" className={`truncate ${displayedStatus ? 'font-semibold text-(--accent-green)' : ''}`}>
					{displayedStatus || statusHint}
				</span>
				<span className="shrink-0 font-mono text-[0.6875rem]">{resolvedFooterLabel}</span>
			</div>
		</div>
	);

	if (!isModal) {
		return open ? paletteBody : null;
	}

	return (
		<Modal
			open={open}
			onOpenChange={onOpenChange}
			onClose={onClose}
			ariaLabel={ariaLabel}
			size="xl"
			shape={shape}
			showCloseButton={false}
			className="gap-0!">
			{paletteBody}
		</Modal>
	);
}
