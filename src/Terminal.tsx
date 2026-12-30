/** @format */

'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, CornerDownLeft, Search, Terminal as TerminalIcon, Trash2, WrapText, X } from 'lucide-react';
import { useSafeTheme } from '@xernerx/react-providers';
import { Badge, Button, Divider, Input, Kbd, ScrollArea, Tooltip } from '@xernerx/react-ui';

export type TerminalLineType = 'stdout' | 'stderr' | 'command' | 'info' | 'success' | 'warning' | 'system';
export type TerminalStatus = 'idle' | 'running' | 'success' | 'error';
export type TerminalSize = 'sm' | 'md' | 'lg';
export type TerminalShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface TerminalLine {
	id?: string;
	text: string;
	type?: TerminalLineType;
	timestamp?: string;
	prefix?: string;
	/** Optional identifier grouping consecutive multi-line output from the same call (e.g. stack traces, BuildKit steps) */
	groupId?: string;
}

export interface TerminalProps {
	/** Structured output lines rendered inside the terminal stream */
	lines?: readonly TerminalLine[];
	/** Raw multiline string alternative to `lines` */
	output?: string;
	/** Title displayed in the header bar */
	title?: React.ReactNode;
	/** Optional working directory pill shown beside the title */
	cwd?: string;
	/** Optional custom middle/left header slot (e.g. Process | Deploy switcher) */
	headerSlot?: React.ReactNode;
	/** Optional custom action controls rendered beside built-in toolbar buttons (e.g. Download .log, Reconnect) */
	headerActions?: React.ReactNode;
	/** Prompt token displayed before command lines and the interactive input */
	prompt?: string;
	/** Optional status badge in the titlebar */
	status?: TerminalStatus;
	/** Typography and spacing scale */
	size?: TerminalSize;
	/** Corner geometry; inherits ThemeProvider shape when omitted */
	shape?: TerminalShape;
	/** Stretch vertically to fill its parent flex/grid container (`flex-1 min-h-0`) instead of using `maxHeight` */
	fill?: boolean;
	/** Max height of the scrollable log viewport when `fill` is false (default `'22rem'`) */
	maxHeight?: string;
	/** Parse ANSI SGR escape sequences into XSS-safe React color/style spans (default `true`) */
	ansi?: boolean;
	/** Show tabular line numbers along the gutter */
	showLineNumbers?: boolean;
	/** Show line timestamps when present */
	showTimestamps?: boolean;
	/** Enable live search filter toolbar */
	searchable?: boolean;
	/** Show copy-all button (default `true`) */
	copyable?: boolean;
	/** Show hover per-line copy buttons (default `true`) */
	copyLine?: boolean;
	/** Show clear button calling `onClear` */
	clearable?: boolean;
	/** Callback triggered by the clear button */
	onClear?: () => void;
	/** Automatically scroll to newest output line on update (default `true`) */
	autoScroll?: boolean;
	/** Soft-wrap long lines instead of horizontal scrolling */
	wrapLines?: boolean;
	/** Render interactive command prompt input bar */
	interactive?: boolean;
	/** Callback fired when submitting a command via Enter */
	onCommand?: (command: string) => void;
	/** Disable interactive input while executing */
	disabled?: boolean;
	/** Placeholder for interactive input */
	placeholder?: string;
	/** Shown when there are no output lines */
	emptyMessage?: string;
	/** Accessible region label */
	ariaLabel?: string;
	className?: string;
}

const VALID_SHAPES: ReadonlySet<string> = new Set(['square', 'sharp', 'soft', 'rounded', 'deep', 'squircle', 'pill', 'bevel', 'chamfer']);

const TERMINAL_SHAPES: Record<TerminalShape, string> = {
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

const TERMINAL_SIZES: Record<TerminalSize, { text: string; pad: string; prompt: string }> = {
	sm: { text: 'text-xs leading-relaxed', pad: 'px-3 py-2.5', prompt: 'text-xs' },
	md: { text: 'text-[0.8125rem] leading-relaxed', pad: 'px-4 py-3', prompt: 'text-[0.8125rem]' },
	lg: { text: 'text-sm leading-relaxed', pad: 'px-5 py-4', prompt: 'text-sm' },
};

const LINE_CLASSES: Record<TerminalLineType, string> = {
	stdout: 'text-(--text)',
	stderr: 'text-(--accent-red)',
	command: 'font-semibold text-(--accent)',
	info: 'text-sky-400',
	success: 'text-(--accent-green)',
	warning: 'text-(--accent-orange)',
	system: 'text-(--text-muted) italic',
};

const STATUS_META: Record<Exclude<TerminalStatus, 'idle'>, { label: string; variant: 'primary' | 'success' | 'danger' }> = {
	running: { label: 'Running', variant: 'primary' },
	success: { label: 'Done', variant: 'success' },
	error: { label: 'Failed', variant: 'danger' },
};

// Standard & bright ANSI SGR palette tuned for dark & light surfaces
const ANSI_STANDARD_COLORS: Record<number, string> = {
	0: '#52525b',
	1: '#ef4444',
	2: '#22c55e',
	3: '#eab308',
	4: '#3b82f6',
	5: '#a855f7',
	6: '#06b6d4',
	7: '#e4e4e7',
};

const ANSI_BRIGHT_COLORS: Record<number, string> = {
	0: '#71717a',
	1: '#f87171',
	2: '#4ade80',
	3: '#facc15',
	4: '#60a5fa',
	5: '#c084fc',
	6: '#22d3ee',
	7: '#fafafa',
};

// Strip OSC / CSI escape sequences cleanly for plain-text copy and search matching
const ANSI_STRIP_REGEX = /\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b\[[0-?]*[ -/]*[@-~]/g;
const ANSI_SGR_REGEX = /\x1b\[([0-9;]*)m/g;

function ansi256ToHex(n: number): string | undefined {
	if (!Number.isInteger(n) || n < 0 || n > 255) return undefined;
	if (n < 8) return ANSI_STANDARD_COLORS[n];
	if (n < 16) return ANSI_BRIGHT_COLORS[n - 8];
	if (n >= 232) {
		const gray = 8 + (n - 232) * 10;
		return `rgb(${gray}, ${gray}, ${gray})`;
	}
	const idx = n - 16;
	const levels = [0, 95, 135, 175, 215, 255];
	const r = levels[Math.floor(idx / 36) % 6];
	const g = levels[Math.floor(idx / 6) % 6];
	const b = levels[idx % 6];
	return `rgb(${r}, ${g}, ${b})`;
}

export function stripAnsi(text: string): string {
	return text.replace(ANSI_STRIP_REGEX, '');
}

interface AnsiStyleState {
	fg?: string;
	bg?: string;
	bold?: boolean;
	dim?: boolean;
	italic?: boolean;
	underline?: boolean;
}

interface AnsiSegment {
	text: string;
	style: AnsiStyleState;
}

function parseAnsiSegments(input: string): AnsiSegment[] {
	// First strip non-SGR control sequences (OSC hyperlinks, cursor moves, etc.)
	const cleaned = input.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b\[[0-?]*[ -/]*[@-ln-~]/g, '');
	if (!cleaned.includes('\x1b[')) return [{ text: cleaned, style: {} }];

	const segments: AnsiSegment[] = [];
	let state: AnsiStyleState = {};
	let lastIndex = 0;

	ANSI_SGR_REGEX.lastIndex = 0;
	let match: RegExpExecArray | null;
	while ((match = ANSI_SGR_REGEX.exec(cleaned)) !== null) {
		if (match.index > lastIndex) {
			segments.push({ text: cleaned.slice(lastIndex, match.index), style: { ...state } });
		}
		const rawCodes = match[1] ?? '';
		const codes = rawCodes === '' ? [0] : rawCodes.split(';').map((c) => Number.parseInt(c || '0', 10));
		let i = 0;
		while (i < codes.length) {
			const code = codes[i];
			if (code === 0) state = {};
			else if (code === 1) state.bold = true;
			else if (code === 2) state.dim = true;
			else if (code === 3) state.italic = true;
			else if (code === 4) state.underline = true;
			else if (code === 22) {
				state.bold = false;
				state.dim = false;
			} else if (code === 23) state.italic = false;
			else if (code === 24) state.underline = false;
			else if (code === 39) state.fg = undefined;
			else if (code === 49) state.bg = undefined;
			else if (code >= 30 && code <= 37) state.fg = ANSI_STANDARD_COLORS[code - 30];
			else if (code >= 90 && code <= 97) state.fg = ANSI_BRIGHT_COLORS[code - 90];
			else if (code >= 40 && code <= 47) state.bg = ANSI_STANDARD_COLORS[code - 40];
			else if (code >= 100 && code <= 107) state.bg = ANSI_BRIGHT_COLORS[code - 100];
			else if ((code === 38 || code === 48) && codes[i + 1] === 5 && codes[i + 2] !== undefined) {
				const resolved = ansi256ToHex(codes[i + 2]!);
				if (code === 38) state.fg = resolved;
				else state.bg = resolved;
				i += 2;
			} else if ((code === 38 || code === 48) && codes[i + 1] === 2 && codes[i + 4] !== undefined) {
				const r = Math.min(255, Math.max(0, codes[i + 2]!));
				const g = Math.min(255, Math.max(0, codes[i + 3]!));
				const b = Math.min(255, Math.max(0, codes[i + 4]!));
				const resolved = `rgb(${r}, ${g}, ${b})`;
				if (code === 38) state.fg = resolved;
				else state.bg = resolved;
				i += 4;
			}
			i += 1;
		}
		lastIndex = ANSI_SGR_REGEX.lastIndex;
	}

	if (lastIndex < cleaned.length) {
		segments.push({ text: cleaned.slice(lastIndex), style: { ...state } });
	}
	return segments.length > 0 ? segments : [{ text: '', style: {} }];
}

function renderAnsiText(text: string, ansi: boolean): React.ReactNode {
	if (!ansi || !text.includes('\x1b')) return ansi ? text : stripAnsi(text);
	const segments = parseAnsiSegments(text);
	return segments.map((seg, idx) => {
		const { fg, bg, bold, dim, italic, underline } = seg.style;
		if (!fg && !bg && !bold && !dim && !italic && !underline) {
			return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
		}
		return (
			<span
				key={idx}
				style={{
					color: fg,
					backgroundColor: bg,
					fontWeight: bold ? 700 : undefined,
					opacity: dim ? 0.6 : undefined,
					fontStyle: italic ? 'italic' : undefined,
					textDecoration: underline ? 'underline' : undefined,
				}}
				className={bg ? 'rounded-[0.125rem] px-0.5' : undefined}>
				{seg.text}
			</span>
		);
	});
}

interface LineBlock {
	key: string;
	grouped: boolean;
	lines: TerminalLine[];
	startIndex: number;
}

function groupConsecutiveLines(lines: readonly TerminalLine[]): LineBlock[] {
	const blocks: LineBlock[] = [];
	for (let i = 0; i < lines.length; i += 1) {
		const line = lines[i]!;
		const prevBlock = blocks[blocks.length - 1];
		if (line.groupId && prevBlock?.grouped && prevBlock.lines[0]?.groupId === line.groupId) {
			prevBlock.lines.push(line);
		} else {
			blocks.push({
				key: line.groupId ? `grp-${line.groupId}-${i}` : (line.id ?? `ln-${i}-${line.text.slice(0, 16)}`),
				grouped: Boolean(line.groupId),
				lines: [line],
				startIndex: i,
			});
		}
	}
	return blocks;
}

/**
 * XSS-safe, Xernerx-themed Terminal output stream and optional interactive command prompt
 * with ANSI SGR color parsing, `fill` mode, header slots, hover per-line copy, multi-line
 * `groupId` grouping, history (`↑` / `↓`), search filter, wrap toggle, copy, clear, and auto-scroll.
 */
export function Terminal({
	lines,
	output,
	title = 'Terminal',
	cwd,
	headerSlot,
	headerActions,
	prompt = '$',
	status = 'idle',
	size: explicitSize,
	shape: explicitShape,
	fill = false,
	maxHeight = '22rem',
	ansi = true,
	showLineNumbers = false,
	showTimestamps = false,
	searchable = false,
	copyable = true,
	copyLine = true,
	clearable = false,
	onClear,
	autoScroll = true,
	wrapLines: initialWrap = false,
	interactive = false,
	onCommand,
	disabled = false,
	placeholder = 'Type a command…',
	emptyMessage = 'Waiting for output…',
	ariaLabel = 'Terminal',
	className = '',
}: TerminalProps) {
	const { controlSize, shape: themeShape } = useSafeTheme();
	const size: TerminalSize = explicitSize === 'sm' || explicitSize === 'md' || explicitSize === 'lg' ? explicitSize : controlSize;
	const resolvedShape = explicitShape ?? themeShape;
	const shape: TerminalShape = resolvedShape && VALID_SHAPES.has(resolvedShape) ? resolvedShape : 'squircle';
	const sizeSpec = TERMINAL_SIZES[size];

	const [wrapLines, setWrapLines] = useState(initialWrap);
	const [query, setQuery] = useState('');
	const [showSearch, setShowSearch] = useState(false);
	const [copied, setCopied] = useState(false);
	const [copiedLineKey, setCopiedLineKey] = useState<string | null>(null);
	const [commandInput, setCommandInput] = useState('');
	const [history, setHistory] = useState<string[]>([]);
	const [historyIdx, setHistoryIdx] = useState<number | null>(null);
	const endRef = useRef<HTMLDivElement>(null);
	const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const lineCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		setWrapLines(initialWrap);
	}, [initialWrap]);

	useEffect(() => {
		return () => {
			if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
			if (lineCopyTimerRef.current) clearTimeout(lineCopyTimerRef.current);
		};
	}, []);

	const normalizedLines = useMemo<TerminalLine[]>(() => {
		if (lines) return [...lines];
		if (!output) return [];
		return output.split(/\r?\n/).map((text, idx) => ({ id: `line-${idx}`, text, type: 'stdout' }));
	}, [lines, output]);

	const visibleLines = useMemo(() => {
		const trimmed = query.trim().toLowerCase();
		if (!trimmed) return normalizedLines;
		return normalizedLines.filter(
			(line) => stripAnsi(line.text).toLowerCase().includes(trimmed) || (line.prefix ?? '').toLowerCase().includes(trimmed)
		);
	}, [normalizedLines, query]);

	const blocks = useMemo(() => groupConsecutiveLines(visibleLines), [visibleLines]);

	useEffect(() => {
		if (!autoScroll) return;
		endRef.current?.scrollIntoView?.({ block: 'end', behavior: 'auto' });
	}, [autoScroll, normalizedLines.length]);

	const formatPlainLine = (line: TerminalLine) =>
		`${line.type === 'command' ? `${prompt} ` : line.prefix ? `${line.prefix} ` : ''}${stripAnsi(line.text)}`;

	const handleCopy = async () => {
		const plain = visibleLines.map(formatPlainLine).join('\n');
		try {
			await navigator.clipboard?.writeText(plain);
		} catch {}
		setCopied(true);
		if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
		copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
	};

	const handleCopyBlock = async (key: string, blockLines: readonly TerminalLine[]) => {
		const plain = blockLines.map(formatPlainLine).join('\n');
		try {
			await navigator.clipboard?.writeText(plain);
		} catch {}
		setCopiedLineKey(key);
		if (lineCopyTimerRef.current) clearTimeout(lineCopyTimerRef.current);
		lineCopyTimerRef.current = setTimeout(() => setCopiedLineKey((prev) => (prev === key ? null : prev)), 1500);
	};

	const submitCommand = () => {
		const trimmed = commandInput.trim();
		if (!trimmed || disabled) return;
		setHistory((prev) => [trimmed, ...prev.filter((item) => item !== trimmed)].slice(0, 50));
		setHistoryIdx(null);
		setCommandInput('');
		onCommand?.(trimmed);
	};

	const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Enter') {
			e.preventDefault();
			submitCommand();
			return;
		}
		if (e.key === 'ArrowUp' && history.length > 0) {
			e.preventDefault();
			const nextIdx = historyIdx === null ? 0 : Math.min(history.length - 1, historyIdx + 1);
			setHistoryIdx(nextIdx);
			setCommandInput(history[nextIdx] ?? '');
			return;
		}
		if (e.key === 'ArrowDown' && historyIdx !== null) {
			e.preventDefault();
			if (historyIdx <= 0) {
				setHistoryIdx(null);
				setCommandInput('');
			} else {
				const nextIdx = historyIdx - 1;
				setHistoryIdx(nextIdx);
				setCommandInput(history[nextIdx] ?? '');
			}
		}
	};

	const statusMeta = status !== 'idle' ? STATUS_META[status] : null;

	return (
		<div
			role="region"
			aria-label={typeof title === 'string' ? title : ariaLabel}
			data-xrx-terminal=""
			data-status={status}
			data-fill={fill ? 'true' : undefined}
			className={`flex min-w-0 flex-col overflow-hidden border border-(--border)/14 bg-(--background)/95 text-(--text) shadow-sm backdrop-blur-md ${
				fill ? 'h-full min-h-0 flex-1' : ''
			} ${TERMINAL_SHAPES[shape]} ${className}`.trim()}>
			<div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-(--border)/12 bg-(--foreground)/45 px-3.5 py-2">
				<div className="flex min-w-0 flex-wrap items-center gap-2">
					<TerminalIcon className="h-3.5 w-3.5 shrink-0 text-(--accent)" aria-hidden="true" />
					<span className="truncate text-xs font-semibold text-(--text)">{title}</span>
					{cwd && (
						<Badge variant="muted" size="sm" shape={shape} className="hidden max-w-44 truncate font-mono sm:inline-flex">
							{cwd}
						</Badge>
					)}
					{statusMeta && (
						<Badge variant={statusMeta.variant} size="sm" shape={shape} dot>
							{statusMeta.label}
						</Badge>
					)}
					{headerSlot && <div className="flex min-w-0 items-center gap-1.5">{headerSlot}</div>}
				</div>

				<div className="flex shrink-0 items-center gap-1">
					{headerActions}
					{searchable && (
						<Tooltip content="Filter output" position="top" shape={shape}>
							<Button
								size="icon-xs"
								variant={showSearch ? 'primary' : 'secondary'}
								ghost={!showSearch}
								shape={shape}
								aria-label="Filter terminal output"
								aria-pressed={showSearch}
								onClick={() => {
									setShowSearch((prev) => {
										if (prev) setQuery('');
										return !prev;
									});
								}}>
								<Search className="h-3.5 w-3.5" aria-hidden="true" />
							</Button>
						</Tooltip>
					)}
					<Tooltip content={wrapLines ? 'Disable line wrap' : 'Wrap lines'} position="top" shape={shape}>
						<Button
							size="icon-xs"
							variant={wrapLines ? 'primary' : 'secondary'}
							ghost={!wrapLines}
							shape={shape}
							aria-label="Toggle line wrapping"
							aria-pressed={wrapLines}
							onClick={() => setWrapLines((w) => !w)}>
							<WrapText className="h-3.5 w-3.5" aria-hidden="true" />
						</Button>
					</Tooltip>
					{copyable && (
						<Tooltip content={copied ? 'Copied!' : 'Copy output'} position="top" shape={shape}>
							<Button size="icon-xs" variant="secondary" ghost shape={shape} aria-label={copied ? 'Copied output' : 'Copy terminal output'} onClick={handleCopy}>
								{copied ? <Check className="h-3.5 w-3.5 text-(--accent-green)" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
							</Button>
						</Tooltip>
					)}
					{clearable && onClear && (
						<Tooltip content="Clear terminal" position="top" shape={shape}>
							<Button size="icon-xs" variant="secondary" ghost shape={shape} aria-label="Clear terminal" onClick={onClear}>
								<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
							</Button>
						</Tooltip>
					)}
				</div>
			</div>

			{searchable && showSearch && (
				<div className="flex shrink-0 items-center gap-2 border-b border-(--border)/10 bg-(--foreground)/25 px-3 py-1.5">
					<Search className="h-3.5 w-3.5 shrink-0 text-(--text-muted)" aria-hidden="true" />
					<Input
						bare
						variant="search"
						aria-label="Filter lines"
						placeholder="Filter logs…"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						className="min-w-0 flex-1 bg-transparent font-mono text-xs text-(--text) outline-none placeholder:text-(--text-muted)/70"
					/>
					{query && (
						<Button size="icon-xs" variant="secondary" ghost shape={shape} aria-label="Clear filter" onClick={() => setQuery('')}>
							<X className="h-3 w-3" aria-hidden="true" />
						</Button>
					)}
					<span className="shrink-0 font-mono text-[0.6875rem] tabular-nums text-(--text-muted)">
						{visibleLines.length}/{normalizedLines.length}
					</span>
				</div>
			)}

			<ScrollArea
				orientation="both"
				visibility="hover"
				size="sm"
				shape={shape}
				frameless
				focusable={false}
				style={fill ? undefined : { maxHeight }}
				className={`w-full ${fill ? 'min-h-0 flex-1' : ''}`.trim()}>
				<div role="log" aria-live="polite" className={`font-mono ${sizeSpec.text} ${sizeSpec.pad} min-h-[4rem]`}>
					{visibleLines.length === 0 ? (
						<div className="flex items-center justify-center py-6 text-xs text-(--text-muted)">{query.trim() ? `No lines matching "${query.trim()}"` : emptyMessage}</div>
					) : (
						<div className="flex flex-col gap-0.5">
							{blocks.map((block) => {
								const isCopied = copiedLineKey === block.key;
								const isMultiLineGroup = block.grouped && block.lines.length > 1;
								return (
									<div
										key={block.key}
										data-line-group={isMultiLineGroup ? block.lines[0]?.groupId : undefined}
										className={`group/line relative flex items-start gap-2 rounded-[0.25rem] px-1 -mx-1 transition-colors hover:bg-(--foreground)/35 ${
											isMultiLineGroup ? 'border-l-2 border-(--accent)/45 pl-2' : ''
										}`}>
										<div className="flex min-w-0 flex-1 flex-col gap-0.5">
											{block.lines.map((line, offset) => {
												const type = line.type ?? 'stdout';
												const lineNumber = block.startIndex + offset + 1;
												return (
													<div
														key={line.id ?? `${block.key}-${offset}`}
														data-line-type={type}
														className={`flex items-baseline gap-2.5 ${wrapLines ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'}`}>
														{showLineNumbers && (
															<span aria-hidden="true" className="w-7 shrink-0 select-none text-right text-[0.6875rem] tabular-nums text-(--text-muted)/45">
																{lineNumber}
															</span>
														)}
														{showTimestamps && line.timestamp && (
															<span className={`shrink-0 select-none text-[0.6875rem] tabular-nums text-(--text-muted)/60 ${offset > 0 && isMultiLineGroup ? 'opacity-0' : ''}`}>
																{line.timestamp}
															</span>
														)}
														<span className={`min-w-0 flex-1 ${LINE_CLASSES[type]}`}>
															{type === 'command' && (
																<span aria-hidden="true" className="mr-1.5 select-none text-(--accent)/75">
																	{prompt}
																</span>
															)}
															{line.prefix && <span className="mr-1.5 select-none font-bold text-(--text-muted)">{line.prefix}</span>}
															{renderAnsiText(line.text, ansi)}
														</span>
													</div>
												);
											})}
										</div>
										{copyLine && (
											<Button
												size="icon-xs"
												variant="secondary"
												ghost
												shape={shape}
												aria-label={isCopied ? 'Copied line' : isMultiLineGroup ? 'Copy grouped lines' : 'Copy line'}
												onClick={() => handleCopyBlock(block.key, block.lines)}
												className={`mt-0.5 h-5! w-5! shrink-0 transition-opacity ${
													isCopied ? 'opacity-100' : 'opacity-0 group-hover/line:opacity-100 focus-visible:opacity-100'
												}`}>
												{isCopied ? <Check className="h-3 w-3 text-(--accent-green)" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
											</Button>
										)}
									</div>
								);
							})}
							<div ref={endRef} />
						</div>
					)}
				</div>
			</ScrollArea>

			{interactive && (
				<>
					<Divider variant="muted" size="sm" />
					<div className="flex shrink-0 items-center gap-2 bg-(--foreground)/30 px-3.5 py-2">
						<span aria-hidden="true" className={`shrink-0 select-none font-mono font-bold text-(--accent) ${sizeSpec.prompt}`}>
							{prompt}
						</span>
						<Input
							bare
							aria-label="Terminal command"
							disabled={disabled}
							value={commandInput}
							onChange={(e) => {
								setCommandInput(e.target.value);
								if (historyIdx !== null) setHistoryIdx(null);
							}}
							onKeyDown={handleInputKeyDown}
							placeholder={placeholder}
							className={`min-w-0 flex-1 bg-transparent font-mono text-(--text) outline-none placeholder:text-(--text-muted)/60 disabled:opacity-50 ${sizeSpec.prompt}`}
						/>
						<Kbd size="sm" shape={shape} className="hidden sm:inline-flex">
							Enter
						</Kbd>
						<Button size="icon-xs" variant="primary" shape={shape} disabled={disabled || !commandInput.trim()} aria-label="Run command" onClick={submitCommand}>
							<CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
						</Button>
					</div>
				</>
			)}
		</div>
	);
}
