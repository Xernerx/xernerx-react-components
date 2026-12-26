/** @format */

'use client';

import React from 'react';

export interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
	children: React.ReactNode;
}

export function PageContainer({ className = '', style, children, ...props }: PageContainerProps) {
	return (
		<div className={`mx-auto flex w-full max-w-(--page-width) flex-col ${className}`.trim()} style={{ padding: 'var(--ui-gap)', gap: 'var(--ui-gap)', ...style }} {...props}>
			{children}
		</div>
	);
}

export interface HeaderShellProps extends React.HTMLAttributes<HTMLElement> {
	left?: React.ReactNode;
	center?: React.ReactNode;
	right?: React.ReactNode;
	sticky?: boolean;
}

export function HeaderShell({ left, center, right, sticky = true, className = '', ...props }: HeaderShellProps) {
	return (
		<header
			className={`${sticky ? 'sticky top-0 z-40' : ''} flex w-full items-center justify-between gap-4 border-b border-(--border)/10 bg-(--background)/80 px-4 py-3 backdrop-blur-xl ${className}`.trim()}
			{...props}>
			<div className="flex min-w-0 items-center gap-3">{left}</div>
			{center && <div className="flex min-w-0 flex-1 items-center justify-center">{center}</div>}
			<div className="flex shrink-0 items-center gap-2.5">{right}</div>
		</header>
	);
}

export interface SidebarShellProps extends React.HTMLAttributes<HTMLElement> {
	collapsed?: boolean;
	header?: React.ReactNode;
	footer?: React.ReactNode;
	children: React.ReactNode;
}

export function SidebarShell({ collapsed = false, header, footer, className = '', children, ...props }: SidebarShellProps) {
	return (
		<aside
			className={`flex shrink-0 flex-col border-r border-(--border)/10 bg-(--foreground)/35 backdrop-blur-xl transition-all duration-200 ${collapsed ? 'w-[72px]' : 'w-64'} ${className}`.trim()}
			style={{ padding: 'calc(var(--ui-gap) * 0.75)', gap: 'calc(var(--ui-gap) * 0.75)' }}
			{...props}>
			{header && <div className="shrink-0">{header}</div>}
			<div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">{children}</div>
			{footer && <div className="shrink-0 border-t border-(--border)/10 pt-3">{footer}</div>}
		</aside>
	);
}

export interface FooterShellProps extends React.HTMLAttributes<HTMLElement> {
	left?: React.ReactNode;
	right?: React.ReactNode;
}

export function FooterShell({ left, right, className = '', ...props }: FooterShellProps) {
	return (
		<footer className={`mt-auto w-full border-t border-(--border)/10 bg-(--background)/60 px-4 py-4 text-xs text-(--text-muted) backdrop-blur-md ${className}`.trim()} {...props}>
			<div className="mx-auto flex w-full max-w-(--page-width) flex-wrap items-center justify-between gap-3">
				<div>{left}</div>
				<div>{right}</div>
			</div>
		</footer>
	);
}

export interface AppShellProps {
	header?: React.ReactNode;
	sidebar?: React.ReactNode;
	footer?: React.ReactNode;
	className?: string;
	children: React.ReactNode;
}

export function AppShell({ header, sidebar, footer, className = '', children }: AppShellProps) {
	return (
		<div className={`flex min-h-screen w-full flex-col bg-(--background) text-(--text) ${className}`.trim()}>
			{header}
			<div className="flex min-h-0 flex-1">
				{sidebar}
				<main id="main-scroll-container" className="flex min-w-0 flex-1 flex-col overflow-y-auto">
					<div id="page-progress-slot" className="sticky top-0 z-30" />
					<div className="flex-1">{children}</div>
					{footer}
				</main>
			</div>
		</div>
	);
}
