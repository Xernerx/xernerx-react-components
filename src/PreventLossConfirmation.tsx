/** @format */

'use client';

import React from 'react';
import { Modal, type ModalAccent, type ModalShape } from './Modal';

export interface PreventLossConfirmationProps {
	active: boolean;
	title?: string;
	description?: string;
	confirmText?: string;
	cancelText?: string;
	accent?: ModalAccent;
	shape?: ModalShape;
	onNavigate?: (url: string) => void;
}

/** Backwards-compatible alias for `<Modal variant="prevent-loss" />` */
export function PreventLossConfirmation(props: PreventLossConfirmationProps) {
	return <Modal variant="prevent-loss" {...props} />;
}
