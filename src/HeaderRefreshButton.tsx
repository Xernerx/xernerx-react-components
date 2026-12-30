/** @format */

'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Check, RefreshCw } from 'lucide-react';
import { Button, Spinner } from '@xernerx/react-ui';
import { useSafeRefresh, type RefreshTaskSnapshot } from '@xernerx/react-providers';

export type { RefreshTaskSnapshot } from '@xernerx/react-providers';

interface TrackedTaskState {
	id: string;
	label: string;
	startedAt: number;
	completedAt: number | null;
	manualProgress: number | null;
	meta?: string;
	failed: boolean;
}

export interface RefreshTrackerState {
	isRefreshing: boolean;
	activeCount: number;
	completedTasks: number;
	totalTasks: number;
	progress: number;
	tasks: RefreshTaskSnapshot[];
	lastTasks: RefreshTaskSnapshot[];
	beginTask: (label: string, meta?: string) => string;
	updateTaskProgress: (token: string, progress0to1: number, meta?: string) => void;
	endTask: (token: string, failed?: boolean, meta?: string) => void;
	trackTask: <T>(work: Promise<T> | (() => Promise<T>), label: string, meta?: string) => Promise<T>;
}

const MIN_VISIBLE_SPIN_MS = 450;
const COMPLETE_HOLD_MS = 280;
const TRICKLE_INTERVAL_MS = 65;

function formatDuration(ms: number): string {
	if (ms < 1000) return `${Math.max(1, Math.round(ms))}ms`;
	return `${(ms / 1000).toFixed(1)}s`;
}

function defaultFormatTaskLabel(raw: string): string {
	const key = (raw || 'sync').trim();
	if (!key || key === 'sync') return 'Syncing data';
	if (key === 'page-content-refresh' || key === 'universal-refresh') return 'Refreshing page';
	const cleaned = key
		.replace(/^[^:]+:/, '')
		.replace(/[-_]+/g, ' ')
		.trim();
	return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : 'Syncing data';
}

function computeBatchMetrics(
	tasks: Map<string, TrackedTaskState>,
	now: number
): {
	activeCount: number;
	completedTasks: number;
	totalTasks: number;
	progress: number;
	snapshots: RefreshTaskSnapshot[];
} {
	const totalTasks = tasks.size;
	if (totalTasks === 0) {
		return { activeCount: 0, completedTasks: 0, totalTasks: 0, progress: 0, snapshots: [] };
	}

	let completedTasks = 0;
	let activeCount = 0;
	let sumRatio = 0;
	const snapshots: RefreshTaskSnapshot[] = [];

	tasks.forEach((task) => {
		if (task.completedAt !== null) {
			completedTasks += 1;
			sumRatio += 1;
			snapshots.push({
				id: task.id,
				label: task.label,
				status: task.failed ? 'error' : 'done',
				progress: 100,
				startedAt: task.startedAt,
				completedAt: task.completedAt,
				elapsedMs: Math.max(0, task.completedAt - task.startedAt),
				meta: task.meta,
			});
			return;
		}
		activeCount += 1;
		const elapsedMs = Math.max(0, now - task.startedAt);
		let ratio: number;
		if (task.manualProgress !== null) {
			ratio = Math.max(0.05, Math.min(0.95, task.manualProgress));
		} else {
			const estimated = 0.08 + 0.8 * (1 - Math.exp(-elapsedMs / 850));
			ratio = Math.min(0.88, estimated);
		}
		sumRatio += ratio;
		snapshots.push({
			id: task.id,
			label: task.label,
			status: 'running',
			progress: Math.max(6, Math.min(96, Math.round(ratio * 100))),
			startedAt: task.startedAt,
			completedAt: null,
			elapsedMs,
			meta: task.meta,
		});
	});

	if (activeCount === 0) {
		return { activeCount: 0, completedTasks: totalTasks, totalTasks, progress: 100, snapshots };
	}

	const rawPct = Math.round((sumRatio / totalTasks) * 100);
	return {
		activeCount,
		completedTasks,
		totalTasks,
		progress: Math.max(6, Math.min(96, rawPct)),
		snapshots,
	};
}

/** Local standalone tracker hook (prefer `RefreshProvider` + `useRefresh()` for app-wide background refresh tracking). */
export function useRefreshTracker(): RefreshTrackerState {
	const batchTasksRef = useRef<Map<string, TrackedTaskState>>(new Map());
	const tokenSeqRef = useRef(0);
	const batchStartedAtRef = useRef(0);
	const peakProgressRef = useRef(0);
	const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const trickleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

	const [isRefreshing, setIsRefreshing] = useState(false);
	const [activeCount, setActiveCount] = useState(0);
	const [completedTasks, setCompletedTasks] = useState(0);
	const [totalTasks, setTotalTasks] = useState(0);
	const [progress, setProgress] = useState(0);
	const [tasks, setTasks] = useState<RefreshTaskSnapshot[]>([]);
	const [lastTasks, setLastTasks] = useState<RefreshTaskSnapshot[]>([]);

	const clearTimers = useCallback(() => {
		if (stopTimerRef.current) {
			clearTimeout(stopTimerRef.current);
			stopTimerRef.current = null;
		}
		if (trickleTimerRef.current) {
			clearInterval(trickleTimerRef.current);
			trickleTimerRef.current = null;
		}
	}, []);

	useEffect(() => clearTimers, [clearTimers]);

	const syncMetricsState = useCallback(() => {
		const metrics = computeBatchMetrics(batchTasksRef.current, Date.now());
		const effectivePct = metrics.activeCount === 0 ? 100 : metrics.progress >= peakProgressRef.current ? metrics.progress : Math.max(metrics.progress, peakProgressRef.current - 8);
		peakProgressRef.current = effectivePct;

		setActiveCount(metrics.activeCount);
		setCompletedTasks(metrics.completedTasks);
		setTotalTasks(metrics.totalTasks);
		setProgress(effectivePct);
		setTasks(metrics.snapshots);
		return metrics;
	}, []);

	const ensureTrickleRunning = useCallback(() => {
		if (trickleTimerRef.current) return;
		trickleTimerRef.current = setInterval(() => {
			const metrics = syncMetricsState();
			if (metrics.activeCount === 0 && trickleTimerRef.current) {
				clearInterval(trickleTimerRef.current);
				trickleTimerRef.current = null;
			}
		}, TRICKLE_INTERVAL_MS);
	}, [syncMetricsState]);

	const beginTask = useCallback(
		(label: string, meta?: string): string => {
			if (stopTimerRef.current) {
				clearTimeout(stopTimerRef.current);
				stopTimerRef.current = null;
				const hasInFlight = Array.from(batchTasksRef.current.values()).some((t) => t.completedAt === null);
				if (!hasInFlight) {
					batchTasksRef.current.clear();
					peakProgressRef.current = 0;
				}
			}

			if (batchTasksRef.current.size === 0) {
				batchStartedAtRef.current = Date.now();
				peakProgressRef.current = 0;
			}

			tokenSeqRef.current += 1;
			const token = `refresh_${tokenSeqRef.current}`;
			batchTasksRef.current.set(token, {
				id: token,
				label,
				startedAt: Date.now(),
				completedAt: null,
				manualProgress: null,
				meta,
				failed: false,
			});

			setIsRefreshing(true);
			syncMetricsState();
			ensureTrickleRunning();
			return token;
		},
		[syncMetricsState, ensureTrickleRunning]
	);

	const updateTaskProgress = useCallback(
		(token: string, progress0to1: number, meta?: string) => {
			const entry = batchTasksRef.current.get(token);
			if (!entry || entry.completedAt !== null) return;
			entry.manualProgress = Math.max(0, Math.min(1, progress0to1));
			if (meta !== undefined) entry.meta = meta;
			syncMetricsState();
		},
		[syncMetricsState]
	);

	const endTask = useCallback(
		(token: string, failed = false, meta?: string) => {
			if (!token) return;
			const entry = batchTasksRef.current.get(token);
			if (!entry || entry.completedAt !== null) return;

			entry.completedAt = Date.now();
			entry.manualProgress = 1;
			entry.failed = failed;
			if (meta !== undefined) entry.meta = meta;
			const metrics = syncMetricsState();
			if (metrics.activeCount > 0) return;

			setLastTasks(metrics.snapshots);

			if (trickleTimerRef.current) {
				clearInterval(trickleTimerRef.current);
				trickleTimerRef.current = null;
			}

			const elapsed = Date.now() - batchStartedAtRef.current;
			const waitMs = Math.max(COMPLETE_HOLD_MS, MIN_VISIBLE_SPIN_MS - elapsed);
			if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
			stopTimerRef.current = setTimeout(() => {
				stopTimerRef.current = null;
				const stillInFlight = Array.from(batchTasksRef.current.values()).some((t) => t.completedAt === null);
				if (!stillInFlight) {
					batchTasksRef.current.clear();
					peakProgressRef.current = 0;
					setIsRefreshing(false);
					setActiveCount(0);
					setCompletedTasks(0);
					setTotalTasks(0);
					setProgress(0);
					setTasks([]);
				}
			}, waitMs);
		},
		[syncMetricsState]
	);

	const trackTask = useCallback(
		async <T,>(work: Promise<T> | (() => Promise<T>), label: string, meta?: string): Promise<T> => {
			const token = beginTask(label, meta);
			let failed = false;
			try {
				return typeof work === 'function' ? await work() : await work;
			} catch (err) {
				failed = true;
				throw err;
			} finally {
				endTask(token, failed);
			}
		},
		[beginTask, endTask]
	);

	return useMemo(
		() => ({
			isRefreshing,
			activeCount,
			completedTasks,
			totalTasks,
			progress,
			tasks,
			lastTasks,
			beginTask,
			updateTaskProgress,
			endTask,
			trackTask,
		}),
		[isRefreshing, activeCount, completedTasks, totalTasks, progress, tasks, lastTasks, beginTask, updateTaskProgress, endTask, trackTask]
	);
}

export type HeaderRefreshButtonShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';

export interface HeaderRefreshButtonProps {
	/** Auto-read from `RefreshProvider` when omitted */
	isRefreshing?: boolean;
	progress?: number;
	completedTasks?: number;
	totalTasks?: number;
	tasks?: RefreshTaskSnapshot[];
	lastTasks?: RefreshTaskSnapshot[];
	syncingTitle?: string;
	doneTitle?: string;
	idleTitle?: string;
	ariaLabel?: string;
	/** Optional task label formatter (defaults to humanizing `namespace:task-name` keys) */
	formatTaskLabel?: (rawLabel: string) => string;
	/** Corner geometry for trigger button and popover (default `'pill'`) */
	shape?: HeaderRefreshButtonShape;
	popoverAlign?: 'left' | 'right';
	keycap?: React.ReactNode;
	/** Auto-wired to `RefreshProvider.triggerRefresh` when omitted */
	onTriggerRefresh?: () => void;
	className?: string;
}

export type RefreshStatusButtonProps = HeaderRefreshButtonProps;

const BUTTON_SHAPES: Record<HeaderRefreshButtonShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.375rem] rounded-bl-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-lg',
	deep: 'rounded-[0.625rem]',
	squircle: 'rounded-[0.625rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

const POPOVER_SHAPES: Record<HeaderRefreshButtonShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.125rem]',
	soft: 'rounded-[0.375rem]',
	bevel: 'rounded-[0.5rem] [corner-shape:bevel]',
	chamfer: 'rounded-tl-none rounded-br-none rounded-tr-[0.5rem] rounded-bl-[0.5rem] [corner-shape:bevel]',
	rounded: 'rounded-xl',
	deep: 'rounded-[1rem]',
	squircle: 'rounded-[1rem] [corner-shape:squircle]',
	pill: 'rounded-2xl',
};

export function HeaderRefreshButton({
	isRefreshing: explicitRefreshing,
	progress: explicitProgress,
	completedTasks: explicitCompleted,
	totalTasks: explicitTotal,
	tasks: explicitTasks,
	lastTasks: explicitLastTasks,
	syncingTitle = 'Syncing in background…',
	doneTitle = 'Up to date',
	idleTitle = 'Refresh data (Ctrl + R)',
	ariaLabel = 'Refresh data',
	formatTaskLabel = defaultFormatTaskLabel,
	shape: explicitShape = 'pill',
	popoverAlign = 'right',
	keycap,
	onTriggerRefresh,
	className = '',
}: HeaderRefreshButtonProps) {
	const refreshCtx = useSafeRefresh();
	const isRefreshing = explicitRefreshing ?? refreshCtx?.isRefreshing ?? false;
	const progress = explicitProgress ?? refreshCtx?.progress ?? 0;
	const completedTasks = explicitCompleted ?? refreshCtx?.completedTasks ?? 0;
	const totalTasks = explicitTotal ?? refreshCtx?.totalTasks ?? 0;
	const tasks = explicitTasks ?? refreshCtx?.tasks ?? [];
	const lastTasks = explicitLastTasks ?? refreshCtx?.lastTasks ?? [];
	const handleTrigger = onTriggerRefresh ?? (() => void refreshCtx?.triggerRefresh());

	const shape: HeaderRefreshButtonShape = explicitShape && explicitShape in BUTTON_SHAPES ? explicitShape : 'pill';

	const wrapRef = useRef<HTMLDivElement>(null);
	const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const [isHovered, setIsHovered] = useState(false);
	const [isPinned, setIsPinned] = useState(false);

	const visibleTasks = tasks.length > 0 ? tasks : lastTasks;
	const canShowPopover = visibleTasks.length > 0 && (isRefreshing || isPinned || isHovered);
	const showPopover = canShowPopover && (isPinned || isHovered);

	const displayCompleted = tasks.length > 0 ? completedTasks : visibleTasks.filter((item) => item.status !== 'running').length;
	const displayTotal = tasks.length > 0 ? totalTasks : visibleTasks.length;
	const displayProgress = tasks.length > 0 ? progress : 100;
	const displayActive = isRefreshing && tasks.some((item) => item.status === 'running');

	useEffect(() => {
		if (!isPinned) return;
		const onPointerDown = (e: MouseEvent) => {
			if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
				setIsPinned(false);
				setIsHovered(false);
			}
		};
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				setIsPinned(false);
				setIsHovered(false);
			}
		};
		document.addEventListener('mousedown', onPointerDown);
		document.addEventListener('keydown', onKeyDown);
		return () => {
			document.removeEventListener('mousedown', onPointerDown);
			document.removeEventListener('keydown', onKeyDown);
		};
	}, [isPinned]);

	useEffect(
		() => () => {
			if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
		},
		[]
	);

	const handleMouseEnter = () => {
		if (closeTimerRef.current) {
			clearTimeout(closeTimerRef.current);
			closeTimerRef.current = null;
		}
		if (visibleTasks.length > 0 || isRefreshing || isPinned) {
			setIsHovered(true);
		}
	};

	const handleMouseLeave = () => {
		if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
		closeTimerRef.current = setTimeout(() => {
			setIsHovered(false);
		}, 140);
	};

	const handleButtonClick = () => {
		if (isRefreshing) {
			setIsPinned((prev) => !prev);
			return;
		}
		setIsHovered(true);
		handleTrigger();
	};

	const statusSummary = totalTasks > 1 ? `${completedTasks}/${totalTasks} • ${progress}%` : `${progress}%`;

	return (
		<div ref={wrapRef} className="relative flex items-center" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
			<Button
				variant="unstyled"
				focusRing="inset"
				type="button"
				onClick={handleButtonClick}
				aria-label={ariaLabel}
				aria-expanded={showPopover}
				title={isRefreshing ? `${syncingTitle} (${statusSummary})` : idleTitle}
				data-refreshing={isRefreshing ? 'true' : 'false'}
				className={`relative overflow-hidden h-8 flex items-center justify-center transition-all duration-150 ${BUTTON_SHAPES[shape]} ${
					isRefreshing || isPinned
						? 'px-2.5 gap-1.5 bg-[color-mix(in_srgb,var(--accent)_11%,var(--background))] border border-(--accent)/30 text-(--accent)'
						: 'w-8 border border-(--border)/15 bg-(--foreground)/50 text-(--text-muted) hover:border-(--accent)/35 hover:bg-(--foreground)/85 hover:text-(--text)'
				} ${className}`.trim()}>
				<AnimatePresence initial={false}>
					{isRefreshing && (
						<motion.span
							key="sync-pill-label"
							initial={{ width: 0, opacity: 0 }}
							animate={{ width: 'auto', opacity: 1 }}
							exit={{ width: 0, opacity: 0 }}
							transition={{ duration: 0.16, ease: 'easeOut' }}
							className="inline-flex overflow-hidden whitespace-nowrap text-[0.6875rem] font-semibold tabular-nums leading-none text-(--text)">
							{totalTasks > 1 ? (
								<span className="inline-flex items-center gap-1">
									<span className="text-(--accent)">
										{completedTasks}/{totalTasks}
									</span>
									<span className="text-(--text-muted)/60">•</span>
									<span>{progress}%</span>
								</span>
							) : (
								<span>{progress}%</span>
							)}
						</motion.span>
					)}
				</AnimatePresence>
				<RefreshCw size={14} strokeWidth={2} className={`shrink-0 ${isRefreshing ? 'animate-spin text-(--accent)' : ''}`} />
				{isRefreshing && (
					<span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[0.125rem] bg-(--accent)/20">
						<span className="block h-full bg-(--accent) transition-[width] duration-100 ease-out" style={{ width: `${progress}%` }} />
					</span>
				)}
				{keycap}
			</Button>

			<AnimatePresence>
				{showPopover && (
					<motion.div
						initial={{ opacity: 0, y: -4, scale: 0.98 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: -4, scale: 0.98 }}
						transition={{ duration: 0.15, ease: 'easeOut' }}
						className={`absolute top-full pt-2 z-[1010] w-72 sm:w-80 ${popoverAlign === 'left' ? 'left-0' : 'right-0'}`}>
						<div className={`border border-(--border)/15 bg-(--background) shadow-xl overflow-hidden backdrop-blur-xl ${POPOVER_SHAPES[shape]}`}>
							{/* Summary Header Strip */}
							<div className="relative flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-(--border)/12">
								<div className="flex items-center gap-2 min-w-0">
									{displayActive ? <RefreshCw size={13} className="animate-spin text-(--accent) shrink-0" /> : <Check size={13} className="text-(--accent-green) shrink-0" />}
									<span className="text-xs font-semibold text-(--text) truncate">{displayActive ? syncingTitle : doneTitle}</span>
								</div>

								<div className="flex items-center gap-2 shrink-0">
									<span className="text-[0.6875rem] font-semibold tabular-nums text-(--text-muted)">
										<span className={displayActive ? 'text-(--accent)' : 'text-(--accent-green)'}>
											{displayCompleted}/{displayTotal}
										</span>
										<span className="mx-1 opacity-40">·</span>
										<span className="text-(--text)">{displayProgress}%</span>
									</span>
									{!displayActive && (
										<Button
											variant="secondary"
											ghost
											size="xs"
											focusRing="inset"
											type="button"
											onClick={() => handleTrigger()}
											aria-label={ariaLabel}
											title={idleTitle}
											className="h-6! w-6! p-0! text-(--text-muted) hover:text-(--text) hover:bg-(--foreground)">
											<RefreshCw size={12} />
										</Button>
									)}
								</div>

								{/* Overall progress hairline */}
								<span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[0.125rem] bg-(--foreground)">
									<span
										className={`block h-full transition-[width] duration-100 ease-out ${displayActive ? 'bg-(--accent)' : 'bg-(--accent-green)'}`}
										style={{ width: `${displayProgress}%` }}
									/>
								</span>
							</div>

							{/* Per-Task Flat Progress Rows */}
							<div className="divide-y divide-(--border)/10 max-h-64 overflow-y-auto px-3.5">
								{visibleTasks.map((task) => {
									const isRunning = task.status === 'running';
									const isError = task.status === 'error';
									const barColor = isError ? 'bg-(--accent-red)' : isRunning ? 'bg-(--accent)' : 'bg-(--accent-green)';
									return (
										<div key={task.id} className="py-2 space-y-1.5">
											<div className="flex items-center justify-between gap-2 text-[0.6875rem]">
												<div className="flex items-center gap-1.5 min-w-0">
													{isError ? (
														<AlertCircle size={12} className="text-(--accent-red) shrink-0" />
													) : isRunning ? (
														<Spinner size="xs" accent="primary" className="shrink-0" />
													) : (
														<Check size={12} className="text-(--accent-green) shrink-0" />
													)}
													<span className={`truncate ${isRunning ? 'font-medium text-(--text)' : 'text-(--text-muted)'}`}>{formatTaskLabel(task.label)}</span>
												</div>

												<span className="shrink-0 tabular-nums text-[0.625rem] text-(--text-muted)">
													{task.meta ? (
														<span className={isRunning ? 'font-semibold text-(--text)' : ''}>{task.meta}</span>
													) : (
														<>
															<span className={isRunning ? 'font-semibold text-(--text)' : ''}>{task.progress}%</span>
															<span className="mx-1 opacity-40">·</span>
															<span>{formatDuration(task.elapsedMs)}</span>
														</>
													)}
												</span>
											</div>

											<div className="h-1 w-full rounded-full bg-(--foreground) overflow-hidden">
												<div className={`h-full rounded-full transition-[width] duration-100 ease-out ${barColor}`} style={{ width: `${task.progress}%` }} />
											</div>
										</div>
									);
								})}
							</div>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

export const RefreshStatusButton = HeaderRefreshButton;
