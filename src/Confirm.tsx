/** @format */

'use client';

import React from 'react';
import { Modal, type ModalAccent, type ModalShape } from './Modal';

export interface ConfirmProps {
	open: boolean;
	onOpenChange?: (open: boolean) => void;
	onCancel?: () => void;
	title: string;
	description?: string;
	message?: string;
	confirmText?: string;
	confirmLabel?: string;
	cancelText?: string;
	cancelLabel?: string;
	onConfirm: () => void | Promise<void>;
	loading?: boolean;
	variant?: ModalAccent;
	danger?: boolean;
	confirmKeyword?: string;
	shape?: ModalShape;
}

/** Backwards-compatible alias for `<Modal variant="confirm" />` */
export function Confirm({ variant, ...props }: ConfirmProps) {
	return <Modal variant="confirm" accent={variant} {...props} />;
}

export const ConfirmModal = Confirm;
