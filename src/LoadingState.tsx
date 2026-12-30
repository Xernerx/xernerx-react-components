/** @format */

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useLoading, useSafeRefresh } from '@xernerx/react-providers';
import { Progress, Spinner } from '@xernerx/react-ui';
import { EmptyState, type EmptyStateProps, type EmptyStateShape } from './EmptyState';
import { ErrorState, type ErrorStateProps, type ErrorStateShape } from './ErrorState';

export type LoadingStateVariant = 'shimmer' | 'pulse' | 'static';
export type LoadingStateTone = 'neutral' | 'accent';
export type LoadingStateShape = 'inherit' | 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export type LoadingStateErrorInput =
	| boolean
	| string
	| Error
	| React.ReactElement
	| React.ComponentType<ErrorStateProps>
	| ErrorStateProps
	| null
	| undefined;

export type LoadingStateEmptyInput =
	| boolean
	| React.ReactElement
	| React.ComponentType<EmptyStateProps>
	| EmptyStateProps
	| null
	| undefined;

export interface LoadingStateProps<T = unknown> extends React.HTMLAttributes<HTMLDivElement> {
	/** Cold-load flag: when true, renders wrapped semantic content in place as a skeleton. When omitted, derives from `data === null` (if `data` is provided) or `LoadingProvider.isLoading`. */
	loading?: boolean;
	/** Background-refresh flag (SWR / revalidation): keeps existing live `children` visible and interactive while showing a subtle non-blocking refresh hairline (never replaces live data with a skeleton). */
	refreshing?: boolean;
	/** Optional task label automatically reported to `RefreshProvider` (and `<HeaderRefreshButton />`) while `refreshing` is true. */
	refreshLabel?: string;
	/** Show the subtle non-blocking top refresh hairline while `refreshing` is true (default `true`). */
	showRefreshIndicator?: boolean;
	/** Optional async dataset: `null` auto-triggers `loading`, an empty array `[]` auto-triggers `empty`, and non-empty data renders `children`. */
	data?: T | null;
	/** Error state rendered when loading finishes with a failure (takes priority over `empty`). Accepts `<ErrorState />`, `ErrorState` component, `ErrorStateProps`, `Error`, `string`, or `boolean`. */
	error?: LoadingStateErrorInput;
	/** Explicit boolean toggle for showing `error` (useful when passing a component/template like `error={ErrorState}` or `error={<ErrorState />}`). */
	isError?: boolean;
	/** Keep `children` visible beneath the `error` slot (ideal for partial failure banners). */
	showChildrenOnError?: boolean;
	/** Convenience retry handler auto-forwarded to `<ErrorState />` when `error` is a string, `Error`, boolean, component, or props object without `onRetry`. */
	onRetry?: () => void;
	/** Empty state rendered when loaded with no error and no items. Accepts `<EmptyState />`, `EmptyState` component, `EmptyStateProps`, or `boolean`. */
	empty?: LoadingStateEmptyInput;
	/** Explicit boolean toggle for showing `empty` (useful when passing a component/template like `empty={EmptyState}` or `empty={<EmptyState />}`). */
	isEmpty?: boolean;
	/** Wait this many milliseconds before showing the loading state so fast responses (e.g. <500ms) never flicker (default `0`) */
	delay?: number;
	/** Once visible, keep the loading state on screen for at least this many milliseconds so it never blinks (defaults to `200` when `delay > 0`, else `0`) */
	minDuration?: number;
	/** Optional visible status text shown during long waits (e.g. `"Syncing 3 of 5 accounts…"`) */
	message?: string;
	/** Optional determinate progress percentage (`0`–`100`) shown for long waits so users know the app hasn't frozen */
	progress?: number;
	/** Screen-reader announcement while loading (defaults to `message`, `LoadingProvider.message`, or `'Loading content…'`) */
	label?: string;
	/** Skeleton motion style (default `'shimmer'`) */
	variant?: LoadingStateVariant;
	/** Surface fill palette: `'neutral'` (oklab surface mix) or `'accent'` (subtle `--accent` tint) */
	tone?: LoadingStateTone;
	/** Optional corner radius override for text skeleton bars and inherited `EmptyState` / `ErrorState` (default `'inherit'`) */
	shape?: LoadingStateShape;
	/** Optional minimum height applied while loading */
	minHeight?: number | string;
	/** Optional fallback skeleton tree rendered while loading (useful when children start empty before first fetch) */
	fallback?: React.ReactNode;
	children?: React.ReactNode;
}

const VALID_VARIANTS: ReadonlySet<string> = new Set(['shimmer', 'pulse', 'static']);
const VALID_TONES: ReadonlySet<string> = new Set(['neutral', 'accent']);
const VALID_SHAPES: ReadonlySet<string> = new Set(['inherit', 'square', 'sharp', 'soft', 'rounded', 'deep', 'squircle', 'pill', 'bevel', 'chamfer']);

function isPlainPropsObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !React.isValidElement(value) && !(value instanceof Error);
}

export function LoadingState<T = unknown>({
	loading,
	refreshing = false,
	refreshLabel,
	showRefreshIndicator = true,
	data,
	error,
	isError,
	showChildrenOnError = false,
	onRetry,
	empty,
	isEmpty,
	delay = 0,
	minDuration,
	message,
	progress,
	label,
	variant: explicitVariant = 'shimmer',
	tone: explicitTone = 'neutral',
	shape: explicitShape = 'inherit',
	minHeight,
	fallback,
	className = '',
	style,
	children,
	...props
}: LoadingStateProps<T>) {
	const loadingCtx = useLoading();
	const refreshCtx = useSafeRefresh();
	const hasDataProp = data !== undefined;
	const rawLoading = loading !== undefined ? loading : hasDataProp ? data === null : loadingCtx.isLoading;
	const resolvedDelay = Math.max(0, Number.isFinite(delay) ? delay : 0);
	const resolvedMinDuration = Math.max(0, minDuration !== undefined && Number.isFinite(minDuration) ? minDuration : resolvedDelay > 0 ? 200 : 0);

	// Bridge `refreshing` + `refreshLabel` straight into RefreshProvider so HeaderRefreshButton tracks it automatically
	const refreshCtxRef = useRef(refreshCtx);
	refreshCtxRef.current = refreshCtx;
	const refreshTokenRef = useRef<string | null>(null);
	useEffect(() => {
		const ctx = refreshCtxRef.current;
		if (!ctx || !refreshLabel) return;
		if (refreshing && !rawLoading) {
			if (!refreshTokenRef.current) {
				refreshTokenRef.current = ctx.beginRefresh(refreshLabel);
			}
			return () => {
				if (refreshTokenRef.current) {
					refreshCtxRef.current?.endRefresh(refreshTokenRef.current);
					refreshTokenRef.current = null;
				}
			};
		}
		if (refreshTokenRef.current) {
			ctx.endRefresh(refreshTokenRef.current);
			refreshTokenRef.current = null;
		}
	}, [refreshLabel, refreshing, rawLoading]);

	const [visibleLoading, setVisibleLoading] = useState<boolean>(() => rawLoading && resolvedDelay === 0);
	const shownAtRef = useRef<number | null>(rawLoading && resolvedDelay === 0 ? Date.now() : null);

	useEffect(() => {
		if (rawLoading) {
			if (visibleLoading) return;
			if (resolvedDelay <= 0) {
				shownAtRef.current = Date.now();
				setVisibleLoading(true);
				return;
			}
			const delayTimer = window.setTimeout(() => {
				shownAtRef.current = Date.now();
				setVisibleLoading(true);
			}, resolvedDelay);
			return () => window.clearTimeout(delayTimer);
		}

		if (!visibleLoading) return;

		if (resolvedMinDuration <= 0 || shownAtRef.current === null) {
			shownAtRef.current = null;
			setVisibleLoading(false);
			return;
		}

		const elapsed = Date.now() - shownAtRef.current;
		const remaining = resolvedMinDuration - elapsed;
		if (remaining <= 0) {
			shownAtRef.current = null;
			setVisibleLoading(false);
			return;
		}

		const holdTimer = window.setTimeout(() => {
			shownAtRef.current = null;
			setVisibleLoading(false);
		}, remaining);
		return () => window.clearTimeout(holdTimer);
	}, [rawLoading, visibleLoading, resolvedDelay, resolvedMinDuration]);

	const isLoading = visibleLoading;
	const variant: LoadingStateVariant = explicitVariant && VALID_VARIANTS.has(explicitVariant) ? explicitVariant : 'shimmer';
	const tone: LoadingStateTone = explicitTone && VALID_TONES.has(explicitTone) ? explicitTone : 'neutral';
	const shape: LoadingStateShape = explicitShape && VALID_SHAPES.has(explicitShape) ? explicitShape : 'inherit';
	const inheritedStateShape: EmptyStateShape | ErrorStateShape | undefined = shape === 'inherit' ? undefined : shape;

	const errorTriggered = isError !== undefined ? isError : Boolean(error) && typeof error !== 'function';
	const dataIsEmpty = hasDataProp && data !== null && Array.isArray(data) && data.length === 0;
	const emptyTriggered = isEmpty !== undefined ? isEmpty : hasDataProp ? dataIsEmpty : Boolean(empty) && typeof empty !== 'function';

	const renderErrorSlot = (): React.ReactNode => {
		if (!errorTriggered) return null;
		if (React.isValidElement(error)) return error;
		if (typeof error === 'function') {
			const ErrorComponent = error;
			return <ErrorComponent title="Something went wrong" onRetry={onRetry} shape={inheritedStateShape} />;
		}
		if (error instanceof Error) {
			return <ErrorState title="Something went wrong" description={error.message} onRetry={onRetry} shape={inheritedStateShape} />;
		}
		if (typeof error === 'string') {
			return <ErrorState title={error} onRetry={onRetry} shape={inheritedStateShape} />;
		}
		if (isPlainPropsObject(error)) {
			const errorProps = error as ErrorStateProps;
			return <ErrorState shape={inheritedStateShape} onRetry={onRetry} {...errorProps} />;
		}
		return <ErrorState title="Something went wrong" onRetry={onRetry} shape={inheritedStateShape} />;
	};

	const renderEmptySlot = (): React.ReactNode => {
		if (!emptyTriggered) return null;
		if (React.isValidElement(empty)) return empty;
		if (typeof empty === 'function') {
			const EmptyComponent = empty;
			return <EmptyComponent shape={inheritedStateShape} />;
		}
		if (isPlainPropsObject(empty)) {
			const emptyProps = empty as EmptyStateProps;
			return <EmptyState shape={inheritedStateShape} {...emptyProps} />;
		}
		return <EmptyState shape={inheritedStateShape} />;
	};

	const visibleMessage = message ?? (progress !== undefined ? loadingCtx.message : undefined);
	const clampedProgress = typeof progress === 'number' && Number.isFinite(progress) ? Math.min(100, Math.max(0, Math.round(progress))) : undefined;
	const showProgressBanner = isLoading && (Boolean(visibleMessage) || clampedProgress !== undefined);

	const statusMessage = label ?? visibleMessage ?? loadingCtx.message ?? 'Loading content…';
	const [announcement, setAnnouncement] = useState('');
	const lastMessageRef = useRef('');

	// Keep the live region mounted outside the aria-hidden skeleton and update its text slightly after
	// loading starts so assistive tech announces it (appending \u00A0 on repeats for VoiceOver).
	useEffect(() => {
		if (!isLoading) {
			setAnnouncement('');
			return;
		}
		const timer = window.setTimeout(() => {
			let next = clampedProgress !== undefined ? `${statusMessage} (${clampedProgress}%)` : statusMessage;
			if (next === lastMessageRef.current) next = `${next}\u00A0`;
			lastMessageRef.current = next;
			setAnnouncement(next);
		}, 100);
		return () => window.clearTimeout(timer);
	}, [isLoading, statusMessage, clampedProgress]);

	const resolvedStyle: React.CSSProperties | undefined =
		isLoading && minHeight !== undefined
			? { minHeight: typeof minHeight === 'number' ? `${minHeight / 16}rem` : minHeight, ...style }
			: style;

	const progressBannerShape =
		shape === 'square'
			? 'rounded-none'
			: shape === 'sharp'
				? 'rounded-[0.125rem]'
				: shape === 'soft'
					? 'rounded-[0.5rem]'
					: shape === 'bevel'
						? 'rounded-[0.875rem] [corner-shape:bevel]'
						: shape === 'chamfer'
							? 'rounded-tl-none rounded-br-none rounded-tr-[0.875rem] rounded-bl-[0.875rem] [corner-shape:bevel]'
							: shape === 'deep'
								? 'rounded-[1.25rem]'
								: shape === 'pill'
									? 'rounded-3xl'
									: shape === 'squircle'
										? 'rounded-[1.125rem] [corner-shape:squircle]'
										: 'rounded-2xl';

	// Enforce strict async UI state priority: Loading -> Error -> Empty -> Ready children
	if (!isLoading && errorTriggered) {
		const errorNode = renderErrorSlot();
		if (!showChildrenOnError) {
			return (
				<>
					<p role="status" className="sr-only">
						{announcement}
					</p>
					<div data-loading-state="error" className={className} style={style} {...props}>
						{errorNode}
					</div>
				</>
			);
		}
		return (
			<>
				<p role="status" className="sr-only">
					{announcement}
				</p>
				<div data-loading-state="partial-error" className={`flex flex-col gap-3 ${className}`.trim()} style={style} {...props}>
					{errorNode}
					{children}
				</div>
			</>
		);
	}

	if (!isLoading && emptyTriggered) {
		return (
			<>
				<p role="status" className="sr-only">
					{announcement}
				</p>
				<div data-loading-state="empty" className={className} style={style} {...props}>
					{renderEmptySlot()}
				</div>
			</>
		);
	}

	const isRefreshingLive = !isLoading && Boolean(refreshing);

	return (
		<>
			<p role="status" className="sr-only">
				{announcement}
			</p>
			{showProgressBanner && (
				<div
					data-xrx-loading-progress=""
					className={`mb-3 flex flex-col gap-2 border border-(--accent)/25 bg-(--foreground)/45 px-4 py-3 backdrop-blur-md ${progressBannerShape}`}>
					<div className="flex items-center justify-between gap-3 text-xs">
						<span className="flex items-center gap-2 font-semibold text-(--text)">
							<Spinner size="xs" />
							<span>{visibleMessage ?? 'Working…'}</span>
						</span>
						{clampedProgress !== undefined && <span className="font-mono font-bold text-(--accent)">{clampedProgress}%</span>}
					</div>
					{clampedProgress !== undefined && (
						<Progress value={clampedProgress} min={0} max={100} size="sm" showValue={false} aria-label={visibleMessage ?? 'Loading progress'} />
					)}
				</div>
			)}
			{isRefreshingLive && showRefreshIndicator && (
				<div data-xrx-bg-refresh="" className="mb-2 flex items-center gap-2">
					<Progress indeterminate size="xs" showValue={false} aria-label={refreshLabel ?? 'Refreshing in background'} className="flex-1" />
					{refreshLabel && <span className="shrink-0 font-mono text-[0.625rem] font-semibold text-(--accent)">{refreshLabel}</span>}
				</div>
			)}
			<div
				aria-busy={isLoading ? 'true' : undefined}
				aria-hidden={isLoading ? 'true' : undefined}
				inert={isLoading ? true : undefined}
				data-loading-state={isLoading ? 'loading' : isRefreshingLive ? 'refreshing' : 'ready'}
				data-skeleton-variant={variant}
				data-skeleton-tone={tone}
				data-skeleton-shape={shape}
				className={`xrx-skeleton ${className}`.trim()}
				style={resolvedStyle}
				{...props}>
				{isLoading && fallback !== undefined ? fallback : children}
			</div>
		</>
	);
}

export interface SkeletonProps extends React.HTMLAttributes<HTMLSpanElement> {
	/** Optional geometry preset (default `'rounded'`) */
	shape?: 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer' | 'circle';
	/** Width (number = px or CSS string) */
	width?: number | string;
	/** Height (number = px or CSS string) */
	height?: number | string;
}

const SKELETON_SHAPES: Record<NonNullable<SkeletonProps['shape']>, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.375rem]',
	bevel: 'rounded-[0.5rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[1rem]',
	squircle: 'rounded-[0.875rem] [corner-shape:squircle]',
	pill: 'rounded-full',
	circle: 'rounded-full',
};

/** Optional standalone placeholder block for use inside `LoadingState` `fallback` trees */
export function Skeleton({ shape = 'squircle', width, height, className = '', style, ...props }: SkeletonProps) {
	const shapeClass = SKELETON_SHAPES[shape] ?? SKELETON_SHAPES.rounded;
	return (
		<span
			aria-hidden="true"
			data-skeleton="block"
			className={`block ${shapeClass} ${className}`.trim()}
			style={{
				width: typeof width === 'number' ? `${width / 16}rem` : width,
				height: typeof height === 'number' ? `${height / 16}rem` : height,
				...style,
			}}
			{...props}
		/>
	);
}
