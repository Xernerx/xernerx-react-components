/** @format */

'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json';
import typescript from 'react-syntax-highlighter/dist/esm/languages/prism/typescript';
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx';
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript';
import jsx from 'react-syntax-highlighter/dist/esm/languages/prism/jsx';
import css from 'react-syntax-highlighter/dist/esm/languages/prism/css';
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python';
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash';
import markup from 'react-syntax-highlighter/dist/esm/languages/prism/markup';
import markdown from 'react-syntax-highlighter/dist/esm/languages/prism/markdown';
import { oneLight, vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Check, Code2, Copy, Eye, FileCode2, FileText, Image as ImageIcon, Link2, Pencil, Terminal, X } from 'lucide-react';
import { useSafeLocale, useSafeTheme } from '@xernerx/react-providers';
import { Button, Input } from '@xernerx/react-ui';

SyntaxHighlighter.registerLanguage('json', json);
SyntaxHighlighter.registerLanguage('typescript', typescript);
SyntaxHighlighter.registerLanguage('ts', typescript);
SyntaxHighlighter.registerLanguage('tsx', tsx);
SyntaxHighlighter.registerLanguage('javascript', javascript);
SyntaxHighlighter.registerLanguage('js', javascript);
SyntaxHighlighter.registerLanguage('jsx', jsx);
SyntaxHighlighter.registerLanguage('css', css);
SyntaxHighlighter.registerLanguage('python', python);
SyntaxHighlighter.registerLanguage('py', python);
SyntaxHighlighter.registerLanguage('bash', bash);
SyntaxHighlighter.registerLanguage('sh', bash);
SyntaxHighlighter.registerLanguage('shell', bash);
SyntaxHighlighter.registerLanguage('html', markup);
SyntaxHighlighter.registerLanguage('markup', markup);
SyntaxHighlighter.registerLanguage('svg', markup);
SyntaxHighlighter.registerLanguage('markdown', markdown);
SyntaxHighlighter.registerLanguage('md', markdown);

const IconMap: Record<string, React.ElementType> = {
	javascript: FileCode2,
	js: FileCode2,
	typescript: FileCode2,
	ts: FileCode2,
	tsx: FileCode2,
	jsx: FileCode2,
	css: Code2,
	python: FileCode2,
	py: FileCode2,
	json: Code2,
	bash: Terminal,
	sh: Terminal,
	shell: Terminal,
	terminal: Terminal,
	pnpm: Terminal,
	npm: Terminal,
	yarn: Terminal,
	bun: Terminal,
	html: Code2,
	markup: Code2,
	markdown: FileText,
	md: FileText,
	svg: ImageIcon,
	link: Link2,
	url: Link2,
	txt: FileText,
	text: FileText,
};

export interface CodeDiagnostic {
	/** 1-based line number inside `tab.code`. */
	line: number;
	/** Optional 1-based column number for highlighting the offending token. */
	column?: number;
	/** Optional character length of the offending token (defaults to `1` when `column` is set). */
	length?: number;
	/** Concise human-readable diagnostic message shown inline next to the line. */
	message: string;
	severity?: 'error' | 'warning';
}

export interface CodeTab {
	id?: string;
	label: string;
	language: string;
	code: string;
	icon?: React.ElementType;
	preview?: React.ReactNode;
	/** Optional custom rendered view replacing the raw code/editor body (e.g. rendered <Markdown /> for a docs tab) */
	render?: React.ReactNode;
	dirty?: boolean;
	closable?: boolean;
	readOnly?: boolean;
	/** Optional inline diagnostics (errors/warnings) rendered in the tab bar, gutter, and inline on the affected line. */
	diagnostics?: CodeDiagnostic[];
}

export interface CodeBlockProps {
	tabs: CodeTab[];
	defaultIndex?: number;
	activeId?: string;
	preview?: React.ReactNode;
	previewLabel?: string;
	/** Always render in live syntax-highlighted edit mode (no view/edit toggle). */
	edit?: boolean;
	/** Render with a View / Edit toggle in the header so users can switch modes. */
	editable?: boolean;
	/** Show a VS Code-style line number index gutter (alias: `lineNumbers`). */
	index?: boolean;
	/** Alias for `index` — show a VS Code-style line numbers gutter. */
	lineNumbers?: boolean;
	/** Fill the parent container edge-to-edge without an outer rounded card border. */
	fill?: boolean;
	/** Optional extra actions rendered in the header bar beside Copy. */
	headerActions?: React.ReactNode;
	/** Optional breadcrumb or sub-header strip between the tab bar and code area. */
	subHeader?: React.ReactNode;
	/** Optional bottom status bar (e.g. VS Code status line). */
	statusBar?: React.ReactNode;
	className?: string;
	onTabChange?: (tab: CodeTab, index: number) => void;
	onTabClose?: (tab: CodeTab, index: number) => void;
	onChange?: (code: string, tab: CodeTab, index: number) => void;
	onSave?: (tab: CodeTab, index: number) => void;
	onCursorChange?: (pos: { line: number; col: number }) => void;
}

const SHARED_CODE_STYLE: React.CSSProperties = {
	fontFamily: 'var(--font-cascadia), ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
	fontSize: '0.8125rem',
	lineHeight: '1.3125rem',
	tabSize: 2,
	MozTabSize: 2,
	letterSpacing: '0rem',
	wordSpacing: '0rem',
	fontVariantLigatures: 'none',
	fontFeatureSettings: '"liga" 0, "calt" 0',
};

const CODE_TAG_PROPS = { style: { ...SHARED_CODE_STYLE, display: 'block' } } as const;

const EDIT_FILL_STYLE: React.CSSProperties = {
	...SHARED_CODE_STYLE,
	display: 'block',
	boxSizing: 'border-box',
	margin: 0,
	border: 0,
	padding: '1rem',
	background: 'transparent',
	minWidth: '100%',
	width: 'max-content',
	minHeight: '100%',
	whiteSpace: 'pre',
	overflow: 'visible',
};

const EDIT_AUTO_STYLE: React.CSSProperties = {
	...EDIT_FILL_STYLE,
	padding: '1rem 1rem 1.5rem 1rem',
};

const VIEW_FILL_STYLE: React.CSSProperties = {
	...SHARED_CODE_STYLE,
	display: 'block',
	boxSizing: 'border-box',
	margin: 0,
	border: 0,
	padding: '1rem',
	background: 'transparent',
	whiteSpace: 'pre',
};

const VIEW_AUTO_STYLE: React.CSSProperties = {
	...VIEW_FILL_STYLE,
	padding: '1rem 1rem 1.5rem 1rem',
};

const DEAD_THEME_KEY_RE =
	/(::selection|::-moz-selection|prism-previewer|rainbow-braces|code-toolbar|diff-highlight|command-line|line-numbers|line-highlight|token\.(?:tab|cr|lf|space)|:not\(pre\)|^div\.|^pre\[id\]|\.language-markdown)/;

function sanitizePrismTheme(base: Record<string, React.CSSProperties>): Record<string, React.CSSProperties> {
	const next: Record<string, React.CSSProperties> = {};
	for (const [key, value] of Object.entries(base)) {
		if (!value) continue;
		if (DEAD_THEME_KEY_RE.test(key)) continue;
		if (key === 'pre[class*="language-"]' || key === 'code[class*="language-"]') {
			const {
				fontFamily: _ff,
				fontSize: _fs,
				lineHeight: _lh,
				tabSize: _ts,
				MozTabSize: _mts,
				OTabSize: _ots,
				padding: _p,
				margin: _m,
				background: _bg,
				borderRadius: _br,
				letterSpacing: _ls,
				wordSpacing: _ws,
				overflow: _ov,
				textShadow: _tsh,
				...rest
			} = value as Record<string, unknown>;
			next[key] = {
				...(rest as React.CSSProperties),
				...SHARED_CODE_STYLE,
				background: 'transparent',
			};
			continue;
		}
		if (typeof value === 'object' && 'textShadow' in value) {
			const { textShadow: _tsh, ...rest } = value as Record<string, unknown>;
			next[key] = rest as React.CSSProperties;
		} else {
			next[key] = value;
		}
	}
	return next;
}

const PRISM_DARK_STYLE = sanitizePrismTheme(vscDarkPlus);
const PRISM_LIGHT_STYLE = sanitizePrismTheme(oneLight);

const HighlightedCode = React.memo(function HighlightedCode({
	code,
	language,
	style,
	customStyle,
	preTag,
}: {
	code: string;
	language: string;
	style: Record<string, React.CSSProperties>;
	customStyle: React.CSSProperties;
	preTag?: 'pre';
}) {
	return (
		<SyntaxHighlighter language={language} style={style} PreTag={preTag} CodeTag="code" customStyle={customStyle} codeTagProps={CODE_TAG_PROPS}>
			{code}
		</SyntaxHighlighter>
	);
});

function getTabIcon(tab: CodeTab): React.ElementType {
	if (tab.icon) return tab.icon;
	const labelKey = tab.label.toLowerCase().trim();
	if (IconMap[labelKey]) return IconMap[labelKey];
	const langKey = tab.language.toLowerCase().trim();
	if (IconMap[langKey]) return IconMap[langKey];
	return Code2;
}

interface NormalizedLineDiagnostic {
	severity: 'error' | 'warning';
	column?: number;
	length?: number;
	message: string;
}

function groupDiagnosticsByLine(diagnostics: CodeDiagnostic[] | undefined, lineCount: number): Map<number, NormalizedLineDiagnostic> {
	const map = new Map<number, NormalizedLineDiagnostic>();
	if (!diagnostics || diagnostics.length === 0) return map;
	for (const diag of diagnostics) {
		if (!Number.isFinite(diag.line)) continue;
		const line = Math.max(1, Math.min(lineCount, Math.round(diag.line)));
		const severity = diag.severity === 'warning' ? 'warning' : 'error';
		const existing = map.get(line);
		if (!existing) {
			map.set(line, {
				severity,
				column: diag.column,
				length: diag.length,
				message: diag.message,
			});
		} else {
			existing.severity = existing.severity === 'error' || severity === 'error' ? 'error' : 'warning';
			if (existing.column === undefined && diag.column !== undefined) {
				existing.column = diag.column;
				existing.length = diag.length;
			}
			if (!existing.message.includes(diag.message)) {
				existing.message = `${existing.message} · ${diag.message}`;
			}
		}
	}
	return map;
}

function getTabDiagnosticSeverity(tab: CodeTab): 'error' | 'warning' | null {
	if (!tab.diagnostics || tab.diagnostics.length === 0) return null;
	return tab.diagnostics.some((d) => (d.severity ?? 'error') === 'error') ? 'error' : 'warning';
}

function computeCursorPos(text: string, selectionStart: number): { line: number; col: number } {
	const before = text.slice(0, selectionStart);
	const lines = before.split('\n');
	return {
		line: lines.length,
		col: (lines[lines.length - 1]?.length ?? 0) + 1,
	};
}

export function CodeBlock({
	tabs,
	defaultIndex = 0,
	activeId,
	preview,
	previewLabel = 'Preview',
	edit = false,
	editable = false,
	index,
	lineNumbers = false,
	fill = false,
	headerActions,
	subHeader,
	statusBar,
	className = '',
	onTabChange,
	onTabClose,
	onChange,
	onSave,
	onCursorChange,
}: CodeBlockProps) {
	const { t } = useSafeLocale();
	const { resolvedTheme, shape: themeShape } = useSafeTheme();
	const outerShapeClass =
		themeShape === 'square'
			? 'rounded-none'
			: themeShape === 'sharp'
				? 'rounded-[0.125rem]'
				: themeShape === 'soft'
					? 'rounded-[0.5rem]'
					: themeShape === 'bevel' || themeShape === 'chamfer'
						? 'rounded-[0.875rem] [corner-shape:bevel]'
						: themeShape === 'squircle'
								? 'rounded-[1.125rem] [corner-shape:squircle]'
								: themeShape === 'deep'
									? 'rounded-[1.25rem]'
									: themeShape === 'pill'
										? 'rounded-3xl'
										: '';
	const chipShapeClass =
		themeShape === 'square'
			? 'rounded-none'
			: themeShape === 'sharp'
				? 'rounded-[0.0625rem]'
				: themeShape === 'soft'
					? 'rounded-[0.25rem]'
					: themeShape === 'bevel' || themeShape === 'chamfer'
						? 'rounded-[0.25rem] [corner-shape:bevel]'
						: themeShape === 'squircle'
							? 'rounded-[0.5rem] [corner-shape:squircle]'
							: themeShape === 'deep'
								? 'rounded-[0.5rem]'
								: 'rounded-full';
	const innerBoxStyle = fill
		? undefined
		: themeShape === 'rounded'
			? { borderRadius: 'var(--xrx-inner-radius, 1rem)' }
			: undefined;
	const [internalIndex, setInternalIndex] = useState<number>(() => (defaultIndex >= 0 && defaultIndex < tabs.length ? defaultIndex : 0));
	const [mode, setMode] = useState<'view' | 'edit'>(edit ? 'edit' : 'view');
	const [copied, setCopied] = useState(false);

	const textareaRef = useRef<HTMLTextAreaElement | null>(null);
	const highlightScrollRef = useRef<HTMLDivElement | null>(null);
	const diagScrollRef = useRef<HTMLDivElement | null>(null);
	const gutterRef = useRef<HTMLDivElement | null>(null);
	const lastCursorRef = useRef<{ line: number; col: number }>({ line: -1, col: -1 });

	useEffect(() => {
		if (edit) setMode('edit');
		else if (!editable) setMode('view');
	}, [edit, editable]);

	const activeIndex = useMemo(() => {
		if (activeId !== undefined) {
			const idx = tabs.findIndex((tab) => tab.id === activeId);
			if (idx !== -1) return idx;
		}
		if (internalIndex >= 0 && internalIndex < tabs.length) return internalIndex;
		return 0;
	}, [activeId, internalIndex, tabs]);

	const isMultiLanguageBlock = useMemo(() => {
		if (activeId !== undefined || edit || editable) return false;
		if (!tabs || tabs.length <= 1) return false;
		const langs = tabs.map((tab) => tab.language.toLowerCase().trim()).filter(Boolean);
		return langs.length === tabs.length && new Set(langs).size === tabs.length;
	}, [tabs, activeId, edit, editable]);

	useEffect(() => {
		if (!isMultiLanguageBlock || typeof window === 'undefined') return;
		try {
			const stored = window.localStorage.getItem('xernerx-pref-lang');
			if (stored) {
				const matchIndex = tabs.findIndex((tab) => tab.language.toLowerCase() === stored.toLowerCase());
				if (matchIndex !== -1) setInternalIndex(matchIndex);
			}
		} catch {}

		const listener = (e: Event) => {
			const ce = e as CustomEvent<string>;
			if (ce.detail) {
				const matchIndex = tabs.findIndex((tab) => tab.language.toLowerCase() === ce.detail.toLowerCase());
				if (matchIndex !== -1) setInternalIndex(matchIndex);
			}
		};

		window.addEventListener('xernerx-lang-change', listener);
		return () => window.removeEventListener('xernerx-lang-change', listener);
	}, [tabs, isMultiLanguageBlock]);

	const activeTab = tabs[activeIndex] ?? tabs[0];
	const activeCode = activeTab?.code ?? '';
	const activeDiagnostics = activeTab?.diagnostics;
	const codeLines = useMemo(() => activeCode.split('\n'), [activeCode]);
	const lineCount = Math.max(1, codeLines.length);
	const diagnosticsByLine = useMemo(() => groupDiagnosticsByLine(activeDiagnostics, lineCount), [activeDiagnostics, lineCount]);
	const hasDiagnostics = diagnosticsByLine.size > 0;
	const editCodeString = useMemo(() => `${activeCode}\n`, [activeCode]);

	if (!tabs || tabs.length === 0 || !activeTab) return null;

	const activePreview = activeTab.preview ?? preview;
	const isEditingNow = !activeTab.readOnly && !activeTab.render && (edit || (editable && mode === 'edit'));

	const handleTabClick = (index: number) => {
		setInternalIndex(index);
		setCopied(false);
		const tab = tabs[index];
		if (!tab) return;
		onTabChange?.(tab, index);
		if (isMultiLanguageBlock && typeof window !== 'undefined') {
			try {
				window.localStorage.setItem('xernerx-pref-lang', tab.language);
			} catch {}
			window.dispatchEvent(new CustomEvent('xernerx-lang-change', { detail: tab.language }));
		}
	};

	const handleCopy = () => {
		void navigator.clipboard?.writeText(activeTab.code);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	const syncScroll = () => {
		const ta = textareaRef.current;
		if (!ta) return;
		if (highlightScrollRef.current) {
			highlightScrollRef.current.scrollTop = ta.scrollTop;
			highlightScrollRef.current.scrollLeft = ta.scrollLeft;
		}
		if (diagScrollRef.current) {
			diagScrollRef.current.scrollTop = ta.scrollTop;
		}
		if (gutterRef.current) {
			gutterRef.current.scrollTop = ta.scrollTop;
		}
	};

	const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
			e.preventDefault();
			onSave?.(activeTab, activeIndex);
			return;
		}
		if (e.key === 'Tab') {
			e.preventDefault();
			const el = e.currentTarget;
			const start = el.selectionStart;
			const end = el.selectionEnd;
			const next = `${activeTab.code.slice(0, start)}\t${activeTab.code.slice(end)}`;
			onChange?.(next, activeTab, activeIndex);
			requestAnimationFrame(() => {
				el.selectionStart = el.selectionEnd = start + 1;
				onCursorChange?.(computeCursorPos(next, start + 1));
			});
		}
	};

	const emitCursor = (el: HTMLTextAreaElement) => {
		if (!onCursorChange) return;
		const next = computeCursorPos(el.value, el.selectionStart);
		if (lastCursorRef.current.line === next.line && lastCursorRef.current.col === next.col) return;
		lastCursorRef.current = next;
		onCursorChange(next);
	};

	const showIndex = Boolean(index ?? lineNumbers);
	const prismStyle = resolvedTheme === 'light' ? PRISM_LIGHT_STYLE : PRISM_DARK_STYLE;
	const codePaddingTop = '1rem';
	const codePaddingBottom = fill ? '1rem' : '1.5rem';

	const renderTokenHighlightLayer = () =>
		hasDiagnostics ? (
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 overflow-hidden"
				style={{ ...SHARED_CODE_STYLE, paddingTop: codePaddingTop, paddingBottom: codePaddingBottom, paddingLeft: '1rem', paddingRight: '1rem' }}>
				{codeLines.map((lineText, i) => {
					const diag = diagnosticsByLine.get(i + 1);
					if (!diag || !diag.column || diag.column < 1) {
						return (
							<div key={i + 1} style={{ height: SHARED_CODE_STYLE.lineHeight }}>
								{' '}
							</div>
						);
					}
					const startIdx = Math.max(0, diag.column - 1);
					const spanLen = Math.max(1, diag.length ?? 1);
					const before = lineText.slice(0, startIdx);
					const token = lineText.slice(startIdx, startIdx + spanLen) || ' ';
					const isWarn = diag.severity === 'warning';
					return (
						<div key={i + 1} style={{ height: SHARED_CODE_STYLE.lineHeight, whiteSpace: 'pre' }}>
							<span className="invisible">{before}</span>
							<span
								data-code-diagnostic-token={i + 1}
								className={
									isWarn
										? 'rounded-[0.125rem] bg-(--accent-yellow)/18 text-transparent underline decoration-wavy decoration-(--accent-yellow) underline-offset-[0.2rem]'
										: 'rounded-[0.125rem] bg-(--accent-red)/18 text-transparent underline decoration-wavy decoration-(--accent-red) underline-offset-[0.2rem]'
								}>
								{token}
							</span>
						</div>
					);
				})}
			</div>
		) : null;

	const renderInlineDiagnosticLayer = (ref?: React.RefObject<HTMLDivElement | null>) =>
		hasDiagnostics ? (
			<div
				ref={ref}
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 overflow-hidden"
				style={{ ...SHARED_CODE_STYLE, paddingTop: codePaddingTop, paddingBottom: codePaddingBottom }}>
				{codeLines.map((lineText, i) => {
					const lineNum = i + 1;
					const diag = diagnosticsByLine.get(lineNum);
					if (!diag) {
						return <div key={lineNum} style={{ height: SHARED_CODE_STYLE.lineHeight }} />;
					}
					const isWarn = diag.severity === 'warning';
					return (
						<div
							key={lineNum}
							data-code-diagnostic-line={lineNum}
							className={`flex max-w-full items-center overflow-hidden pl-4 pr-3 ${
								isWarn
									? 'bg-(--accent-yellow)/10 shadow-[inset_0.125rem_0_0_var(--accent-yellow)]'
									: 'bg-(--accent-red)/12 shadow-[inset_0.125rem_0_0_var(--accent-red)]'
							}`}
							style={{ height: SHARED_CODE_STYLE.lineHeight }}>
							<span className="invisible min-w-0 shrink overflow-hidden whitespace-pre" style={SHARED_CODE_STYLE}>
								{lineText}
							</span>
							<span
								data-code-diagnostic-message={lineNum}
								className={`ml-3 inline-flex max-w-[60%] shrink-0 items-center truncate rounded-[0.25rem] border px-1.5 text-[0.6875rem] font-medium leading-[1.05rem] ${
									isWarn
										? 'border-(--accent-yellow)/35 bg-(--background)/95 text-(--accent-yellow)'
										: 'border-(--accent-red)/35 bg-(--background)/95 text-(--accent-red)'
								}`}>
								{`← ${diag.message}`}
							</span>
						</div>
					);
				})}
			</div>
		) : null;

	const renderGutterLines = () =>
		Array.from({ length: lineCount }, (_, i) => {
			const lineNum = i + 1;
			const diag = diagnosticsByLine.get(lineNum);
			const isWarn = diag?.severity === 'warning';
			return (
				<div
					key={lineNum}
					title={diag?.message}
					className={
						diag
							? isWarn
								? 'bg-(--accent-yellow)/16 px-3 font-semibold tabular-nums text-(--accent-yellow) shadow-[inset_0.125rem_0_0_var(--accent-yellow)]'
								: 'bg-(--accent-red)/16 px-3 font-semibold tabular-nums text-(--accent-red) shadow-[inset_0.125rem_0_0_var(--accent-red)]'
							: 'px-3 tabular-nums'
					}>
					{lineNum}
				</div>
			);
		});

	const codeBody = activeTab.render ? (
		<div className={`flex-1 min-h-0 overflow-auto p-5 ${fill ? 'bg-(--background)/75' : ''}`}>{activeTab.render}</div>
	) : isEditingNow ? (
		<div className="relative flex flex-1 min-h-0 overflow-hidden bg-(--background)/75">
			{showIndex && (
				<div
					ref={gutterRef}
					aria-hidden="true"
					className="select-none overflow-hidden border-r border-(--border)/10 bg-(--foreground)/25 text-right text-(--text-muted)/55 shrink-0"
					style={{ ...SHARED_CODE_STYLE, paddingTop: codePaddingTop, paddingBottom: codePaddingBottom }}>
					{renderGutterLines()}
				</div>
			)}
			<div className="relative flex-1 min-w-0 min-h-0 overflow-hidden">
				{/* Synchronized Prism syntax-highlight layer underneath */}
				<div ref={highlightScrollRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
					<div className="relative min-h-full min-w-full w-max">
						{renderTokenHighlightLayer()}
						<HighlightedCode code={editCodeString} language={activeTab.language} style={prismStyle} preTag="pre" customStyle={fill ? EDIT_FILL_STYLE : EDIT_AUTO_STYLE} />
					</div>
				</div>

				{/* Vertical-scroll-synced diagnostic bands and inline pills (always readable without horizontal scrolling) */}
				{renderInlineDiagnosticLayer(diagScrollRef)}

				{/* Transparent editable textarea overlay aligned 1:1 with the Prism layer */}
				<Input
					ref={textareaRef}
					bare
					variant="textarea"
					value={activeTab.code}
					onChange={(e) => {
						onChange?.(e.target.value, activeTab, activeIndex);
						emitCursor(e.target as HTMLTextAreaElement);
					}}
					onScroll={syncScroll as unknown as React.UIEventHandler<HTMLInputElement | HTMLTextAreaElement>}
					onKeyDown={handleTextareaKeyDown as unknown as React.KeyboardEventHandler<HTMLInputElement | HTMLTextAreaElement>}
					onKeyUp={(e) => emitCursor(e.currentTarget as HTMLTextAreaElement)}
					onClick={(e) => emitCursor(e.currentTarget as HTMLTextAreaElement)}
					spellCheck={false}
					autoCapitalize="off"
					autoComplete="off"
					autoCorrect="off"
					{...({ wrap: 'off' } as Record<string, string>)}
					className={`relative z-10 block h-full w-full resize-none ${fill ? 'overflow-auto' : 'overflow-x-auto overflow-y-hidden'} border-0 rounded-none bg-transparent text-transparent caret-(--accent) selection:bg-(--accent)/25 focus:outline-none focus:ring-0`}
					style={{
						...SHARED_CODE_STYLE,
						display: 'block',
						boxSizing: 'border-box',
						margin: 0,
						border: 0,
						padding: fill ? '1rem' : '1rem 1rem 1.5rem 1rem',
						whiteSpace: 'pre',
						minHeight: fill ? '100%' : '16.25rem',
					}}
				/>
			</div>
		</div>
	) : (
		<div className={`flex flex-1 min-h-0 ${fill ? 'overflow-auto bg-(--background)/75' : 'overflow-x-auto overflow-y-hidden'}`}>
			{showIndex && (
				<div
					aria-hidden="true"
					className="select-none border-r border-(--border)/10 bg-(--foreground)/25 text-right text-(--text-muted)/55 shrink-0"
					style={{ ...SHARED_CODE_STYLE, paddingTop: codePaddingTop, paddingBottom: codePaddingBottom }}>
					{renderGutterLines()}
				</div>
			)}
			<div className="relative flex-1 min-w-0">
				{renderTokenHighlightLayer()}
				{renderInlineDiagnosticLayer()}
				<HighlightedCode code={activeCode} language={activeTab.language} style={prismStyle} customStyle={fill ? VIEW_FILL_STYLE : VIEW_AUTO_STYLE} />
			</div>
		</div>
	);

	return (
		<div className={`flex flex-col ${fill ? 'h-full flex-1 min-h-0' : ''} ${className}`} style={fill ? undefined : { gap: 'calc(var(--ui-gap) * 0.75)' }}>
			{activePreview && (
				<div
					className={`flex flex-wrap items-center justify-between overflow-hidden border border-(--border)/10 bg-(--background)/50 ${outerShapeClass}`}
					style={{
						...(themeShape === 'rounded' ? { borderRadius: 'var(--xrx-inner-radius, 1rem)' } : undefined),
						padding: 'calc(var(--ui-gap) * 0.75)',
						gap: 'calc(var(--ui-gap) * 0.5)',
					}}>
					<span className="shrink-0 text-xs font-semibold text-(--text-muted)">{previewLabel}</span>
					<div className="flex max-w-full flex-wrap items-center justify-center overflow-x-auto" style={{ gap: 'calc(var(--ui-gap) * 0.5)' }}>
						{activePreview}
					</div>
				</div>
			)}

			<div
				data-codeblock-shape={themeShape}
				className={`relative flex flex-col overflow-hidden ${
					fill ? 'flex-1 min-h-0 bg-transparent' : `border border-(--border)/10 bg-(--background)/92 ${outerShapeClass}`
				}`}
				style={innerBoxStyle}>
				<div className="flex items-center justify-between border-b border-(--border)/10 bg-(--foreground)/40 shrink-0">
					<div className="flex items-center overflow-x-auto no-scrollbar">
						{tabs.map((tab, idx) => {
							const Icon = getTabIcon(tab);
							const isActive = idx === activeIndex;
							const diagSeverity = getTabDiagnosticSeverity(tab);
							const firstDiagMessage = tab.diagnostics?.[0]?.message;
							return (
								<div
									key={tab.id || idx}
									className={`group/tab flex items-center border-b-2 border-r border-(--border)/10 transition-colors ${
										isActive ? 'border-b-(--accent) bg-(--background)/80 text-(--text)' : 'border-b-transparent text-(--text-muted) hover:bg-(--background)/40 hover:text-(--text)'
									}`}>
									<Button
										variant="unstyled"
										focusRing="inset"
										type="button"
										onClick={() => handleTabClick(idx)}
										className="flex items-center gap-2 whitespace-nowrap px-3.5 py-2.5 text-xs font-medium">
										<Icon size={14} className={diagSeverity === 'error' ? 'text-(--accent-red)' : diagSeverity === 'warning' ? 'text-(--accent-yellow)' : isActive ? 'text-(--accent)' : 'opacity-70'} />
										<span className={`font-mono ${diagSeverity === 'error' ? 'text-(--accent-red)' : diagSeverity === 'warning' ? 'text-(--accent-yellow)' : ''}`}>{tab.label}</span>
										{diagSeverity ? (
											<span
												data-code-diagnostic-dot={diagSeverity}
												title={firstDiagMessage}
												className={`h-2 w-2 shrink-0 rounded-full ${diagSeverity === 'error' ? 'bg-(--accent-red)' : 'bg-(--accent-yellow)'}`}
											/>
										) : (
											tab.dirty && <span title="Unsaved changes" className="h-2 w-2 rounded-full bg-(--accent) shrink-0" />
										)}
									</Button>
									{tab.closable && onTabClose && (
										<Button
											variant="secondary"
											ghost
											size="icon-xs"
											focusRing="inset"
											type="button"
											onClick={(e) => {
												e.stopPropagation();
												onTabClose(tab, idx);
											}}
											aria-label={`Close ${tab.label}`}
											className={`mr-1.5 text-(--text-muted) hover:bg-(--foreground)/70 hover:text-(--text) ${
												isActive || tab.dirty ? 'opacity-75 hover:opacity-100' : 'opacity-0 group-hover/tab:opacity-75 hover:!opacity-100'
											}`}>
											<X size={12} />
										</Button>
									)}
								</div>
							);
						})}
					</div>

					<div className="flex items-center gap-1.5 px-2 shrink-0">
						{editable && !edit && !activeTab.readOnly && !activeTab.render && (
							<div className={`inline-flex items-center border border-(--border)/15 bg-(--background)/55 p-0.5 ${chipShapeClass}`}>
								<Button
									variant="unstyled"
									focusRing="inset"
									type="button"
									onClick={() => setMode('view')}
									className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[0.6875rem] font-semibold transition ${chipShapeClass} ${
										mode === 'view' ? 'bg-(--accent) text-(--accent-contrast)' : 'text-(--text-muted) hover:text-(--text)'
									}`}>
									<Eye size={11} /> View
								</Button>
								<Button
									variant="unstyled"
									focusRing="inset"
									type="button"
									onClick={() => setMode('edit')}
									className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[0.6875rem] font-semibold transition ${chipShapeClass} ${
										mode === 'edit' ? 'bg-(--accent) text-(--accent-contrast)' : 'text-(--text-muted) hover:text-(--text)'
									}`}>
									<Pencil size={11} /> Edit
								</Button>
							</div>
						)}
						{headerActions}
						<Button
							variant="unstyled"
							focusRing="inset"
							type="button"
							onClick={handleCopy}
							className={`flex shrink-0 items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-(--text-muted) transition-colors hover:bg-(--foreground)/60 hover:text-(--text) ${chipShapeClass}`}>
							{copied ? <Check size={13} className="text-(--accent)" /> : <Copy size={13} />}
							<span>{copied ? t('common.copied') : t('common.copy')}</span>
						</Button>
					</div>
				</div>

				{subHeader}
				{codeBody}
				{statusBar}
			</div>
		</div>
	);
}
