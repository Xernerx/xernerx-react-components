/** @format */

'use client';

import React, { useEffect, useState } from 'react';
import { type CookiePreferences, useOptionalCookie, useOptionalDictionary } from '@xernerx/react-providers';
import { Button, Toggle } from '@xernerx/react-ui';

export interface CookiePromptProps {
	policyHref?: string;
	policyLabel?: string;
	title?: string;
	description?: string;
}

export function CookiePrompt({ policyHref, policyLabel, title, description }: CookiePromptProps) {
	const cookieCtx = useOptionalCookie();
	const { t } = useOptionalDictionary();

	const [isMounted, setIsMounted] = useState(false);
	const [showManage, setShowManage] = useState(false);
	const [localPrefs, setLocalPrefs] = useState<CookiePreferences>({
		essential: true,
		functional: true,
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

	const { preferences, updatePreferences, closePrompt } = cookieCtx;

	const togglePref = (key: keyof CookiePreferences) => {
		if (key === 'essential') return;
		setLocalPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
	};

	return (
		<div
			className="xrx-overlay-surface fixed z-[100] w-[calc(100%-2rem)] max-w-md rounded-3xl border border-(--border)/12 bg-(--foreground)/90 shadow-2xl backdrop-blur-xl"
			style={{
				bottom: 'calc(var(--ui-gap) + env(safe-area-inset-bottom, 0px))',
				left: 'calc(var(--ui-gap) + env(safe-area-inset-left, 0px))',
				padding: 'var(--ui-gap)',
				fontSize: 'var(--text-scale, 14px)',
			}}>
			<div className="flex flex-col" style={{ gap: 'var(--ui-gap)' }}>
				<div className="flex flex-col" style={{ gap: 'calc(var(--ui-gap) * 0.25)' }}>
					<p className="text-lg font-semibold text-(--accent)">{title ?? t('common.cookie.title')}</p>
					<p className="text-sm text-(--text-muted)">{description ?? t('common.cookie.description')}</p>
					{policyHref && (
						<a href={policyHref} className="text-xs font-semibold text-(--accent) hover:underline">
							{policyLabel ?? t('common.cookie.policyLink')}
						</a>
					)}
				</div>

				{showManage && (
					<div className="flex flex-col gap-2">
						<Toggle label="Essential" description="Required for core functionality" checked={true} disabled />
						<Toggle label="Functional" description="Remembers theme and UI preferences" checked={localPrefs.functional} onCheckedChange={() => togglePref('functional')} />
						<Toggle label="Analytics" description="Helps improve product performance" checked={localPrefs.analytics} onCheckedChange={() => togglePref('analytics')} />
						<Toggle label="Marketing" description="Optional promotional content" checked={localPrefs.marketing} onCheckedChange={() => togglePref('marketing')} />
					</div>
				)}

				<div className="flex flex-col" style={{ gap: 'calc(var(--ui-gap) * 0.5)' }}>
					{showManage ? (
						<div className="flex" style={{ gap: 'calc(var(--ui-gap) * 0.5)' }}>
							{preferences !== null && (
								<Button variant="secondary" onClick={closePrompt} className="flex-1">
									{t('common.cancel')}
								</Button>
							)}
							<Button variant="primary" onClick={() => updatePreferences(localPrefs)} className="flex-1">
								{t('common.cookie.savePreferences')}
							</Button>
						</div>
					) : (
						<>
							<Button variant="primary" onClick={() => updatePreferences({ essential: true, functional: true, analytics: true, marketing: true })} className="w-full">
								{t('common.cookie.acceptAll')}
							</Button>
							<div className="flex" style={{ gap: 'calc(var(--ui-gap) * 0.5)' }}>
								<Button variant="secondary" onClick={() => updatePreferences({ essential: true, functional: false, analytics: false, marketing: false })} className="flex-1">
									{t('common.cookie.essentialOnly')}
								</Button>
								<Button variant="secondary" onClick={() => setShowManage(true)} className="flex-1">
									Manage
								</Button>
							</div>
						</>
					)}
				</div>
			</div>
		</div>
	);
}
