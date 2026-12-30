/** @format */

'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useSafeTheme } from '@xernerx/react-providers';
import { Button, Card } from '@xernerx/react-ui';
import { EmptyState } from './EmptyState';
import { LoadingState } from './LoadingState';

export type GraphVariant = 'area' | 'line' | 'bar' | 'sparkline' | 'donut' | 'pie';
export type GraphCurve = 'smooth' | 'linear' | 'step';
export type GraphShape = 'square' | 'sharp' | 'soft' | 'rounded' | 'deep' | 'squircle' | 'pill' | 'bevel' | 'chamfer';
export type GraphAnimation = 'sweep' | 'draw' | 'morph' | 'rise' | 'none';

export interface GraphSeries {
	id: string;
	label: string;
	/** Numeric values along the X axis */
	values: number[];
	/** Custom CSS stroke/fill color (defaults to Xernerx chart palette) */
	color?: string;
	/** Paint this series with `var(--accent-gradient)` */
	gradient?: boolean;
	/** Dashed stroke (useful for targets or baselines) */
	dashed?: boolean;
	/** Align shorter overlay series to `'end'` (Xernerx Panel service overlay behavior) or `'start'` (default) */
	align?: 'start' | 'end';
	/** Fill opacity for `'area'` and `'sparkline'` (default `0.2`) */
	fillOpacity?: number;
}

export interface GraphDonutSlice {
	id?: string;
	label: string;
	value: number;
	color?: string;
	/** Optional short readout detail (e.g. `'215°'`, `'60%'`, or `'tint +78%'`) shown on hover in radial readouts */
	detail?: string;
	/** Optional accessible label for keyboard/screen-reader slice buttons */
	ariaLabel?: string;
}

export type GraphSlice = GraphDonutSlice;

export interface GraphNormalizedSlice extends GraphDonutSlice {
	id: string;
	color: string;
}

export interface GraphProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'color'> {
	/** Chart type: `'area'` (default), `'line'`, `'bar'`, `'sparkline'`, `'donut'`, or `'pie'` */
	variant?: GraphVariant;
	/** Multi-series dataset for `'area'`, `'line'`, `'bar'`, or `'sparkline'` */
	series?: GraphSeries[];
	/** Shorthand single-series values (ideal for `'sparkline'` or quick charts) */
	values?: number[];
	/** Label for shorthand `values` (default `'Value'`) */
	valueLabel?: string;
	/** Custom color for shorthand `values` (defaults to `'var(--accent)'`) */
	color?: string;
	/** Shorthand dual-layer overlay values — automatically right-aligned onto the primary timeline (Xernerx Panel pattern) */
	overlayValues?: number[];
	/** Label for shorthand `overlayValues` (default `'Overlay'`) */
	overlayLabel?: string;
	/** Color for shorthand `overlayValues` (default `'#e879f9'`) */
	overlayColor?: string;
	/** X-axis category or timestamp labels */
	labels?: Array<string | number>;
	/** Slice dataset for `variant="donut"` or `variant="pie"` */
	slices?: GraphDonutSlice[];
	/** Render radial wedges touching seamlessly with zero gap (defaults to `true` for `'pie'`, `false` for `'donut'`) */
	seamless?: boolean;
	/** Controlled active/hovered slice (by `slice.id` or visible index) for syncing external strips/legends */
	hoveredSlice?: string | number | null;
	/** Fired when a radial slice gains or loses hover or keyboard focus */
	onSliceHover?: (slice: GraphNormalizedSlice | null, index: number | null) => void;
	/** Fired when clicking a radial slice or pressing Enter/Space on a focused slice */
	onSliceClick?: (slice: GraphNormalizedSlice, index: number) => void;
	/** Custom center content inside `variant="donut"` (defaults to active slice or total) */
	donutCenter?: React.ReactNode;
	/** Optional custom floating hover readout inside `variant="pie"` */
	formatSliceHover?: (slice: GraphNormalizedSlice, pct: number) => React.ReactNode;
	/** Interpolation style for `'area'`, `'line'`, and `'sparkline'` (default `'smooth'`) */
	curve?: GraphCurve;
	/** Stack series on `'bar'` or `'area'` charts (default `false`) */
	stacked?: boolean;
	/** Fixed Y-axis maximum (e.g. `100` for percentages) */
	max?: number;
	/** Fixed Y-axis minimum (default `0`) */
	min?: number;
	/** Paint primary series using `var(--accent-gradient)` */
	gradient?: boolean;
	/** Explicit chart height (`number` = `rem` or CSS length string; default `'15rem'`, or `'2.5rem'` for `'sparkline'`) */
	height?: number | string;
	/** Show subtle horizontal gridlines (default `true` on full charts, `false` on `'sparkline'`) */
	showGrid?: boolean;
	/** Show X & Y axis tick labels (default `true` on full charts, `false` on `'sparkline'`) */
	showAxes?: boolean;
	/** Show static vertex dots on `'line'` / `'area'` (default `false`; active hover dot always renders) */
	showDots?: boolean;
	/** Enable hover crosshair, keyboard stepping & floating glass tooltip (default `true` on full charts, `false` on `'sparkline'`) */
	interactive?: boolean;
	/** Enable Framer Motion transitions (shorthand; set `false` for `'none'`, default `true`) */
	animate?: boolean;
	/** Animation preset: `'sweep'` (Xernerx Studios stats-page undraw → left-to-right sweep, default), `'draw'` (SVG pathLength trace + fill fade), `'morph'` (uniform liquid morph across any point count), `'rise'` (bottom-up spring), or `'none'` */
	animation?: GraphAnimation;
	/** Show interactive clickable legend to toggle series/slices (default auto when multi-series or `'donut'`) */
	showLegend?: boolean;
	/** Optional chart heading */
	title?: React.ReactNode;
	/** Optional chart subtitle */
	description?: React.ReactNode;
	/** Optional right-aligned header slot (e.g. timeframe `Tabs`) */
	headerActions?: React.ReactNode;
	/** Wrap the chart in a Xernerx glass surface card (default `false`) */
	framed?: boolean;
	/** Corner geometry for bars, tooltip, legend pills, and frame (default `'rounded'`) */
	shape?: GraphShape;
	/** Renders an in-place `LoadingState` shimmer while loading */
	loading?: boolean;
	/** Empty state headline when no data points exist */
	emptyTitle?: React.ReactNode;
	/** Empty state supporting sentence */
	emptyDescription?: React.ReactNode;
	/** Unit suffix appended by default formatter (e.g. `'%'`, `' ms'`) */
	unit?: string;
	/** Custom value formatter for tooltips and donut readouts */
	formatValue?: (value: number, seriesId?: string) => string;
	/** Custom X-axis tick formatter */
	formatX?: (label: string | number, index: number) => string;
	/** Custom Y-axis tick formatter */
	formatY?: (value: number) => string;
	/** Accessible figure label */
	'aria-label'?: string;
}

const DEFAULT_PALETTE = ['var(--accent)', '#06b6d4', '#f97316', '#10b981', '#e879f9', '#3b82f6', '#facc15', '#fb7185'];

const VALID_VARIANTS: ReadonlySet<string> = new Set(['area', 'line', 'bar', 'sparkline', 'donut', 'pie']);
const VALID_CURVES: ReadonlySet<string> = new Set(['smooth', 'linear', 'step']);
const VALID_SHAPES: ReadonlySet<string> = new Set(['square', 'sharp', 'soft', 'rounded', 'deep', 'squircle', 'pill', 'bevel', 'chamfer']);
const VALID_ANIMATIONS: ReadonlySet<string> = new Set(['sweep', 'draw', 'morph', 'rise', 'none']);

const CHIP_SHAPES: Record<GraphShape, string> = {
	square: 'rounded-none',
	sharp: 'rounded-[0.0625rem]',
	soft: 'rounded-[0.25rem]',
	bevel: 'rounded-[0.375rem] [corner-shape:bevel]',
	chamfer: 'rounded-[0.375rem] [corner-shape:bevel]',
	rounded: 'rounded-lg',
	deep: 'rounded-[0.625rem]',
	squircle: 'rounded-[0.625rem] [corner-shape:squircle]',
	pill: 'rounded-full',
};

interface Point2D {
	x: number;
	y: number;
}

function buildLinePath(coords: Point2D[], curve: GraphCurve): string {
	if (coords.length === 0) return '';
	let d = `M ${coords[0]!.x.toFixed(2)} ${coords[0]!.y.toFixed(2)}`;
	if (coords.length === 1) return d;

	for (let i = 1; i < coords.length; i += 1) {
		const prev = coords[i - 1]!;
		const cur = coords[i]!;
		if (curve === 'linear') {
			d += ` L ${cur.x.toFixed(2)} ${cur.y.toFixed(2)}`;
		} else if (curve === 'step') {
			const midX = ((prev.x + cur.x) / 2).toFixed(2);
			d += ` L ${midX} ${prev.y.toFixed(2)} L ${midX} ${cur.y.toFixed(2)} L ${cur.x.toFixed(2)} ${cur.y.toFixed(2)}`;
		} else {
			const cx = ((prev.x + cur.x) / 2).toFixed(2);
			d += ` C ${cx} ${prev.y.toFixed(2)}, ${cx} ${cur.y.toFixed(2)}, ${cur.x.toFixed(2)} ${cur.y.toFixed(2)}`;
		}
	}
	return d;
}

function buildAreaPath(coords: Point2D[], baseCoords: Point2D[] | number, curve: GraphCurve): string {
	if (coords.length === 0) return '';
	const lineD = buildLinePath(coords, curve);
	if (typeof baseCoords === 'number') {
		const first = coords[0]!;
		const last = coords[coords.length - 1]!;
		return `${lineD} L ${last.x.toFixed(2)} ${baseCoords.toFixed(2)} L ${first.x.toFixed(2)} ${baseCoords.toFixed(2)} Z`;
	}
	const reversed = [...baseCoords].reverse();
	let backD = ` L ${reversed[0]!.x.toFixed(2)} ${reversed[0]!.y.toFixed(2)}`;
	for (let i = 1; i < reversed.length; i += 1) {
		const prev = reversed[i - 1]!;
		const cur = reversed[i]!;
		if (curve === 'linear') {
			backD += ` L ${cur.x.toFixed(2)} ${cur.y.toFixed(2)}`;
		} else if (curve === 'step') {
			const midX = ((prev.x + cur.x) / 2).toFixed(2);
			backD += ` L ${midX} ${prev.y.toFixed(2)} L ${midX} ${cur.y.toFixed(2)} L ${cur.x.toFixed(2)} ${cur.y.toFixed(2)}`;
		} else {
			const cx = ((prev.x + cur.x) / 2).toFixed(2);
			backD += ` C ${cx} ${prev.y.toFixed(2)}, ${cx} ${cur.y.toFixed(2)}, ${cur.x.toFixed(2)} ${cur.y.toFixed(2)}`;
		}
	}
	return `${lineD}${backD} Z`;
}

function sampleUniformCoords(coords: Point2D[], curve: GraphCurve, samples = 48): Point2D[] {
	if (coords.length === 0) return [];
	if (coords.length === 1) {
		return Array.from({ length: samples }, () => ({ x: coords[0]!.x, y: coords[0]!.y }));
	}
	const lastIdx = coords.length - 1;
	const out: Point2D[] = [];
	for (let k = 0; k < samples; k += 1) {
		const pos = (k / (samples - 1)) * lastIdx;
		const idx = Math.min(lastIdx - 1, Math.floor(pos));
		const u = pos - idx;
		const p0 = coords[idx]!;
		const p1 = coords[idx + 1]!;
		const x = p0.x + (p1.x - p0.x) * u;
		let y: number;
		if (curve === 'linear') {
			y = p0.y + (p1.y - p0.y) * u;
		} else if (curve === 'step') {
			y = u < 0.5 ? p0.y : p1.y;
		} else {
			// Exact match to horizontal-tangent cubic Bezier smooth curve
			const s = u * u * (3 - 2 * u);
			y = p0.y + (p1.y - p0.y) * s;
		}
		out.push({ x, y });
	}
	return out;
}

function buildPolylinePath(coords: Point2D[]): string {
	if (coords.length === 0) return '';
	let d = `M ${coords[0]!.x.toFixed(2)} ${coords[0]!.y.toFixed(2)}`;
	for (let i = 1; i < coords.length; i += 1) {
		d += ` L ${coords[i]!.x.toFixed(2)} ${coords[i]!.y.toFixed(2)}`;
	}
	return d;
}

function buildPolylineAreaPath(coords: Point2D[], baseCoords: Point2D[] | number): string {
	if (coords.length === 0) return '';
	const lineD = buildPolylinePath(coords);
	if (typeof baseCoords === 'number') {
		const first = coords[0]!;
		const last = coords[coords.length - 1]!;
		return `${lineD} L ${last.x.toFixed(2)} ${baseCoords.toFixed(2)} L ${first.x.toFixed(2)} ${baseCoords.toFixed(2)} Z`;
	}
	let backD = '';
	for (let i = baseCoords.length - 1; i >= 0; i -= 1) {
		backD += ` L ${baseCoords[i]!.x.toFixed(2)} ${baseCoords[i]!.y.toFixed(2)}`;
	}
	return `${lineD}${backD} Z`;
}

function compactNumber(val: number): string {
	const abs = Math.abs(val);
	if (abs >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
	if (abs >= 1_000) return `${(val / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
	return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): Point2D {
	const rad = (angleDeg * Math.PI) / 180;
	return {
		x: Number((cx + r * Math.cos(rad)).toFixed(2)),
		y: Number((cy + r * Math.sin(rad)).toFixed(2)),
	};
}

function buildRadialSlicePath(cx: number, cy: number, outerR: number, innerR: number, startDeg: number, endDeg: number): string {
	const p1 = polarToCartesian(cx, cy, outerR, startDeg);
	const p2 = polarToCartesian(cx, cy, outerR, endDeg);
	const largeArc = endDeg - startDeg > 180 ? 1 : 0;
	if (innerR <= 0) {
		return `M ${cx} ${cy} L ${p1.x} ${p1.y} A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y} Z`;
	}
	const p3 = polarToCartesian(cx, cy, innerR, endDeg);
	const p4 = polarToCartesian(cx, cy, innerR, startDeg);
	return `M ${p1.x} ${p1.y} A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x} ${p4.y} Z`;
}

function niceMax(rawMax: number): number {
	if (!Number.isFinite(rawMax) || rawMax <= 0) return 10;
	const mag = Math.pow(10, Math.floor(Math.log10(rawMax)));
	const norm = rawMax / mag;
	let nice = 10;
	if (norm <= 1) nice = 1;
	else if (norm <= 1.2) nice = 1.2;
	else if (norm <= 1.5) nice = 1.5;
	else if (norm <= 2) nice = 2;
	else if (norm <= 2.5) nice = 2.5;
	else if (norm <= 3) nice = 3;
	else if (norm <= 4) nice = 4;
	else if (norm <= 5) nice = 5;
	else if (norm <= 6) nice = 6;
	else if (norm <= 8) nice = 8;
	return nice * mag;
}

export function Graph({
	variant: explicitVariant = 'area',
	series: explicitSeries,
	values,
	valueLabel = 'Value',
	color,
	overlayValues,
	overlayLabel = 'Service',
	overlayColor = '#e879f9',
	labels,
	slices: explicitSlices,
	seamless,
	hoveredSlice,
	onSliceHover,
	onSliceClick,
	donutCenter,
	formatSliceHover,
	curve: explicitCurve = 'smooth',
	stacked = false,
	max: fixedMax,
	min: fixedMin = 0,
	gradient = false,
	height,
	showGrid,
	showAxes,
	showDots = false,
	interactive,
	animate = true,
	animation: explicitAnimation = 'sweep',
	showLegend,
	title,
	description,
	headerActions,
	framed = false,
	shape: explicitShape,
	loading = false,
	emptyTitle = 'No data yet',
	emptyDescription = 'Metrics will appear here once data points are recorded.',
	unit = '',
	formatValue,
	formatX,
	formatY,
	className = '',
	style,
	'aria-label': ariaLabel,
	...rest
}: GraphProps) {
	const uid = useId().replace(/:/g, '');
	const { shape: themeShape } = useSafeTheme();
	const prefersReducedMotion = useReducedMotion();
	const rawAnimation: GraphAnimation = explicitAnimation && VALID_ANIMATIONS.has(explicitAnimation) ? explicitAnimation : 'sweep';
	const activeAnimation: GraphAnimation = !animate || prefersReducedMotion ? 'none' : rawAnimation;
	const shouldAnimate = activeAnimation !== 'none';
	const wrapperRef = useRef<HTMLDivElement>(null);
	const [isInView, setIsInView] = useState(false);

	useEffect(() => {
		if (isInView) return;
		const el = wrapperRef.current;
		if (!el || typeof IntersectionObserver === 'undefined') {
			setIsInView(true);
			return;
		}
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					setIsInView(true);
					observer.disconnect();
				}
			},
			{ threshold: 0.1 }
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, [isInView]);

	const curveTransition = shouldAnimate ? { duration: 0.65, ease: [0.22, 1, 0.36, 1] as const } : { duration: 0 };
	const springTransition = shouldAnimate ? { type: 'spring' as const, stiffness: 280, damping: 26, mass: 0.85 } : { duration: 0 };
	const crosshairTransition = shouldAnimate ? { type: 'spring' as const, stiffness: 460, damping: 36 } : { duration: 0 };
	const containerRef = useRef<HTMLDivElement>(null);
	const [boxSize, setBoxSize] = useState({ width: 640, height: 240 });
	const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(() => new Set());
	const [hoverIndex, setHoverIndex] = useState<number | null>(null);
	const [hoverSlice, setHoverSlice] = useState<number | null>(null);

	const variant: GraphVariant = explicitVariant && VALID_VARIANTS.has(explicitVariant) ? explicitVariant : 'area';
	const curve: GraphCurve = explicitCurve && VALID_CURVES.has(explicitCurve) ? explicitCurve : 'smooth';
	const resolvedShapeInput = explicitShape ?? themeShape;
	const shape: GraphShape = resolvedShapeInput && VALID_SHAPES.has(resolvedShapeInput) ? resolvedShapeInput : 'squircle';
	const isSparkline = variant === 'sparkline';
	const isDonut = variant === 'donut';
	const isPie = variant === 'pie';
	const isRadial = isDonut || isPie;
	const isSeamlessRadial = seamless ?? isPie;
	const isSliceControlled = hoveredSlice !== undefined;

	const resolvedShowGrid = showGrid ?? !isSparkline;
	const resolvedShowAxes = showAxes ?? !isSparkline;
	const resolvedInteractive = interactive ?? !isSparkline;

	// Normalize series from either `series` prop or shorthand `values` + `overlayValues`
	const normalizedSeries = useMemo<GraphSeries[]>(() => {
		if (explicitSeries && explicitSeries.length > 0) {
			return explicitSeries.map((s, idx) => ({
				...s,
				color: s.color ?? DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length],
				gradient: s.gradient ?? (idx === 0 && gradient),
			}));
		}
		const list: GraphSeries[] = [];
		if (values && values.length > 0) {
			list.push({
				id: 'primary',
				label: valueLabel,
				values,
				color: color ?? 'var(--accent)',
				gradient,
			});
		}
		if (overlayValues && overlayValues.length > 0) {
			list.push({
				id: 'overlay',
				label: overlayLabel,
				values: overlayValues,
				color: overlayColor,
				align: 'end',
				fillOpacity: 0.3,
			});
		}
		return list;
	}, [explicitSeries, values, valueLabel, color, gradient, overlayValues, overlayLabel, overlayColor]);

	// Xernerx Studios stats-page signature draw: smoothly undraws old dataset (350ms) before drawing in the new dataset left-to-right
	const incomingSig = useMemo(() => {
		const lblSig = (labels ?? []).join('|');
		const serSig = normalizedSeries.map((s) => `${s.id}:${s.values.join(',')}`).join(';');
		return `${lblSig}::${serSig}`;
	}, [labels, normalizedSeries]);

	const [displayedSnapshot, setDisplayedSnapshot] = useState(() => ({
		sig: incomingSig,
		labels,
		series: normalizedSeries,
	}));
	const [isUndrawing, setIsUndrawing] = useState(false);

	useEffect(() => {
		if (incomingSig === displayedSnapshot.sig) {
			setDisplayedSnapshot({ sig: incomingSig, labels, series: normalizedSeries });
			return;
		}
		if (activeAnimation !== 'sweep' || isSparkline || isRadial) {
			setIsUndrawing(false);
			setDisplayedSnapshot({ sig: incomingSig, labels, series: normalizedSeries });
			return;
		}
		setIsUndrawing(true);
		const timer = window.setTimeout(() => {
			setDisplayedSnapshot({ sig: incomingSig, labels, series: normalizedSeries });
			setIsUndrawing(false);
		}, 350);
		return () => window.clearTimeout(timer);
	}, [incomingSig, labels, normalizedSeries, activeAnimation, isSparkline, isRadial, displayedSnapshot.sig]);

	const activeSeriesList = activeAnimation === 'sweep' && !isSparkline && !isRadial ? displayedSnapshot.series : normalizedSeries;
	const activeLabelsList = activeAnimation === 'sweep' && !isSparkline && !isRadial ? displayedSnapshot.labels : labels;
	const activeDataSig = activeAnimation === 'sweep' && !isSparkline && !isRadial ? displayedSnapshot.sig : incomingSig;
	const visibleSeries = useMemo(() => activeSeriesList.filter((s) => !hiddenIds.has(s.id)), [activeSeriesList, hiddenIds]);

	const normalizedSlices = useMemo<GraphNormalizedSlice[]>(() => {
		if (explicitSlices && explicitSlices.length > 0) {
			return explicitSlices.map((s, idx) => ({
				id: s.id ?? `slice-${idx}`,
				label: s.label,
				value: Math.max(0, Number(s.value) || 0),
				color: s.color ?? DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]!,
				detail: s.detail,
				ariaLabel: s.ariaLabel,
			}));
		}
		return normalizedSeries.map((s, idx) => ({
			id: s.id,
			label: s.label,
			value: Math.max(
				0,
				s.values.reduce((acc, n) => acc + (Number(n) || 0), 0)
			),
			color: s.color ?? DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]!,
		}));
	}, [explicitSlices, normalizedSeries]);

	const visibleSlices = useMemo(() => normalizedSlices.filter((s) => !hiddenIds.has(s.id)), [normalizedSlices, hiddenIds]);

	const activeHoverSliceIdx = useMemo<number | null>(() => {
		const source = isSliceControlled ? hoveredSlice : hoverSlice;
		if (source === null || source === undefined) return null;
		if (typeof source === 'number') {
			return source >= 0 && source < visibleSlices.length ? source : null;
		}
		const idx = visibleSlices.findIndex((s) => s.id === source);
		return idx >= 0 ? idx : null;
	}, [isSliceControlled, hoveredSlice, hoverSlice, visibleSlices]);

	const handleSliceEnter = useCallback(
		(slice: GraphNormalizedSlice, idx: number) => {
			if (!resolvedInteractive && !onSliceHover) return;
			if (!isSliceControlled) setHoverSlice(idx);
			onSliceHover?.(slice, idx);
		},
		[resolvedInteractive, onSliceHover, isSliceControlled]
	);

	const handleSliceLeave = useCallback(() => {
		if (!isSliceControlled) setHoverSlice(null);
		onSliceHover?.(null, null);
	}, [isSliceControlled, onSliceHover]);

	const resolvedShowLegend = showLegend ?? (isRadial ? normalizedSlices.length > 0 : !isSparkline && normalizedSeries.length > 1);

	useEffect(() => {
		if (isSparkline || isRadial) return;
		const el = containerRef.current;
		if (!el || typeof ResizeObserver === 'undefined') return;
		const update = () => {
			const rect = el.getBoundingClientRect();
			if (rect.width > 0 && rect.height > 0) {
				setBoxSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
			}
		};
		update();
		const observer = new ResizeObserver(update);
		observer.observe(el);
		return () => observer.disconnect();
	}, [isSparkline, isRadial]);

	const fmtVal = useCallback(
		(v: number, seriesId?: string) => {
			if (formatValue) return formatValue(v, seriesId);
			const formatted = Number.isInteger(v) ? v.toLocaleString() : Number(v.toFixed(1)).toLocaleString();
			return `${formatted}${unit}`;
		},
		[formatValue, unit]
	);

	const fmtY = useCallback(
		(v: number) => {
			if (formatY) return formatY(v);
			return `${compactNumber(v)}${unit}`;
		},
		[formatY, unit]
	);

	const fmtX = useCallback(
		(label: string | number, idx: number) => {
			if (formatX) return formatX(label, idx);
			return String(label);
		},
		[formatX]
	);

	const toggleLegendId = (id: string) => {
		setHiddenIds((prev) => {
			const next = new Set(prev);
			if (next.has(id)) {
				next.delete(id);
			} else {
				const total = isRadial ? normalizedSlices.length : normalizedSeries.length;
				if (total - next.size > 1) next.add(id);
			}
			return next;
		});
	};

	const resolvedHeight =
		height !== undefined
			? typeof height === 'number'
				? `${height}rem`
				: height
			: isSparkline
				? '2.5rem'
				: isRadial
					? '10.5rem'
					: '15rem';

	const hasHeader = Boolean(title || description || headerActions);

	const headerNode = hasHeader ? (
		<div className="mb-3 flex flex-wrap items-start justify-between gap-3">
			<div className="min-w-0">
				{title && <div className="text-sm font-bold text-(--text)">{title}</div>}
				{description && <p className="mt-0.5 text-xs text-(--text-muted)">{description}</p>}
			</div>
			{headerActions && <div className="flex shrink-0 items-center gap-2">{headerActions}</div>}
		</div>
	) : null;

	const legendItems = isRadial
		? normalizedSlices.map((s) => ({ id: s.id, label: s.label, color: s.color, valueText: fmtVal(s.value, s.id) }))
		: normalizedSeries.map((s) => ({
				id: s.id,
				label: s.label,
				color: s.color ?? 'var(--accent)',
				valueText: s.values.length > 0 ? fmtVal(s.values[s.values.length - 1]!, s.id) : undefined,
			}));

	const legendNode =
		resolvedShowLegend && legendItems.length > 0 ? (
			<div className="mt-4 flex flex-wrap items-center gap-2">
				{legendItems.map((item) => {
					const isHidden = hiddenIds.has(item.id);
					return (
						<Button
							key={item.id}
							variant="unstyled"
							focusRing="inset"
							type="button"
							aria-pressed={!isHidden}
							onClick={() => toggleLegendId(item.id)}
							className={`inline-flex items-center gap-2 border px-2.5 py-1 text-xs font-semibold transition-all ${CHIP_SHAPES[shape]} ${
								isHidden
									? 'border-(--border)/10 bg-(--background)/30 text-(--text-muted) opacity-50 line-through'
									: 'border-(--border)/15 bg-(--background)/55 text-(--text) hover:border-(--accent)/40'
							}`}>
							<span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} aria-hidden="true" />
							<span>{item.label}</span>
							{isRadial && item.valueText && <span className="font-mono text-[0.6875rem] tabular-nums text-(--text-muted)">{item.valueText}</span>}
						</Button>
					);
				})}
			</div>
		) : null;

	// ── Sparkline Variant (Xernerx Panel & Pulse Telemetry Strip) ──────────
	if (isSparkline) {
		const totalSlots = Math.max(2, ...normalizedSeries.map((s) => s.values.length));
		const allNums = visibleSeries.flatMap((s) => s.values);
		const isEmpty = !loading && allNums.length === 0;
		const sparkWidth = 220;
		const sparkHeight = 44;
		const padY = 4;

		const yMin = fixedMin;
		const yMax = fixedMax ?? Math.max(yMin + 10, ...allNums) * 1.15;
		const ySpan = Math.max(0.0001, yMax - yMin);

		const toY = (v: number) => {
			const clamped = Math.max(yMin, Math.min(yMax, v));
			return sparkHeight - padY - ((clamped - yMin) / ySpan) * (sparkHeight - padY * 2);
		};

		const sparkContent = (
			<>
				{headerNode}
				<LoadingState loading={loading}>
					{isEmpty ? (
						<div className="flex items-center justify-center text-xs text-(--text-muted)" style={{ height: resolvedHeight }}>
							—
						</div>
					) : (
						<motion.div
							initial={shouldAnimate && activeAnimation === 'sweep' ? { clipPath: 'inset(0 100% 0 0)' } : false}
							animate={activeAnimation === 'sweep' ? { clipPath: isInView ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)' } : undefined}
							transition={{ duration: shouldAnimate ? 0.95 : 0, ease: [0.22, 1, 0.36, 1] }}
							className="w-full">
							<svg
								role="img"
								aria-label={ariaLabel ?? (typeof title === 'string' ? title : 'Sparkline graph')}
								viewBox={`0 0 ${sparkWidth} ${sparkHeight}`}
								preserveAspectRatio="none"
								data-graph-variant="sparkline"
								className="block w-full overflow-visible"
								style={{ height: resolvedHeight }}>
								<defs>
									<linearGradient id={`xrx-spark-accent-${uid}`} x1="0" y1="0" x2="1" y2="0">
										<stop offset="0%" stopColor="var(--accent)" />
										<stop offset="100%" stopColor="var(--accent-secondary)" />
									</linearGradient>
									{visibleSeries.map((s) => (
										<linearGradient key={s.id} id={`xrx-spark-${uid}-${s.id}`} x1="0" y1="0" x2="0" y2="1">
											<stop offset="0%" stopColor={s.gradient ? 'var(--accent)' : s.color} stopOpacity={s.fillOpacity ?? 0.22} />
											<stop offset="100%" stopColor={s.gradient ? 'var(--accent-secondary)' : s.color} stopOpacity="0.0" />
										</linearGradient>
									))}
								</defs>
								<AnimatePresence>
									{visibleSeries.map((s, sIdx) => {
										const raw = s.values.length === 1 ? [s.values[0]!, s.values[0]!] : s.values.slice(-totalSlots);
										const startSlot = s.align === 'end' ? Math.max(0, totalSlots - raw.length) : 0;
										const coords = raw.map((v, i) => ({
											x: ((startSlot + i) / Math.max(1, totalSlots - 1)) * sparkWidth,
											y: toY(v),
										}));
										const lineD = buildLinePath(coords, curve);
										const areaD = buildAreaPath(coords, sparkHeight, curve);
										const strokePaint = s.gradient ? `url(#xrx-spark-accent-${uid})` : s.color;
										const sparkTopoKey = `${s.id}-${curve}-${raw.length}`;

										return (
											<motion.g
												key={sparkTopoKey}
												data-graph-series={s.id}
												initial={shouldAnimate ? { opacity: 0 } : false}
												animate={{ opacity: isInView ? 1 : 0 }}
												exit={shouldAnimate ? { opacity: 0 } : undefined}
												transition={{ duration: shouldAnimate ? 0.3 : 0, delay: shouldAnimate ? sIdx * 0.08 : 0 }}>
												<motion.path
													d={areaD}
													animate={{ d: areaD }}
													transition={curveTransition}
													fill={`url(#xrx-spark-${uid}-${s.id})`}
												/>
												<motion.path
													d={lineD}
													initial={shouldAnimate && activeAnimation === 'draw' ? { pathLength: 0 } : false}
													animate={{ d: lineD, pathLength: isInView ? 1 : 0 }}
													transition={{ ...curveTransition, delay: shouldAnimate ? sIdx * 0.08 : 0 }}
													fill="none"
													stroke={strokePaint}
													strokeWidth="1.75"
													strokeLinecap="round"
													strokeLinejoin="round"
													strokeDasharray={s.dashed ? '4 4' : undefined}
													vectorEffect="non-scaling-stroke"
												/>
											</motion.g>
										);
									})}
								</AnimatePresence>
							</svg>
						</motion.div>
					)}
				</LoadingState>
				{legendNode}
			</>
		);

		return framed ? (
			<Card ref={wrapperRef} shape={shape} className={`w-full ${className}`.trim()} style={style} {...rest}>
				{sparkContent}
			</Card>
		) : (
			<div ref={wrapperRef} className={`w-full ${className}`.trim()} style={style} {...rest}>
				{sparkContent}
			</div>
		);
	}

	// ── Donut & Pie Radial Variants ─────────────────────────────────────────
	if (isRadial) {
		const total = visibleSlices.reduce((acc, s) => acc + s.value, 0);
		const isEmpty = !loading && (normalizedSlices.length === 0 || total <= 0);
		const useWedgePaths = isPie || isSeamlessRadial;
		const radius = 38;
		const circumference = 2 * Math.PI * radius;
		const strokeW = 14;
		const cx = 50;
		const cy = 50;
		const outerR = 46;
		const innerR = isPie ? 0 : 25.8;
		let runningPct = 0;
		let wedgeCursor = -90;

		const activeSliceData = activeHoverSliceIdx !== null ? (visibleSlices[activeHoverSliceIdx] ?? null) : null;
		const activeSlicePct = activeSliceData && total > 0 ? Math.round((activeSliceData.value / total) * 100) : null;

		const radialSvg = useWedgePaths ? (
			<svg
				role={onSliceClick || resolvedInteractive ? 'group' : 'img'}
				aria-label={ariaLabel ?? (typeof title === 'string' ? title : isPie ? 'Pie chart' : 'Donut chart')}
				viewBox="0 0 100 100"
				className="h-full w-full overflow-visible">
				{visibleSlices.map((slice, idx) => {
					const frac = total > 0 ? slice.value / total : 0;
					const sweep = frac * 360;
					const startDeg = wedgeCursor;
					const endDeg = startDeg + sweep;
					wedgeCursor = endDeg;
					const isFull = sweep >= 359.99;
					const isHovered = activeHoverSliceIdx === idx;
					const isDimmed = activeHoverSliceIdx !== null && !isHovered;
					const slicePct = Math.round(frac * 100);
					const sliceInteractive = Boolean(resolvedInteractive || onSliceClick);
					const sliceLabel =
						slice.ariaLabel ?? `${slice.label}: ${fmtVal(slice.value, slice.id)}${slice.detail ? ` (${slice.detail})` : ` (${slicePct}%)`}`;

					return (
						<g
							key={slice.id}
							data-graph-slice={slice.id}
							role={sliceInteractive ? 'button' : undefined}
							tabIndex={sliceInteractive ? 0 : undefined}
							aria-label={sliceInteractive ? sliceLabel : undefined}
							className={`${sliceInteractive ? 'cursor-pointer' : ''} outline-none focus-visible:opacity-100 motion-safe:transition-[transform,opacity] motion-safe:duration-150 motion-safe:ease-out`}
							style={{
								transform: isHovered ? 'scale(1.045)' : 'scale(1)',
								transformOrigin: `${cx}px ${cy}px`,
								opacity: isDimmed ? 0.76 : 1,
							}}
							onMouseEnter={() => handleSliceEnter(slice, idx)}
							onFocus={() => handleSliceEnter(slice, idx)}
							onBlur={handleSliceLeave}
							onClick={onSliceClick ? () => onSliceClick(slice, idx) : undefined}
							onKeyDown={
								onSliceClick
									? (e) => {
											if (e.key === 'Enter' || e.key === ' ') {
												e.preventDefault();
												onSliceClick(slice, idx);
											}
										}
									: undefined
							}>
							{isFull ? (
								innerR > 0 ? (
									<path
										d={`M ${cx} ${cy - outerR} A ${outerR} ${outerR} 0 1 0 ${cx} ${cy + outerR} A ${outerR} ${outerR} 0 1 0 ${cx} ${cy - outerR} Z M ${cx} ${cy - innerR} A ${innerR} ${innerR} 0 1 1 ${cx} ${cy + innerR} A ${innerR} ${innerR} 0 1 1 ${cx} ${cy - innerR} Z`}
										fill={slice.color}
										fillRule="evenodd"
									/>
								) : (
									<circle cx={cx} cy={cy} r={outerR} fill={slice.color} />
								)
							) : (
								<path
									d={buildRadialSlicePath(cx, cy, outerR, innerR, startDeg, endDeg)}
									fill={slice.color}
									stroke={isSeamlessRadial ? (visibleSlices.length > 1 ? slice.color : 'none') : 'var(--background)'}
									strokeWidth={isSeamlessRadial ? (visibleSlices.length > 1 ? 0.35 : 0) : 1.1}
								/>
							)}
						</g>
					);
				})}
				{/* Subtle perimeter hairlines only when seamless — zero visible borders between touching wedges */}
				<circle cx={cx} cy={cy} r={outerR} fill="none" stroke="var(--border)" strokeOpacity={0.22} strokeWidth={0.55} className="pointer-events-none" />
				{!isPie && <circle cx={cx} cy={cy} r={innerR} fill="none" stroke="var(--border)" strokeOpacity={0.18} strokeWidth={0.55} className="pointer-events-none" />}
			</svg>
		) : (
			<motion.svg
				role="img"
				aria-label={ariaLabel ?? (typeof title === 'string' ? title : 'Donut chart')}
				viewBox="0 0 100 100"
				initial={shouldAnimate && activeAnimation === 'rise' ? { scale: 0.85, rotate: -135, opacity: 0 } : false}
				animate={
					activeAnimation === 'rise'
						? { scale: isInView ? 1 : 0.85, rotate: isInView ? -90 : -135, opacity: isInView ? 1 : 0 }
						: { rotate: -90 }
				}
				transition={springTransition}
				className="h-full w-full overflow-visible">
				<circle cx="50" cy="50" r={radius} fill="none" stroke="color-mix(in srgb, var(--border) 14%, transparent)" strokeWidth={strokeW} />
				<AnimatePresence>
					{visibleSlices.map((slice, idx) => {
						const frac = total > 0 ? slice.value / total : 0;
						const segLen = Math.max(0, frac * circumference - (visibleSlices.length > 1 ? 1.2 : 0));
						const offset = -runningPct * circumference;
						runningPct += frac;
						const isHovered = activeHoverSliceIdx === idx;
						const slicePct = Math.round(frac * 100);
						const sliceInteractive = Boolean(resolvedInteractive || onSliceClick);
						const sliceLabel =
							slice.ariaLabel ?? `${slice.label}: ${fmtVal(slice.value, slice.id)}${slice.detail ? ` (${slice.detail})` : ` (${slicePct}%)`}`;

						return (
							<motion.circle
								key={slice.id}
								cx="50"
								cy="50"
								r={radius}
								fill="none"
								stroke={slice.color}
								strokeLinecap={shape === 'square' ? 'butt' : 'round'}
								data-graph-slice={slice.id}
								role={sliceInteractive ? 'button' : undefined}
								tabIndex={sliceInteractive ? 0 : undefined}
								aria-label={sliceInteractive ? sliceLabel : undefined}
								className="cursor-pointer outline-none"
								initial={shouldAnimate ? { strokeDasharray: `0 ${circumference}`, strokeDashoffset: offset, opacity: 0 } : false}
								animate={{
									strokeDasharray: isInView ? `${segLen} ${circumference}` : `0 ${circumference}`,
									strokeDashoffset: offset,
									strokeWidth: isHovered ? strokeW + 2.5 : strokeW,
									opacity: isInView ? (activeHoverSliceIdx !== null && !isHovered ? 0.42 : 1) : 0,
								}}
								exit={shouldAnimate ? { strokeDasharray: `0 ${circumference}`, opacity: 0 } : undefined}
								transition={{ ...springTransition, delay: shouldAnimate && activeHoverSliceIdx === null ? idx * 0.06 : 0 }}
								onMouseEnter={() => handleSliceEnter(slice, idx)}
								onMouseLeave={handleSliceLeave}
								onFocus={() => handleSliceEnter(slice, idx)}
								onBlur={handleSliceLeave}
								onClick={onSliceClick ? () => onSliceClick(slice, idx) : undefined}
								onKeyDown={
									onSliceClick
										? (e) => {
												if (e.key === 'Enter' || e.key === ' ') {
													e.preventDefault();
													onSliceClick(slice, idx);
												}
											}
										: undefined
								}
							/>
						);
					})}
				</AnimatePresence>
			</motion.svg>
		);

		const radialContent = (
			<>
				{headerNode}
				<LoadingState loading={loading}>
					{isEmpty ? (
						<EmptyState size="sm" shape={shape} title={emptyTitle} description={emptyDescription} />
					) : (
						<div className={resolvedShowLegend ? '@container w-full' : 'flex shrink-0'}>
							<div className={resolvedShowLegend ? 'flex flex-col items-center gap-5 @lg:flex-row @lg:items-center @lg:justify-center @lg:gap-6' : 'flex items-center justify-center'}>
							<div
								data-graph-variant={variant}
								data-graph-seamless={isSeamlessRadial ? 'true' : undefined}
								className="relative flex shrink-0 select-none items-center justify-center"
								style={{ width: resolvedHeight, height: resolvedHeight }}
								onMouseLeave={handleSliceLeave}>
								{radialSvg}

								{isPie ? (
									<div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
										<span
											data-graph-tooltip={activeSliceData ? 'true' : undefined}
											className={`inline-flex items-center gap-1.5 border border-(--border)/20 bg-(--background)/92 px-2 py-0.5 font-mono text-[0.625rem] font-semibold tabular-nums text-(--text) shadow-sm backdrop-blur-sm motion-safe:transition-opacity motion-safe:duration-150 ${CHIP_SHAPES[shape]} ${
												activeSliceData ? 'opacity-100' : 'opacity-0'
											}`}>
											{activeSliceData &&
												(formatSliceHover ? (
													formatSliceHover(activeSliceData, activeSlicePct ?? 0)
												) : (
													<>
														<span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full border border-(--border)/30" style={{ backgroundColor: activeSliceData.color }} />
														<span className="truncate">{activeSliceData.label}</span>
														<span className="text-(--text-muted)">{activeSliceData.detail ?? `${activeSlicePct ?? 0}%`}</span>
													</>
												))}
										</span>
									</div>
								) : (
									<div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
										<AnimatePresence mode="wait" initial={false}>
											{activeSliceData ? (
												<motion.div
													key={activeSliceData.id}
													initial={shouldAnimate ? { opacity: 0, scale: 0.92 } : false}
													animate={{ opacity: 1, scale: 1 }}
													exit={shouldAnimate ? { opacity: 0, scale: 0.92 } : undefined}
													transition={{ duration: shouldAnimate ? 0.16 : 0 }}
													className="flex flex-col items-center">
													{activeSliceData.detail ? (
														<>
															<span className="flex items-center gap-1 font-mono text-[0.625rem] font-bold uppercase tracking-wider text-(--text-muted)">
																<span aria-hidden="true" className="h-2 w-2 rounded-full border border-(--border)/30" style={{ backgroundColor: activeSliceData.color }} />
																{activeSliceData.detail}
															</span>
															<span className="font-mono text-xs font-bold uppercase leading-tight tabular-nums text-(--text)">{fmtVal(activeSliceData.value, activeSliceData.id)}</span>
															<span className="max-w-full truncate text-[0.625rem] font-medium leading-tight text-(--text-muted)">{activeSliceData.label}</span>
														</>
													) : (
														<>
															<span className="max-w-full truncate text-[0.6875rem] font-semibold text-(--text-muted)">{activeSliceData.label}</span>
															<span className="font-mono text-base font-bold tabular-nums text-(--text)">{fmtVal(activeSliceData.value, activeSliceData.id)}</span>
															<span className="font-mono text-[0.6875rem] font-semibold tabular-nums" style={{ color: activeSliceData.color }}>
																{activeSlicePct}%
															</span>
														</>
													)}
												</motion.div>
											) : (
												<motion.div
													key="donut-total"
													initial={shouldAnimate ? { opacity: 0, scale: 0.92 } : false}
													animate={{ opacity: 1, scale: 1 }}
													exit={shouldAnimate ? { opacity: 0, scale: 0.92 } : undefined}
													transition={{ duration: shouldAnimate ? 0.16 : 0 }}
													className="flex flex-col items-center">
													{donutCenter !== undefined ? (
														donutCenter
													) : (
														<>
															<span className="text-[0.6875rem] font-semibold text-(--text-muted)">Total</span>
															<span className="font-mono text-base font-bold tabular-nums text-(--text)">{fmtVal(total)}</span>
														</>
													)}
												</motion.div>
											)}
										</AnimatePresence>
									</div>
								)}
							</div>

							{resolvedShowLegend && (
								<div className="flex w-full min-w-0 flex-1 flex-col gap-2">
									{normalizedSlices.map((slice) => {
										const isHidden = hiddenIds.has(slice.id);
										const pct = !isHidden && total > 0 ? Math.round((slice.value / total) * 100) : 0;
										return (
											<Button
												key={slice.id}
												variant="unstyled"
												focusRing="inset"
												type="button"
												aria-pressed={!isHidden}
												onClick={() => toggleLegendId(slice.id)}
												onMouseEnter={() => {
													const visIdx = visibleSlices.findIndex((v) => v.id === slice.id);
													if (visIdx >= 0) handleSliceEnter(visibleSlices[visIdx]!, visIdx);
												}}
												onMouseLeave={handleSliceLeave}
												className={`flex items-center justify-between gap-3 border px-3 py-1.5 text-xs transition-all ${CHIP_SHAPES[shape]} ${
													isHidden
														? 'border-(--border)/10 bg-(--background)/30 text-(--text-muted) opacity-50 line-through'
														: 'border-(--border)/12 bg-(--background)/50 text-(--text) hover:border-(--accent)/40'
												}`}>
												<span className="flex min-w-0 items-center gap-2 font-semibold">
													<span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} aria-hidden="true" />
													<span className="truncate">{slice.label}</span>
												</span>
												<span className="shrink-0 whitespace-nowrap font-mono text-[0.6875rem] tabular-nums text-(--text-muted)">
													{fmtVal(slice.value, slice.id)} {!isHidden && <span className="ml-1 font-bold text-(--text)">({pct}%)</span>}
												</span>
											</Button>
										);
									})}
								</div>
							)}
							</div>
						</div>
					)}
				</LoadingState>
			</>
		);

		return framed ? (
			<Card ref={wrapperRef} shape={shape} className={`flex flex-col ${className}`.trim()} style={style} {...rest}>
				{radialContent}
			</Card>
		) : (
			<div ref={wrapperRef} className={`flex flex-col ${className}`.trim()} style={style} {...rest}>
				{radialContent}
			</div>
		);
	}

	// ── Full Cartesian Variants ('area' | 'line' | 'bar') ──────────────────
	const slotCount = Math.max(activeLabelsList?.length ?? 0, ...activeSeriesList.map((s) => s.values.length));
	const isEmpty = !loading && (slotCount === 0 || activeSeriesList.length === 0);

	// Align every visible series to slot indices [0..slotCount-1]
	const alignedSeries = visibleSeries.map((s) => {
		const offset = s.align === 'end' ? Math.max(0, slotCount - s.values.length) : 0;
		const padded: Array<number | null> = Array.from({ length: slotCount }, (_, i) => {
			const srcIdx = i - offset;
			return srcIdx >= 0 && srcIdx < s.values.length ? s.values[srcIdx]! : null;
		});
		return { series: s, padded };
	});

	// Compute Y scale (supporting stacked sums)
	const yMin = fixedMin;
	let computedMax = fixedMax ?? 0;
	if (fixedMax === undefined) {
		if (stacked && (variant === 'bar' || variant === 'area')) {
			for (let i = 0; i < slotCount; i += 1) {
				let sum = 0;
				for (const item of alignedSeries) sum += Math.max(0, item.padded[i] ?? 0);
				if (sum > computedMax) computedMax = sum;
			}
		} else {
			for (const item of alignedSeries) {
				for (const val of item.padded) {
					if (val !== null && val > computedMax) computedMax = val;
				}
			}
		}
		computedMax = niceMax(Math.max(yMin + 1, computedMax * 1.08));
	}
	const yMax = Math.max(yMin + 0.0001, computedMax);
	const ySpan = yMax - yMin;

	const tickCount = 4;
	const yTicks = Array.from({ length: tickCount + 1 }, (_, i) => yMin + (i / tickCount) * ySpan);
	const maxYTickChars = yTicks.reduce((maxLen, t) => Math.max(maxLen, fmtY(t).length), 2);

	const padLeft = resolvedShowAxes ? Math.max(36, Math.ceil(maxYTickChars * 6.6) + 10) : 6;
	const padRight = 8;
	const padTop = 10;
	const padBottom = resolvedShowAxes ? 24 : 6;
	const plotW = Math.max(40, boxSize.width - padLeft - padRight);
	const plotH = Math.max(40, boxSize.height - padTop - padBottom);

	const xForSlot = (idx: number) => {
		if (variant === 'bar') {
			return padLeft + ((idx + 0.5) / Math.max(1, slotCount)) * plotW;
		}
		if (slotCount <= 1) return padLeft + plotW / 2;
		return padLeft + (idx / (slotCount - 1)) * plotW;
	};

	const yForVal = (v: number) => {
		const clamped = Math.max(yMin, Math.min(yMax, v));
		return padTop + plotH - ((clamped - yMin) / ySpan) * plotH;
	};

	const xTickStep = Math.max(1, Math.ceil(slotCount / Math.max(2, Math.floor(plotW / 76))));
	const resolvedLabels = Array.from({ length: slotCount }, (_, i) => (activeLabelsList && activeLabelsList[i] !== undefined ? activeLabelsList[i]! : i + 1));

	const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
		if (!resolvedInteractive || slotCount === 0) return;
		const rect = e.currentTarget.getBoundingClientRect();
		const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * boxSize.width - padLeft;
		const ratio = Math.max(0, Math.min(1, relX / Math.max(1, plotW)));
		const idx = variant === 'bar' ? Math.min(slotCount - 1, Math.floor(ratio * slotCount)) : Math.round(ratio * (slotCount - 1));
		setHoverIndex(idx);
	};

	const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
		if (!resolvedInteractive || slotCount === 0) return;
		if (e.key === 'ArrowRight') {
			e.preventDefault();
			setHoverIndex((prev) => (prev === null ? 0 : Math.min(slotCount - 1, prev + 1)));
		} else if (e.key === 'ArrowLeft') {
			e.preventDefault();
			setHoverIndex((prev) => (prev === null ? slotCount - 1 : Math.max(0, prev - 1)));
		} else if (e.key === 'Escape') {
			setHoverIndex(null);
		}
	};

	const barRadius = shape === 'square' ? 0 : shape === 'pill' ? 99 : 6;
	const slotWidth = plotW / Math.max(1, slotCount);
	const groupWidth = Math.min(slotWidth * 0.72, 64);

	// Pre-calculate stacked cumulative baselines when stacked=true
	const stackedCumulatives: number[][] = [];
	if (stacked && (variant === 'area' || variant === 'bar')) {
		const running = Array.from({ length: slotCount }, () => yMin);
		for (const item of alignedSeries) {
			const nextLayer = running.map((base, i) => base + Math.max(0, item.padded[i] ?? 0));
			stackedCumulatives.push(nextLayer);
			for (let i = 0; i < slotCount; i += 1) running[i] = nextLayer[i]!;
		}
	}

	const tooltipPctX = hoverIndex !== null ? ((xForSlot(hoverIndex) / Math.max(1, boxSize.width)) * 100) : 0;
	const flipTooltipLeft = tooltipPctX > 65;

	const cartesianContent = (
		<>
			{headerNode}
			<LoadingState loading={loading}>
				{isEmpty ? (
					<EmptyState size="sm" shape={shape} title={emptyTitle} description={emptyDescription} />
				) : (
					<div ref={containerRef} data-graph-variant={variant} className="relative w-full select-none" style={{ height: resolvedHeight }}>
						<svg
							role="img"
							tabIndex={resolvedInteractive ? 0 : undefined}
							aria-label={ariaLabel ?? (typeof title === 'string' ? title : `${variant} graph`)}
							viewBox={`0 0 ${boxSize.width} ${boxSize.height}`}
							onPointerMove={handlePointerMove}
							onPointerLeave={() => setHoverIndex(null)}
							onKeyDown={handleKeyDown}
							className="block h-full w-full overflow-visible outline-none focus-visible:ring-2 focus-visible:ring-(--accent) rounded-xl">
							<defs>
								<clipPath id={`xrx-graph-plot-${uid}`}>
									<rect x={padLeft} y={padTop} width={plotW} height={plotH} />
								</clipPath>
								<clipPath id={`xrx-graph-sweep-${uid}`}>
									<motion.rect
										x={padLeft - 4}
										y={variant === 'bar' ? padTop : 0}
										height={variant === 'bar' ? plotH : boxSize.height}
										initial={shouldAnimate && activeAnimation === 'sweep' ? { width: 0 } : false}
										animate={{
											width: activeAnimation !== 'sweep' || (isInView && !isUndrawing) ? plotW + padRight + 8 : 0,
										}}
										transition={{
											duration: shouldAnimate ? (isUndrawing ? 0.35 : 1.05) : 0,
											ease: isUndrawing ? 'easeInOut' : [0.22, 1, 0.36, 1],
										}}
									/>
								</clipPath>
								<linearGradient id={`xrx-graph-accent-${uid}`} x1="0" y1="0" x2="1" y2="0">
									<stop offset="0%" stopColor="var(--accent)" />
									<stop offset="100%" stopColor="var(--accent-secondary)" />
								</linearGradient>
								{alignedSeries.map(({ series: s }) => (
									<linearGradient key={s.id} id={`xrx-graph-area-${uid}-${s.id}`} x1="0" y1="0" x2="0" y2="1">
										<stop offset="0%" stopColor={s.gradient ? 'var(--accent)' : s.color} stopOpacity={s.fillOpacity ?? (stacked ? 0.42 : 0.24)} />
										<stop offset="100%" stopColor={s.gradient ? 'var(--accent-secondary)' : s.color} stopOpacity="0.02" />
									</linearGradient>
								))}
							</defs>

							{/* Gridlines & Y-Axis Ticks */}
							{yTicks.map((tick, idx) => {
								const y = yForVal(tick);
								return (
									<g key={idx}>
										{resolvedShowGrid && (
											<line
												x1={padLeft}
												x2={padLeft + plotW}
												y1={y}
												y2={y}
												stroke="var(--border)"
												strokeOpacity="0.12"
												strokeDasharray={idx === 0 ? undefined : '4 4'}
											/>
										)}
										{resolvedShowAxes && (
											<text
												x={padLeft - 8}
												y={y + 3.5}
												textAnchor="end"
												fill="var(--text-muted)"
												style={{ fontSize: '0.6875rem', fontFamily: 'var(--font-mono)' }}>
												{fmtY(tick)}
											</text>
										)}
									</g>
								);
							})}

							{/* X-Axis Labels */}
							{resolvedShowAxes &&
								resolvedLabels.map((lbl, idx) => {
									const isFirst = idx === 0;
									const isLast = idx === slotCount - 1;
									if (idx % xTickStep !== 0 && !isFirst && !isLast) return null;
									const anchor = variant === 'bar' ? 'middle' : isFirst ? 'start' : isLast ? 'end' : 'middle';
									return (
										<text
											key={idx}
											x={xForSlot(idx)}
											y={padTop + plotH + 18}
											textAnchor={anchor}
											fill={hoverIndex === idx ? 'var(--text)' : 'var(--text-muted)'}
											style={{ fontSize: '0.6875rem', fontFamily: 'var(--font-mono)', fontWeight: hoverIndex === idx ? 700 : 500 }}>
											{fmtX(lbl, idx)}
										</text>
									);
								})}

							{/* Hover Crosshair / Highlight Band */}
							<AnimatePresence>
								{resolvedInteractive && hoverIndex !== null && (
									variant === 'bar' ? (
										<motion.rect
											key="bar-highlight"
											initial={shouldAnimate ? { opacity: 0 } : false}
											animate={{ x: xForSlot(hoverIndex) - slotWidth / 2, opacity: 1 }}
											exit={shouldAnimate ? { opacity: 0 } : undefined}
											transition={crosshairTransition}
											y={padTop}
											width={slotWidth}
											height={plotH}
											rx={barRadius}
											fill="var(--accent)"
											fillOpacity="0.07"
										/>
									) : (
										<motion.line
											key="line-crosshair"
											initial={shouldAnimate ? { opacity: 0 } : false}
											animate={{ x1: xForSlot(hoverIndex), x2: xForSlot(hoverIndex), opacity: 1 }}
											exit={shouldAnimate ? { opacity: 0 } : undefined}
											transition={crosshairTransition}
											y1={padTop}
											y2={padTop + plotH}
											stroke="var(--accent)"
											strokeOpacity="0.45"
											strokeWidth="1.25"
											strokeDasharray="3 3"
										/>
									)
								)}
							</AnimatePresence>

							{/* Bars — strictly clipped to [padLeft, padTop, plotW, plotH] so bars emerge cleanly from the baseline and never overflow */}
							{variant === 'bar' && (
								<g clipPath={`url(#xrx-graph-${activeAnimation === 'sweep' ? 'sweep' : 'plot'}-${uid})`}>
									<motion.g
										key={activeAnimation === 'rise' ? `bar-rise-${activeDataSig}-${stacked ? 's' : 'g'}` : 'bars-root'}
										style={activeAnimation === 'rise' ? { transformBox: 'fill-box', transformOrigin: '50% 100%' } : undefined}
										initial={shouldAnimate && activeAnimation === 'rise' ? { scaleY: 0, opacity: 0.4 } : false}
										animate={activeAnimation === 'rise' ? { scaleY: isInView ? 1 : 0, opacity: isInView ? 1 : 0 } : undefined}
										transition={{ duration: shouldAnimate ? 0.65 : 0, ease: [0.16, 1, 0.3, 1] }}>
										<AnimatePresence>
											{alignedSeries.map(({ series: s, padded }, sIdx) => {
												const fillPaint = s.gradient ? `url(#xrx-graph-accent-${uid})` : s.color;
												const seriesCount = Math.max(1, alignedSeries.length);
												const barGap = stacked ? 0 : 4;
												const singleBarW = stacked ? groupWidth : Math.max(4, (groupWidth - barGap * (seriesCount - 1)) / seriesCount);
												const baselineY = padTop + plotH;

												const barSeriesKey =
													activeAnimation === 'draw' ? `${s.id}-${activeDataSig}-${stacked ? 's' : 'g'}` : s.id;

												return (
													<motion.g
														key={barSeriesKey}
														data-graph-series={s.id}
														initial={shouldAnimate && activeAnimation !== 'rise' ? { opacity: 0 } : false}
														animate={{ opacity: isInView ? 1 : 0 }}
														exit={shouldAnimate ? { opacity: 0 } : undefined}
														transition={{ duration: shouldAnimate ? 0.22 : 0 }}>
														{padded.map((val, i) => {
															if (val === null) return null;
															const topVal = stacked ? stackedCumulatives[sIdx]![i]! : val;
															const baseVal = stacked && sIdx > 0 ? stackedCumulatives[sIdx - 1]![i]! : yMin;
															const topY = yForVal(topVal);
															const botY = yForVal(baseVal);
															const barH = Math.max(1, botY - topY);
															const x = stacked
																? xForSlot(i) - singleBarW / 2
																: xForSlot(i) - groupWidth / 2 + sIdx * (singleBarW + barGap);
															const isHovered = hoverIndex === i;
															const r = Math.min(barRadius, singleBarW / 2, barH / 2);

															// Distinct, overshoot-free bar motion per preset (all clipped strictly at the baseline):
															// - sweep: static geometry revealed horizontally by <clipPath>
															// - draw: sequential left-to-right piston emerge straight out of the baseline
															// - morph: smooth in-place height & x/y morph across dataset / stacked changes
															// - rise: unified bottom-up curtain scaleY anchored on the 0 baseline
															const barInitial =
																!shouldAnimate || activeAnimation === 'sweep' || activeAnimation === 'rise'
																	? false
																	: activeAnimation === 'draw'
																		? { x, y: baselineY, width: singleBarW, height: barH, fillOpacity: 0.92 }
																		: { x, y: botY, width: singleBarW, height: 0, fillOpacity: 0.5 };

															const barTransition =
																!shouldAnimate || activeAnimation === 'sweep' || activeAnimation === 'rise'
																	? { duration: 0.15 }
																	: activeAnimation === 'draw'
																		? { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const, delay: i * 0.065 + sIdx * 0.03 }
																		: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const };

															return (
																<motion.rect
																	key={i}
																	initial={barInitial}
																	animate={{
																		x,
																		y: isInView ? topY : activeAnimation === 'draw' ? baselineY : botY,
																		width: singleBarW,
																		height: isInView || activeAnimation === 'draw' || activeAnimation === 'rise' ? barH : 0,
																		rx: r,
																		fillOpacity: hoverIndex !== null && !isHovered ? 0.45 : 0.92,
																	}}
																	transition={barTransition}
																	fill={fillPaint}
																/>
															);
														})}
													</motion.g>
												);
											})}
										</AnimatePresence>
									</motion.g>
								</g>
							)}

							{/* Lines & Areas */}
							{(variant === 'area' || variant === 'line') && (
								<motion.g
									key={activeAnimation === 'rise' ? `rise-${activeDataSig}-${variant}-${curve}` : 'lines-root'}
									clipPath={activeAnimation === 'sweep' ? `url(#xrx-graph-sweep-${uid})` : undefined}
									style={activeAnimation === 'rise' ? { transformBox: 'fill-box', transformOrigin: '50% 100%' } : undefined}
									initial={shouldAnimate && activeAnimation === 'rise' ? { scaleY: 0, opacity: 0 } : false}
									animate={activeAnimation === 'rise' ? { scaleY: isInView ? 1 : 0, opacity: isInView ? 1 : 0 } : undefined}
									transition={{ duration: shouldAnimate ? 0.65 : 0, ease: [0.16, 1, 0.3, 1] }}>
									<AnimatePresence>
										{alignedSeries.map(({ series: s, padded }, sIdx) => {
											const points: Array<Point2D & { slotIdx: number; rawVal: number }> = [];
											const basePoints: Point2D[] = [];
											for (let i = 0; i < slotCount; i += 1) {
												const raw = padded[i];
												if (raw === null) continue;
												const topVal = stacked && variant === 'area' ? stackedCumulatives[sIdx]![i]! : raw;
												const baseVal = stacked && variant === 'area' && sIdx > 0 ? stackedCumulatives[sIdx - 1]![i]! : yMin;
												points.push({ x: xForSlot(i), y: yForVal(topVal), slotIdx: i, rawVal: raw });
												basePoints.push({ x: xForSlot(i), y: yForVal(baseVal) });
											}
											if (points.length === 0) return null;

											const useMorph = activeAnimation === 'morph';
											const useDraw = shouldAnimate && activeAnimation === 'draw';
											const useSweep = activeAnimation === 'sweep';

											const morphCoords = useMorph ? sampleUniformCoords(points, curve) : null;
											const morphBaseCoords = useMorph && stacked && sIdx > 0 ? sampleUniformCoords(basePoints, curve) : null;

											const lineD = useMorph ? buildPolylinePath(morphCoords!) : buildLinePath(points, curve);
											const flatLineD = useMorph
												? buildPolylinePath(morphCoords!.map((pt) => ({ x: pt.x, y: padTop + plotH })))
												: buildLinePath(
														points.map((pt) => ({ x: pt.x, y: padTop + plotH })),
														curve
													);
											const areaD =
												variant === 'area'
													? useMorph
														? buildPolylineAreaPath(morphCoords!, morphBaseCoords ?? padTop + plotH)
														: buildAreaPath(points, stacked && sIdx > 0 ? basePoints : padTop + plotH, curve)
													: '';
											const flatAreaD =
												variant === 'area'
													? useMorph
														? buildPolylineAreaPath(
																morphCoords!.map((pt) => ({ x: pt.x, y: padTop + plotH })),
																padTop + plotH
															)
														: buildAreaPath(
																points.map((pt) => ({ x: pt.x, y: padTop + plotH })),
																padTop + plotH,
																curve
															)
													: '';

											const strokePaint = s.gradient ? `url(#xrx-graph-accent-${uid})` : s.color;
											const activePoint = resolvedInteractive && hoverIndex !== null ? points.find((pt) => pt.slotIdx === hoverIndex) : undefined;
											// Consistent animation across ANY point count (e.g. 24h=7pts, 7d=7pts, 30d=5pts):
											// - 'morph' keeps stable key per series (uniform 48-pt resampling morphs every switch identically)
											// - 'draw' keys on activeDataSig so every dataset switch replays the stroke trace cleanly
											// - 'sweep' keeps stable key inside the <clipPath> undraw -> redraw sweep (zero morph conflict)
											const seriesKey = useDraw ? `${s.id}-${activeDataSig}-${variant}-${curve}` : s.id;

											return (
												<motion.g
													key={seriesKey}
													data-graph-series={s.id}
													initial={shouldAnimate && !useSweep ? { opacity: 0 } : false}
													animate={{ opacity: isInView ? 1 : 0 }}
													exit={shouldAnimate ? { opacity: 0 } : undefined}
													transition={{ duration: shouldAnimate ? 0.25 : 0 }}>
													{variant === 'area' &&
														(useMorph ? (
															<motion.path
																d={areaD}
																initial={shouldAnimate ? { d: flatAreaD, opacity: 0.2 } : false}
																animate={{ d: isInView ? areaD : flatAreaD, opacity: isInView ? 1 : 0 }}
																transition={curveTransition}
																fill={`url(#xrx-graph-area-${uid}-${s.id})`}
															/>
														) : (
															<motion.path
																d={areaD}
																initial={useDraw ? { opacity: 0 } : false}
																animate={{ opacity: isInView ? 1 : 0 }}
																transition={{
																	duration: shouldAnimate ? (useDraw ? 0.55 : 0.25) : 0,
																	delay: useDraw ? 0.25 + sIdx * 0.1 : 0,
																}}
																fill={`url(#xrx-graph-area-${uid}-${s.id})`}
															/>
														))}
													{useMorph ? (
														<motion.path
															d={lineD}
															initial={shouldAnimate ? { d: flatLineD, opacity: 0.5 } : false}
															animate={{ d: isInView ? lineD : flatLineD, opacity: isInView ? 1 : 0 }}
															transition={curveTransition}
															fill="none"
															stroke={strokePaint}
															strokeWidth="2.5"
															strokeLinecap="round"
															strokeLinejoin="round"
															strokeDasharray={s.dashed ? '6 5' : undefined}
														/>
													) : (
														<motion.path
															d={lineD}
															initial={useDraw ? { pathLength: 0, opacity: 0.4 } : false}
															animate={{ pathLength: 1, opacity: 1 }}
															transition={{
																duration: shouldAnimate && useDraw ? 0.95 : 0,
																ease: [0.22, 1, 0.36, 1],
																delay: useDraw ? sIdx * 0.12 : 0,
															}}
															fill="none"
															stroke={strokePaint}
															strokeWidth="2.5"
															strokeLinecap="round"
															strokeLinejoin="round"
															strokeDasharray={s.dashed ? '6 5' : undefined}
														/>
													)}
													{showDots &&
														points.map((pt) => (
															<motion.circle
																key={pt.slotIdx}
																cx={pt.x}
																cy={pt.y}
																animate={{ cx: pt.x, cy: pt.y }}
																transition={useMorph ? curveTransition : { duration: 0 }}
																r={3}
																fill={s.gradient ? 'var(--accent)' : s.color}
																stroke="var(--background)"
																strokeWidth="2"
															/>
														))}
													{activePoint && (
														<motion.circle
															key="active-dot"
															initial={shouldAnimate ? { r: 0, cx: activePoint.x, cy: activePoint.y } : false}
															animate={{ r: 5, cx: activePoint.x, cy: activePoint.y }}
															transition={crosshairTransition}
															fill={s.gradient ? 'var(--accent)' : s.color}
															stroke="var(--background)"
															strokeWidth="2"
														/>
													)}
												</motion.g>
											);
										})}
									</AnimatePresence>
								</motion.g>
							)}
						</svg>

						{/* Floating Interactive Glass Tooltip */}
						<AnimatePresence>
							{resolvedInteractive && hoverIndex !== null && (
								<motion.div
									key="graph-tooltip"
									role="status"
									data-graph-tooltip="true"
									initial={shouldAnimate ? { opacity: 0, y: 4, scale: 0.96 } : false}
									animate={{ opacity: 1, y: 0, scale: 1 }}
									exit={shouldAnimate ? { opacity: 0, y: 4, scale: 0.96 } : undefined}
									transition={{ duration: shouldAnimate ? 0.16 : 0 }}
									className={`pointer-events-none absolute top-2 z-20 min-w-[9rem] border border-(--border)/18 bg-(--background)/92 px-3 py-2 text-xs shadow-xl backdrop-blur-md transition-[left,right] duration-150 ease-out ${CHIP_SHAPES[shape]}`}
									style={
										flipTooltipLeft
											? { right: `${Math.max(2, 100 - tooltipPctX + 2)}%` }
											: { left: `${Math.min(75, tooltipPctX + 2)}%` }
									}>
									<div className="mb-1 font-mono text-[0.6875rem] font-bold text-(--text-muted)">
										{fmtX(resolvedLabels[hoverIndex]!, hoverIndex)}
									</div>
									<div className="flex flex-col gap-1">
										{alignedSeries.map(({ series: s, padded }) => {
											const val = padded[hoverIndex];
											if (val === null || val === undefined) return null;
											return (
												<div key={s.id} className="flex items-center justify-between gap-4">
													<span className="flex items-center gap-1.5 text-(--text-muted)">
														<span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
														<span>{s.label}</span>
													</span>
													<span className="font-mono font-bold tabular-nums text-(--text)">{fmtVal(val, s.id)}</span>
												</div>
											);
										})}
									</div>
								</motion.div>
							)}
						</AnimatePresence>
					</div>
				)}
			</LoadingState>
			{legendNode}
		</>
	);

	return framed ? (
		<Card ref={wrapperRef} shape={shape} data-graph-shape={shape} className={`flex w-full flex-col ${className}`.trim()} style={style} {...rest}>
			{cartesianContent}
		</Card>
	) : (
		<div ref={wrapperRef} data-graph-shape={shape} className={`flex w-full flex-col ${className}`.trim()} style={style} {...rest}>
			{cartesianContent}
		</div>
	);
}
