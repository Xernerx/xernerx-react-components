/** @format */

'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertCircle, File as FileIcon, Image as ImageIcon, Trash2, UploadCloud } from 'lucide-react';
import { useSafeTheme } from '@xernerx/react-providers';
import { Badge, Button, type LabelPosition } from '@xernerx/react-ui';

export type FileUploadVariant = 'dropzone' | 'compact';
export type FileUploadSize = 'sm' | 'md' | 'lg';
export type FileUploadShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface FileUploadRejection {
	file: File;
	reason: 'type' | 'size' | 'maxFiles';
	message: string;
}

export interface FileUploadProps {
	/** Controlled list of selected files */
	files?: File[];
	/** Callback fired whenever files are added or removed */
	onFilesChange?: (files: File[]) => void;
	/** Callback fired when dropped/picked files fail accept, maxSize, or maxFiles checks */
	onReject?: (rejections: FileUploadRejection[]) => void;
	/** Layout mode: full dashed 'dropzone' (default) or single-row 'compact' */
	variant?: FileUploadVariant;
	/** Inherits density controlSize ('sm' | 'md' | 'lg') when omitted */
	size?: FileUploadSize;
	/** Corner geometry (default 'rounded') */
	shape?: FileUploadShape;
	/** Hide outer fill/border at rest */
	ghost?: boolean;
	/** Accepted MIME types or extensions (e.g. "image/*,.pdf") */
	accept?: string;
	/** Allow multiple files (default false) */
	multiple?: boolean;
	/** Maximum number of files allowed */
	maxFiles?: number;
	/** Maximum size per file in bytes */
	maxSize?: number;
	/** Show local image preview thumbnails for image/* files (default true) */
	showPreviews?: boolean;
	/** Optional field label (or pass as children) */
	label?: React.ReactNode;
	labelPosition?: LabelPosition;
	children?: React.ReactNode;
	/** Supporting hint text inside the dropzone */
	hint?: React.ReactNode;
	disabled?: boolean;
	required?: boolean;
	error?: boolean | string;
	className?: string;
}

function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function matchesAccept(file: File, accept?: string): boolean {
	if (!accept || !accept.trim()) return true;
	const rules = accept
		.split(',')
		.map((r) => r.trim().toLowerCase())
		.filter(Boolean);
	if (rules.length === 0) return true;
	const fileName = file.name.toLowerCase();
	const fileType = file.type.toLowerCase();
	return rules.some((rule) => {
		if (rule.startsWith('.')) return fileName.endsWith(rule);
		if (rule.endsWith('/*')) return fileType.startsWith(rule.slice(0, -1));
		return fileType === rule;
	});
}

const DROPZONE_SIZES: Record<FileUploadSize, string> = {
	sm: 'p-4 gap-2',
	md: 'p-6 gap-3',
	lg: 'p-8 gap-3.5',
};

const COMPACT_SIZES: Record<FileUploadSize, string> = {
	sm: 'min-h-8 px-2.5 py-1 text-xs gap-2',
	md: 'min-h-10 px-3 py-1.5 text-sm gap-2.5',
	lg: 'min-h-12 px-3.5 py-2 text-base gap-3',
};

const SHAPES: Record<FileUploadShape, Record<FileUploadSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.125rem]', md: 'rounded-[0.125rem]', lg: 'rounded-[0.1875rem]' },
	soft: { sm: 'rounded-[0.375rem]', md: 'rounded-[0.5rem]', lg: 'rounded-[0.5rem]' },
	bevel: { sm: 'rounded-[0.625rem] [corner-shape:bevel]', md: 'rounded-[0.875rem] [corner-shape:bevel]', lg: 'rounded-[1rem] [corner-shape:bevel]' },
	chamfer: { sm: 'rounded-[0.625rem] [corner-shape:bevel]', md: 'rounded-[0.875rem] [corner-shape:bevel]', lg: 'rounded-[1rem] [corner-shape:bevel]' },
	rounded: { sm: 'rounded-xl', md: 'rounded-2xl', lg: 'rounded-2xl' },
	deep: { sm: 'rounded-[1.25rem]', md: 'rounded-[1.5rem]', lg: 'rounded-[1.75rem]' },
	squircle: {
		sm: 'rounded-[0.9375rem] [corner-shape:squircle]',
		md: 'rounded-[1.25rem] [corner-shape:squircle]',
		lg: 'rounded-[1.5rem] [corner-shape:squircle]',
	},
	pill: { sm: 'rounded-2xl', md: 'rounded-3xl', lg: 'rounded-3xl' },
};

const ROW_SHAPES: Record<FileUploadShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.375rem]',
	bevel: 'rounded-[0.625rem] [corner-shape:bevel]',
	chamfer: 'rounded-[0.625rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[1rem]',
	squircle: 'rounded-[0.875rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

const ICON_SHAPES: Record<FileUploadShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[0.875rem]',
	squircle: 'rounded-[0.75rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

export function FileUpload({
	files: controlledFiles,
	onFilesChange,
	onReject,
	variant = 'dropzone',
	size: explicitSize,
	shape: explicitShape,
	ghost = false,
	accept,
	multiple = false,
	maxFiles,
	maxSize,
	showPreviews = true,
	label,
	children,
	hint,
	disabled = false,
	required = false,
	error,
	className = '',
}: FileUploadProps) {
	const { controlSize, shape: themeShape } = useSafeTheme();
	const size: FileUploadSize = explicitSize && explicitSize in DROPZONE_SIZES ? explicitSize : controlSize;
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: FileUploadShape = resolvedShapeInput && resolvedShapeInput in SHAPES ? resolvedShapeInput : 'squircle';
	const inputId = useId();
	const inputRef = useRef<HTMLInputElement>(null);

	const isControlled = controlledFiles !== undefined;
	const [internalFiles, setInternalFiles] = useState<File[]>([]);
	const activeFiles = isControlled ? controlledFiles : internalFiles;

	const [isDragging, setIsDragging] = useState(false);
	const [rejectionMessage, setRejectionMessage] = useState<string | null>(null);
	const [interacted, setInteracted] = useState(false);

	const previewUrls = useMemo(() => {
		if (!showPreviews || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return new Map<File, string>();
		const map = new Map<File, string>();
		for (const f of activeFiles) {
			if (f.type.startsWith('image/')) {
				try {
					map.set(f, URL.createObjectURL(f));
				} catch {}
			}
		}
		return map;
	}, [activeFiles, showPreviews]);

	useEffect(() => {
		return () => {
			if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
				for (const url of previewUrls.values()) {
					try {
						URL.revokeObjectURL(url);
					} catch {}
				}
			}
		};
	}, [previewUrls]);

	const emitFiles = (next: File[]) => {
		setInteracted(true);
		if (!isControlled) setInternalFiles(next);
		onFilesChange?.(next);
	};

	const processIncoming = (incomingList: FileList | File[]) => {
		if (disabled) return;
		const incoming = Array.from(incomingList);
		if (incoming.length === 0) return;

		const accepted: File[] = [];
		const rejections: FileUploadRejection[] = [];
		const baseList = multiple ? [...activeFiles] : [];
		const limit = multiple ? maxFiles : 1;

		for (const file of incoming) {
			if (!matchesAccept(file, accept)) {
				rejections.push({ file, reason: 'type', message: `"${file.name}" does not match allowed type (${accept}).` });
				continue;
			}
			if (maxSize !== undefined && file.size > maxSize) {
				rejections.push({ file, reason: 'size', message: `"${file.name}" exceeds the ${formatBytes(maxSize)} limit.` });
				continue;
			}
			if (limit !== undefined && baseList.length + accepted.length >= limit) {
				rejections.push({ file, reason: 'maxFiles', message: `Maximum of ${limit} file${limit === 1 ? '' : 's'} allowed.` });
				continue;
			}
			accepted.push(file);
		}

		if (rejections.length > 0) {
			setRejectionMessage(rejections[0].message);
			onReject?.(rejections);
		} else {
			setRejectionMessage(null);
		}

		if (accepted.length > 0) {
			emitFiles(multiple ? [...baseList, ...accepted] : accepted.slice(0, 1));
		}
	};

	const removeFile = (index: number) => {
		if (disabled) return;
		setRejectionMessage(null);
		emitFiles(activeFiles.filter((_, i) => i !== index));
	};

	const resolvedLabel = label ?? children;
	const isRequiredMissing = Boolean(required && activeFiles.length === 0);
	const showInvalid = Boolean(error) || Boolean(rejectionMessage) || (interacted && isRequiredMissing);
	const displayError = typeof error === 'string' && error.trim() ? error : rejectionMessage;

	const openPicker = () => {
		if (!disabled) inputRef.current?.click();
	};

	const borderSurface = showInvalid
		? 'border-(--accent-red)/75 bg-(--accent-red)/5 ring-2 ring-(--accent-red)/20'
		: isDragging
			? 'border-(--accent) bg-(--accent)/12 ring-2 ring-(--accent)/25'
			: ghost
				? 'border-transparent bg-transparent hover:bg-(--border)/10'
				: 'border-(--border)/25 bg-(--foreground)/25 hover:border-(--accent)/45 hover:bg-(--foreground)/35';

	return (
		<div data-fileupload-shape={shape} className={`flex w-full flex-col gap-2 ${className}`.trim()}>
			{resolvedLabel !== undefined && (
				<label
					htmlFor={inputId}
					className={`select-none text-xs font-semibold ${showInvalid ? 'text-(--accent-red)' : 'text-(--text-muted)'}`}>
					{resolvedLabel}
					{required && (
						<span className="ml-0.5 text-(--accent-red)" aria-hidden="true">
							*
						</span>
					)}
				</label>
			)}

			<input
				ref={inputRef}
				id={inputId}
				type="file"
				accept={accept}
				multiple={multiple}
				disabled={disabled}
				onChange={(e) => {
					if (e.target.files) processIncoming(e.target.files);
					e.target.value = '';
				}}
				className="sr-only"
			/>

			{variant === 'compact' ? (
				<div
					onDragOver={(e) => {
						e.preventDefault();
						if (!disabled) setIsDragging(true);
					}}
					onDragLeave={() => setIsDragging(false)}
					onDrop={(e) => {
						e.preventDefault();
						setIsDragging(false);
						processIncoming(e.dataTransfer.files);
					}}
					className={`flex w-full items-center justify-between border backdrop-blur-md transition-all ${COMPACT_SIZES[size]} ${SHAPES[shape][size]} ${borderSurface} ${
						disabled ? 'pointer-events-none opacity-50' : ''
					}`}>
					<div className="flex min-w-0 flex-1 items-center gap-2">
						<UploadCloud className="h-4 w-4 shrink-0 text-(--accent)" aria-hidden="true" />
						<span className="truncate text-(--text-muted)">
							{activeFiles.length === 0
								? (hint ?? 'Drop files here or browse...')
								: activeFiles.length === 1
									? `${activeFiles[0].name} (${formatBytes(activeFiles[0].size)})`
									: `${activeFiles.length} files selected`}
						</span>
					</div>
					<Button type="button" size={size === 'lg' ? 'md' : 'sm'} variant="secondary" shape={shape} disabled={disabled} onClick={openPicker}>
						Browse
					</Button>
				</div>
			) : (
				<div
					role="button"
					tabIndex={disabled ? -1 : 0}
					aria-disabled={disabled || undefined}
					onClick={openPicker}
					onKeyDown={(e) => {
						if (disabled) return;
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							openPicker();
						}
					}}
					onDragOver={(e) => {
						e.preventDefault();
						if (!disabled) setIsDragging(true);
					}}
					onDragLeave={() => setIsDragging(false)}
					onDrop={(e) => {
						e.preventDefault();
						setIsDragging(false);
						processIncoming(e.dataTransfer.files);
					}}
					className={`flex w-full cursor-pointer flex-col items-center justify-center border-2 border-dashed text-center backdrop-blur-md transition-all outline-none focus-visible:ring-2 focus-visible:ring-(--accent) ${DROPZONE_SIZES[size]} ${SHAPES[shape][size]} ${borderSurface} ${
						disabled ? 'pointer-events-none opacity-50' : ''
					}`}>
					<div className={`flex h-11 w-11 items-center justify-center border border-(--accent)/25 bg-(--accent)/12 text-(--accent) ${ICON_SHAPES[shape]}`}>
						<UploadCloud className="h-5 w-5" aria-hidden="true" />
					</div>
					<div className="flex flex-col gap-0.5">
						<span className="text-sm font-bold text-(--text)">{isDragging ? 'Drop files to upload' : 'Drag & drop files or click to browse'}</span>
						<span className="text-xs text-(--text-muted)">
							{hint ??
								[
									accept ? `Accepts ${accept}` : 'Any file type',
									maxSize ? `Max ${formatBytes(maxSize)}` : null,
									multiple && maxFiles ? `Up to ${maxFiles} files` : null,
								]
									.filter(Boolean)
									.join(' · ')}
						</span>
					</div>
				</div>
			)}

			{displayError && (
				<p role="alert" className="flex items-center gap-1.5 px-1 text-xs font-medium text-(--accent-red)">
					<AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
					<span>{displayError}</span>
				</p>
			)}

			{activeFiles.length > 0 && (
				<ul className="flex flex-col gap-1.5">
					{activeFiles.map((file, idx) => {
						const thumb = previewUrls.get(file);
						return (
							<li
								key={`${file.name}-${file.size}-${idx}`}
								className={`flex items-center justify-between gap-3 border border-(--border)/12 bg-(--foreground)/30 px-3 py-2 text-xs backdrop-blur-md ${ROW_SHAPES[shape]}`}>
								<div className="flex min-w-0 flex-1 items-center gap-2.5">
									{thumb ? (
										<img src={thumb} alt={file.name} className={`h-9 w-9 shrink-0 border border-(--border)/15 object-cover ${ICON_SHAPES[shape]}`} />
									) : (
										<div className={`flex h-9 w-9 shrink-0 items-center justify-center border border-(--border)/15 bg-(--background)/60 text-(--accent) ${ICON_SHAPES[shape]}`}>
											{file.type.startsWith('image/') ? <ImageIcon className="h-4 w-4" /> : <FileIcon className="h-4 w-4" />}
										</div>
									)}
									<div className="flex min-w-0 flex-col">
										<span className="truncate font-semibold text-(--text)">{file.name}</span>
										<div className="flex items-center gap-1.5 text-[0.6875rem] text-(--text-muted)">
											<span className="tabular-nums">{formatBytes(file.size)}</span>
											{file.type && (
												<Badge size="sm" variant="muted" shape={shape}>
													{file.type.split('/')[1] ?? file.type}
												</Badge>
											)}
										</div>
									</div>
								</div>
								<Button
									type="button"
									variant="danger"
									ghost
									size="icon"
									shape={shape}
									disabled={disabled}
									aria-label={`Remove ${file.name}`}
									onClick={() => removeFile(idx)}
									className="h-7 w-7">
									<Trash2 className="h-3.5 w-3.5" />
								</Button>
							</li>
						);
					})}
				</ul>
			)}
		</div>
	);
}
