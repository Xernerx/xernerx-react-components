/** @format */

'use client';

import { useEffect } from 'react';
import { THEME_INIT_SCRIPT, normalizeRemScale, parsePageWidthPercent } from '@xernerx/react-providers';
import { resolveElectronBridge, type ElectronWindowBridge } from './HeaderWindowControls';

export { THEME_INIT_SCRIPT };

export interface ThemeScriptProps {
	storageKeyPrefix?: string;
	/** Optional custom Electron window bridge overriding `window.electron`. */
	bridge?: ElectronWindowBridge;
}

/**
 * Hydrates stored theme, accent, zoom, gap, page width, and Electron class on <html>.
 */
export function ThemeScript({ storageKeyPrefix = 'xernerx_', bridge: customBridge }: ThemeScriptProps) {
	useEffect(() => {
		try {
			const bridge = resolveElectronBridge(customBridge);
			const isXernerxElectron = Boolean(bridge && (bridge.isXernerxDesktop || typeof bridge.minimize === 'function' || typeof bridge.close === 'function'));
			document.documentElement.classList.toggle('is-electron', isXernerxElectron);

			const getPref = (key: string) => {
				const match = document.cookie.match(new RegExp(`(^| )${key}=([^;]+)`));
				if (match) return match[2];
				return window.localStorage.getItem(`${storageKeyPrefix}${key}`) ?? window.localStorage.getItem(key);
			};

			const setThemeVar = (name: string, value: string) => {
				document.documentElement.style.setProperty(name, value);
			};

			const accent = getPref('accent');
			if (accent) setThemeVar('--accent', accent);

			const theme = getPref('theme');
			if (theme) {
				const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
				document.documentElement.classList.toggle('dark', isDark);
				document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
			}

			const zoom = getPref('uiZoom');
			if (zoom) {
				const parsedZoom = parseInt(zoom, 10);
				if (!isNaN(parsedZoom)) {
					setThemeVar('--ui-zoom', String(parsedZoom / 100));
					setThemeVar('--ui-scale', String(parsedZoom));
					if (parsedZoom !== 100) {
						document.documentElement.setAttribute('data-ui-zoom', String(parsedZoom));
					} else {
						document.documentElement.removeAttribute('data-ui-zoom');
					}
				}
			}

			const gap = getPref('uiGap');
			if (gap && !isNaN(Number(gap))) setThemeVar('--ui-gap', `${normalizeRemScale(Number(gap), 0.5, 2)}rem`);

			const pageWidth = getPref('pageWidth');
			setThemeVar('--page-width', `${parsePageWidthPercent(pageWidth ?? 90)}%`);

			const textScale = getPref('textScale');
			if (textScale && !isNaN(Number(textScale))) setThemeVar('--text-scale', `${normalizeRemScale(Number(textScale), 0.625, 1.5)}rem`);
		} catch {}
	}, [storageKeyPrefix, customBridge]);

	return null;
}
