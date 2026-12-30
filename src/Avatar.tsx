/** @format */

'use client';

import React, { useEffect, useId, useState } from 'react';
import { User } from 'lucide-react';
import { useSafePlatform, useSafeTheme } from '@xernerx/react-providers';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarShape = 'square' | 'rounded' | 'squircle' | 'circle';
export type AvatarStatus = 'online' | 'idle' | 'dnd' | 'offline';
export type AvatarDevice = 'desktop' | 'mobile' | 'tablet';
export type AvatarPlatform = AvatarDevice | 'auto' | boolean;

export interface AvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
	/** Image URL */
	src?: string | null;
	/** Accessible alt text (falls back to `name`) */
	alt?: string;
	/** Full name used to generate 1–2 letter initials fallback */
	name?: string;
	/** Custom fallback content when image is missing or fails to load */
	fallback?: React.ReactNode;
	/** Size preset; inherits density controlSize ('sm' | 'md' | 'lg') when omitted */
	size?: AvatarSize;
	/** Corner geometry (default 'circle') */
	shape?: AvatarShape;
	/** Presence indicator with Discord-style SVG cutout (online dot, idle moon, dnd minus, offline ring) */
	status?: AvatarStatus;
	/** Show a device presence cutout icon (`desktop` | `mobile` | `tablet`), or pass `'auto'` / `true` to read live from `PlatformProvider` */
	platform?: AvatarPlatform;
	/** Optional accent highlight ring */
	ring?: boolean;
	/** Optional custom background hex for initials/fallback */
	color?: string;
}

const AVATAR_SIZES: Record<AvatarSize, { box: string; text: string; icon: string; rem: number }> = {
	xs: { box: 'h-6 w-6', text: 'text-[0.625rem]', icon: 'h-3 w-3', rem: 1.5 },
	sm: { box: 'h-8 w-8', text: 'text-xs', icon: 'h-3.5 w-3.5', rem: 2 },
	md: { box: 'h-10 w-10', text: 'text-sm', icon: 'h-4 w-4', rem: 2.5 },
	lg: { box: 'h-12 w-12', text: 'text-base', icon: 'h-5 w-5', rem: 3 },
	xl: { box: 'h-16 w-16', text: 'text-lg', icon: 'h-6 w-6', rem: 4 },
};

const AVATAR_RING_SHAPES: Record<AvatarShape, Record<AvatarSize, string>> = {
	square: {
		xs: 'rounded-none',
		sm: 'rounded-none',
		md: 'rounded-none',
		lg: 'rounded-none',
		xl: 'rounded-none',
	},
	circle: {
		xs: 'rounded-full',
		sm: 'rounded-full',
		md: 'rounded-full',
		lg: 'rounded-full',
		xl: 'rounded-full',
	},
	squircle: {
		xs: 'rounded-[0.75rem] [corner-shape:squircle]',
		sm: 'rounded-[0.9375rem] [corner-shape:squircle]',
		md: 'rounded-[1.125rem] [corner-shape:squircle]',
		lg: 'rounded-[1.375rem] [corner-shape:squircle]',
		xl: 'rounded-[1.625rem] [corner-shape:squircle]',
	},
	rounded: {
		xs: 'rounded-[0.625rem]',
		sm: 'rounded-[0.75rem]',
		md: 'rounded-[1rem]',
		lg: 'rounded-[1.25rem]',
		xl: 'rounded-[1.25rem]',
	},
};

const AVATAR_SHAPES: Record<AvatarShape, Record<AvatarSize, string>> = {
	square: {
		xs: 'rounded-none',
		sm: 'rounded-none',
		md: 'rounded-none',
		lg: 'rounded-none',
		xl: 'rounded-none',
	},
	circle: {
		xs: 'rounded-full',
		sm: 'rounded-full',
		md: 'rounded-full',
		lg: 'rounded-full',
		xl: 'rounded-full',
	},
	squircle: {
		xs: 'rounded-[0.5rem] [corner-shape:squircle]',
		sm: 'rounded-[0.6875rem] [corner-shape:squircle]',
		md: 'rounded-[0.875rem] [corner-shape:squircle]',
		lg: 'rounded-[1.125rem] [corner-shape:squircle]',
		xl: 'rounded-[1.375rem] [corner-shape:squircle]',
	},
	rounded: {
		xs: 'rounded-md',
		sm: 'rounded-lg',
		md: 'rounded-xl',
		lg: 'rounded-2xl',
		xl: 'rounded-2xl',
	},
};

const STATUS_META: Record<AvatarStatus, { text: string; label: string }> = {
	online: { text: 'text-(--accent-green)', label: 'Online' },
	idle: { text: 'text-(--accent-yellow)', label: 'Idle' },
	dnd: { text: 'text-(--accent-red)', label: 'Do not disturb' },
	offline: { text: 'text-(--text-muted)', label: 'Offline' },
};

const DEVICE_LABELS: Record<AvatarDevice, string> = {
	desktop: 'Desktop',
	mobile: 'Mobile',
	tablet: 'Tablet',
};

function StatusGlyph({ status, device }: { status: AvatarStatus; device: AvatarDevice | null }) {
	if (device === 'mobile') {
		return (
			<svg viewBox="0 0 14 20" fill="currentColor" className="h-full w-full" aria-hidden="true">
				<path
					fillRule="evenodd"
					clipRule="evenodd"
					d="M3.5 1H10.5A2.5 2.5 0 0 1 13 3.5V16.5A2.5 2.5 0 0 1 10.5 19H3.5A2.5 2.5 0 0 1 1 16.5V3.5A2.5 2.5 0 0 1 3.5 1ZM4 3.5H10A0.8 0.8 0 0 1 10.8 4.3V13A0.8 0.8 0 0 1 10 13.8H4A0.8 0.8 0 0 1 3.2 13V4.3A0.8 0.8 0 0 1 4 3.5ZM7 15.25A1.15 1.15 0 1 0 7 17.55A1.15 1.15 0 1 0 7 15.25Z"
				/>
			</svg>
		);
	}

	if (device === 'tablet') {
		return (
			<svg viewBox="0 0 16 20" fill="currentColor" className="h-full w-full" aria-hidden="true">
				<path
					fillRule="evenodd"
					clipRule="evenodd"
					d="M3.5 1H12.5A2.5 2.5 0 0 1 15 3.5V16.5A2.5 2.5 0 0 1 12.5 19H3.5A2.5 2.5 0 0 1 1 16.5V3.5A2.5 2.5 0 0 1 3.5 1ZM4 3.5H12A0.8 0.8 0 0 1 12.8 4.3V13.4A0.8 0.8 0 0 1 12 14.2H4A0.8 0.8 0 0 1 3.2 13.4V4.3A0.8 0.8 0 0 1 4 3.5ZM8 15.5A1.1 1.1 0 1 0 8 17.7A1.1 1.1 0 1 0 8 15.5Z"
				/>
			</svg>
		);
	}

	if (device === 'desktop') {
		return (
			<svg viewBox="0 0 20 18" fill="currentColor" className="h-full w-full" aria-hidden="true">
				<path
					fillRule="evenodd"
					clipRule="evenodd"
					d="M3.2 1H16.8A2.2 2.2 0 0 1 19 3.2V11.3A2.2 2.2 0 0 1 16.8 13.5H3.2A2.2 2.2 0 0 1 1 11.3V3.2A2.2 2.2 0 0 1 3.2 1ZM4.1 3.4H15.9A0.7 0.7 0 0 1 16.6 4.1V10.4A0.7 0.7 0 0 1 15.9 11.1H4.1A0.7 0.7 0 0 1 3.4 10.4V4.1A0.7 0.7 0 0 1 4.1 3.4Z"
				/>
				<path d="M8.3 13.1H11.7V15.5H14.3A1 1 0 0 1 14.3 17.3H5.7A1 1 0 0 1 5.7 15.5H8.3Z" />
			</svg>
		);
	}

	if (status === 'idle') {
		return (
			<svg viewBox="0 0 16 16" fill="currentColor" className="h-full w-full" aria-hidden="true">
				<path d="M8.2 1.5A6.5 6.5 0 1 1 1.5 8.2A4.8 4.8 0 0 0 8.2 1.5Z" />
			</svg>
		);
	}

	if (status === 'dnd') {
		return (
			<svg viewBox="0 0 16 16" fill="currentColor" className="h-full w-full" aria-hidden="true">
				<path
					fillRule="evenodd"
					clipRule="evenodd"
					d="M8 1.5A6.5 6.5 0 1 0 8 14.5A6.5 6.5 0 1 0 8 1.5ZM4.75 6.6H11.25A1.4 1.4 0 0 1 11.25 9.4H4.75A1.4 1.4 0 0 1 4.75 6.6Z"
				/>
			</svg>
		);
	}

	if (status === 'offline') {
		return (
			<svg viewBox="0 0 16 16" fill="currentColor" className="h-full w-full" aria-hidden="true">
				<path
					fillRule="evenodd"
					clipRule="evenodd"
					d="M8 1.5A6.5 6.5 0 1 0 8 14.5A6.5 6.5 0 1 0 8 1.5ZM8 4.7A3.3 3.3 0 1 1 8 11.3A3.3 3.3 0 1 1 8 4.7Z"
				/>
			</svg>
		);
	}

	return (
		<svg viewBox="0 0 16 16" fill="currentColor" className="h-full w-full" aria-hidden="true">
			<circle cx="8" cy="8" r="6.5" />
		</svg>
	);
}

const BADGE_GEOMETRY: Record<AvatarDevice | 'dot', { style: React.CSSProperties; mask: React.ReactNode }> = {
	dot: {
		style: { bottom: '-2%', right: '-2%', width: '34%', height: '34%' },
		mask: <circle cx="0.85" cy="0.85" r="0.21" fill="black" />,
	},
	mobile: {
		style: { bottom: '-3%', right: '-2%', width: '30%', height: '42%' },
		mask: <rect x="0.65" y="0.54" width="0.44" height="0.56" rx="0.11" fill="black" />,
	},
	tablet: {
		style: { bottom: '-3%', right: '-2%', width: '34%', height: '42%' },
		mask: <rect x="0.61" y="0.54" width="0.48" height="0.56" rx="0.11" fill="black" />,
	},
	desktop: {
		style: { bottom: '-3%', right: '-4%', width: '42%', height: '38%' },
		mask: <rect x="0.55" y="0.58" width="0.56" height="0.52" rx="0.11" fill="black" />,
	},
};

function getInitials(name?: string): string {
	if (!name) return '';
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return '';
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
	return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function Avatar({
	src,
	alt,
	name,
	fallback,
	size: explicitSize,
	shape: explicitShape = 'circle',
	status,
	platform,
	ring = false,
	color,
	className = '',
	style,
	...props
}: AvatarProps) {
	const { controlSize } = useSafeTheme();
	const { device: detectedDevice } = useSafePlatform();
	const rawId = useId();
	const maskId = `xrx-av-mask-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
	const ringMaskId = `xrx-av-rmask-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
	const size: AvatarSize = explicitSize && explicitSize in AVATAR_SIZES ? explicitSize : controlSize;
	const shape: AvatarShape = explicitShape && explicitShape in AVATAR_SHAPES ? explicitShape : 'circle';
	const [imgError, setImgError] = useState(false);

	useEffect(() => {
		setImgError(false);
	}, [src]);

	const sizeSpec = AVATAR_SIZES[size];
	const shapeClass = AVATAR_SHAPES[shape][size];
	const ringShapeClass = AVATAR_RING_SHAPES[shape][size];
	const ringScale = sizeSpec.rem / (sizeSpec.rem + 0.5);
	const ringOffset = 0.25 / (sizeSpec.rem + 0.5);
	const showImg = Boolean(src && !imgError);
	const initials = getInitials(name);

	const wantsPlatform = Boolean(platform);
	const resolvedDevice: AvatarDevice | null = !platform
		? null
		: platform === true || platform === 'auto'
			? detectedDevice in DEVICE_LABELS
				? (detectedDevice as AvatarDevice)
				: null
			: typeof platform === 'string' && platform in DEVICE_LABELS
				? (platform as AvatarDevice)
				: null;

	const effectiveStatus: AvatarStatus | null = status && status in STATUS_META ? status : wantsPlatform ? 'online' : null;
	const statusSpec = effectiveStatus ? STATUS_META[effectiveStatus] : null;
	const activeDevice: AvatarDevice | null = resolvedDevice && effectiveStatus !== 'offline' ? resolvedDevice : null;
	const geometry = BADGE_GEOMETRY[activeDevice ?? 'dot'];

	const statusTitle = statusSpec ? (activeDevice ? `${statusSpec.label} · ${DEVICE_LABELS[activeDevice]}` : statusSpec.label) : undefined;
	const accessibleName = alt ?? name ?? 'Avatar';

	const maskStyle: React.CSSProperties | undefined = statusSpec
		? {
				maskImage: `url(#${maskId})`,
				WebkitMaskImage: `url(#${maskId})`,
			}
		: undefined;

	const ringMaskStyle: React.CSSProperties | undefined = statusSpec
		? {
				maskImage: `url(#${ringMaskId})`,
				WebkitMaskImage: `url(#${ringMaskId})`,
			}
		: undefined;

	return (
		<span
			role="img"
			aria-label={statusTitle ? `${accessibleName} (${statusTitle})` : accessibleName}
			className={`relative inline-flex shrink-0 select-none items-center justify-center ${sizeSpec.box} ${className}`.trim()}
			style={style}
			{...props}>
			{statusSpec && (
				<svg aria-hidden="true" width="0" height="0" className="pointer-events-none absolute">
					<defs>
						<mask id={maskId} x="-0.25" y="-0.25" width="1.5" height="1.5" maskContentUnits="objectBoundingBox">
							<rect x="-0.25" y="-0.25" width="1.5" height="1.5" fill="white" />
							{geometry.mask}
						</mask>
						{ring && (
							<mask id={ringMaskId} x="-0.25" y="-0.25" width="1.5" height="1.5" maskContentUnits="objectBoundingBox">
								<rect x="-0.25" y="-0.25" width="1.5" height="1.5" fill="white" />
								<g transform={`translate(${ringOffset} ${ringOffset}) scale(${ringScale})`}>{geometry.mask}</g>
							</mask>
						)}
					</defs>
				</svg>
			)}

			{ring && (
				<span
					aria-hidden="true"
					style={ringMaskStyle}
					className={`pointer-events-none absolute -inset-[0.25rem] border-[0.125rem] border-(--accent)/35 ${ringShapeClass}`}
				/>
			)}

			<span
				className={`flex h-full w-full items-center justify-center overflow-hidden border font-bold ${shapeClass} ${
					ring ? 'border-(--accent)' : 'border-(--border)/18'
				} ${showImg ? 'bg-(--foreground)/40' : color ? 'text-white' : 'bg-(--accent)/15 text-(--accent)'}`}
				style={{
					...(!showImg && color ? { backgroundColor: color } : undefined),
					...maskStyle,
				}}>
				{showImg ? (
					<img
						src={src ?? ''}
						alt={accessibleName}
						onError={() => setImgError(true)}
						className="h-full w-full object-cover"
					/>
				) : fallback !== undefined ? (
					fallback
				) : initials ? (
					<span className={`leading-none tracking-tight ${sizeSpec.text}`}>{initials}</span>
				) : (
					<User className={sizeSpec.icon} aria-hidden="true" />
				)}
			</span>

			{statusSpec && effectiveStatus && (
				<span
					title={statusTitle}
					aria-hidden="true"
					data-status={effectiveStatus}
					data-platform={activeDevice ?? undefined}
					style={geometry.style}
					className={`pointer-events-none absolute z-10 flex items-center justify-center ${statusSpec.text}`}>
					<StatusGlyph status={effectiveStatus} device={activeDevice} />
				</span>
			)}
		</span>
	);
}

export interface AvatarGroupProps extends React.HTMLAttributes<HTMLDivElement> {
	/** Maximum number of avatars to display before showing a +N overflow badge */
	max?: number;
	size?: AvatarSize;
	shape?: AvatarShape;
	children: React.ReactNode;
}

export function AvatarGroup({ max, size: explicitSize, shape: explicitShape = 'circle', className = '', children, ...props }: AvatarGroupProps) {
	const { controlSize } = useSafeTheme();
	const size: AvatarSize = explicitSize && explicitSize in AVATAR_SIZES ? explicitSize : controlSize;
	const shape: AvatarShape = explicitShape && explicitShape in AVATAR_SHAPES ? explicitShape : 'circle';

	const items = React.Children.toArray(children).filter(React.isValidElement);
	const limit = typeof max === 'number' && max > 0 ? Math.floor(max) : items.length;
	const visible = items.slice(0, limit);
	const overflow = Math.max(0, items.length - visible.length);
	const sizeSpec = AVATAR_SIZES[size];
	const shapeClass = AVATAR_SHAPES[shape][size];

	return (
		<div className={`inline-flex items-center -space-x-2.5 ${className}`.trim()} {...props}>
			{visible.map((child, idx) => (
				<span key={idx} className={`inline-flex ring-2 ring-(--background) ${shapeClass}`}>
					{React.cloneElement(child as React.ReactElement<AvatarProps>, {
						size: (child.props as AvatarProps).size ?? size,
						shape: (child.props as AvatarProps).shape ?? shape,
					})}
				</span>
			))}
			{overflow > 0 && (
				<span
					aria-label={`${overflow} more`}
					className={`inline-flex shrink-0 items-center justify-center border border-(--border)/20 bg-(--foreground)/85 font-bold text-(--text-muted) ring-2 ring-(--background) backdrop-blur-md ${sizeSpec.box} ${sizeSpec.text} ${shapeClass}`}>
					+{overflow}
				</span>
			)}
		</div>
	);
}
