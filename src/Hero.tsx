/** @format */

'use client';

import React from 'react';
import { useSafeTheme, type XernerxGlow } from '@xernerx/react-providers';
import { Divider, Heading, type HeadingAnimation, type HeadingLevel } from '@xernerx/react-ui';
import { Breadcrumbs, type BreadcrumbItem } from './Breadcrumbs';

export type HeroVariant = 'default' | 'primary' | 'card';
export type HeroSize = 'sm' | 'md' | 'lg';
export type HeroShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface HeroProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
	/** Main page or section title */
	title: React.ReactNode;
	/** Semantic heading level (default 'h1') */
	as?: HeadingLevel;
	/** Optional supporting description aligned beneath the leading icon and title row */
	description?: React.ReactNode;
	/** Optional uppercase kicker/eyebrow above the title */
	eyebrow?: React.ReactNode;
	/** Optional badge displayed beside the title */
	badge?: React.ReactNode;
	/** Optional framed icon displayed beside the title block */
	icon?: React.ReactNode;
	/** Optional breadcrumb trail rendered cleanly above the title */
	breadcrumbs?: BreadcrumbItem[];
	/** Right-aligned primary/secondary action buttons */
	actions?: React.ReactNode;
	/** Visual presentation: 'default' (transparent), 'card' (glass card), or 'primary' (accent hero card) */
	variant?: HeroVariant;
	/** Density-aware scale; inherits controlSize ('sm' | 'md' | 'lg') when omitted */
	size?: HeroSize;
	/** Corner geometry for card/primary surface & icon box (default theme shape) */
	shape?: HeroShape;
	/** Renders a subtle Divider below the hero (default false) */
	divider?: boolean;
	/** Applies the theme's var(--accent-gradient) to the heading (and soft surface wash on card/primary variants) */
	gradient?: boolean;
	/** Heading animation profile (`true` / `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`) */
	animate?: boolean | HeadingAnimation;
	/** Composable accent glow aura on the heading (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`). Combines cleanly with `gradient` & `animate`. */
	glow?: boolean | XernerxGlow;
	/** Optional extra slot below the main row (e.g. Tabs, toolbar, or status metadata) */
	children?: React.ReactNode;
}

const HERO_VARIANTS: Record<HeroVariant, string> = {
	default: '',
	card: 'border border-(--border)/12 bg-(--foreground)/30 shadow-sm backdrop-blur-md',
	primary: 'border border-(--accent)/30 bg-(--foreground)/40 shadow-[0_0_1.5rem_color-mix(in_srgb,var(--accent)_18%,transparent)] backdrop-blur-md',
};

const HERO_SIZES: Record<HeroSize, { pad: string; iconBox: string; headingSize: 'lg' | 'xl' | '2xl' }> = {
	sm: { pad: 'p-4 gap-3', iconBox: 'h-10 w-10', headingSize: 'lg' },
	md: { pad: 'p-5 gap-4', iconBox: 'h-12 w-12', headingSize: 'xl' },
	lg: { pad: 'p-6 gap-5', iconBox: 'h-14 w-14', headingSize: '2xl' },
};

const HERO_SHAPES: Record<HeroShape, Record<HeroSize, { surface: string; icon: string }>> = {
	square: {
		sm: { surface: 'rounded-none', icon: 'rounded-none' },
		md: { surface: 'rounded-none', icon: 'rounded-none' },
		lg: { surface: 'rounded-none', icon: 'rounded-none' },
	},
	sharp: {
		sm: { surface: 'rounded-[0.125rem]', icon: 'rounded-[0.0625rem]' },
		md: { surface: 'rounded-[0.125rem]', icon: 'rounded-[0.0625rem]' },
		lg: { surface: 'rounded-[0.1875rem]', icon: 'rounded-[0.125rem]' },
	},
	soft: {
		sm: { surface: 'rounded-[0.375rem]', icon: 'rounded-[0.25rem]' },
		md: { surface: 'rounded-[0.5rem]', icon: 'rounded-[0.25rem]' },
		lg: { surface: 'rounded-[0.5rem]', icon: 'rounded-[0.375rem]' },
	},
	bevel: {
		sm: { surface: 'rounded-[0.625rem] [corner-shape:bevel]', icon: 'rounded-[0.3125rem] [corner-shape:bevel]' },
		md: { surface: 'rounded-[0.75rem] [corner-shape:bevel]', icon: 'rounded-[0.375rem] [corner-shape:bevel]' },
		lg: { surface: 'rounded-[0.875rem] [corner-shape:bevel]', icon: 'rounded-[0.5rem] [corner-shape:bevel]' },
	},
	chamfer: {
		sm: { surface: 'rounded-tl-none rounded-br-none rounded-tr-[0.625rem] rounded-bl-[0.625rem] [corner-shape:bevel]', icon: 'rounded-tl-none rounded-br-none rounded-tr-[0.3125rem] rounded-bl-[0.3125rem] [corner-shape:bevel]' },
		md: { surface: 'rounded-tl-none rounded-br-none rounded-tr-[0.75rem] rounded-bl-[0.75rem] [corner-shape:bevel]', icon: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]' },
		lg: { surface: 'rounded-tl-none rounded-br-none rounded-tr-[0.875rem] rounded-bl-[0.875rem] [corner-shape:bevel]', icon: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]' },
	},
	rounded: {
		sm: { surface: 'rounded-2xl', icon: 'rounded-xl' },
		md: { surface: 'rounded-3xl', icon: 'rounded-2xl' },
		lg: { surface: 'rounded-3xl', icon: 'rounded-2xl' },
	},
	deep: {
		sm: { surface: 'rounded-[1.25rem]', icon: 'rounded-[0.75rem]' },
		md: { surface: 'rounded-[1.5rem]', icon: 'rounded-[0.875rem]' },
		lg: { surface: 'rounded-[1.75rem]', icon: 'rounded-[1rem]' },
	},
	squircle: {
		sm: { surface: 'rounded-[1.25rem] [corner-shape:squircle]', icon: 'rounded-[0.875rem] [corner-shape:squircle]' },
		md: { surface: 'rounded-[1.75rem] [corner-shape:squircle]', icon: 'rounded-[1.125rem] [corner-shape:squircle]' },
		lg: { surface: 'rounded-[2.125rem] [corner-shape:squircle]', icon: 'rounded-[1.375rem] [corner-shape:squircle]' },
	},
	pill: {
		sm: { surface: 'rounded-[1.75rem]', icon: 'rounded-full' },
		md: { surface: 'rounded-[2.25rem]', icon: 'rounded-full' },
		lg: { surface: 'rounded-[2.625rem]', icon: 'rounded-full' },
	},
};

export function Hero({
	title,
	as = 'h1',
	description,
	eyebrow,
	badge,
	icon,
	breadcrumbs,
	actions,
	variant: explicitVariant = 'default',
	size: explicitSize,
	shape: explicitShape,
	divider = false,
	gradient = false,
	animate = false,
	glow = false,
	children,
	className = '',
	style,
	...props
}: HeroProps) {
	const { controlSize, shape: themeShape, gradientsEnabled } = useSafeTheme();
	const variant: HeroVariant = explicitVariant && explicitVariant in HERO_VARIANTS ? explicitVariant : 'default';
	const size: HeroSize = explicitSize && explicitSize in HERO_SIZES ? explicitSize : controlSize;
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: HeroShape = resolvedShapeInput && resolvedShapeInput in HERO_SHAPES ? resolvedShapeInput : 'squircle';
	const effectiveGradient = Boolean(gradient && gradientsEnabled);

	const sizeSpec = HERO_SIZES[size];
	const shapeSpec = HERO_SHAPES[shape][size];
	const isFramed = variant !== 'default';

	const dividerNode = divider ? <Divider variant={effectiveGradient ? 'gradient' : 'muted'} /> : null;

	const headerNode = (
		<header
			style={effectiveGradient && isFramed ? { backgroundImage: 'var(--accent-gradient-soft)', ...style } : style}
			className={`flex w-full flex-col ${isFramed ? `${HERO_VARIANTS[variant]} ${sizeSpec.pad} ${shapeSpec.surface}` : 'gap-3'} ${className}`.trim()}
			{...props}>
			{breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} ghost size="sm" className="-ml-2" />}

			<div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
				<div className="flex min-w-0 flex-1 flex-col gap-2">
					<div className="flex min-w-0 items-center gap-3.5">
						{icon && (
							<div
								aria-hidden="true"
								data-skeleton="block"
								style={effectiveGradient ? { backgroundImage: 'var(--accent-gradient)' } : undefined}
								className={`flex shrink-0 items-center justify-center border shadow-xs ${
									effectiveGradient ? 'border-white/15 text-(--accent-contrast)' : 'border-(--accent)/30 bg-(--accent)/12 text-(--accent)'
								} ${sizeSpec.iconBox} ${shapeSpec.icon}`}>
								{icon}
							</div>
						)}
						<Heading as={as} size={sizeSpec.headingSize} gradient={effectiveGradient} animate={animate} glow={glow} eyebrow={eyebrow} badge={badge} className="min-w-0">
							{title}
						</Heading>
					</div>
					{description && <p className="max-w-2xl text-xs leading-relaxed text-(--text-muted) sm:text-sm">{description}</p>}
				</div>

				{actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
			</div>

			{children && <div className="w-full">{children}</div>}
			{!isFramed && dividerNode}
		</header>
	);

	if (isFramed && dividerNode) {
		return (
			<div className="flex w-full flex-col gap-3">
				{headerNode}
				{dividerNode}
			</div>
		);
	}

	return headerNode;
}
