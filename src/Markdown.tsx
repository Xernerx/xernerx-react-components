/** @format */

'use client';

import React, { useState } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import { Columns2, Eye, Pencil } from 'lucide-react';
import { Input } from '@xernerx/react-ui';

export type MarkdownMode = 'write' | 'split' | 'preview';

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
	className?: string;
	proseClassName?: string;
	components?: Components;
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
	className = '',
	proseClassName = '',
	components,
}: MarkdownProps) {
	const [internalMode, setInternalMode] = useState<MarkdownMode>(defaultMode);
	const activeMode = controlledMode ?? internalMode;
	const text = (value ?? content ?? children ?? '') || '';

	const setMode = (next: MarkdownMode) => {
		setInternalMode(next);
		onModeChange?.(next);
	};

	const mergedComponents: Components = {
		a: ({ node: _node, className: linkClass, ...props }) => (
			<a target="_blank" rel="noopener noreferrer" className={`font-medium text-(--accent) underline-offset-4 hover:underline ${linkClass ?? ''}`.trim()} {...props} />
		),
		img: ({ node: _node, className: imgClass, alt, ...props }) => (
			<img alt={alt || 'Embedded image'} className={`my-3 max-h-[540px] max-w-full rounded-2xl border border-(--border)/15 bg-(--background)/60 shadow-sm ${imgClass ?? ''}`.trim()} {...props} />
		),
		...components,
	};

	const previewBlock = (
		<div className={`prose max-w-none break-words text-sm leading-relaxed text-(--text) ${proseClassName}`.trim()}>
			{text.trim() ? <ReactMarkdown components={mergedComponents}>{text}</ReactMarkdown> : <p className="text-xs italic text-(--text-muted)">{emptyText}</p>}
		</div>
	);

	if (!editable) {
		return <div className={className}>{previewBlock}</div>;
	}

	return (
		<div className={`flex flex-col gap-2 ${className}`.trim()}>
			<div className="flex flex-wrap items-center justify-between gap-2">
				{label ? <div className="text-sm font-semibold text-(--text)">{label}</div> : <span />}
				<div className="inline-flex items-center gap-1 rounded-2xl border border-(--border)/10 bg-(--foreground)/35 p-1 backdrop-blur-md">
					{(
						[
							{ id: 'write', label: 'Write', Icon: Pencil },
							{ id: 'split', label: 'Split', Icon: Columns2 },
							{ id: 'preview', label: 'Preview', Icon: Eye },
						] as const
					).map(({ id, label: btnLabel, Icon }) => {
						const active = activeMode === id;
						return (
							<button
								key={id}
								type="button"
								onClick={() => setMode(id)}
								className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold transition-colors ${
									active ? 'bg-(--accent) text-(--accent-contrast)' : 'text-(--text-muted) hover:text-(--text)'
								}`}>
								<Icon className="h-3.5 w-3.5" />
								<span>{btnLabel}</span>
							</button>
						);
					})}
				</div>
			</div>

			<div className={activeMode === 'split' ? 'grid grid-cols-1 gap-3 md:grid-cols-2' : 'flex flex-col'}>
				{activeMode !== 'preview' && (
					<Input variant="textarea" value={text} onChange={(e) => onChange?.(e.target.value)} placeholder={placeholder} rows={rows} maxLength={maxLength} required={required} />
				)}
				{activeMode !== 'write' && <div className="rounded-2xl border border-(--border)/10 bg-(--background)/50 p-4">{previewBlock}</div>}
			</div>
		</div>
	);
}
