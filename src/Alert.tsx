/** @format */

'use client';

import React, { useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import { useSafeTheme } from '@xernerx/react-providers';
import { Button } from '@xernerx/react-ui';

export type AlertVariant = 'primary' | 'info' | 'success' | 'warning' | 'danger';
export type AlertSize = 'sm' | 'md' | 'lg';
export type AlertShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface AlertProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
	/** Semantic banner tone (default 'primary') */
	variant?: AlertVariant;
	/** Density-aware padding & typography; inherits controlSize when omitted */
	size?: AlertSize;
	/** Corner geometry matching Card & EmptyState (default 'rounded') */
	shape?: AlertShape;
	/** Hide outer border & fill while keeping semantic icon/text color */
	ghost?: boolean;
	/** Optional bold heading */
	title?: React.ReactNode;
	/** Optional supporting description (or pass children) */
	description?: React.ReactNode;
	/** Custom icon or `false` to hide the default semantic icon */
	icon?: React.ReactNode | false;
	/** Optional right-aligned CTA button(s) */
	action?: React.ReactNode;
	/** Show a dismiss button that hides the alert (and fires onDismiss) */
	dismissible?: boolean;
	onDismiss?: () => void;
	children?: React.ReactNode;
}

const ALERT_VARIANTS: Record<AlertVariant, { surface: string; ghost: string; iconWrap: string; title: string; defaultIcon: React.ElementType }> = {
	primary: {
		surface: 'border-(--accent)/30 bg-(--accent)/10 text-(--text)',
		ghost: 'border-transparent bg-transparent text-(--text)',
		iconWrap: 'bg-(--accent)/15 text-(--accent)',
		title: 'text-(--text)',
		defaultIcon: Sparkles,
	},
	info: {
		surface: 'border-(--accent-cyan,var(--accent))/30 bg-(--accent-cyan,var(--accent))/10 text-(--text)',
		ghost: 'border-transparent bg-transparent text-(--text)',
		iconWrap: 'bg-(--accent-cyan,var(--accent))/15 text-(--accent-cyan,var(--accent))',
		title: 'text-(--text)',
		defaultIcon: Info,
	},
	success: {
		surface: 'border-(--accent-green)/30 bg-(--accent-green)/10 text-(--text)',
		ghost: 'border-transparent bg-transparent text-(--text)',
		iconWrap: 'bg-(--accent-green)/15 text-(--accent-green)',
		title: 'text-(--text)',
		defaultIcon: CheckCircle2,
	},
	warning: {
		surface: 'border-(--accent-orange)/35 bg-(--accent-orange)/10 text-(--text)',
		ghost: 'border-transparent bg-transparent text-(--text)',
		iconWrap: 'bg-(--accent-orange)/15 text-(--accent-orange)',
		title: 'text-(--text)',
		defaultIcon: AlertTriangle,
	},
	danger: {
		surface: 'border-(--accent-red)/35 bg-(--accent-red)/10 text-(--text)',
		ghost: 'border-transparent bg-transparent text-(--text)',
		iconWrap: 'bg-(--accent-red)/15 text-(--accent-red)',
		title: 'text-(--text)',
		defaultIcon: AlertCircle,
	},
};

const ALERT_SIZES: Record<AlertSize, { pad: string; iconBox: string; iconSize: string; title: string; body: string }> = {
	sm: { pad: 'p-3 gap-2.5', iconBox: 'h-7 w-7', iconSize: 'h-3.5 w-3.5', title: 'text-xs', body: 'text-xs' },
	md: { pad: 'p-4 gap-3', iconBox: 'h-8 w-8', iconSize: 'h-4 w-4', title: 'text-sm', body: 'text-xs' },
	lg: { pad: 'p-5 gap-3.5', iconBox: 'h-9 w-9', iconSize: 'h-4.5 w-4.5', title: 'text-base', body: 'text-sm' },
};

const ALERT_SHAPES: Record<AlertShape, Record<AlertSize, { surface: string; icon: string; btn: string }>> = {
	square: {
		sm: { surface: 'rounded-none', icon: 'rounded-none', btn: 'rounded-none' },
		md: { surface: 'rounded-none', icon: 'rounded-none', btn: 'rounded-none' },
		lg: { surface: 'rounded-none', icon: 'rounded-none', btn: 'rounded-none' },
	},
	sharp: {
		sm: { surface: 'rounded-[0.125rem]', icon: 'rounded-[0.0625rem]', btn: 'rounded-[0.0625rem]' },
		md: { surface: 'rounded-[0.125rem]', icon: 'rounded-[0.0625rem]', btn: 'rounded-[0.0625rem]' },
		lg: { surface: 'rounded-[0.1875rem]', icon: 'rounded-[0.125rem]', btn: 'rounded-[0.125rem]' },
	},
	soft: {
		sm: { surface: 'rounded-[0.375rem]', icon: 'rounded-[0.25rem]', btn: 'rounded-[0.25rem]' },
		md: { surface: 'rounded-[0.5rem]', icon: 'rounded-[0.25rem]', btn: 'rounded-[0.25rem]' },
		lg: { surface: 'rounded-[0.5rem]', icon: 'rounded-[0.375rem]', btn: 'rounded-[0.375rem]' },
	},
	bevel: {
		sm: { surface: 'rounded-[0.625rem] [corner-shape:bevel]', icon: 'rounded-[0.3125rem] [corner-shape:bevel]', btn: 'rounded-[0.375rem] [corner-shape:bevel]' },
		md: { surface: 'rounded-[0.75rem] [corner-shape:bevel]', icon: 'rounded-[0.375rem] [corner-shape:bevel]', btn: 'rounded-[0.5rem] [corner-shape:bevel]' },
		lg: { surface: 'rounded-[0.875rem] [corner-shape:bevel]', icon: 'rounded-[0.5rem] [corner-shape:bevel]', btn: 'rounded-[0.625rem] [corner-shape:bevel]' },
	},
	deep: {
		sm: { surface: 'rounded-[1.25rem]', icon: 'rounded-[0.75rem]', btn: 'rounded-[0.75rem]' },
		md: { surface: 'rounded-[1.5rem]', icon: 'rounded-[0.875rem]', btn: 'rounded-[1rem]' },
		lg: { surface: 'rounded-[1.75rem]', icon: 'rounded-[1rem]', btn: 'rounded-[1.25rem]' },
	},
	chamfer: {
		sm: { surface: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]', icon: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]', btn: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]' },
		md: { surface: 'rounded-tl-none rounded-br-none rounded-tr-[0.75rem] rounded-bl-[0.75rem] [corner-shape:bevel]', icon: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]', btn: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]' },
		lg: { surface: 'rounded-tl-none rounded-br-none rounded-tr-[0.875rem] rounded-bl-[0.875rem] [corner-shape:bevel]', icon: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]', btn: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]' },
	},
	rounded: {
		sm: { surface: 'rounded-xl', icon: 'rounded-lg', btn: 'rounded-lg' },
		md: { surface: 'rounded-2xl', icon: 'rounded-xl', btn: 'rounded-lg' },
		lg: { surface: 'rounded-2xl', icon: 'rounded-xl', btn: 'rounded-xl' },
	},
	squircle: {
		sm: { surface: 'rounded-[0.9375rem] [corner-shape:squircle]', icon: 'rounded-[0.5625rem] [corner-shape:squircle]', btn: 'rounded-[0.5625rem] [corner-shape:squircle]' },
		md: { surface: 'rounded-[1.25rem] [corner-shape:squircle]', icon: 'rounded-[0.6875rem] [corner-shape:squircle]', btn: 'rounded-[0.625rem] [corner-shape:squircle]' },
		lg: { surface: 'rounded-[1.5rem] [corner-shape:squircle]', icon: 'rounded-[0.75rem] [corner-shape:squircle]', btn: 'rounded-[0.6875rem] [corner-shape:squircle]' },
	},
	pill: {
		sm: { surface: 'rounded-2xl', icon: 'rounded-full', btn: 'rounded-full' },
		md: { surface: 'rounded-3xl', icon: 'rounded-full', btn: 'rounded-full' },
		lg: { surface: 'rounded-3xl', icon: 'rounded-full', btn: 'rounded-full' },
	},
};

export function Alert({
	variant: explicitVariant = 'primary',
	size: explicitSize,
	shape: explicitShape,
	ghost = false,
	title,
	description,
	icon,
	action,
	dismissible = false,
	onDismiss,
	children,
	className = '',
	...props
}: AlertProps) {
	const { controlSize, shape: themeShape } = useSafeTheme();
	const [dismissed, setDismissed] = useState(false);

	if (dismissed) return null;

	const variant: AlertVariant = explicitVariant && explicitVariant in ALERT_VARIANTS ? explicitVariant : 'primary';
	const size: AlertSize = explicitSize && explicitSize in ALERT_SIZES ? explicitSize : controlSize;
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: AlertShape = resolvedShapeInput && resolvedShapeInput in ALERT_SHAPES ? resolvedShapeInput : 'squircle';

	const spec = ALERT_VARIANTS[variant];
	const sizeSpec = ALERT_SIZES[size];
	const shapeSpec = ALERT_SHAPES[shape][size];
	const DefaultIcon = spec.defaultIcon;
	const role = variant === 'danger' || variant === 'warning' ? 'alert' : 'status';

	return (
		<div
			role={role}
			className={`relative flex items-start border backdrop-blur-md transition-all ${sizeSpec.pad} ${
				ghost ? spec.ghost : `${spec.surface} shadow-xs`
			} ${shapeSpec.surface} ${className}`.trim()}
			{...props}>
			{icon !== false && (
				<div aria-hidden="true" className={`flex shrink-0 items-center justify-center ${sizeSpec.iconBox} ${shapeSpec.icon} ${spec.iconWrap}`}>
					{icon !== undefined ? icon : <DefaultIcon className={sizeSpec.iconSize} />}
				</div>
			)}

			<div className="flex min-w-0 flex-1 flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
				<div className="flex min-w-0 flex-1 flex-col gap-1">
					{title && <div className={`font-bold leading-snug ${sizeSpec.title} ${spec.title}`}>{title}</div>}
					{(description || children) && (
						<div className={`leading-relaxed text-(--text-muted) ${sizeSpec.body}`}>
							{description}
							{children}
						</div>
					)}
				</div>

				{action && <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:self-center">{action}</div>}
			</div>

			{dismissible && (
				<Button
					type="button"
					variant="secondary"
					ghost
					size="icon-sm"
					shape={shape}
					focusRing="inset"
					aria-label="Dismiss alert"
					onClick={() => {
						setDismissed(true);
						onDismiss?.();
					}}
					className={`shrink-0 text-(--text-muted) hover:bg-(--border)/12 hover:text-(--text) ${shapeSpec.btn}`}>
					<X className="h-3.5 w-3.5" />
				</Button>
			)}
		</div>
	);
}
