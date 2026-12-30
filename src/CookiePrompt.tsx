/** @format */

'use client';

import React, { useEffect, useState } from 'react';
import { type CookiePreferences, useSafeCookie, useSafeLocale } from '@xernerx/react-providers';
import { Button, Card, Toggle, type CardShape } from '@xernerx/react-ui';

export interface CookiePromptProps {
	policyHref?: string;
	policyLabel?: string;
	title?: string;
	description?: string;
	acceptAllLabel?: string;
	essentialOnlyLabel?: string;
	manageLabel?: string;
	savePreferencesLabel?: string;
	cancelLabel?: string;
	/** Optional corner geometry override; inherits ThemeProvider --shape when omitted. */
	shape?: CardShape;
}

function humanizeCategoryKey(key: string): string {
	return key
		.replace(/[_-]+/g, ' ')
		.replace(/([a-z])([A-Z])/g, '$1 $2')
		.trim()
		.replace(/\b\w/g, (char) => char.toUpperCase());
}

export function CookiePrompt({
	policyHref,
	policyLabel,
	title,
	description,
	acceptAllLabel,
	essentialOnlyLabel,
	manageLabel,
	savePreferencesLabel,
	cancelLabel,
	shape,
}: CookiePromptProps) {
	const cookieCtx = useSafeCookie();
	const { t } = useSafeLocale();

	const [isMounted, setIsMounted] = useState(false);
	const [showManage, setShowManage] = useState(false);
	const [localPrefs, setLocalPrefs] = useState<CookiePreferences>({
		essential: true,
		functional: false,
		analytics: false,
		marketing: false,
	});

	useEffect(() => {
		setIsMounted(true);
	}, []);

	useEffect(() => {
		if (cookieCtx?.preferences) {
			setLocalPrefs(cookieCtx.preferences);
		}
	}, [cookieCtx?.preferences]);

	useEffect(() => {
		if (cookieCtx?.isPromptOpen) {
			setShowManage(true);
			if (cookieCtx.preferences) setLocalPrefs(cookieCtx.preferences);
		}
	}, [cookieCtx?.isPromptOpen, cookieCtx?.preferences]);

	if (!cookieCtx || !isMounted || (cookieCtx.preferences !== null && !cookieCtx.isPromptOpen)) return null;

	const { categories, preferences, updatePreferences, closePrompt } = cookieCtx;

	const togglePref = (key: string) => {
		if (key === 'essential') return;
		setLocalPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
	};

	const acceptAllPrefs: CookiePreferences = {
		essential: true,
		functional: false,
		analytics: false,
		marketing: false,
	};
	for (const cat of categories) {
		acceptAllPrefs[cat.key] = true;
	}

	const resolveCategoryLabel = (key: string, explicit?: string) => {
		if (explicit !== undefined) return explicit;
		const path = `common.cookie.categories.${key}.label`;
		const translated = t(path);
		return translated !== path ? translated : humanizeCategoryKey(key);
	};

	const resolveCategoryDescription = (key: string, explicit?: string) => {
		if (explicit !== undefined) return explicit;
		const path = `common.cookie.categories.${key}.description`;
		const translated = t(path);
		return translated !== path ? translated : undefined;
	};

	return (
		<Card
			size="md"
			shape={shape}
			className="xrx-overlay-surface fixed z-[100] w-[calc(100%-2rem)] max-w-md border-(--border)/12! bg-(--foreground)/92! shadow-2xl! backdrop-blur-xl!"
			style={{
				bottom: 'calc(var(--ui-gap) + env(safe-area-inset-bottom, 0rem))',
				left: 'calc(var(--ui-gap) + env(safe-area-inset-left, 0rem))',
				fontSize: 'var(--text-scale, 1rem)',
			}}>
			<div className="flex flex-col" style={{ gap: 'var(--ui-gap)' }}>
				<div className="flex flex-col" style={{ gap: 'calc(var(--ui-gap) * 0.25)' }}>
					<p className="text-lg font-semibold text-(--accent)">{title ?? t('common.cookie.title')}</p>
					<p className="text-sm text-(--text-muted)">{description ?? t('common.cookie.description')}</p>
					{policyHref && (
						<Button variant="link" inline linkIcon={false} href={policyHref} className="w-fit text-xs font-semibold">
							{policyLabel ?? t('common.cookie.policyLink')}
						</Button>
					)}
				</div>

				{showManage && (
					<div className="flex flex-col gap-2">
						{categories.map((cat) => (
							<Toggle
								key={cat.key}
								shape={shape}
								label={resolveCategoryLabel(cat.key, cat.label)}
								description={resolveCategoryDescription(cat.key, cat.description)}
								checked={cat.required ? true : Boolean(localPrefs[cat.key])}
								disabled={cat.required}
								onCheckedChange={() => togglePref(cat.key)}
							/>
						))}
					</div>
				)}

				<div className="flex flex-col" style={{ gap: 'calc(var(--ui-gap) * 0.5)' }}>
					{showManage ? (
						<div className="flex" style={{ gap: 'calc(var(--ui-gap) * 0.5)' }}>
							{preferences !== null && (
								<Button variant="secondary" shape={shape} onClick={closePrompt} className="flex-1">
									{cancelLabel ?? t('common.cancel')}
								</Button>
							)}
							<Button variant="primary" shape={shape} onClick={() => updatePreferences(localPrefs)} className="flex-1">
								{savePreferencesLabel ?? t('common.cookie.savePreferences')}
							</Button>
						</div>
					) : (
						<>
							<Button variant="primary" shape={shape} onClick={() => updatePreferences(acceptAllPrefs)} className="w-full">
								{acceptAllLabel ?? t('common.cookie.acceptAll')}
							</Button>
							<div className="flex" style={{ gap: 'calc(var(--ui-gap) * 0.5)' }}>
								<Button variant="secondary" shape={shape} onClick={() => updatePreferences({ essential: true, functional: false, analytics: false, marketing: false })} className="flex-1">
									{essentialOnlyLabel ?? t('common.cookie.essentialOnly')}
								</Button>
								<Button variant="secondary" shape={shape} onClick={() => setShowManage(true)} className="flex-1">
									{manageLabel ?? t('common.cookie.manage')}
								</Button>
							</div>
						</>
					)}
				</div>
			</div>
		</Card>
	);
}
