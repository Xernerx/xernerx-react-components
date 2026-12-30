/** @format */

'use client';

import React, { useState } from 'react';
import { ChevronRight, MoreHorizontal } from 'lucide-react';
import { Button } from '@xernerx/react-ui';
import { useSafeTheme } from '@xernerx/react-providers';

export type BreadcrumbsSize = 'sm' | 'md' | 'lg';
export type BreadcrumbsShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface BreadcrumbItem {
	id?: string;
	label: React.ReactNode;
	href?: string;
	icon?: React.ReactNode;
	onClick?: () => void;
}

export interface BreadcrumbsProps extends React.HTMLAttributes<HTMLElement> {
	items: BreadcrumbItem[];
	/** Custom separator element between trail items (defaults to ChevronRight) */
	separator?: React.ReactNode;
	/** Collapse middle segments behind an expandable "..." button when items exceed maxItems */
	maxItems?: number;
	/** Density-aware text & spacing scale; inherits controlSize when omitted */
	size?: BreadcrumbsSize;
	/** Corner geometry across container and segment buttons; inherits global theme shape when omitted */
	shape?: BreadcrumbsShape;
	/** Render borderless without subtle pill backdrop */
	ghost?: boolean;
}

const VALID_SHAPES: ReadonlySet<string> = new Set(['square', 'sharp', 'soft', 'rounded', 'deep', 'squircle', 'pill', 'bevel', 'chamfer']);

const NAV_SHAPES: Record<BreadcrumbsShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.375rem]',
	bevel: 'rounded-[0.625rem] [corner-shape:bevel]',
	chamfer: 'rounded-[0.625rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[1.125rem]',
	squircle: 'rounded-[0.875rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

const ITEM_SHAPES: Record<BreadcrumbsShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-lg',
	deep: 'rounded-[0.75rem]',
	squircle: 'rounded-[0.625rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

const CRUMB_SIZES: Record<BreadcrumbsSize, { text: string; pad: string; gap: string; sep: string }> = {
	sm: { text: 'text-xs', pad: 'px-2 py-1', gap: 'gap-1', sep: 'h-3 w-3' },
	md: { text: 'text-sm', pad: 'px-2.5 py-1', gap: 'gap-1.5', sep: 'h-3.5 w-3.5' },
	lg: { text: 'text-base', pad: 'px-3 py-1.5', gap: 'gap-2', sep: 'h-4 w-4' },
};

export function Breadcrumbs({
	items,
	separator,
	maxItems,
	size: explicitSize,
	shape: explicitShape,
	ghost = false,
	className = '',
	'aria-label': ariaLabel = 'Breadcrumb',
	...props
}: BreadcrumbsProps) {
	const { controlSize, shape: themeShape } = useSafeTheme();
	const size: BreadcrumbsSize = explicitSize && explicitSize in CRUMB_SIZES ? explicitSize : controlSize;
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: BreadcrumbsShape = resolvedShapeInput && VALID_SHAPES.has(resolvedShapeInput) ? resolvedShapeInput : 'squircle';
	const [expanded, setExpanded] = useState(false);

	if (!items || items.length === 0) return null;

	const sizeSpec = CRUMB_SIZES[size];
	const navShapeClass = NAV_SHAPES[shape];
	const itemShapeClass = ITEM_SHAPES[shape];
	const shouldCollapse = !expanded && typeof maxItems === 'number' && maxItems >= 2 && items.length > maxItems;

	const visibleEntries: Array<{ type: 'item'; item: BreadcrumbItem; index: number } | { type: 'ellipsis' }> = shouldCollapse
		? [
				{ type: 'item', item: items[0], index: 0 },
				{ type: 'ellipsis' },
				...items.slice(-(maxItems - 1)).map((item, offset) => ({
					type: 'item' as const,
					item,
					index: items.length - (maxItems - 1) + offset,
				})),
			]
		: items.map((item, index) => ({ type: 'item' as const, item, index }));

	const sepNode =
		separator !== undefined ? (
			<span aria-hidden="true" className="select-none text-(--text-muted)/55">
				{separator}
			</span>
		) : (
			<ChevronRight aria-hidden="true" className={`shrink-0 text-(--text-muted)/55 ${sizeSpec.sep}`} />
		);

	return (
		<nav
			aria-label={ariaLabel}
			data-breadcrumbs-shape={shape}
			className={`${
				ghost ? '' : `inline-flex max-w-full border border-(--border)/12 bg-(--foreground)/25 px-1.5 py-1 backdrop-blur-md ${navShapeClass}`
			} ${className}`.trim()}
			{...props}>
			<ol className={`flex flex-wrap items-center ${sizeSpec.gap} ${sizeSpec.text}`}>
				{visibleEntries.map((entry, idx) => {
					const isLast = idx === visibleEntries.length - 1;
					if (entry.type === 'ellipsis') {
						return (
							<React.Fragment key="ellipsis">
								<li className="inline-flex items-center">
									<Button
										variant="unstyled"
										focusRing="inset"
										type="button"
										aria-label="Show full breadcrumb path"
										onClick={() => setExpanded(true)}
										className={`inline-flex items-center justify-center text-(--text-muted) transition-colors hover:bg-(--border)/12 hover:text-(--text) ${itemShapeClass} ${sizeSpec.pad}`}>
										<MoreHorizontal className={sizeSpec.sep} />
									</Button>
								</li>
								<li aria-hidden="true" className="inline-flex items-center">
									{sepNode}
								</li>
							</React.Fragment>
						);
					}

					const { item, index } = entry;
					const content = (
						<>
							{item.icon && <span className="inline-flex shrink-0 items-center opacity-80">{item.icon}</span>}
							<span className="truncate">{item.label}</span>
						</>
					);

					return (
						<React.Fragment key={item.id ?? `${index}-${typeof item.label === 'string' ? item.label : 'crumb'}`}>
							<li className="inline-flex min-w-0 max-w-full items-center">
								{isLast ? (
									<span aria-current="page" className={`inline-flex min-w-0 max-w-full items-center gap-1.5 font-semibold text-(--text) ${sizeSpec.pad}`}>
										{content}
									</span>
								) : item.href ? (
									<Button
										variant="unstyled"
										focusRing="inset"
										href={item.href}
										onClick={(e) => {
											if (item.onClick) {
												e.preventDefault();
												item.onClick();
											}
										}}
										className={`inline-flex min-w-0 max-w-full items-center gap-1.5 font-medium text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) ${itemShapeClass} ${sizeSpec.pad}`}>
										{content}
									</Button>
								) : item.onClick ? (
									<Button
										variant="unstyled"
										focusRing="inset"
										type="button"
										onClick={item.onClick}
										className={`inline-flex min-w-0 max-w-full items-center gap-1.5 font-medium text-(--text-muted) transition-colors hover:bg-(--border)/10 hover:text-(--text) ${itemShapeClass} ${sizeSpec.pad}`}>
										{content}
									</Button>
								) : (
									<span className={`inline-flex min-w-0 max-w-full items-center gap-1.5 font-medium text-(--text-muted) ${sizeSpec.pad}`}>{content}</span>
								)}
							</li>
							{!isLast && (
								<li aria-hidden="true" className="inline-flex items-center">
									{sepNode}
								</li>
							)}
						</React.Fragment>
					);
				})}
			</ol>
		</nav>
	);
}
