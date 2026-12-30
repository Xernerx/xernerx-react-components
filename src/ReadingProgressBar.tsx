/** @format */

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSafeTheme, type XernerxGlow } from '@xernerx/react-providers';
import { resolveXernerxAnimation, type XernerxAnimation } from '@xernerx/react-ui';

export interface ReadingProgressBarProps {
	slotId?: string;
	scrollerId?: string;
	/** Apply var(--accent-gradient) to the reading progress bar fill */
	gradient?: boolean;
	/** Animation profile for the bar fill (`true` / `'linear'`, `'reverse'`, `'ping-pong'`, `'pulse'`, `'glow'`, or `'enter'`) */
	animate?: boolean | XernerxAnimation;
	/** Composable accent glow aura (`true` inherits global `--glow`, `'static'`, `'pulse'`, or `'none'`) */
	glow?: boolean | XernerxGlow;
	className?: string;
}

export function ReadingProgressBar({
	slotId = 'page-progress-slot',
	scrollerId = 'main-scroll-container',
	gradient = false,
	animate = false,
	glow = false,
	className = '',
}: ReadingProgressBarProps) {
	const { animate: themeAnimate, glow: themeGlow, gradientsEnabled } = useSafeTheme();
	const [slot, setSlot] = useState<HTMLElement | null>(null);
	const [jsDriven, setJsDriven] = useState(false);
	const barRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		setSlot(document.getElementById(slotId));
	}, [slotId]);

	useEffect(() => {
		if (!slot) return;
		const scroller = document.getElementById(scrollerId);
		if (scroller && scrollerId === 'main-scroll-container') {
			scroller.setAttribute('data-xrx-scroll-timeline', 'true');
		}

		const supportsScrollTimeline =
			typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('animation-timeline', 'scroll()');
		const prefersReducedMotion =
			typeof window !== 'undefined' &&
			(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion'));

		// Use native compositor CSS scroll-driven animation when supported, no reduced motion, and targeting the default #main-scroll-container timeline.
		// Fall back to a lightweight rAF scroll listener for unsupported browsers, custom scrollerId targets, or reduced-motion users (1:1 non-animated scroll indicator).
		if (supportsScrollTimeline && !prefersReducedMotion && scrollerId === 'main-scroll-container') {
			setJsDriven(false);
			if (barRef.current) {
				barRef.current.style.removeProperty('transform');
			}
			return () => {
				scroller?.removeAttribute('data-xrx-scroll-timeline');
			};
		}

		setJsDriven(true);
		if (!scroller) return;

		let rafId = 0;
		const updateProgress = () => {
			rafId = 0;
			const bar = barRef.current;
			if (!bar) return;
			const scrollable = scroller.scrollHeight - scroller.clientHeight;
			const progress = scrollable > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / scrollable)) : 0;
			bar.style.transform = `scaleX(${progress})`;
		};

		const onScroll = () => {
			if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
		};

		updateProgress();
		scroller.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll, { passive: true });
		return () => {
			scroller.removeAttribute('data-xrx-scroll-timeline');
			scroller.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
			if (rafId) window.cancelAnimationFrame(rafId);
		};
	}, [slot, scrollerId]);

	if (!slot) return null;

	const effectiveGradient = Boolean(gradient && gradientsEnabled);
	const anim = resolveXernerxAnimation(animate, { isGradient: effectiveGradient, defaultNonGradient: 'glow', globalAnimate: themeAnimate, glow, globalGlow: themeGlow });

	return createPortal(
		<div aria-hidden="true" className={`xrx-reading-progress-track pointer-events-none h-[0.1875rem] w-full bg-(--border)/15 ${className}`.trim()}>
			<div
				ref={barRef}
				data-xrx-js-driven={jsDriven ? 'true' : undefined}
				data-animate={anim.mode ?? undefined}
				data-glow={anim.glowMode ?? undefined}
				className={`xrx-reading-progress-bar h-full w-full shadow-[0_0_0.625rem_color-mix(in_srgb,var(--accent)_65%,transparent)] ${effectiveGradient ? '' : 'bg-(--accent)'} ${anim.className}`.trim()}
				style={effectiveGradient ? { backgroundImage: anim.backgroundImage ?? 'var(--accent-gradient)' } : undefined}
			/>
		</div>,
		slot
	);
}
