/** @format */

'use client';

import React from 'react';
import { AlertTriangle, CloudOff, Lock, RefreshCw, ServerCrash, WifiOff } from 'lucide-react';
import { useSafeTheme } from '@xernerx/react-providers';
import { Badge, Button, Heading } from '@xernerx/react-ui';

export type ErrorStateBlame = 'server' | 'network' | 'client' | 'permission';
export type ErrorStateLayout = 'section' | 'compact' | 'inline';
export type ErrorStateSize = 'sm' | 'md' | 'lg';
export type ErrorStateShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface ErrorStatePartialItem {
	id: string;
	label: string;
	reason?: string;
	actionLabel?: string;
	onAction?: () => void;
	loading?: boolean;
}

export interface ErrorStatePartial {
	/** Number of items/sources that succeeded */
	succeeded: number;
	/** Total number of items/sources attempted */
	total: number;
	/** Optional noun for the items (e.g. `'accounts'`, `'nodes'`, `'services'`) */
	unit?: string;
	/** Failed items that each get their own inline recovery action */
	items?: ErrorStatePartialItem[];
}

export interface ErrorStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
	/** Plain-language explanation of what failed (avoid vague "Something went wrong") */
	title: React.ReactNode;
	/** Details on what happened and reassurance on what is unaffected */
	description?: React.ReactNode;
	/** Clarifies whose fault the error is so users know whether to wait, check their connection, or adjust input */
	blame?: ErrorStateBlame;
	/** Primary recovery action (renders a "Try again" button automatically) */
	onRetry?: () => void;
	/** Custom retry button label (default `'Try again'`) */
	retryLabel?: string;
	/** Shows loading spinner on the retry button while retrying */
	retrying?: boolean;
	/** Copyable error reference code for support chats (renders a one-click copy button) */
	errorId?: string;
	/** Layout density: `'section'` (full panel), `'compact'` (scoped widget/box failure), or `'inline'` (single-row bar) */
	layout?: ErrorStateLayout;
	/** Partial failure summary when some sources succeeded and only specific items need recovery */
	partial?: ErrorStatePartial;
	/** Custom icon override (pass `false` to hide) */
	icon?: React.ReactNode | false;
	/** Optional custom primary action slot */
	action?: React.ReactNode;
	/** Optional secondary action slot (e.g. "Check status" or "Contact support") */
	secondaryAction?: React.ReactNode;
	/** Inherits density controlSize ('sm' | 'md' | 'lg') when omitted */
	size?: ErrorStateSize;
	/** Corner geometry */
	shape?: ErrorStateShape;
	/** Hide outer border and background for seamless placement inside cards */
	ghost?: boolean;
	children?: React.ReactNode;
}

const BLAME_META: Record<ErrorStateBlame, { badge: string; icon: React.ElementType }> = {
	server: { badge: 'On our end — not your fault', icon: ServerCrash },
	network: { badge: 'Connection issue', icon: WifiOff },
	permission: { badge: 'Access required', icon: Lock },
	client: { badge: 'Action needed', icon: AlertTriangle },
};

const ERROR_SIZES: Record<ErrorStateSize, { pad: string; compactPad: string; inlinePad: string; iconBox: string; iconSvg: string; title: string; desc: string }> = {
	sm: { pad: 'px-4 py-6 gap-2.5', compactPad: 'p-4 gap-2', inlinePad: 'px-3.5 py-2.5 gap-3', iconBox: 'h-10 w-10', iconSvg: 'h-4 w-4', title: 'text-sm', desc: 'text-xs' },
	md: { pad: 'px-6 py-9 gap-3', compactPad: 'p-5 gap-2.5', inlinePad: 'px-4 py-3 gap-3', iconBox: 'h-12 w-12', iconSvg: 'h-5 w-5', title: 'text-base', desc: 'text-xs' },
	lg: { pad: 'px-8 py-12 gap-3.5', compactPad: 'p-6 gap-3', inlinePad: 'px-5 py-3.5 gap-3.5', iconBox: 'h-14 w-14', iconSvg: 'h-6 w-6', title: 'text-lg', desc: 'text-sm' },
};

const ERROR_SHAPES: Record<ErrorStateShape, Record<ErrorStateSize, { surface: string; icon: string; chip: string; row: string }>> = {
	square: {
		sm: { surface: 'rounded-none', icon: 'rounded-none', chip: 'rounded-none', row: 'rounded-none' },
		md: { surface: 'rounded-none', icon: 'rounded-none', chip: 'rounded-none', row: 'rounded-none' },
		lg: { surface: 'rounded-none', icon: 'rounded-none', chip: 'rounded-none', row: 'rounded-none' },
	},
	sharp: {
		sm: { surface: 'rounded-[0.125rem]', icon: 'rounded-[0.0625rem]', chip: 'rounded-[0.0625rem]', row: 'rounded-[0.0625rem]' },
		md: { surface: 'rounded-[0.125rem]', icon: 'rounded-[0.0625rem]', chip: 'rounded-[0.0625rem]', row: 'rounded-[0.0625rem]' },
		lg: { surface: 'rounded-[0.1875rem]', icon: 'rounded-[0.125rem]', chip: 'rounded-[0.125rem]', row: 'rounded-[0.125rem]' },
	},
	soft: {
		sm: { surface: 'rounded-[0.375rem]', icon: 'rounded-[0.25rem]', chip: 'rounded-[0.25rem]', row: 'rounded-[0.25rem]' },
		md: { surface: 'rounded-[0.5rem]', icon: 'rounded-[0.25rem]', chip: 'rounded-[0.25rem]', row: 'rounded-[0.25rem]' },
		lg: { surface: 'rounded-[0.5rem]', icon: 'rounded-[0.375rem]', chip: 'rounded-[0.375rem]', row: 'rounded-[0.375rem]' },
	},
	bevel: {
		sm: { surface: 'rounded-[0.625rem] [corner-shape:bevel]', icon: 'rounded-[0.3125rem] [corner-shape:bevel]', chip: 'rounded-[0.25rem] [corner-shape:bevel]', row: 'rounded-[0.3125rem] [corner-shape:bevel]' },
		md: { surface: 'rounded-[0.75rem] [corner-shape:bevel]', icon: 'rounded-[0.375rem] [corner-shape:bevel]', chip: 'rounded-[0.3125rem] [corner-shape:bevel]', row: 'rounded-[0.375rem] [corner-shape:bevel]' },
		lg: { surface: 'rounded-[0.875rem] [corner-shape:bevel]', icon: 'rounded-[0.5rem] [corner-shape:bevel]', chip: 'rounded-[0.375rem] [corner-shape:bevel]', row: 'rounded-[0.5rem] [corner-shape:bevel]' },
	},
	deep: {
		sm: { surface: 'rounded-[1.25rem]', icon: 'rounded-[0.75rem]', chip: 'rounded-[0.5rem]', row: 'rounded-[0.75rem]' },
		md: { surface: 'rounded-[1.5rem]', icon: 'rounded-[0.875rem]', chip: 'rounded-[0.625rem]', row: 'rounded-[0.875rem]' },
		lg: { surface: 'rounded-[1.75rem]', icon: 'rounded-[1rem]', chip: 'rounded-[0.75rem]', row: 'rounded-[1rem]' },
	},
	chamfer: {
		sm: { surface: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]', icon: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]', chip: 'rounded-tl-none rounded-br-none rounded-tr-[0.25rem] rounded-bl-[0.25rem] [corner-shape:bevel]', row: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]' },
		md: { surface: 'rounded-tl-none rounded-br-none rounded-tr-[0.75rem] rounded-bl-[0.75rem] [corner-shape:bevel]', icon: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]', chip: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]', row: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]' },
		lg: { surface: 'rounded-tl-none rounded-br-none rounded-tr-[0.875rem] rounded-bl-[0.875rem] [corner-shape:bevel]', icon: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]', chip: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]', row: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]' },
	},
	rounded: {
		sm: { surface: 'rounded-2xl', icon: 'rounded-xl', chip: 'rounded-xl', row: 'rounded-xl' },
		md: { surface: 'rounded-3xl', icon: 'rounded-2xl', chip: 'rounded-xl', row: 'rounded-2xl' },
		lg: { surface: 'rounded-3xl', icon: 'rounded-2xl', chip: 'rounded-xl', row: 'rounded-2xl' },
	},
	squircle: {
		sm: {
			surface: 'rounded-[1.25rem] [corner-shape:squircle]',
			icon: 'rounded-[0.75rem] [corner-shape:squircle]',
			chip: 'rounded-[0.6875rem] [corner-shape:squircle]',
			row: 'rounded-[0.875rem] [corner-shape:squircle]',
		},
		md: {
			surface: 'rounded-[1.625rem] [corner-shape:squircle]',
			icon: 'rounded-[0.9375rem] [corner-shape:squircle]',
			chip: 'rounded-[0.75rem] [corner-shape:squircle]',
			row: 'rounded-[1rem] [corner-shape:squircle]',
		},
		lg: {
			surface: 'rounded-[2rem] [corner-shape:squircle]',
			icon: 'rounded-[1.125rem] [corner-shape:squircle]',
			chip: 'rounded-[0.8125rem] [corner-shape:squircle]',
			row: 'rounded-[1.125rem] [corner-shape:squircle]',
		},
	},
	pill: {
		sm: { surface: 'rounded-[1.625rem]', icon: 'rounded-full', chip: 'rounded-full', row: 'rounded-3xl' },
		md: { surface: 'rounded-[2rem]', icon: 'rounded-full', chip: 'rounded-full', row: 'rounded-3xl' },
		lg: { surface: 'rounded-[2.375rem]', icon: 'rounded-full', chip: 'rounded-full', row: 'rounded-3xl' },
	},
};

export function ErrorState({
	title,
	description,
	blame,
	onRetry,
	retryLabel = 'Try again',
	retrying = false,
	errorId,
	layout = 'section',
	partial,
	icon,
	action,
	secondaryAction,
	size: explicitSize,
	shape: explicitShape,
	ghost = false,
	className = '',
	children,
	...props
}: ErrorStateProps) {
	const { controlSize, shape: themeShape } = useSafeTheme();
	const size: ErrorStateSize = explicitSize && explicitSize in ERROR_SIZES ? explicitSize : controlSize;
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: ErrorStateShape = resolvedShapeInput && resolvedShapeInput in ERROR_SHAPES ? resolvedShapeInput : 'squircle';
	const sizeSpec = ERROR_SIZES[size];
	const shapeSpec = ERROR_SHAPES[shape][size];

	const isPartial = Boolean(partial);
	const failedCount = partial ? Math.max(0, partial.total - partial.succeeded) : 0;

	const surfaceClass = ghost
		? 'border-transparent bg-transparent'
		: isPartial
			? 'border-(--accent-orange)/30 bg-(--accent-orange)/6 backdrop-blur-md'
			: 'border-(--accent-red)/30 bg-(--accent-red)/6 backdrop-blur-md';

	const iconBoxTone = isPartial
		? 'border-(--accent-orange)/30 bg-(--accent-orange)/14 text-(--accent-orange)'
		: 'border-(--accent-red)/30 bg-(--accent-red)/12 text-(--accent-red)';

	const BlameIcon = blame ? BLAME_META[blame].icon : isPartial ? AlertTriangle : CloudOff;
	const resolvedIcon = icon === false ? null : icon !== undefined ? icon : <BlameIcon className={sizeSpec.iconSvg} aria-hidden="true" />;

	const retryButton = onRetry ? (
		<Button size="sm" variant={isPartial ? 'secondary' : 'primary'} shape={shape} loading={retrying} onClick={onRetry}>
			<RefreshCw className="h-3.5 w-3.5" />
			{retryLabel}
		</Button>
	) : null;

	const errorIdChip = errorId ? (
		<div className={`inline-flex items-center gap-1.5 border border-(--border)/18 bg-(--background)/65 px-2.5 py-1 text-[0.6875rem] text-(--text-muted) ${shapeSpec.chip}`}>
			<span className="font-semibold uppercase tracking-wider opacity-75">Error ID</span>
			<code className="font-mono font-semibold text-(--text)">{errorId}</code>
			<Button
				variant="copy"
				ghost
				size="sm"
				shape={shape}
				copyValue={errorId}
				copiedLabel="Copied"
				toastTitle="Error ID copied"
				toastDescription={errorId}
				className="h-6! px-1.5! text-[0.6875rem]!"
			>
				Copy
			</Button>
		</div>
	) : null;

	if (layout === 'inline') {
		return (
			<div
				role="alert"
				data-error-layout="inline"
				data-error-blame={blame}
				className={`flex flex-wrap items-center justify-between border ${surfaceClass} ${sizeSpec.inlinePad} ${shapeSpec.surface} ${className}`.trim()}
				{...props}>
				<div className="flex min-w-0 flex-1 items-center gap-3">
					{resolvedIcon && <div className={`flex h-9 w-9 shrink-0 items-center justify-center border ${shapeSpec.icon} ${iconBoxTone}`}>{resolvedIcon}</div>}
					<div className="min-w-0">
						<div className="flex flex-wrap items-center gap-2">
							<span className={`font-bold text-(--text) ${sizeSpec.title}`}>{title}</span>
							{blame && (
								<Badge variant={isPartial ? 'warning' : 'danger'} size="sm" shape={shape}>
									{BLAME_META[blame].badge}
								</Badge>
							)}
						</div>
						{description && <p className={`mt-0.5 text-(--text-muted) ${sizeSpec.desc}`}>{description}</p>}
					</div>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					{errorIdChip}
					{secondaryAction}
					{action ?? retryButton}
				</div>
			</div>
		);
	}

	return (
		<div
			role="alert"
			data-error-layout={layout}
			data-error-blame={blame}
			className={`flex flex-col border ${
				layout === 'compact' ? `${sizeSpec.compactPad} items-start text-left` : `${sizeSpec.pad} items-center text-center`
			} ${surfaceClass} ${shapeSpec.surface} ${className}`.trim()}
			{...props}>
			<div className={`flex ${layout === 'compact' ? 'w-full items-start gap-3' : 'flex-col items-center gap-2'}`}>
				{resolvedIcon && <div className={`flex shrink-0 items-center justify-center border ${sizeSpec.iconBox} ${shapeSpec.icon} ${iconBoxTone}`}>{resolvedIcon}</div>}

				<div className={`flex min-w-0 flex-col gap-1 ${layout === 'compact' ? 'flex-1 items-start' : 'items-center'}`}>
					<div className={`flex flex-wrap items-center gap-2 ${layout === 'compact' ? 'justify-start' : 'justify-center'}`}>
						{blame && (
							<Badge variant={isPartial ? 'warning' : 'danger'} size="sm" shape={shape} dot>
								{BLAME_META[blame].badge}
							</Badge>
						)}
						{partial && (
							<Badge variant="warning" size="sm" shape={shape} dot>
								{partial.succeeded} of {partial.total} {partial.unit ?? 'items'} synced · {failedCount} failed
							</Badge>
						)}
					</div>
					<Heading as="h2" display className={`font-bold text-(--text) ${sizeSpec.title}`}>
						{title}
					</Heading>
					{description && <p className={`max-w-lg leading-relaxed text-(--text-muted) ${sizeSpec.desc}`}>{description}</p>}
				</div>
			</div>

			{partial?.items && partial.items.length > 0 && (
				<div className="mt-1 flex w-full max-w-lg flex-col gap-2 text-left">
					{partial.items.map((item) => (
						<div
							key={item.id}
							className={`flex flex-wrap items-center justify-between gap-2 border border-(--accent-orange)/25 bg-(--background)/65 px-3.5 py-2.5 ${shapeSpec.row}`}>
							<div className="min-w-0">
								<div className="flex items-center gap-2 text-xs font-bold text-(--text)">
									<span className="h-2 w-2 shrink-0 rounded-full bg-(--accent-orange)" aria-hidden="true" />
									<span className="truncate">{item.label}</span>
								</div>
								{item.reason && <p className="mt-0.5 pl-4 text-[0.6875rem] text-(--text-muted)">{item.reason}</p>}
							</div>
							{item.onAction && (
								<Button size="sm" variant="secondary" shape={shape} loading={item.loading} onClick={item.onAction}>
									{item.actionLabel ?? 'Reconnect'}
								</Button>
							)}
						</div>
					))}
				</div>
			)}

			{children}

			{(retryButton || action || secondaryAction || errorIdChip) && (
				<div className={`mt-1 flex flex-wrap items-center gap-2.5 ${layout === 'compact' ? 'justify-start' : 'justify-center'}`}>
					{action ?? retryButton}
					{secondaryAction}
					{errorIdChip}
				</div>
			)}
		</div>
	);
}
