/** @format */

'use client';

import {
	ArrowUpRight,
	BookOpen,
	Briefcase,
	Bug,
	Code2,
	Download,
	HelpCircle,
	History,
	LifeBuoy,
	Link as LinkIcon,
	Mail,
	Map,
	MessageCircle,
	MessageSquare,
	Newspaper,
	Package,
	SlidersHorizontal,
	Terminal,
} from 'lucide-react';
import React, { useId } from 'react';
import { Button, Divider, Heading } from '@xernerx/react-ui';
import { useSafeCookie } from '@xernerx/react-providers';
import { Tooltip } from '@xernerx/react-ui';

type IconProps = { size?: number; className?: string; 'aria-hidden'?: boolean };

function BrandXIcon({ size = 13, className = '' }: IconProps) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
			<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
		</svg>
	);
}

function BrandBlueskyIcon({ size = 13, className = '' }: IconProps) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
			<path d="M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026" />
		</svg>
	);
}

function BrandInstagramIcon({ size = 13, className = '' }: IconProps) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
			<path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069M12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0m0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324M12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8m6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881" />
		</svg>
	);
}

function BrandDiscordIcon({ size = 13, className = '' }: IconProps) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
			<path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028M8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418m7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418" />
		</svg>
	);
}

function BrandGitHubIcon({ size = 13, className = '' }: IconProps) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
			<path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
		</svg>
	);
}

function BrandFacebookIcon({ size = 12, className = '' }: IconProps) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
			<path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073" />
		</svg>
	);
}

function BrandLinkedInIcon({ size = 12, className = '' }: IconProps) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
			<path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065m1.782 13.019H3.555V9h3.564zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0z" />
		</svg>
	);
}

function BrandRedditIcon({ size = 12, className = '' }: IconProps) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
			<path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0m5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701M9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249m5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249m-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095" />
		</svg>
	);
}

function BrandWhatsAppIcon({ size = 12, className = '' }: IconProps) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
			<path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771m3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824m-3.423-14.416c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12m.029 18.88c-1.161 0-2.305-.292-3.318-.844l-3.677.964.984-3.595c-.607-1.052-.927-2.246-.926-3.468.001-3.825 3.113-6.937 6.937-6.937 1.856.001 3.598.723 4.907 2.034 1.31 1.311 2.031 3.054 2.03 4.908-.001 3.825-3.113 6.938-6.937 6.938" />
		</svg>
	);
}

export interface FooterLinkItem {
	label: string;
	href?: string;
	icon?: React.ElementType;
	external?: boolean;
	onClick?: () => void;
}

export interface FooterColumn {
	title: string;
	links: FooterLinkItem[];
	spanTwoOnMobile?: boolean;
}

export interface FooterSocialItem {
	href: string;
	label: string;
	icon: React.ElementType;
}

export interface FooterStatusConfig {
	label?: string;
	tooltip?: string;
	href?: string;
	state?: 'online' | 'degraded' | 'loading';
}

export interface FooterShellProps extends React.HTMLAttributes<HTMLElement> {
	/** Brand heading (defaults to "Xernerx Studios") */
	brandTitle?: React.ReactNode;
	/** Short description under the brand title */
	tagline?: React.ReactNode;
	/** System status badge configuration, or false to hide */
	status?: FooterStatusConfig | false;
	/** Follow/social icon links, or false to hide */
	socialLinks?: FooterSocialItem[] | false;
	/** Navigation columns (defaults to Platform, Support, Developer) */
	columns?: FooterColumn[];
	/** Legal links in the bottom bar (defaults to Security, Privacy, Terms, Cookies, License) */
	legalLinks?: { href: string; label: string }[];
	/** Show Cookie Preferences button (auto-wires to CookieProvider if mounted) */
	showCookiePreferences?: boolean;
	/** Custom Cookie Preferences click handler */
	onOpenCookiePreferences?: () => void;
	/** Share icon links in the bottom right, or false to hide */
	shareLinks?: FooterSocialItem[] | false;
	/** Custom copyright text (defaults to "© {year} Xernerx Studios. All rights reserved.") */
	copyright?: React.ReactNode;
	/** Compact bar mode: when left or right is provided without columns, renders a minimal single-row footer */
	left?: React.ReactNode;
	/** Compact bar mode right slot */
	right?: React.ReactNode;
}

export const DEFAULT_XERNERX_FOOTER_COLUMNS: FooterColumn[] = [
	{
		title: 'Platform',
		links: [
			{ href: 'https://www.xernerx.com/download', icon: Download, label: 'Download', external: false },
			{ href: 'https://www.xernerx.com/invites', icon: LinkIcon, label: 'Invites', external: false },
			{ href: 'https://blog.xernerx.com', icon: Newspaper, label: 'Blog', external: false },
			{ href: 'https://www.xernerx.com/applications', icon: Briefcase, label: 'Careers', external: false },
			{ href: 'https://www.xernerx.com/contact', icon: Mail, label: 'Contact', external: false },
		],
	},
	{
		title: 'Support',
		links: [
			{ href: 'https://info.xernerx.com', icon: LifeBuoy, label: 'Help Center', external: false },
			{ href: 'https://info.xernerx.com/faq', icon: HelpCircle, label: 'FAQ', external: false },
			{ href: 'https://info.xernerx.com/roadmap', icon: Map, label: 'Roadmap', external: false },
			{ href: 'https://info.xernerx.com/changelog', icon: History, label: 'Changelog', external: false },
			{ href: 'https://info.xernerx.com/suggestions', icon: MessageSquare, label: 'Suggestions', external: false },
			{ href: 'https://info.xernerx.com/issues', icon: Bug, label: 'Issues', external: false },
		],
	},
	{
		title: 'Developer',
		spanTwoOnMobile: true,
		links: [
			{ href: 'https://docs.xernerx.com', icon: BookOpen, label: 'Documentation', external: false },
			{ href: 'https://portal.xernerx.com', icon: Code2, label: 'Developer Portal', external: false },
			{ href: 'https://www.xernerx.com/developer-policy', icon: Terminal, label: 'Developer Policy', external: false },
			{ href: 'https://github.com/xernerx', icon: BrandGitHubIcon, label: 'GitHub', external: true },
			{ href: 'https://www.npmjs.com/package/xernerx', icon: Package, label: 'npm', external: true },
			{ href: 'https://discord.gg/yrm8gqTuXa', icon: MessageCircle, label: 'Discord', external: true },
		],
	},
];

export const DEFAULT_XERNERX_SOCIAL_LINKS: FooterSocialItem[] = [
	{ href: 'https://x.com/XernerxStudios', label: 'Follow on X', icon: BrandXIcon },
	{ href: 'https://bsky.app/profile/xernerx.com', label: 'Follow on Bluesky', icon: BrandBlueskyIcon },
	{ href: 'https://www.instagram.com/xernerxstudios/', label: 'Follow on Instagram', icon: BrandInstagramIcon },
	{ href: 'https://discord.gg/yrm8gqTuXa', label: 'Join Discord', icon: BrandDiscordIcon },
	{ href: 'https://github.com/xernerx', label: 'GitHub', icon: BrandGitHubIcon },
];

export const DEFAULT_XERNERX_SHARE_LINKS: FooterSocialItem[] = [
	{
		href: 'https://twitter.com/intent/tweet?url=https%3A%2F%2Fwww.xernerx.com&text=Xernerx%20Studios%20%E2%80%94%20Modern%20Software%2C%20Bots%20%26%20Developer%20Tools&via=XernerxStudios',
		label: 'Share on X',
		icon: BrandXIcon,
	},
	{ href: 'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fwww.xernerx.com', label: 'Share on Facebook', icon: BrandFacebookIcon },
	{ href: 'https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fwww.xernerx.com', label: 'Share on LinkedIn', icon: BrandLinkedInIcon },
	{ href: 'https://www.reddit.com/submit?url=https%3A%2F%2Fwww.xernerx.com&title=Xernerx%20Studios', label: 'Share on Reddit', icon: BrandRedditIcon },
	{ href: 'https://api.whatsapp.com/send?text=https%3A%2F%2Fwww.xernerx.com', label: 'Share on WhatsApp', icon: BrandWhatsAppIcon },
];

export const DEFAULT_XERNERX_LEGAL_LINKS = [
	{ href: 'https://www.xernerx.com/security', label: 'Security' },
	{ href: 'https://www.xernerx.com/privacy', label: 'Privacy' },
	{ href: 'https://www.xernerx.com/terms', label: 'Terms' },
	{ href: 'https://www.xernerx.com/cookies', label: 'Cookies' },
	{ href: 'https://www.xernerx.com/license', label: 'License' },
];

function FooterSection({ column }: { column: FooterColumn }) {
	const headingId = useId();
	const listClassName = column.spanTwoOnMobile ? 'grid grid-cols-2 sm:flex sm:flex-col' : 'flex flex-col';

	return (
		<nav aria-labelledby={headingId} className={`flex min-w-0 flex-col items-start ${column.spanTwoOnMobile ? 'col-span-2 sm:col-span-1' : ''}`} style={{ gap: 'calc(var(--ui-gap) * 0.5)' }}>
			<Heading as="h2" display={false} size="xs" id={headingId} className="px-2.5 font-semibold! uppercase tracking-[0.16em] text-(--text)">
				{column.title}
			</Heading>
			<ul className={`w-full gap-0.5 ${listClassName}`}>
				{column.links.map((link) => {
					const Icon = link.icon;
					const linkClass =
						'group flex min-h-8 w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-sm text-(--text-muted) transition-all duration-150 hover:translate-x-0.5 hover:bg-(--accent)/10 hover:text-(--text) focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--accent)';

					const inner = (
						<>
							{Icon && <Icon size={15} aria-hidden="true" className="shrink-0 text-(--text-muted)/80 transition-colors group-hover:text-(--accent)" />}
							<span className="min-w-0 leading-snug">{link.label}</span>
						</>
					);

					return (
						<li key={link.label} className="min-w-0">
							{link.onClick ? (
								<Button variant="unstyled" type="button" onClick={link.onClick} className={linkClass}>
									{inner}
								</Button>
							) : (
								<Button
									variant="unstyled"
									href={link.href || '#'}
									linkIcon={false}
									{...(link.external !== false ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
									className={linkClass}>
									{inner}
								</Button>
							)}
						</li>
					);
				})}
			</ul>
		</nav>
	);
}

export function FooterShell({
	brandTitle = 'Xernerx Studios',
	tagline = 'Modern software, Discord bots, developer SDKs, and self-hosted tools crafted for speed and clarity.',
	status = { label: 'All systems operational', tooltip: 'System Status', href: 'https://info.xernerx.com/status', state: 'online' },
	socialLinks = DEFAULT_XERNERX_SOCIAL_LINKS,
	columns = DEFAULT_XERNERX_FOOTER_COLUMNS,
	legalLinks = DEFAULT_XERNERX_LEGAL_LINKS,
	showCookiePreferences = true,
	onOpenCookiePreferences,
	shareLinks = DEFAULT_XERNERX_SHARE_LINKS,
	copyright,
	left,
	right,
	className = '',
	style,
	...props
}: FooterShellProps) {
	const cookieCtx = useSafeCookie();
	const followLabelId = useId();
	const shareLabelId = useId();
	const handleCookiePreferences = onOpenCookiePreferences ?? cookieCtx?.openPrompt;

	// Compact mode if caller explicitly provides left/right slots
	if (left !== undefined || right !== undefined) {
		return (
			<footer
				className={`relative z-0 mt-auto w-full overflow-x-clip bg-(--background) text-xs text-(--text-muted) ${className}`.trim()}
				style={{
					fontSize: 'var(--text-scale, 1rem)',
					paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0rem))',
					...style,
				}}
				{...props}
			>
				<Divider aria-hidden="true" variant="primary" size="sm" className="pointer-events-none absolute inset-x-0 top-0 opacity-50" />
				<div className="mx-auto flex w-full max-w-(--page-width) flex-wrap items-center justify-between gap-3 px-6 py-4 md:px-10">
					<div>{left}</div>
					<div>{right}</div>
				</div>
			</footer>
		);
	}

	const statusDotClass =
		status && status.state === 'loading'
			? 'animate-pulse bg-(--text-muted)'
			: status && status.state === 'degraded'
				? 'bg-(--accent-orange)'
				: 'bg-(--accent-green) shadow-[0_0_0.5rem_rgba(52,211,153,0.7)]';

	return (
		<footer
			className={`relative z-0 mt-auto w-full overflow-x-clip bg-(--background) ${className}`.trim()}
			style={{
				fontSize: 'var(--text-scale, 1rem)',
				paddingBottom: 'env(safe-area-inset-bottom, 0rem)',
				paddingLeft: 'env(safe-area-inset-left, 0rem)',
				paddingRight: 'env(safe-area-inset-right, 0rem)',
				...style,
			}}
			{...props}
		>
			{/* Fading accent top border */}
			<Divider aria-hidden="true" variant="primary" size="sm" className="pointer-events-none absolute inset-x-0 top-0 opacity-50" />

			<div
				className="mx-auto w-full max-w-(--page-width) px-6 md:px-10"
				style={{
					paddingBlockStart: 'calc(var(--ui-gap) * 1.75)',
					paddingBlockEnd: 'calc(var(--ui-gap) * 1.25)',
				}}
			>
				{/* Primary Grid: Brand + 3 Balanced Navigation Columns */}
				<div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,2.65fr)]" style={{ gap: 'calc(var(--ui-gap) * 1.75)' }}>
					{/* Brand, Live Status & Follow */}
					<div className="flex min-w-0 flex-col items-center text-center lg:items-start lg:text-left" style={{ gap: 'calc(var(--ui-gap) * 0.75)' }}>
						<div className="text-lg font-bold tracking-tight text-(--text)" style={{ fontFamily: 'var(--font-fredoka)' }}>
							{brandTitle}
						</div>

						{tagline && <p className="max-w-sm text-sm leading-relaxed text-(--text-muted)">{tagline}</p>}

						{status && (
							<Tooltip content={status.tooltip ?? 'System Status'} position="top">
								<Button
									variant="unstyled"
									href={status.href ?? 'https://info.xernerx.com/status'}
									target="_blank"
									rel="noopener noreferrer"
									linkIcon={false}
									className="group inline-flex min-h-8 items-center gap-2 rounded-full border border-(--border)/10 bg-(--foreground)/30 px-3 py-1 text-xs font-medium text-(--text-muted) shadow-xs transition-colors hover:border-(--accent)/30 hover:bg-(--accent)/10 hover:text-(--text)"
								>
									<span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${statusDotClass}`} />
									<span>{status.label ?? (status.state === 'degraded' ? 'Partial outage' : 'All systems operational')}</span>
									<ArrowUpRight
										size={13}
										aria-hidden="true"
										className="shrink-0 opacity-60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-(--accent) group-hover:opacity-100"
									/>
								</Button>
							</Tooltip>
						)}

						{socialLinks && socialLinks.length > 0 && (
							<div className="flex flex-wrap items-center justify-center gap-2 pt-1 lg:justify-start">
								<span id={followLabelId} className="text-[0.6875rem] font-semibold uppercase tracking-wider text-(--text-muted)">
									Follow
								</span>
								<ul role="list" aria-labelledby={followLabelId} className="flex flex-wrap items-center justify-center gap-1.5 lg:justify-start">
									{socialLinks.map((item) => {
										const SocialIcon = item.icon;
										return (
											<li key={item.href}>
												<Tooltip content={item.label} position="top">
													<Button
														variant="unstyled"
														href={item.href}
														target="_blank"
														rel="me noopener noreferrer"
														linkIcon={false}
														aria-label={item.label}
														className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-full border border-(--border)/10 bg-(--foreground)/30 text-(--text-muted) transition-colors hover:border-(--accent)/30 hover:bg-(--accent)/10 hover:text-(--accent)"
													>
														<SocialIcon size={13} aria-hidden="true" />
													</Button>
												</Tooltip>
											</li>
										);
									})}
								</ul>
							</div>
						)}
					</div>

					{/* Navigation Columns */}
					{columns.length > 0 && (
						<div className="grid min-w-0 grid-cols-2 sm:grid-cols-3" style={{ gap: 'calc(var(--ui-gap) * 1.25)' }}>
							{columns.map((column) => (
								<FooterSection key={column.title} column={column} />
							))}
						</div>
					)}
				</div>

				{/* Compact Bottom Bar: Copyright · Legal & Trust · Share */}
				<div
					className="flex flex-col items-center justify-between gap-3 border-t border-(--border)/10 xl:flex-row"
					style={{
						marginBlockStart: 'calc(var(--ui-gap) * 1.25)',
						paddingBlockStart: 'var(--ui-gap)',
					}}
				>
					<p className="shrink-0 text-xs text-(--text-muted)">{copyright ?? `© ${new Date().getFullYear()} Xernerx Studios. All rights reserved.`}</p>

					{(legalLinks.length > 0 || (showCookiePreferences && handleCookiePreferences)) && (
						<nav aria-label="Legal" className="min-w-0">
							<ul className="flex flex-wrap-balance items-center justify-center gap-x-1 gap-y-1">
								{legalLinks.map((item) => (
									<li key={item.href}>
										<Button
											variant="unstyled"
											href={item.href}
											linkIcon={false}
											className="inline-flex min-h-7 items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs text-(--text-muted) transition-colors hover:bg-(--accent)/10 hover:text-(--text)"
										>
											{item.label}
										</Button>
									</li>
								))}
								{showCookiePreferences && handleCookiePreferences && (
									<li>
										<Button
											variant="unstyled"
											type="button"
											onClick={handleCookiePreferences}
											className="inline-flex min-h-7 items-center gap-1.5 whitespace-nowrap rounded-full border border-(--border)/10 bg-(--foreground)/30 px-2.5 py-1 text-xs text-(--text-muted) transition-colors hover:border-(--accent)/30 hover:bg-(--accent)/10 hover:text-(--text)"
										>
											<SlidersHorizontal size={12} aria-hidden="true" className="shrink-0" />
											<span>Cookie Preferences</span>
										</Button>
									</li>
								)}
							</ul>
						</nav>
					)}

					{shareLinks && shareLinks.length > 0 && (
						<div className="flex shrink-0 items-center gap-1.5">
							<span id={shareLabelId} className="mr-0.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-(--text-muted)">
								Share
							</span>
							<ul role="list" aria-labelledby={shareLabelId} className="flex items-center gap-1.5">
								{shareLinks.map((item) => {
									const ShareIcon = item.icon;
									return (
										<li key={item.href}>
											<Tooltip content={item.label} position="top">
												<Button
													variant="unstyled"
													href={item.href}
													target="_blank"
													rel="noopener noreferrer"
													linkIcon={false}
													aria-label={item.label}
													className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-full border border-(--border)/10 bg-(--foreground)/30 text-(--text-muted) transition-colors hover:border-(--accent)/30 hover:bg-(--accent)/10 hover:text-(--accent)"
												>
													<ShareIcon size={12} aria-hidden="true" />
												</Button>
											</Tooltip>
										</li>
									);
								})}
							</ul>
						</div>
					)}
				</div>
			</div>
		</footer>
	);
}
