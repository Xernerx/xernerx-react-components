/** @format */

'use client';

import React, { useState } from 'react';
import ReactMarkdown, { type Components, type Options } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Columns2, Eye, Pencil } from 'lucide-react';
import { useSafeTheme } from '@xernerx/react-providers';
import { Button, Input, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@xernerx/react-ui';

export type MarkdownMode = 'write' | 'split' | 'preview';
export type MarkdownShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

const VALID_SHAPES: ReadonlySet<string> = new Set(['square', 'sharp', 'soft', 'rounded', 'deep', 'squircle', 'pill', 'bevel', 'chamfer']);

const SURFACE_SHAPES: Record<MarkdownShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.5rem]',
	bevel: 'rounded-[0.875rem] [corner-shape:bevel]',
	chamfer: 'rounded-[0.875rem] [corner-shape:bevel]',
	rounded: 'rounded-2xl',
	deep: 'rounded-[1.5rem]',
	squircle: 'rounded-[1.125rem] [corner-shape:squircle]',
	pill: 'rounded-3xl',
};

const PILL_SHAPES: Record<MarkdownShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[1rem]',
	squircle: 'rounded-[0.75rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

export interface MarkdownProps {
	content?: string | null;
	value?: string | null;
	children?: string | null;
	editable?: boolean;
	mode?: MarkdownMode;
	defaultMode?: MarkdownMode;
	onModeChange?: (mode: MarkdownMode) => void;
	onChange?: (value: string) => void;
	label?: React.ReactNode;
	placeholder?: string;
	emptyText?: React.ReactNode;
	rows?: number;
	maxLength?: number;
	required?: boolean;
	shape?: MarkdownShape;
	className?: string;
	proseClassName?: string;
	components?: Components;
	remarkPlugins?: Options['remarkPlugins'];
}

export function Markdown({
	content,
	value,
	children,
	editable = false,
	mode: controlledMode,
	defaultMode = 'write',
	onModeChange,
	onChange,
	label,
	placeholder = 'Write markdown...',
	emptyText = 'Nothing to preview yet.',
	rows = 8,
	maxLength,
	required,
	shape: explicitShape,
	className = '',
	proseClassName = '',
	components,
	remarkPlugins,
}: MarkdownProps) {
	const { shape: themeShape } = useSafeTheme();
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: MarkdownShape = resolvedShapeInput && VALID_SHAPES.has(resolvedShapeInput) ? resolvedShapeInput : 'squircle';
	const surfaceShapeClass = SURFACE_SHAPES[shape];
	const pillShapeClass = PILL_SHAPES[shape];
	const [internalMode, setInternalMode] = useState<MarkdownMode>(defaultMode);
	const activeMode = controlledMode ?? internalMode;
	const text = (value ?? content ?? children ?? '') || '';

	const setMode = (next: MarkdownMode) => {
		setInternalMode(next);
		onModeChange?.(next);
	};

	const mergedComponents: Components = {
		a: ({ node: _node, ref: _ref, className: linkClass, ...props }) => (
			<Button
				variant="link"
				inline
				target="_blank"
				rel="noopener noreferrer"
				className={`font-medium ${linkClass ?? ''}`.trim()}
				{...(props as React.ComponentPropsWithoutRef<typeof Button>)}
			/>
		),
		img: ({ node: _node, className: imgClass, alt, ...props }) => (
			<img alt={alt || 'Embedded image'} className={`my-3 max-h-[33.75rem] max-w-full border border-(--border)/15 bg-(--background)/60 shadow-sm ${surfaceShapeClass} ${imgClass ?? ''}`.trim()} {...props} />
		),
		table: ({ node: _node, ref: _ref, border: _border, className: tableClass, ...props }) => (
			<Table size="sm" shape={shape} className={`my-3 text-xs ${tableClass ?? ''}`.trim()} {...props} />
		),
		thead: ({ node: _node, ref: _ref, className: theadClass, ...props }) => (
			<TableHead className={theadClass} {...props} />
		),
		tbody: ({ node: _node, ref: _ref, className: tbodyClass, ...props }) => (
			<TableBody className={tbodyClass} {...props} />
		),
		tr: ({ node: _node, ref: _ref, className: trClass, ...props }) => (
			<TableRow className={trClass} {...props} />
		),
		th: ({ node: _node, ref: _ref, align: thAlign, className: thClass, ...props }) => (
			<TableHeader
				align={thAlign === 'center' || thAlign === 'right' ? thAlign : 'left'}
				className={`whitespace-nowrap text-[0.6875rem] ${thClass ?? ''}`.trim()}
				{...props}
			/>
		),
		td: ({ node: _node, ref: _ref, align: tdAlign, scope: tdScope, className: tdClass, ...props }) => (
			<TableCell
				align={tdAlign === 'center' || tdAlign === 'right' ? tdAlign : 'left'}
				scope={tdScope === 'row' || tdScope === 'col' || tdScope === 'rowgroup' || tdScope === 'colgroup' ? tdScope : undefined}
				className={`align-top leading-relaxed ${tdClass ?? ''}`.trim()}
				{...props}
			/>
		),
		...components,
	};

	const activeRemarkPlugins = [remarkGfm, ...(remarkPlugins ?? [])];

	const previewBlock = (
		<div className={`prose max-w-none break-words text-sm leading-relaxed text-(--text) ${proseClassName}`.trim()}>
			{text.trim() ? (
				<ReactMarkdown remarkPlugins={activeRemarkPlugins} components={mergedComponents}>
					{text}
				</ReactMarkdown>
			) : (
				<p className="text-xs italic text-(--text-muted)">{emptyText}</p>
			)}
		</div>
	);

	if (!editable) {
		return (
			<div data-markdown-shape={shape} className={className}>
				{previewBlock}
			</div>
		);
	}

	return (
		<div data-markdown-shape={shape} className={`flex flex-col gap-2 ${className}`.trim()}>
			<div className="flex flex-wrap items-center justify-between gap-2">
				{label ? <div className="text-sm font-semibold text-(--text)">{label}</div> : <span />}
				<div className={`inline-flex items-center gap-1 border border-(--border)/10 bg-(--foreground)/35 p-1 backdrop-blur-md ${shape === 'pill' ? 'rounded-full' : surfaceShapeClass}`}>
					{(
						[
							{ id: 'write', label: 'Write', Icon: Pencil },
							{ id: 'split', label: 'Split', Icon: Columns2 },
							{ id: 'preview', label: 'Preview', Icon: Eye },
						] as const
					).map(({ id, label: btnLabel, Icon }) => {
						const active = activeMode === id;
						return (
							<Button
								key={id}
								variant="unstyled"
								focusRing="inset"
								type="button"
								aria-pressed={active}
								onClick={() => setMode(id)}
								className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold transition-colors ${pillShapeClass} ${
									active ? 'bg-(--accent) text-(--accent-contrast)' : 'text-(--text-muted) hover:text-(--text)'
								}`}>
								<Icon className="h-3.5 w-3.5" />
								<span>{btnLabel}</span>
							</Button>
						);
					})}
				</div>
			</div>

			<div className={activeMode === 'split' ? 'grid grid-cols-1 gap-3 md:grid-cols-2' : 'flex flex-col'}>
				{activeMode !== 'preview' && (
					<Input variant="textarea" shape={shape} value={text} onChange={(e) => onChange?.(e.target.value)} placeholder={placeholder} rows={rows} maxLength={maxLength} required={required} />
				)}
				{activeMode !== 'write' && <div className={`border border-(--border)/10 bg-(--background)/50 p-4 ${surfaceShapeClass}`}>{previewBlock}</div>}
			</div>
		</div>
	);
}
