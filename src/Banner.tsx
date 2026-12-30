/** @format */

'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Megaphone, Sparkles, X } from 'lucide-react';
import { useSafeTheme } from '@xernerx/react-providers';
import { Badge, Button, type BadgeVariant } from '@xernerx/react-ui';

export type BannerVariant = 'primary' | 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type BannerPlacement = 'inline' | 'top' | 'sticky';
export type BannerSize = 'sm' | 'md' | 'lg';
export type BannerShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface BannerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
	/** Semantic or promotional tone (default 'primary') */
	variant?: BannerVariant;
	/** Layout placement: 'inline' (rounded strip), 'top' (edge-to-edge bar), or 'sticky' (pinned top bar) */
	placement?: BannerPlacement;
	/** Density-aware padding & typography; inherits controlSize when omitted */
	size?: BannerSize;
	/** Corner geometry used for 'inline' placement & badge/buttons (default theme shape) */
	shape?: BannerShape;
	/** Optional short kicker label rendered as a compact Badge before the message */
	badge?: React.ReactNode;
	/** Optional leading headline displayed inline before the description */
	title?: React.ReactNode;
	/** Optional supporting message (or pass children) */
	description?: React.ReactNode;
	/** Custom icon or `false` to hide the default semantic icon */
	icon?: React.ReactNode | false;
	/** Optional right-aligned action control(s) */
	action?: React.ReactNode;
	/** Center the announcement message horizontally while keeping dismiss pinned right */
	center?: boolean;
	/** Applies the theme's soft accent gradient wash (respects gradientsEnabled) */
	gradient?: boolean;
	/** Adds a subtle animated accent glow aura */
	glow?: boolean;
	/** Show a dismiss button that hides the banner and triggers onDismiss */
	dismissible?: boolean;
	/** Optional localStorage key to remember dismissal across reloads */
	storageKey?: string;
	onDismiss?: () => void;
	children?: React.ReactNode;
}

const BANNER_VARIANTS: Record<
	BannerVariant,
	{ surface: string; border: string; iconText: string; badgeVariant: BadgeVariant; defaultIcon: React.ElementType; glow: string }
> = {
	primary: {
		surface: 'bg-(--accent)/10 text-(--text)',
		border: 'border-(--accent)/25',
		iconText: 'text-(--accent)',
		badgeVariant: 'primary',
		defaultIcon: Sparkles,
		glow: 'shadow-[0_0_1.25rem_color-mix(in_srgb,var(--accent)_18%,transparent)]',
	},
	neutral: {
		surface: 'bg-(--foreground)/45 text-(--text)',
		border: 'border-(--border)/14',
		iconText: 'text-(--text-muted)',
		badgeVariant: 'muted',
		defaultIcon: Megaphone,
		glow: 'shadow-sm',
	},
	info: {
		surface: 'bg-(--accent-cyan,var(--accent))/10 text-(--text)',
		border: 'border-(--accent-cyan,var(--accent))/25',
		iconText: 'text-(--accent-cyan,var(--accent))',
		badgeVariant: 'primary',
		defaultIcon: Info,
		glow: 'shadow-[0_0_1.25rem_color-mix(in_srgb,var(--accent-cyan,var(--accent))_18%,transparent)]',
	},
	success: {
		surface: 'bg-(--accent-green)/10 text-(--text)',
		border: 'border-(--accent-green)/25',
		iconText: 'text-(--accent-green)',
		badgeVariant: 'success',
		defaultIcon: CheckCircle2,
		glow: 'shadow-[0_0_1.25rem_color-mix(in_srgb,var(--accent-green)_18%,transparent)]',
	},
	warning: {
		surface: 'bg-(--accent-orange)/10 text-(--text)',
		border: 'border-(--accent-orange)/30',
		iconText: 'text-(--accent-orange)',
		badgeVariant: 'warning',
		defaultIcon: AlertTriangle,
		glow: 'shadow-[0_0_1.25rem_color-mix(in_srgb,var(--accent-orange)_18%,transparent)]',
	},
	danger: {
		surface: 'bg-(--accent-red)/10 text-(--text)',
		border: 'border-(--accent-red)/30',
		iconText: 'text-(--accent-red)',
		badgeVariant: 'danger',
		defaultIcon: AlertCircle,
		glow: 'shadow-[0_0_1.25rem_color-mix(in_srgb,var(--accent-red)_18%,transparent)]',
	},
};

const BANNER_SIZES: Record<BannerSize, { pad: string; icon: string; text: string }> = {
	sm: { pad: 'px-3 py-1.5 gap-2', icon: 'h-3.5 w-3.5', text: 'text-xs' },
	md: { pad: 'px-4 py-2.5 gap-3', icon: 'h-4 w-4', text: 'text-xs sm:text-sm' },
	lg: { pad: 'px-5 py-3.5 gap-3.5', icon: 'h-4.5 w-4.5', text: 'text-sm' },
};

const BANNER_SHAPES: Record<BannerShape, Record<BannerSize, string>> = {
	square: { sm: 'rounded-none', md: 'rounded-none', lg: 'rounded-none' },
	sharp: { sm: 'rounded-[0.125rem]', md: 'rounded-[0.125rem]', lg: 'rounded-[0.1875rem]' },
	soft: { sm: 'rounded-[0.375rem]', md: 'rounded-[0.5rem]', lg: 'rounded-[0.5rem]' },
	bevel: { sm: 'rounded-[0.5rem] [corner-shape:bevel]', md: 'rounded-[0.625rem] [corner-shape:bevel]', lg: 'rounded-[0.75rem] [corner-shape:bevel]' },
	chamfer: {
		sm: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]',
		md: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]',
		lg: 'rounded-tl-none rounded-br-none rounded-tr-[0.75rem] rounded-bl-[0.75rem] [corner-shape:bevel]',
	},
	rounded: { sm: 'rounded-xl', md: 'rounded-2xl', lg: 'rounded-2xl' },
	deep: { sm: 'rounded-[1rem]', md: 'rounded-[1.25rem]', lg: 'rounded-[1.5rem]' },
	squircle: {
		sm: 'rounded-[0.875rem] [corner-shape:squircle]',
		md: 'rounded-[1.125rem] [corner-shape:squircle]',
		lg: 'rounded-[1.375rem] [corner-shape:squircle]',
	},
	pill: { sm: 'rounded-full', md: 'rounded-full', lg: 'rounded-full' },
};

export function Banner({
	variant: explicitVariant = 'primary',
	placement = 'inline',
	size: explicitSize,
	shape: explicitShape,
	badge,
	title,
	description,
	icon,
	action,
	center = false,
	gradient = false,
	glow = false,
	dismissible = false,
	storageKey,
	onDismiss,
	children,
	className = '',
	style,
	...props
}: BannerProps) {
	const { controlSize, shape: themeShape, gradientsEnabled } = useSafeTheme();
	const [dismissed, setDismissed] = useState(false);

	useEffect(() => {
		if (!storageKey || typeof window === 'undefined') return;
		try {
			if (window.localStorage.getItem(storageKey) === '1') {
				setDismissed(true);
			}
		} catch {
			// Ignore storage errors in sandboxed/private contexts
		}
	}, [storageKey]);

	if (dismissed) return null;

	const variant: BannerVariant = explicitVariant && explicitVariant in BANNER_VARIANTS ? explicitVariant : 'primary';
	const size: BannerSize = explicitSize && explicitSize in BANNER_SIZES ? explicitSize : controlSize;
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: BannerShape = resolvedShapeInput && resolvedShapeInput in BANNER_SHAPES ? resolvedShapeInput : 'squircle';
	const effectiveGradient = Boolean(gradient && gradientsEnabled);

	const spec = BANNER_VARIANTS[variant];
	const sizeSpec = BANNER_SIZES[size];
	const DefaultIcon = spec.defaultIcon;

	const isEdgeToEdge = placement === 'top' || placement === 'sticky';
	const placementClass =
		placement === 'sticky'
			? `sticky top-0 z-30 rounded-none border-x-0 border-t-0 border-b ${spec.border}`
			: placement === 'top'
				? `rounded-none border-x-0 border-t-0 border-b ${spec.border}`
				: `border ${spec.border} ${BANNER_SHAPES[shape][size]}`;

	const role = variant === 'danger' || variant === 'warning' ? 'alert' : variant === 'success' ? 'status' : 'region';
	const resolvedAriaLabel = props['aria-label'] ?? (role === 'region' && typeof title === 'string' ? title : role === 'region' ? 'Announcement' : undefined);

	const handleDismiss = () => {
		setDismissed(true);
		if (storageKey && typeof window !== 'undefined') {
			try {
				window.localStorage.setItem(storageKey, '1');
			} catch {
				// Ignore storage errors in sandboxed/private contexts
			}
		}
		onDismiss?.();
	};

	return (
		<div
			role={role}
			aria-label={resolvedAriaLabel}
			style={effectiveGradient ? { backgroundImage: 'var(--accent-gradient-soft)', ...style } : style}
			className={`relative flex w-full flex-wrap items-center backdrop-blur-md transition-all sm:flex-nowrap ${
				center ? 'justify-between sm:justify-center' : 'justify-between'
			} ${sizeSpec.pad} ${spec.surface} ${placementClass} ${glow ? spec.glow : isEdgeToEdge ? '' : 'shadow-xs'} ${className}`.trim()}
			{...props}>
			<div className={`flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1 ${center ? 'sm:flex-none sm:justify-center' : ''}`}>
				{icon !== false && (
					<span aria-hidden="true" className={`inline-flex shrink-0 items-center ${spec.iconText}`}>
						{icon !== undefined ? icon : <DefaultIcon className={sizeSpec.icon} />}
					</span>
				)}

				{badge && (
					<Badge variant={spec.badgeVariant} size="sm" shape={shape}>
						{badge}
					</Badge>
				)}

				<div className={`flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 leading-snug ${sizeSpec.text}`}>
					{title && <span className="font-bold text-(--text)">{title}</span>}
					{(description || children) && (
						<span className="text-(--text-muted)">
							{description}
							{children}
						</span>
					)}
				</div>
			</div>

			{(action || dismissible) && (
				<div className={`flex shrink-0 items-center gap-1.5 ${center ? 'sm:absolute sm:right-3' : ''}`}>
					{action}
					{dismissible && (
						<Button
							type="button"
							variant="secondary"
							ghost
							size="icon-sm"
							shape={shape}
							focusRing="inset"
							aria-label="Dismiss banner"
							onClick={handleDismiss}
							className="text-(--text-muted) hover:bg-(--border)/12 hover:text-(--text)">
							<X className="h-3.5 w-3.5" />
						</Button>
					)}
				</div>
			)}
		</div>
	);
}
