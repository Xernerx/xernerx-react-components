/** @format */

'use client';

import React, { useEffect, useId, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CornerDownRight, MoreHorizontal } from 'lucide-react';
import { useSafeTheme } from '@xernerx/react-providers';
import { Button, Input, Selector, type ButtonShape } from '@xernerx/react-ui';
import { Modal } from './Modal';

export type PaginationSize = 'sm' | 'md' | 'lg';
export type PaginationShape = ButtonShape;
export type PaginationJumpMode = boolean | 'ellipsis' | 'button' | 'both';

export interface PaginationProps extends React.HTMLAttributes<HTMLElement> {
	/** Current 1-indexed page */
	page: number;
	/** Total number of pages (optional if totalItems & pageSize are provided) */
	totalPages?: number;
	/** Total item count (used for automatic totalPages and item range summary) */
	totalItems?: number;
	/** Current page size */
	pageSize?: number;
	/** Optional page size options to render a Selector */
	pageSizeOptions?: number[];
	onPageChange: (page: number) => void;
	onPageSizeChange?: (pageSize: number) => void;
	/** Number of page buttons shown beside the active page (default 1) */
	siblingCount?: number;
	/** Show First / Last jump buttons (default false) */
	showFirstLast?: boolean;
	/** Show "Showing X–Y of Z" summary when totalItems is set (default true) */
	showSummary?: boolean;
	/** Interactive Jump-to-Page modal with min/max number Input: `true` / `'ellipsis'` makes `…` clickable (default), `'button'` adds a jump button on the right, `'both'` enables both, `false` disables */
	jumpToPage?: PaginationJumpMode;
	/** Inherits density controlSize when omitted */
	size?: PaginationSize;
	/** Corner geometry matching Button & Selector */
	shape?: PaginationShape;
	/** Use ghost buttons for inactive pages */
	ghost?: boolean;
	disabled?: boolean;
}

const VALID_SIZES: ReadonlySet<string> = new Set(['sm', 'md', 'lg']);

function buildPageRange(current: number, total: number, siblings: number): Array<number | 'ellipsis'> {
	const totalVisible = siblings * 2 + 5;
	if (total <= totalVisible) {
		return Array.from({ length: total }, (_, i) => i + 1);
	}

	const leftSibling = Math.max(current - siblings, 1);
	const rightSibling = Math.min(current + siblings, total);
	const showLeftEllipsis = leftSibling > 2;
	const showRightEllipsis = rightSibling < total - 1;

	if (!showLeftEllipsis && showRightEllipsis) {
		const leftCount = 3 + 2 * siblings;
		return [...Array.from({ length: leftCount }, (_, i) => i + 1), 'ellipsis', total];
	}
	if (showLeftEllipsis && !showRightEllipsis) {
		const rightCount = 3 + 2 * siblings;
		return [1, 'ellipsis', ...Array.from({ length: rightCount }, (_, i) => total - rightCount + 1 + i)];
	}
	return [1, 'ellipsis', ...Array.from({ length: rightSibling - leftSibling + 1 }, (_, i) => leftSibling + i), 'ellipsis', total];
}

export function Pagination({
	page,
	totalPages: explicitTotalPages,
	totalItems,
	pageSize = 10,
	pageSizeOptions,
	onPageChange,
	onPageSizeChange,
	siblingCount = 1,
	showFirstLast = false,
	showSummary = true,
	jumpToPage = true,
	size: explicitSize,
	shape: explicitShape,
	ghost = false,
	disabled = false,
	className = '',
	'aria-label': ariaLabel = 'Pagination',
	...props
}: PaginationProps) {
	const jumpFormId = useId();
	const { controlSize, shape: themeShape } = useSafeTheme();
	const size: PaginationSize = explicitSize && VALID_SIZES.has(explicitSize) ? explicitSize : controlSize;
	const shape: PaginationShape = explicitShape ?? themeShape;
	const safePageSize = Math.max(1, pageSize);
	const totalPages = Math.max(1, explicitTotalPages ?? (totalItems !== undefined ? Math.ceil(totalItems / safePageSize) : 1));
	const safePage = Math.max(1, Math.min(totalPages, Math.floor(page)));

	const [jumpOpen, setJumpOpen] = useState(false);
	const [jumpValue, setJumpValue] = useState(String(safePage));

	useEffect(() => {
		if (jumpOpen) setJumpValue(String(safePage));
	}, [jumpOpen, safePage]);

	const allowEllipsisJump = (jumpToPage === true || jumpToPage === 'ellipsis' || jumpToPage === 'both') && totalPages > 1;
	const showRightJumpButton = (jumpToPage === 'button' || jumpToPage === 'both') && totalPages > 1;
	const jumpEnabled = allowEllipsisJump || showRightJumpButton;

	const openJumpModal = () => {
		if (disabled || totalPages <= 1) return;
		setJumpValue(String(safePage));
		setJumpOpen(true);
	};

	const handleJumpSubmit = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const parsed = Math.floor(Number(jumpValue));
		if (!Number.isFinite(parsed) || parsed < 1 || parsed > totalPages) return;
		setJumpOpen(false);
		if (parsed !== safePage) {
			onPageChange(parsed);
		}
	};

	const pages = useMemo(() => buildPageRange(safePage, totalPages, Math.max(0, siblingCount)), [safePage, totalPages, siblingCount]);
	const iconCls = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-4.5 w-4.5' : 'h-4 w-4';
	const minBtnWidth = size === 'sm' ? 'min-w-8 px-2' : size === 'lg' ? 'min-w-12 px-3' : 'min-w-10 px-2.5';

	const startItem = totalItems === 0 ? 0 : (safePage - 1) * safePageSize + 1;
	const endItem = totalItems !== undefined ? Math.min(totalItems, safePage * safePageSize) : safePage * safePageSize;

	const parsedJumpNum = Number(jumpValue);
	const isJumpValid = jumpValue.trim() !== '' && Number.isInteger(parsedJumpNum) && parsedJumpNum >= 1 && parsedJumpNum <= totalPages;

	return (
		<nav
			aria-label={ariaLabel}
			data-pagination-shape={shape}
			className={`flex flex-wrap items-center justify-between gap-3 ${className}`.trim()}
			{...props}>
			{showSummary && totalItems !== undefined && (
				<span className="text-xs font-medium text-(--text-muted) tabular-nums">
					{totalItems === 0 ? '0 items' : `${startItem}–${endItem} of ${totalItems}`}
				</span>
			)}

			<div className="flex flex-wrap items-center gap-1.5">
				{showFirstLast && (
					<Button
						size={size}
						shape={shape}
						variant="secondary"
						ghost={ghost}
						disabled={disabled || safePage <= 1}
						aria-label="First page"
						onClick={() => onPageChange(1)}
						className={minBtnWidth}>
						<ChevronsLeft className={iconCls} />
					</Button>
				)}

				<Button
					size={size}
					shape={shape}
					variant="secondary"
					ghost={ghost}
					disabled={disabled || safePage <= 1}
					aria-label="Previous page"
					onClick={() => onPageChange(Math.max(1, safePage - 1))}
					className={minBtnWidth}>
					<ChevronLeft className={iconCls} />
				</Button>

				{pages.map((item, idx) =>
					item === 'ellipsis' ? (
						allowEllipsisJump ? (
							<Button
								key={`e-${idx}`}
								size={size}
								shape={shape}
								variant="secondary"
								ghost={ghost}
								disabled={disabled}
								aria-label="Jump to page"
								title={`Jump to page (1–${totalPages})`}
								onClick={openJumpModal}
								className={minBtnWidth}>
								<MoreHorizontal className={iconCls} />
							</Button>
						) : (
							<span key={`e-${idx}`} aria-hidden="true" className="select-none px-1.5 font-mono text-xs text-(--text-muted)">
								…
							</span>
						)
					) : (
						<Button
							key={item}
							size={size}
							shape={shape}
							variant={item === safePage ? 'primary' : 'secondary'}
							ghost={item === safePage ? false : ghost}
							disabled={disabled}
							aria-label={`Page ${item}`}
							aria-current={item === safePage ? 'page' : undefined}
							onClick={() => onPageChange(item)}
							className={`tabular-nums ${minBtnWidth}`}>
							{item}
						</Button>
					)
				)}

				<Button
					size={size}
					shape={shape}
					variant="secondary"
					ghost={ghost}
					disabled={disabled || safePage >= totalPages}
					aria-label="Next page"
					onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
					className={minBtnWidth}>
					<ChevronRight className={iconCls} />
				</Button>

				{showFirstLast && (
					<Button
						size={size}
						shape={shape}
						variant="secondary"
						ghost={ghost}
						disabled={disabled || safePage >= totalPages}
						aria-label="Last page"
						onClick={() => onPageChange(totalPages)}
						className={minBtnWidth}>
						<ChevronsRight className={iconCls} />
					</Button>
				)}

				{showRightJumpButton && (
					<Button
						size={size}
						shape={shape}
						variant="secondary"
						ghost={ghost}
						disabled={disabled}
						aria-label="Jump to page"
						title={`Jump to page (1–${totalPages})`}
						onClick={openJumpModal}
						className={minBtnWidth}>
						<CornerDownRight className={iconCls} />
					</Button>
				)}
			</div>

			{pageSizeOptions && pageSizeOptions.length > 0 && onPageSizeChange && (
				<div className="flex items-center gap-2">
					<span className="text-xs font-medium text-(--text-muted)">Rows</span>
					<div className={size === 'lg' ? 'w-32' : size === 'sm' ? 'w-24' : 'w-28'}>
						<Selector
							aria-label="Rows per page"
							size={size}
							shape={shape}
							ghost={ghost}
							disabled={disabled}
							value={String(safePageSize)}
							onChange={(val) => {
								const nextSize = Number(val);
								if (Number.isFinite(nextSize) && nextSize > 0) {
									onPageSizeChange(nextSize);
								}
							}}
							options={pageSizeOptions.map((n) => ({ value: String(n), label: `${n} / page` }))}
						/>
					</div>
				</div>
			)}
			{jumpEnabled && (
				<Modal
					open={jumpOpen}
					onOpenChange={setJumpOpen}
					size="sm"
					shape={shape}
					title="Jump to page"
					description={`Enter a page number between 1 and ${totalPages}.`}
					footer={
						<div className="flex items-center justify-end gap-2">
							<Button type="button" size="sm" variant="secondary" shape={shape} onClick={() => setJumpOpen(false)}>
								Cancel
							</Button>
							<Button type="submit" form={jumpFormId} size="sm" variant="primary" shape={shape} disabled={!isJumpValid}>
								Go to page
							</Button>
						</div>
					}>
					<form id={jumpFormId} onSubmit={handleJumpSubmit} className="flex flex-col gap-3">
						<Input
							variant="number"
							autoFocus
							required
							min={1}
							max={totalPages}
							step={1}
							shape={shape}
							value={jumpValue}
							onChange={(e) => setJumpValue(e.target.value)}
							label={`Page (1–${totalPages})`}
							placeholder={String(safePage)}
						/>
					</form>
				</Modal>
			)}
		</nav>
	);
}
