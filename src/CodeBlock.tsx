/** @format */

'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json';
import typescript from 'react-syntax-highlighter/dist/esm/languages/prism/typescript';
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript';
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python';
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash';
import markup from 'react-syntax-highlighter/dist/esm/languages/prism/markup';
import markdown from 'react-syntax-highlighter/dist/esm/languages/prism/markdown';
import { oneLight, vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Check, Code2, Copy, Eye, FileCode2, FileText, Image as ImageIcon, Link2, Pencil, Terminal, X } from 'lucide-react';
import { useOptionalDictionary, useOptionalTheme } from '@xernerx/react-providers';

SyntaxHighlighter.registerLanguage('json', json);
SyntaxHighlighter.registerLanguage('typescript', typescript);
SyntaxHighlighter.registerLanguage('ts', typescript);
SyntaxHighlighter.registerLanguage('javascript', javascript);
SyntaxHighlighter.registerLanguage('js', javascript);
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

export interface CodeTab {
	id?: string;
	label: string;
	language: string;
	code: string;
	icon?: React.ElementType;
	preview?: React.ReactNode;
	dirty?: boolean;
	closable?: boolean;
	readOnly?: boolean;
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
	/** Show a VS Code-style line numbers gutter. */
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
	fontSize: '13px',
	lineHeight: '21px',
	tabSize: 2,
	letterSpacing: '0px',
};

function getTabIcon(tab: CodeTab): React.ElementType {
	if (tab.icon) return tab.icon;
	const labelKey = tab.label.toLowerCase().trim();
	if (IconMap[labelKey]) return IconMap[labelKey];
	const langKey = tab.language.toLowerCase().trim();
	if (IconMap[langKey]) return IconMap[langKey];
	return Code2;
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
	const { t } = useOptionalDictionary();
	const { resolvedTheme } = useOptionalTheme();
	const [internalIndex, setInternalIndex] = useState<number>(() => (defaultIndex >= 0 && defaultIndex < tabs.length ? defaultIndex : 0));
	const [mode, setMode] = useState<'view' | 'edit'>(edit ? 'edit' : 'view');
	const [copied, setCopied] = useState(false);

	const textareaRef = useRef<HTMLTextAreaElement | null>(null);
	const highlightScrollRef = useRef<HTMLDivElement | null>(null);
	const gutterRef = useRef<HTMLDivElement | null>(null);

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

	if (!tabs || tabs.length === 0) return null;

	const activeTab = tabs[activeIndex] || tabs[0]!;
	const activePreview = activeTab.preview ?? preview;
	const isEditingNow = !activeTab.readOnly && (edit || (editable && mode === 'edit'));
	const lineCount = Math.max(1, activeTab.code.split('\n').length);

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
		onCursorChange?.(computeCursorPos(el.value, el.selectionStart));
	};

	const prismStyle = resolvedTheme === 'light' ? oneLight : vscDarkPlus;

	const codeBody = isEditingNow ? (
		<div className="relative flex flex-1 min-h-0 overflow-hidden bg-(--background)/75">
			{lineNumbers && (
				<div
					ref={gutterRef}
					aria-hidden="true"
					className="select-none overflow-hidden border-r border-(--border)/10 bg-(--foreground)/25 py-4 pr-3 pl-3 text-right text-(--text-muted)/55 shrink-0"
					style={SHARED_CODE_STYLE}>
					{Array.from({ length: lineCount }, (_, i) => (
						<div key={i + 1}>{i + 1}</div>
					))}
				</div>
			)}
			<div className="relative flex-1 min-w-0 min-h-0 overflow-hidden">
				{/* Synchronized Prism syntax-highlight layer underneath */}
				<div ref={highlightScrollRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
					<SyntaxHighlighter
						language={activeTab.language}
						style={prismStyle}
						PreTag="pre"
						CodeTag="code"
						customStyle={{
							...SHARED_CODE_STYLE,
							margin: 0,
							padding: '1rem',
							background: 'transparent',
							minHeight: '100%',
							whiteSpace: 'pre',
							overflow: 'visible',
						}}
						codeTagProps={{ style: SHARED_CODE_STYLE }}>
						{`${activeTab.code}\n`}
					</SyntaxHighlighter>
				</div>

				{/* Transparent editable textarea overlay aligned 1:1 with the Prism layer */}
				<textarea
					ref={textareaRef}
					value={activeTab.code}
					onChange={(e) => {
						onChange?.(e.target.value, activeTab, activeIndex);
						emitCursor(e.target);
					}}
					onScroll={syncScroll}
					onKeyDown={handleTextareaKeyDown}
					onKeyUp={(e) => emitCursor(e.currentTarget)}
					onClick={(e) => emitCursor(e.currentTarget)}
					spellCheck={false}
					autoCapitalize="off"
					autoComplete="off"
					autoCorrect="off"
					wrap="off"
					className="relative z-10 h-full w-full resize-none overflow-auto border-0 rounded-none bg-transparent p-4 text-transparent caret-(--accent) selection:bg-(--accent)/25 focus:outline-none focus:ring-0"
					style={{
						...SHARED_CODE_STYLE,
						whiteSpace: 'pre',
						minHeight: fill ? '100%' : '260px',
					}}
				/>
			</div>
		</div>
	) : (
		<div className={`flex flex-1 min-h-0 overflow-auto ${fill ? 'bg-(--background)/75' : ''}`}>
			{lineNumbers && (
				<div
					aria-hidden="true"
					className="select-none border-r border-(--border)/10 bg-(--foreground)/25 py-4 pr-3 pl-3 text-right text-(--text-muted)/55 shrink-0"
					style={SHARED_CODE_STYLE}>
					{Array.from({ length: lineCount }, (_, i) => (
						<div key={i + 1}>{i + 1}</div>
					))}
				</div>
			)}
			<div className="flex-1 min-w-0">
				<SyntaxHighlighter
					language={activeTab.language}
					style={prismStyle}
					customStyle={{
						...SHARED_CODE_STYLE,
						margin: 0,
						padding: '1rem',
						background: 'transparent',
						whiteSpace: 'pre',
					}}
					codeTagProps={{ style: SHARED_CODE_STYLE }}>
					{activeTab.code}
				</SyntaxHighlighter>
			</div>
		</div>
	);

	return (
		<div className={`flex flex-col ${fill ? 'h-full flex-1 min-h-0' : ''} ${className}`} style={fill ? undefined : { gap: 'calc(var(--ui-gap) * 0.75)' }}>
			{activePreview && (
				<div
					className="flex flex-wrap items-center justify-between overflow-hidden rounded-2xl border border-(--border)/10 bg-(--background)/50"
					style={{ padding: 'calc(var(--ui-gap) * 0.75)', gap: 'calc(var(--ui-gap) * 0.5)' }}>
					<span className="shrink-0 text-xs font-semibold text-(--text-muted)">{previewLabel}</span>
					<div className="flex max-w-full flex-wrap items-center justify-center overflow-x-auto" style={{ gap: 'calc(var(--ui-gap) * 0.5)' }}>
						{activePreview}
					</div>
				</div>
			)}

			<div
				className={`relative flex flex-col overflow-hidden ${
					fill ? 'flex-1 min-h-0 bg-transparent' : 'rounded-2xl border border-(--border)/10 bg-(--background)/80 backdrop-blur-md'
				}`}>
				<div className="flex items-center justify-between border-b border-(--border)/10 bg-(--foreground)/40 shrink-0">
					<div className="flex items-center overflow-x-auto no-scrollbar">
						{tabs.map((tab, idx) => {
							const Icon = getTabIcon(tab);
							const isActive = idx === activeIndex;
							return (
								<div
									key={tab.id || idx}
									className={`group/tab flex items-center border-b-2 border-r border-(--border)/10 transition-colors ${
										isActive ? 'border-b-(--accent) bg-(--background)/80 text-(--text)' : 'border-b-transparent text-(--text-muted) hover:bg-(--background)/40 hover:text-(--text)'
									}`}>
									<button
										type="button"
										onClick={() => handleTabClick(idx)}
										className="flex cursor-pointer items-center gap-2 whitespace-nowrap px-3.5 py-2.5 text-xs font-medium outline-none">
										<Icon size={14} className={isActive ? 'text-(--accent)' : 'opacity-70'} />
										<span className="font-mono">{tab.label}</span>
										{tab.dirty && <span title="Unsaved changes" className="h-2 w-2 rounded-full bg-(--accent) shrink-0" />}
									</button>
									{tab.closable && onTabClose && (
										<button
											type="button"
											onClick={(e) => {
												e.stopPropagation();
												onTabClose(tab, idx);
											}}
											aria-label={`Close ${tab.label}`}
											className={`mr-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-md text-(--text-muted) transition hover:bg-(--foreground)/70 hover:text-(--text) ${
												isActive || tab.dirty ? 'opacity-75 hover:opacity-100' : 'opacity-0 group-hover/tab:opacity-75 hover:!opacity-100'
											}`}>
											<X size={12} />
										</button>
									)}
								</div>
							);
						})}
					</div>

					<div className="flex items-center gap-1.5 px-2 shrink-0">
						{editable && !edit && !activeTab.readOnly && (
							<div className="inline-flex items-center rounded-full border border-(--border)/15 bg-(--background)/55 p-0.5">
								<button
									type="button"
									onClick={() => setMode('view')}
									className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
										mode === 'view' ? 'bg-(--accent) text-(--accent-contrast)' : 'text-(--text-muted) hover:text-(--text)'
									}`}>
									<Eye size={11} /> View
								</button>
								<button
									type="button"
									onClick={() => setMode('edit')}
									className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
										mode === 'edit' ? 'bg-(--accent) text-(--accent-contrast)' : 'text-(--text-muted) hover:text-(--text)'
									}`}>
									<Pencil size={11} /> Edit
								</button>
							</div>
						)}
						{headerActions}
						<button
							type="button"
							onClick={handleCopy}
							className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-(--text-muted) transition-colors hover:bg-(--foreground)/60 hover:text-(--text)">
							{copied ? <Check size={13} className="text-(--accent)" /> : <Copy size={13} />}
							<span>{copied ? t('common.copied') : t('common.copy')}</span>
						</button>
					</div>
				</div>

				{subHeader}
				{codeBody}
				{statusBar}
			</div>
		</div>
	);
}
