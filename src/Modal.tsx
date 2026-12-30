/** @format */

'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, Info, X } from 'lucide-react';
import { useSafeLocale, useSafeTheme } from '@xernerx/react-providers';
import { Button, Heading, Input } from '@xernerx/react-ui';

export type ModalVariant = 'default' | 'confirm' | 'prevent-loss';
export type ModalAccent = 'danger' | 'warning' | 'primary';
export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl' | '8xl' | '9xl' | 'page' | 'full';
export type ModalShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

const MODAL_SIZE_WIDTHS: Record<ModalSize, string> = {
	'sm': '24rem',
	'md': '28rem',
	'lg': '32rem',
	'xl': '36rem',
	'2xl': '42rem',
	'3xl': '48rem',
	'4xl': '56rem',
	'5xl': '64rem',
	'6xl': '72rem',
	'7xl': '80rem',
	'8xl': '88rem',
	'9xl': '96rem',
	'page': 'var(--page-width, 90%)',
	'full': '96vw',
};

// Concentric border-radius rule: outer radius = inner control radius + modal padding (var(--ui-gap), in rem)
const MODAL_INNER_RADII_REM: Record<ModalShape, number> = {
	square: 0,
	sharp: 0.0625,
	soft: 0.25,
	bevel: 0.5,
	chamfer: 0.5,
	rounded: 0.75,
	deep: 1,
	squircle: 0.875,
	pill: 1.25,
};

const ACCENT_STYLES: Record<ModalAccent, { icon: React.ElementType; iconWrapper: string; buttonVariant: 'danger' | 'primary' }> = {
	danger: {
		icon: AlertTriangle,
		iconWrapper: 'border-(--accent-red)/25 bg-(--accent-red)/12 text-(--accent-red)',
		buttonVariant: 'danger',
	},
	warning: {
		icon: AlertTriangle,
		iconWrapper: 'border-(--accent-orange)/25 bg-(--accent-orange)/12 text-(--accent-orange)',
		buttonVariant: 'primary',
	},
	primary: {
		icon: Info,
		iconWrapper: 'border-(--accent)/25 bg-(--accent)/12 text-(--accent)',
		buttonVariant: 'primary',
	},
};

const VALID_VARIANTS: ReadonlySet<string> = new Set(['default', 'confirm', 'prevent-loss']);
const VALID_SHAPES: ReadonlySet<string> = new Set(['square', 'sharp', 'soft', 'rounded', 'deep', 'squircle', 'pill', 'bevel', 'chamfer']);

export interface ModalProps {
	/** Dialog mode: `'default'` (general modal), `'confirm'` (confirmation prompt), or `'prevent-loss'` (unsaved-changes navigation & tab-unload guard) */
	variant?: ModalVariant;
	/** Controls dialog visibility (required for `'default'` and `'confirm'`; managed automatically when `variant="prevent-loss"`) */
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	onClose?: () => void;
	/** Modal heading (connected via `aria-labelledby`) */
	title?: React.ReactNode;
	/** Supporting copy below the title (connected via `aria-describedby`) */
	description?: React.ReactNode;
	/** Alias for `description` */
	subtitle?: React.ReactNode;
	/** Alias for `description` (used in `variant="confirm"`) */
	message?: React.ReactNode;
	/** Optional leading icon rendered beside the title (auto-generated per `accent` in `confirm` & `prevent-loss`) */
	icon?: React.ReactNode;
	/** Optional badge rendered next to the title */
	badge?: React.ReactNode;
	/** Optional pinned footer slot rendered below the scrollable body */
	footer?: React.ReactNode;
	/** Dialog body content */
	children?: React.ReactNode;
	/** Accessible label fallback when `title` is omitted */
	ariaLabel?: string;
	/** Custom Tailwind `max-w-*` class or CSS width override */
	maxWidth?: string;
	/** Max-width preset (default `'md'`) */
	size?: ModalSize;
	/** Corner geometry with automatic concentric outer radius (`inner + var(--ui-gap)`) */
	shape?: ModalShape;
	/** Allow clicking/tapping the backdrop to close (default `true`) */
	closeOnBackdrop?: boolean;
	/** Allow pressing Escape / mobile back gesture to close (default `true`) */
	closeOnEscape?: boolean;
	/** Show the top-right close button (default `true` on `'default'`, `false` on `'confirm'` / `'prevent-loss'`) */
	showCloseButton?: boolean;
	/** Prevent closing via backdrop, Escape, or close button (e.g. while an async save is in flight) */
	preventClose?: boolean;
	/** Semantic accent for `variant="confirm"` and `variant="prevent-loss"` (`'danger' | 'warning' | 'primary'`) */
	accent?: ModalAccent;
	/** Shorthand accent toggle for `variant="confirm"` (`true` → `'danger'`, `false` → `'primary'`) */
	danger?: boolean;
	/** Confirm button callback for `variant="confirm"` */
	onConfirm?: () => void | Promise<void>;
	/** Cancel button callback for `variant="confirm"` */
	onCancel?: () => void;
	/** Custom confirm button label (`variant="confirm"` / `"prevent-loss"`) */
	confirmText?: string;
	/** Alias for `confirmText` */
	confirmLabel?: string;
	/** Custom cancel button label (`variant="confirm"` / `"prevent-loss"`) */
	cancelText?: string;
	/** Alias for `cancelText` */
	cancelLabel?: string;
	/** Locks dialog and renders spinner on confirm button (`variant="confirm"`) */
	loading?: boolean;
	/** Requires typing this exact keyword before enabling the confirm button (`variant="confirm"`) */
	confirmKeyword?: string;
	/** Activates `beforeunload` and same-origin `<a>` click interception (`variant="prevent-loss"`) */
	active?: boolean;
	/** Custom router navigation callback after confirming leave (`variant="prevent-loss"`) */
	onNavigate?: (url: string) => void;
	className?: string;
}

export function Modal({
	variant: explicitVariant = 'default',
	open = false,
	onOpenChange,
	onClose,
	title,
	description,
	subtitle,
	message,
	icon,
	badge,
	footer,
	children,
	ariaLabel,
	maxWidth,
	size = 'md',
	shape: explicitShape,
	closeOnBackdrop = true,
	closeOnEscape = true,
	showCloseButton,
	preventClose = false,
	accent,
	danger,
	onConfirm,
	onCancel,
	confirmText,
	confirmLabel,
	cancelText,
	cancelLabel,
	loading = false,
	confirmKeyword,
	active = false,
	onNavigate,
	className = '',
}: ModalProps) {
	const { t } = useSafeLocale();
	const { shape: themeShape } = useSafeTheme();
	const dialogRef = useRef<HTMLDialogElement>(null);
	const pressedOutsideRef = useRef(false);
	const programmaticCloseRef = useRef(false);
	const [mounted, setMounted] = useState(false);

	// Confirm variant state
	const [typedValue, setTypedValue] = useState('');

	// Prevent-loss variant state
	const [guardOpen, setGuardOpen] = useState(false);
	const [pendingUrl, setPendingUrl] = useState<string | null>(null);
	const bypassRef = useRef(false);

	const uid = useId();
	const titleId = `xrx-modal-title-${uid}`;
	const descId = `xrx-modal-desc-${uid}`;

	const variant: ModalVariant = explicitVariant && VALID_VARIANTS.has(explicitVariant) ? explicitVariant : 'default';
	const isConfirmLike = variant === 'confirm' || variant === 'prevent-loss';
	const resolvedOpen = variant === 'prevent-loss' ? guardOpen : open;

	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: ModalShape = resolvedShapeInput && VALID_SHAPES.has(resolvedShapeInput) ? resolvedShapeInput : 'squircle';
	const innerRadiusRem = MODAL_INNER_RADII_REM[shape];
	const outerRadiusCss = shape === 'square' ? '0rem' : `calc(${innerRadiusRem}rem + var(--ui-gap))`;
	const resolvedAccent: ModalAccent = accent && accent in ACCENT_STYLES ? accent : danger ? 'danger' : danger === false ? 'primary' : 'danger';
	const resolvedPreventClose = preventClose || (variant === 'confirm' && loading);

	const resolvedTitle = title !== undefined ? title : variant === 'prevent-loss' ? t('common.preventLoss.title') : undefined;
	const resolvedDescription = description ?? subtitle ?? message ?? (variant === 'prevent-loss' ? t('common.preventLoss.description') : undefined);
	const resolvedConfirmText =
		confirmText ?? confirmLabel ?? (variant === 'prevent-loss' ? t('common.preventLoss.leave') : t('common.confirm.confirm'));
	const resolvedCancelText =
		cancelText ?? cancelLabel ?? (variant === 'prevent-loss' ? t('common.preventLoss.stay') : t('common.confirm.cancel'));

	const canBackdropClose = closeOnBackdrop && !resolvedPreventClose;
	const canEscapeClose = closeOnEscape && !resolvedPreventClose;
	const shouldShowClose = showCloseButton ?? (!isConfirmLike && !resolvedPreventClose);

	const closedByValue: 'any' | 'closerequest' | 'none' =
		resolvedPreventClose ? 'none' : canBackdropClose && canEscapeClose ? 'any' : canEscapeClose ? 'closerequest' : 'none';

	const handleClose = useCallback(() => {
		if (resolvedPreventClose) return;
		if (variant === 'prevent-loss') {
			setGuardOpen(false);
		}
		onCancel?.();
		onClose?.();
		onOpenChange?.(false);
	}, [resolvedPreventClose, variant, onCancel, onClose, onOpenChange]);

	const handleConfirmAction = useCallback(() => {
		if (variant === 'prevent-loss') {
			setGuardOpen(false);
			if (pendingUrl) {
				bypassRef.current = true;
				if (onNavigate) {
					onNavigate(pendingUrl);
				} else if (typeof window !== 'undefined') {
					window.location.assign(pendingUrl);
				}
			}
			void onConfirm?.();
			return;
		}
		void onConfirm?.();
	}, [variant, pendingUrl, onNavigate, onConfirm]);

	useEffect(() => {
		setMounted(true);
	}, []);

	useEffect(() => {
		if (!resolvedOpen) setTypedValue('');
	}, [resolvedOpen]);

	// Reset prevent-loss bypass whenever `active` is re-enabled
	useEffect(() => {
		if (active) bypassRef.current = false;
	}, [active]);

	// Prevent-loss beforeunload & same-origin <a> interception
	useEffect(() => {
		if (variant !== 'prevent-loss' || !active) return;

		const handleBeforeUnload = (e: BeforeUnloadEvent) => {
			if (bypassRef.current) return;
			e.preventDefault();
			e.returnValue = '';
		};

		const handleAnchorClick = (e: MouseEvent) => {
			if (bypassRef.current) return;
			const target = (e.target as HTMLElement).closest('a');
			if (!target || !target.href) return;

			try {
				const targetUrl = new URL(target.href);
				const currentUrl = new URL(window.location.href);
				if (targetUrl.origin === currentUrl.origin && targetUrl.pathname !== currentUrl.pathname) {
					e.preventDefault();
					e.stopPropagation();
					setPendingUrl(target.href);
					setGuardOpen(true);
				}
			} catch {}
		};

		window.addEventListener('beforeunload', handleBeforeUnload);
		document.addEventListener('click', handleAnchorClick, true);
		return () => {
			window.removeEventListener('beforeunload', handleBeforeUnload);
			document.removeEventListener('click', handleAnchorClick, true);
		};
	}, [variant, active]);

	// Sync React `resolvedOpen` with native top-layer <dialog>.showModal() / .close()
	useEffect(() => {
		if (!mounted) return;
		const dialog = dialogRef.current;
		if (!dialog) return;

		if (resolvedOpen) {
			programmaticCloseRef.current = false;
			if (!dialog.open) {
				if (typeof dialog.showModal === 'function') {
					try {
						dialog.showModal();
					} catch {
						dialog.setAttribute('open', '');
					}
				} else {
					dialog.setAttribute('open', '');
				}
			}
		} else if (dialog.open) {
			programmaticCloseRef.current = true;
			if (typeof dialog.close === 'function') {
				dialog.close();
			} else {
				dialog.removeAttribute('open');
			}
		}
	}, [resolvedOpen, mounted]);

	// Native cancel / close synchronization (handles Esc, mobile back gesture, and closedby="any")
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;

		const onCancelEvent = (e: Event) => {
			if (!canEscapeClose) {
				e.preventDefault();
				return;
			}
			e.preventDefault();
			handleClose();
		};

		const onNativeClose = () => {
			if (dialog.returnValue) dialog.returnValue = '';
			if (programmaticCloseRef.current) {
				programmaticCloseRef.current = false;
				return;
			}
			if (resolvedOpen && !resolvedPreventClose) {
				if (variant === 'prevent-loss') setGuardOpen(false);
				onCancel?.();
				onClose?.();
				onOpenChange?.(false);
			}
		};

		dialog.addEventListener('cancel', onCancelEvent);
		dialog.addEventListener('close', onNativeClose);
		return () => {
			dialog.removeEventListener('cancel', onCancelEvent);
			dialog.removeEventListener('close', onNativeClose);
		};
	}, [resolvedOpen, canEscapeClose, resolvedPreventClose, variant, handleClose, onCancel, onClose, onOpenChange]);

	// Progressive-enhancement fallback for browsers without native `dialog.closedBy` (e.g. Safari)
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog || !resolvedOpen || !canBackdropClose) return;
		if (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype) return;

		const isOutside = (e: PointerEvent) => {
			const r = dialog.getBoundingClientRect();
			return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
		};

		const onPointerDown = (e: PointerEvent) => {
			pressedOutsideRef.current = isOutside(e);
		};
		const onPointerUp = (e: PointerEvent) => {
			if (pressedOutsideRef.current && isOutside(e)) {
				handleClose();
			}
			pressedOutsideRef.current = false;
		};

		dialog.addEventListener('pointerdown', onPointerDown);
		dialog.addEventListener('pointerup', onPointerUp);
		return () => {
			dialog.removeEventListener('pointerdown', onPointerDown);
			dialog.removeEventListener('pointerup', onPointerUp);
		};
	}, [resolvedOpen, canBackdropClose, handleClose]);

	// Fallback Escape handler for environments where native <dialog>.showModal() isn't implemented (e.g. jsdom)
	useEffect(() => {
		if (!resolvedOpen || !canEscapeClose) return;
		if (typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function') return;
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') handleClose();
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [resolvedOpen, canEscapeClose, handleClose]);

	if (!mounted || !resolvedOpen) return null;

	const isMaxWidthClass = Boolean(maxWidth && maxWidth.startsWith('max-w-'));
	const widthStyle = !isMaxWidthClass ? (maxWidth ?? MODAL_SIZE_WIDTHS[size] ?? MODAL_SIZE_WIDTHS.md) : undefined;
	const accentSpec = ACCENT_STYLES[resolvedAccent];
	const AccentIcon = accentSpec.icon;
	const cornerShapeClass =
		shape === 'squircle' ? '[corner-shape:squircle]' : shape === 'bevel' || shape === 'chamfer' ? '[corner-shape:bevel]' : '';

	const resolvedIcon =
		icon !== undefined ? (
			icon
		) : isConfirmLike ? (
			<div
				className={`flex h-11 w-11 items-center justify-center border ${cornerShapeClass} ${accentSpec.iconWrapper}`.trim()}
				style={{ borderRadius: shape === 'pill' ? '9999px' : 'var(--xrx-inner-radius)' }}>
				<AccentIcon size={20} aria-hidden="true" />
			</div>
		) : null;

	const isKeywordMatched = !confirmKeyword || typedValue === confirmKeyword;
	const resolvedFooter =
		footer !== undefined ? (
			footer
		) : isConfirmLike ? (
			<>
				<Button
					type="button"
					variant="secondary"
					ghost
					shape={shape}
					disabled={loading}
					autoFocus={!confirmKeyword && resolvedAccent === 'danger'}
					onClick={handleClose}>
					{resolvedCancelText}
				</Button>
				<Button
					type="button"
					variant={accentSpec.buttonVariant}
					shape={shape}
					loading={loading}
					disabled={!isKeywordMatched}
					autoFocus={!confirmKeyword && resolvedAccent !== 'danger'}
					className={resolvedAccent === 'warning' ? 'bg-(--accent-orange)! text-white! hover:brightness-110!' : undefined}
					onClick={handleConfirmAction}>
					{resolvedConfirmText}
				</Button>
			</>
		) : null;

	const hasHeader = Boolean(resolvedTitle || resolvedDescription || resolvedIcon || badge || shouldShowClose);
	const hasBody = Boolean((children !== undefined && children !== null) || (isConfirmLike && confirmKeyword));

	return (
		<dialog
			ref={dialogRef}
			data-modal-variant={variant}
			data-modal-shape={shape}
			{...({ closedby: closedByValue } as Record<string, string>)}
			aria-labelledby={resolvedTitle ? titleId : undefined}
			aria-describedby={resolvedDescription ? descId : undefined}
			aria-label={!resolvedTitle ? (ariaLabel ?? 'Dialog') : undefined}
			style={
				{
					width: widthStyle ? `min(100%, ${widthStyle})` : '100%',
					'--xrx-inner-radius': `${innerRadiusRem}rem`,
				} as React.CSSProperties
			}
			className={`xrx-dialog font-sans text-(--text) antialiased ${isMaxWidthClass ? maxWidth : ''}`.trim()}>
			<div
				className={`xrx-overlay-surface relative flex max-h-[calc(100dvh-3rem-env(safe-area-inset-top,0rem)-env(safe-area-inset-bottom,0rem))] w-full flex-col overflow-hidden border border-(--border)/12 bg-(--background)/95 text-left shadow-[0_0_2rem_color-mix(in_srgb,var(--accent)_12%,transparent)] backdrop-blur-xl ${cornerShapeClass} ${className}`.trim()}
				style={
					{
						borderRadius: outerRadiusCss,
						padding: 'var(--ui-gap)',
						gap: 'var(--ui-gap)',
						'--xrx-inner-radius': `${innerRadiusRem}rem`,
					} as React.CSSProperties
				}>
				{hasHeader && (
					<div className="flex shrink-0 items-start justify-between" style={{ gap: 'var(--ui-gap)' }}>
						<div className="flex min-w-0 items-start gap-3">
							{resolvedIcon && <div className="shrink-0">{resolvedIcon}</div>}
							<div className="flex min-w-0 flex-col" style={{ gap: 'calc(var(--ui-gap) * 0.25)' }}>
								{(resolvedTitle || badge) && (
									<div className="flex flex-wrap items-center gap-2">
										{resolvedTitle && (
											<Heading as="h2" size="lg" id={titleId} className="text-xl!">
												{resolvedTitle}
											</Heading>
										)}
										{badge}
									</div>
								)}
								{resolvedDescription && (
									<p id={descId} className="text-xs leading-relaxed text-(--text-muted)">
										{resolvedDescription}
									</p>
								)}
							</div>
						</div>
						{shouldShowClose && (
							<Button
								type="button"
								variant="secondary"
								ghost
								size="icon"
								shape={shape}
								onClick={handleClose}
								aria-label={t('common.modal.close')}
								className="shrink-0">
								<X size={16} />
							</Button>
						)}
					</div>
				)}

				{hasBody && (
					<div className="-mx-2 flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain px-2 py-1" style={{ gap: 'var(--ui-gap)' }}>
						{isConfirmLike && confirmKeyword && (
							<Input
								type="text"
								required
								match={confirmKeyword}
								shape={shape}
								label={t('common.confirm.typeToConfirm', { keyword: confirmKeyword })}
								value={typedValue}
								onChange={(e) => setTypedValue(e.target.value)}
								placeholder={confirmKeyword}
								autoFocus
								onKeyDown={(e) => {
									if (e.key === 'Enter' && isKeywordMatched && !loading) {
										if (e.nativeEvent.isComposing || e.keyCode === 229) return;
										e.preventDefault();
										handleConfirmAction();
									}
								}}
							/>
						)}
						{children}
					</div>
				)}

				{resolvedFooter && (
					<div
						className="flex shrink-0 flex-wrap items-center justify-end border-t border-(--border)/10"
						style={{ gap: 'calc(var(--ui-gap) * 0.5)', paddingTop: 'calc(var(--ui-gap) * 0.75)' }}>
						{resolvedFooter}
					</div>
				)}
			</div>
		</dialog>
	);
}
