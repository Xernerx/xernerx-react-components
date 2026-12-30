/** @format */

'use client';

import React from 'react';
import { CheckCircle2, Inbox, RotateCcw, SearchX } from 'lucide-react';
import { useSafeTheme } from '@xernerx/react-providers';
import { Button, Heading } from '@xernerx/react-ui';

export type EmptyStateVariant = 'default' | 'primary' | 'success' | 'danger' | 'muted';
export type EmptyStateReason = 'empty' | 'search' | 'completed';
export type EmptyStateSize = 'sm' | 'md' | 'lg';
export type EmptyStateShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface EmptyStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
	/** Why the box is empty: `'empty'` (first-time / no data yet), `'search'` (no matching filter/query), or `'completed'` (all caught up!) */
	reason?: EmptyStateReason;
	/** Custom icon (auto-defaults per `reason` when omitted; pass `false` to hide) */
	icon?: React.ReactNode | false;
	/** Short headline (3–4 words recommended; auto-defaults for `reason="search"` and `reason="completed"`) */
	title?: React.ReactNode;
	/** One clear sentence explaining what goes here and how it gets here */
	description?: React.ReactNode;
	/** Search/filter query shown cleanly when `reason="search"` */
	query?: string;
	/** Clear search/filter handler for `reason="search"` (renders a clear button automatically) */
	onClear?: () => void;
	/** Custom label for the clear button when `onClear` is provided (default `'Clear search'`) */
	clearLabel?: string;
	/** Shorthand primary CTA label (used with `onAction` when `action` is not passed) */
	actionLabel?: React.ReactNode;
	/** Shorthand primary CTA click handler */
	onAction?: () => void;
	/** Custom CTA slot (overrides `actionLabel` / `onClear` auto-button) */
	action?: React.ReactNode;
	/** Surface tone: `'default'`, `'primary'`, `'success'`, `'danger'`, or `'muted'` (auto-picks `'success'` for `completed` and `'muted'` for `search` when omitted) */
	variant?: EmptyStateVariant;
	/** Inherits density controlSize ('sm' | 'md' | 'lg') when omitted */
	size?: EmptyStateSize;
	/** Corner geometry: 'square', 'rounded' (default), 'squircle', or 'pill' */
	shape?: EmptyStateShape;
	/** Hide outer border and background for seamless placement inside tables or cards */
	ghost?: boolean;
	children?: React.ReactNode;
}

const EMPTY_VARIANTS: Record<EmptyStateVariant, { container: string; icon: string }> = {
	default: {
		container: 'border-dashed border-(--border)/18 bg-(--foreground)/30 backdrop-blur-md',
		icon: 'border-(--accent)/20 bg-(--accent)/10 text-(--accent)',
	},
	primary: {
		container: 'border-dashed border-(--accent)/35 bg-(--accent)/6 backdrop-blur-md shadow-[0_0_1.5rem_color-mix(in_srgb,var(--accent)_12%,transparent)]',
		icon: 'border-(--accent)/35 bg-(--accent)/15 text-(--accent)',
	},
	success: {
		container:
			'border-solid border-(--accent-green)/30 bg-(--accent-green)/6 backdrop-blur-md shadow-[0_0_1.5rem_color-mix(in_srgb,var(--accent-green)_10%,transparent)]',
		icon: 'border-(--accent-green)/35 bg-(--accent-green)/15 text-(--accent-green)',
	},
	danger: {
		container: 'border-dashed border-(--accent-red)/35 bg-(--accent-red)/6 backdrop-blur-md',
		icon: 'border-(--accent-red)/30 bg-(--accent-red)/12 text-(--accent-red)',
	},
	muted: {
		container: 'border-solid border-(--border)/10 bg-(--background)/50',
		icon: 'border-(--border)/15 bg-(--foreground)/60 text-(--text-muted)',
	},
};

const EMPTY_SIZES: Record<EmptyStateSize, { pad: string; iconBox: string; iconSvg: string; title: string; desc: string }> = {
	sm: { pad: 'px-4 py-6 gap-2', iconBox: 'h-11 w-11', iconSvg: 'h-5 w-5', title: 'text-base', desc: 'text-xs' },
	md: { pad: 'px-6 py-10 gap-2.5', iconBox: 'h-14 w-14', iconSvg: 'h-6 w-6', title: 'text-lg', desc: 'text-xs' },
	lg: { pad: 'px-8 py-14 gap-3', iconBox: 'h-16 w-16', iconSvg: 'h-7 w-7', title: 'text-xl', desc: 'text-sm' },
};

const EMPTY_SHAPES: Record<EmptyStateShape, Record<EmptyStateSize, { surface: string; icon: string; chip: string }>> = {
	square: {
		sm: { surface: 'rounded-none', icon: 'rounded-none', chip: 'rounded-none' },
		md: { surface: 'rounded-none', icon: 'rounded-none', chip: 'rounded-none' },
		lg: { surface: 'rounded-none', icon: 'rounded-none', chip: 'rounded-none' },
	},
	sharp: {
		sm: { surface: 'rounded-[0.125rem]', icon: 'rounded-[0.0625rem]', chip: 'rounded-[0.0625rem]' },
		md: { surface: 'rounded-[0.125rem]', icon: 'rounded-[0.0625rem]', chip: 'rounded-[0.0625rem]' },
		lg: { surface: 'rounded-[0.1875rem]', icon: 'rounded-[0.125rem]', chip: 'rounded-[0.125rem]' },
	},
	soft: {
		sm: { surface: 'rounded-[0.375rem]', icon: 'rounded-[0.25rem]', chip: 'rounded-[0.25rem]' },
		md: { surface: 'rounded-[0.5rem]', icon: 'rounded-[0.25rem]', chip: 'rounded-[0.25rem]' },
		lg: { surface: 'rounded-[0.5rem]', icon: 'rounded-[0.375rem]', chip: 'rounded-[0.375rem]' },
	},
	bevel: {
		sm: { surface: 'rounded-[0.625rem] [corner-shape:bevel]', icon: 'rounded-[0.3125rem] [corner-shape:bevel]', chip: 'rounded-[0.25rem] [corner-shape:bevel]' },
		md: { surface: 'rounded-[0.75rem] [corner-shape:bevel]', icon: 'rounded-[0.375rem] [corner-shape:bevel]', chip: 'rounded-[0.3125rem] [corner-shape:bevel]' },
		lg: { surface: 'rounded-[0.875rem] [corner-shape:bevel]', icon: 'rounded-[0.5rem] [corner-shape:bevel]', chip: 'rounded-[0.375rem] [corner-shape:bevel]' },
	},
	deep: {
		sm: { surface: 'rounded-[1.25rem]', icon: 'rounded-[0.75rem]', chip: 'rounded-[0.5rem]' },
		md: { surface: 'rounded-[1.5rem]', icon: 'rounded-[0.875rem]', chip: 'rounded-[0.625rem]' },
		lg: { surface: 'rounded-[1.75rem]', icon: 'rounded-[1rem]', chip: 'rounded-[0.75rem]' },
	},
	chamfer: {
		sm: { surface: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]', icon: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]', chip: 'rounded-tl-none rounded-br-none rounded-tr-[0.25rem] rounded-bl-[0.25rem] [corner-shape:bevel]' },
		md: { surface: 'rounded-tl-none rounded-br-none rounded-tr-[0.75rem] rounded-bl-[0.75rem] [corner-shape:bevel]', icon: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]', chip: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]' },
		lg: { surface: 'rounded-tl-none rounded-br-none rounded-tr-[0.875rem] rounded-bl-[0.875rem] [corner-shape:bevel]', icon: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]', chip: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]' },
	},
	rounded: {
		sm: { surface: 'rounded-2xl', icon: 'rounded-xl', chip: 'rounded-lg' },
		md: { surface: 'rounded-3xl', icon: 'rounded-2xl', chip: 'rounded-xl' },
		lg: { surface: 'rounded-3xl', icon: 'rounded-2xl', chip: 'rounded-xl' },
	},
	squircle: {
		sm: { surface: 'rounded-[1.25rem] [corner-shape:squircle]', icon: 'rounded-[0.75rem] [corner-shape:squircle]', chip: 'rounded-[0.625rem] [corner-shape:squircle]' },
		md: { surface: 'rounded-[1.75rem] [corner-shape:squircle]', icon: 'rounded-[1rem] [corner-shape:squircle]', chip: 'rounded-[0.75rem] [corner-shape:squircle]' },
		lg: { surface: 'rounded-[2.125rem] [corner-shape:squircle]', icon: 'rounded-[1.125rem] [corner-shape:squircle]', chip: 'rounded-[0.75rem] [corner-shape:squircle]' },
	},
	pill: {
		sm: { surface: 'rounded-[1.75rem]', icon: 'rounded-full', chip: 'rounded-full' },
		md: { surface: 'rounded-[2.25rem]', icon: 'rounded-full', chip: 'rounded-full' },
		lg: { surface: 'rounded-[2.625rem]', icon: 'rounded-full', chip: 'rounded-full' },
	},
};

export function EmptyState({
	reason = 'empty',
	icon,
	title,
	description,
	query,
	onClear,
	clearLabel = 'Clear search',
	actionLabel,
	onAction,
	action,
	variant: explicitVariant,
	size: explicitSize,
	shape: explicitShape,
	ghost = false,
	className = '',
	children,
	...props
}: EmptyStateProps) {
	const { controlSize, shape: themeShape } = useSafeTheme();
	const defaultVariant: EmptyStateVariant = reason === 'completed' ? 'success' : reason === 'search' ? 'muted' : 'default';
	const variant: EmptyStateVariant = explicitVariant && explicitVariant in EMPTY_VARIANTS ? explicitVariant : defaultVariant;
	const size: EmptyStateSize = explicitSize && explicitSize in EMPTY_SIZES ? explicitSize : controlSize;
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: EmptyStateShape = resolvedShapeInput && resolvedShapeInput in EMPTY_SHAPES ? resolvedShapeInput : 'squircle';

	const variantSpec = EMPTY_VARIANTS[variant];
	const sizeSpec = EMPTY_SIZES[size];
	const shapeSpec = EMPTY_SHAPES[shape][size];
	const surfaceClass = ghost ? 'border-transparent bg-transparent' : variantSpec.container;

	const resolvedIcon =
		icon === false ? null : icon !== undefined ? (
			icon
		) : reason === 'search' ? (
			<SearchX className={sizeSpec.iconSvg} aria-hidden="true" />
		) : reason === 'completed' ? (
			<CheckCircle2 className={sizeSpec.iconSvg} aria-hidden="true" />
		) : (
			<Inbox className={sizeSpec.iconSvg} aria-hidden="true" />
		);

	const resolvedTitle =
		title !== undefined
			? title
			: reason === 'search'
				? query
					? `No results for "${query}"`
					: 'No matching results'
				: reason === 'completed'
					? 'All caught up!'
					: 'Nothing here yet';

	const resolvedDescription =
		description !== undefined
			? description
			: reason === 'search'
				? query
					? 'Try a different keyword or clear the active filter to see everything again.'
					: 'No items match your current filter criteria.'
				: reason === 'completed'
					? 'Everything is up to date — nothing left requires your attention.'
					: undefined;

	const resolvedAction =
		action !== undefined ? (
			action
		) : reason === 'search' && onClear ? (
			<Button size="sm" variant="secondary" shape={shape} onClick={onClear}>
				<RotateCcw className="h-3.5 w-3.5" />
				{clearLabel}
			</Button>
		) : actionLabel && onAction ? (
			<Button size="sm" variant="primary" shape={shape} onClick={onAction}>
				{actionLabel}
			</Button>
		) : null;

	return (
		<div
			data-empty-reason={reason}
			className={`flex flex-col items-center justify-center border text-center ${surfaceClass} ${sizeSpec.pad} ${shapeSpec.surface} ${className}`.trim()}
			{...props}>
			{resolvedIcon && <div className={`mb-1 flex items-center justify-center border ${sizeSpec.iconBox} ${shapeSpec.icon} ${variantSpec.icon}`}>{resolvedIcon}</div>}
			<Heading as="h2" display className={`font-bold text-(--text) ${sizeSpec.title}`}>
				{resolvedTitle}
			</Heading>
			{reason === 'search' && query && title !== undefined && (
				<span className={`border border-(--border)/18 bg-(--foreground)/55 px-2.5 py-0.5 font-mono text-[0.6875rem] text-(--text) ${shapeSpec.chip}`}>
					&ldquo;{query}&rdquo;
				</span>
			)}
			{resolvedDescription && <p className={`max-w-md leading-relaxed text-(--text-muted) ${sizeSpec.desc}`}>{resolvedDescription}</p>}
			{children}
			{resolvedAction && <div className="mt-2">{resolvedAction}</div>}
		</div>
	);
}
