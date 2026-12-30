/** @format */

'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
	ChevronRight,
	File,
	FileCode2,
	FileJson,
	FileText,
	Folder,
	FolderOpen,
	Image as ImageIcon,
	Lock,
	Search,
	Settings,
	TerminalSquare,
	X,
} from 'lucide-react';
import { useSafeTheme } from '@xernerx/react-providers';
import { Badge, Button, Input, ScrollArea, Spinner } from '@xernerx/react-ui';

export type FileTreeNodeStatus = 'modified' | 'added' | 'deleted' | 'untracked' | 'ignored';
export type FileTreeSize = 'sm' | 'md' | 'lg';
export type FileTreeShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface FileTreeNode {
	id: string;
	name: string;
	type: 'file' | 'folder';
	path?: string;
	icon?: React.ReactNode;
	badge?: React.ReactNode;
	status?: FileTreeNodeStatus;
	/** Show a Spinner while lazily fetching this folder's children */
	loading?: boolean;
	disabled?: boolean;
	children?: readonly FileTreeNode[];
}

export interface FileTreeProps {
	/** Hierarchical tree nodes */
	nodes: readonly FileTreeNode[];
	/** Controlled active/selected node id */
	selectedId?: string;
	/** Initial selected node id when uncontrolled */
	defaultSelectedId?: string;
	/** Fired when selecting a file (or pressing Enter/Space on any item) */
	onSelect?: (node: FileTreeNode) => void;
	/** Controlled list of expanded folder IDs */
	expandedIds?: readonly string[];
	/** Initial expanded folder IDs when uncontrolled */
	defaultExpandedIds?: readonly string[];
	/** Fired whenever a folder expands or collapses */
	onToggleExpand?: (id: string, expanded: boolean) => void;
	/** Optional hover/focus inline action buttons rendered per node (e.g. new file, download, delete) */
	renderActions?: (node: FileTreeNode) => React.ReactNode;
	/** Optional context-menu handler fired when right-clicking any node */
	onContextMenu?: (node: FileTreeNode, event: React.MouseEvent<HTMLElement>) => void;
	/** Row density scale */
	size?: FileTreeSize;
	/** Corner geometry; inherits ThemeProvider shape when omitted */
	shape?: FileTreeShape;
	/** Show live filter search input */
	searchable?: boolean;
	searchPlaceholder?: string;
	/** Show smart extension/folder icons (default `true`) */
	showIcons?: boolean;
	/** Show subtle vertical indent guides (default `true`) */
	showGuides?: boolean;
	/** Show git status badges (`M`, `A`, `D`, `U`) */
	showStatusBadges?: boolean;
	/** Render bordered card container (default `true`) */
	bordered?: boolean;
	/** Optional max height for scrolling */
	maxHeight?: string;
	/** Message shown when filtering returns zero items */
	emptyMessage?: string;
	/** Optional header title */
	title?: React.ReactNode;
	ariaLabel?: string;
	className?: string;
}

const VALID_SHAPES: ReadonlySet<string> = new Set(['square', 'sharp', 'soft', 'rounded', 'deep', 'squircle', 'pill', 'bevel', 'chamfer']);

const TREE_OUTER_SHAPES: Record<FileTreeShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.375rem]',
	bevel: 'rounded-[0.75rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.75rem] rounded-bl-[0.75rem] [corner-shape:bevel]',
	rounded: 'rounded-2xl',
	deep: 'rounded-[1.25rem]',
	squircle: 'rounded-[1.125rem] [corner-shape:squircle]',
	pill: 'rounded-[1.5rem]',
};

const TREE_ROW_SHAPES: Record<FileTreeShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-lg',
	deep: 'rounded-[0.75rem]',
	squircle: 'rounded-[0.625rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

const ROW_SIZES: Record<FileTreeSize, string> = {
	sm: 'py-1 text-xs gap-1.5',
	md: 'py-1.5 text-[0.8125rem] gap-2',
	lg: 'py-2 text-sm gap-2',
};

const STATUS_STYLES: Record<Exclude<FileTreeNodeStatus, 'ignored'>, { letter: string; text: string; variant: 'warning' | 'success' | 'danger' | 'primary' }> = {
	modified: { letter: 'M', text: 'text-(--accent-orange)', variant: 'warning' },
	added: { letter: 'A', text: 'text-(--accent-green)', variant: 'success' },
	deleted: { letter: 'D', text: 'text-(--accent-red) line-through', variant: 'danger' },
	untracked: { letter: 'U', text: 'text-sky-400', variant: 'primary' },
};

function getFileIcon(name: string): React.ReactNode {
	const lower = name.toLowerCase();
	if (lower.endsWith('.json') || lower.endsWith('.lock')) return <FileJson className="h-4 w-4 shrink-0 text-(--accent-orange)" aria-hidden="true" />;
	if (lower.endsWith('.ts') || lower.endsWith('.tsx') || lower.endsWith('.js') || lower.endsWith('.jsx') || lower.endsWith('.css')) {
		return <FileCode2 className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />;
	}
	if (lower.endsWith('.md') || lower.endsWith('.mdx') || lower.endsWith('.txt')) {
		return <FileText className="h-4 w-4 shrink-0 text-(--text-muted)" aria-hidden="true" />;
	}
	if (lower.endsWith('.sh') || lower.endsWith('.bash') || lower.endsWith('.ps1')) {
		return <TerminalSquare className="h-4 w-4 shrink-0 text-(--accent-green)" aria-hidden="true" />;
	}
	if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.svg') || lower.endsWith('.webp')) {
		return <ImageIcon className="h-4 w-4 shrink-0 text-purple-400" aria-hidden="true" />;
	}
	if (lower.startsWith('.env') || lower.includes('secret')) {
		return <Lock className="h-4 w-4 shrink-0 text-(--accent-orange)" aria-hidden="true" />;
	}
	if (lower.endsWith('.config.ts') || lower.endsWith('.config.js') || lower.endsWith('.yml') || lower.endsWith('.yaml') || lower.endsWith('.toml')) {
		return <Settings className="h-4 w-4 shrink-0 text-(--text-muted)" aria-hidden="true" />;
	}
	return <File className="h-4 w-4 shrink-0 text-(--text-muted)" aria-hidden="true" />;
}

interface FlatTreeEntry {
	node: FileTreeNode;
	depth: number;
	parentId: string | null;
}

function filterTree(nodes: readonly FileTreeNode[], query: string, autoExpanded: Set<string>): FileTreeNode[] {
	const out: FileTreeNode[] = [];
	for (const node of nodes) {
		const selfMatch = node.name.toLowerCase().includes(query);
		if (node.type === 'folder') {
			const filteredChildren = node.children ? filterTree(node.children, query, autoExpanded) : [];
			if (selfMatch || filteredChildren.length > 0) {
				if (filteredChildren.length > 0) autoExpanded.add(node.id);
				out.push({ ...node, children: selfMatch && filteredChildren.length === 0 ? node.children : filteredChildren });
			}
		} else if (selfMatch) {
			out.push(node);
		}
	}
	return out;
}

function flattenVisible(nodes: readonly FileTreeNode[], expandedSet: ReadonlySet<string>, depth = 1, parentId: string | null = null): FlatTreeEntry[] {
	const entries: FlatTreeEntry[] = [];
	for (const node of nodes) {
		entries.push({ node, depth, parentId });
		if (node.type === 'folder' && expandedSet.has(node.id) && node.children?.length) {
			entries.push(...flattenVisible(node.children, expandedSet, depth + 1, node.id));
		}
	}
	return entries;
}

/**
 * Accessible hierarchical FileTree explorer with smart extension icons, git status badges,
 * lazy folder `loading` spinner, per-node hover `renderActions`, `onContextMenu`, live search
 * with auto-expanded ancestors, indent guides, and full WAI-ARIA arrow navigation.
 */
export function FileTree({
	nodes,
	selectedId: controlledSelected,
	defaultSelectedId,
	onSelect,
	expandedIds: controlledExpanded,
	defaultExpandedIds = [],
	onToggleExpand,
	renderActions,
	onContextMenu,
	size: explicitSize,
	shape: explicitShape,
	searchable = false,
	searchPlaceholder = 'Filter files…',
	showIcons = true,
	showGuides = true,
	showStatusBadges = true,
	bordered = true,
	maxHeight,
	emptyMessage = 'No matching files',
	title,
	ariaLabel = 'File tree',
	className = '',
}: FileTreeProps) {
	const { controlSize, shape: themeShape } = useSafeTheme();
	const size: FileTreeSize = explicitSize === 'sm' || explicitSize === 'md' || explicitSize === 'lg' ? explicitSize : controlSize;
	const resolvedShape = explicitShape ?? themeShape;
	const shape: FileTreeShape = resolvedShape && VALID_SHAPES.has(resolvedShape) ? resolvedShape : 'squircle';

	const [internalSelected, setInternalSelected] = useState<string | undefined>(defaultSelectedId);
	const [internalExpanded, setInternalExpanded] = useState<Set<string>>(() => new Set(defaultExpandedIds));
	const [query, setQuery] = useState('');
	const itemRefs = useRef<Map<string, HTMLElement>>(new Map());

	const activeSelectedId = controlledSelected ?? internalSelected;
	const baseExpanded = useMemo(() => (controlledExpanded ? new Set(controlledExpanded) : internalExpanded), [controlledExpanded, internalExpanded]);

	const { filteredNodes, effectiveExpanded } = useMemo(() => {
		const trimmed = query.trim().toLowerCase();
		if (!trimmed) return { filteredNodes: nodes, effectiveExpanded: baseExpanded };
		const autoExpanded = new Set<string>(baseExpanded);
		const filtered = filterTree(nodes, trimmed, autoExpanded);
		return { filteredNodes: filtered, effectiveExpanded: autoExpanded };
	}, [baseExpanded, nodes, query]);

	const flatEntries = useMemo(() => flattenVisible(filteredNodes, effectiveExpanded), [effectiveExpanded, filteredNodes]);

	const toggleFolder = (id: string, force?: boolean) => {
		const currentlyExpanded = baseExpanded.has(id);
		const nextExpanded = force !== undefined ? force : !currentlyExpanded;
		if (nextExpanded === currentlyExpanded) return;
		if (!controlledExpanded) {
			setInternalExpanded((prev) => {
				const next = new Set(prev);
				if (nextExpanded) next.add(id);
				else next.delete(id);
				return next;
			});
		}
		onToggleExpand?.(id, nextExpanded);
	};

	const selectNode = (node: FileTreeNode) => {
		if (node.disabled) return;
		if (controlledSelected === undefined) setInternalSelected(node.id);
		onSelect?.(node);
	};

	const focusNode = (id: string) => {
		itemRefs.current.get(id)?.focus();
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>, entry: FlatTreeEntry, idx: number) => {
		const { node, parentId } = entry;
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			const next = flatEntries[idx + 1];
			if (next) focusNode(next.node.id);
			return;
		}
		if (e.key === 'ArrowUp') {
			e.preventDefault();
			const prev = flatEntries[idx - 1];
			if (prev) focusNode(prev.node.id);
			return;
		}
		if (e.key === 'Home') {
			e.preventDefault();
			if (flatEntries[0]) focusNode(flatEntries[0].node.id);
			return;
		}
		if (e.key === 'End') {
			e.preventDefault();
			const last = flatEntries[flatEntries.length - 1];
			if (last) focusNode(last.node.id);
			return;
		}
		if (e.key === 'ArrowRight' && node.type === 'folder') {
			e.preventDefault();
			if (!effectiveExpanded.has(node.id)) {
				toggleFolder(node.id, true);
			} else if (node.children?.[0]) {
				focusNode(node.children[0].id);
			}
			return;
		}
		if (e.key === 'ArrowLeft') {
			e.preventDefault();
			if (node.type === 'folder' && effectiveExpanded.has(node.id)) {
				toggleFolder(node.id, false);
			} else if (parentId) {
				focusNode(parentId);
			}
			return;
		}
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			if (node.type === 'folder') toggleFolder(node.id);
			selectNode(node);
		}
	};

	const renderNodes = (list: readonly FileTreeNode[], depth: number, parentId: string | null): React.ReactNode => {
		return list.map((node) => {
			const isFolder = node.type === 'folder';
			const isExpanded = isFolder && effectiveExpanded.has(node.id);
			const isSelected = activeSelectedId === node.id;
			const entryIdx = flatEntries.findIndex((item) => item.node.id === node.id);
			const entry = flatEntries[entryIdx];
			const statusMeta = node.status && node.status !== 'ignored' ? STATUS_STYLES[node.status] : null;
			const isIgnored = node.status === 'ignored';
			const actionsNode = renderActions ? renderActions(node) : null;

			const rowToneClass = isSelected
				? 'bg-(--accent)/18 font-semibold text-(--text)'
				: isIgnored
					? 'text-(--text-muted)/55 hover:bg-(--foreground)/45 hover:text-(--text-muted)'
					: 'text-(--text-muted) hover:bg-(--foreground)/45 hover:text-(--text)';

			const treeButton = (
				<Button
					ref={(el) => {
						if (el) itemRefs.current.set(node.id, el as HTMLElement);
						else itemRefs.current.delete(node.id);
					}}
					variant="unstyled"
					focusRing="inset"
					role="treeitem"
					type="button"
					aria-level={depth}
					aria-selected={isSelected}
					aria-expanded={isFolder ? isExpanded : undefined}
					aria-busy={node.loading ? 'true' : undefined}
					disabled={node.disabled}
					tabIndex={isSelected || (!activeSelectedId && entryIdx === 0) ? 0 : -1}
					data-node-type={node.type}
					data-node-id={node.id}
					data-node-loading={node.loading ? 'true' : undefined}
					onClick={() => {
						if (isFolder) toggleFolder(node.id);
						selectNode(node);
					}}
					onContextMenu={
						onContextMenu
							? (e) => {
									onContextMenu(node, e as unknown as React.MouseEvent<HTMLElement>);
								}
							: undefined
					}
					onKeyDown={(e) => {
						if (entry) handleKeyDown(e as unknown as React.KeyboardEvent<HTMLElement>, entry, entryIdx);
					}}
					style={{
						paddingLeft: `${0.5 + (depth - 1) * 1}rem`,
						paddingRight: actionsNode ? '0.25rem' : '0.5rem',
					}}
					className={`relative flex min-w-0 flex-1 items-center text-left transition-colors ${TREE_ROW_SHAPES[shape]} ${ROW_SIZES[size]} ${
						actionsNode ? '' : `w-full ${rowToneClass}`
					} ${node.disabled ? 'pointer-events-none opacity-40' : ''}`}>
					{showGuides && depth > 1 && (
						<span
							aria-hidden="true"
							className="pointer-events-none absolute inset-y-0 w-px bg-(--border)/12"
							style={{ left: `${0.5 + (depth - 2) * 1 + 0.4375}rem` }}
						/>
					)}
					<span className="flex h-4 w-4 shrink-0 items-center justify-center">
						{isFolder &&
							(node.loading ? (
								<Spinner size="xs" accent="primary" aria-label="Loading folder" />
							) : (
								<ChevronRight
									className={`h-3.5 w-3.5 text-(--text-muted) transition-transform duration-150 ${isExpanded ? 'rotate-90 text-(--text)' : ''}`}
									aria-hidden="true"
								/>
							))}
					</span>
					{showIcons && (
						<span className="flex shrink-0 items-center justify-center">
							{node.icon ??
								(isFolder ? (
									isExpanded ? (
										<FolderOpen className="h-4 w-4 shrink-0 text-(--accent)" aria-hidden="true" />
									) : (
										<Folder className="h-4 w-4 shrink-0 text-(--accent)/85" aria-hidden="true" />
									)
								) : (
									getFileIcon(node.name)
								))}
						</span>
					)}
					<span className={`min-w-0 flex-1 truncate ${statusMeta?.text ?? ''}`}>{node.name}</span>
					{node.badge && <span className="flex shrink-0 items-center">{node.badge}</span>}
					{showStatusBadges && statusMeta && (
						<Badge variant={statusMeta.variant} size="sm" shape={shape} className="ml-1 shrink-0 px-1.5! py-0! font-mono text-[0.625rem]!">
							{statusMeta.letter}
						</Badge>
					)}
				</Button>
			);

			return (
				<div key={node.id} role="none">
					{actionsNode ? (
						<div role="none" className={`group/tree-row flex w-full min-w-0 items-center transition-colors ${TREE_ROW_SHAPES[shape]} ${rowToneClass}`}>
							{treeButton}
							<div
								onClick={(e) => e.stopPropagation()}
								className="flex shrink-0 items-center gap-0.5 pr-1.5 opacity-0 transition-opacity group-hover/tree-row:opacity-100 focus-within:opacity-100">
								{actionsNode}
							</div>
						</div>
					) : (
						treeButton
					)}

					{isFolder && isExpanded && node.children && node.children.length > 0 && (
						<div role="group" className="relative">
							{renderNodes(node.children, depth + 1, node.id)}
						</div>
					)}
				</div>
			);
		});
	};

	return (
		<div
			data-xrx-file-tree=""
			className={`flex min-w-0 flex-col overflow-hidden ${bordered ? `border border-(--border)/12 bg-(--foreground)/25 backdrop-blur-md ${TREE_OUTER_SHAPES[shape]}` : ''} ${className}`.trim()}>
			{(title || searchable) && (
				<div className={`flex flex-col gap-2 ${bordered ? 'border-b border-(--border)/10 px-3 py-2' : 'pb-2'}`}>
					{title && <span className="text-xs font-bold uppercase tracking-wider text-(--text-muted)">{title}</span>}
					{searchable && (
						<div className={`flex items-center gap-2 border border-(--border)/12 bg-(--background)/55 px-2.5 py-1.5 ${TREE_ROW_SHAPES[shape]}`}>
							<Search className="h-3.5 w-3.5 shrink-0 text-(--text-muted)" aria-hidden="true" />
							<Input
								bare
								variant="search"
								aria-label="Filter files"
								placeholder={searchPlaceholder}
								value={query}
								onChange={(e) => setQuery(e.target.value)}
								className="min-w-0 flex-1 bg-transparent text-xs text-(--text) outline-none placeholder:text-(--text-muted)/70"
							/>
							{query && (
								<Button size="icon-xs" variant="secondary" ghost shape={shape} aria-label="Clear file filter" onClick={() => setQuery('')}>
									<X className="h-3 w-3" aria-hidden="true" />
								</Button>
							)}
						</div>
					)}
				</div>
			)}

			<ScrollArea orientation="vertical" visibility="hover" size="sm" shape={shape} frameless focusable={false} style={maxHeight ? { maxHeight } : undefined} className="w-full">
				<div role="tree" aria-label={ariaLabel} className={`flex flex-col gap-0.5 ${bordered ? 'p-2' : ''}`}>
					{filteredNodes.length === 0 ? (
						<div className="py-6 text-center text-xs text-(--text-muted)">{emptyMessage}</div>
					) : (
						renderNodes(filteredNodes, 1, null)
					)}
				</div>
			</ScrollArea>
		</div>
	);
}
