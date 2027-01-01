/** @format */

import React, { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DirtyStateProvider, RefreshProvider, ToastProvider, useDirtyTracker } from '@xernerx/react-providers';
import {
	Alert,
	AppShell,
	Avatar,
	AvatarGroup,
	Banner,
	Breadcrumbs,
	CommandPalette,
	Confirm,
	Dock,
	Drawer,
	EmptyState,
	ErrorState,
	FileTree,
	FileUpload,
	Graph,
	HeaderRefreshButton,
	HeaderShell,
	HeaderWindowControls,
	Hero,
	LoadingState,
	Modal,
	PageContainer,
	Pagination,
	PreventLossConfirmation,
	Skeleton,
	Tabs,
	Terminal,
	XernerxBanner,
	XernerxLogo,
} from '../src/index';
import { CodeBlock } from '../src/CodeBlock';
import { Markdown } from '../src/Markdown';

describe('@xernerx/react-components', () => {
	it('renders brand marks and layout shells cleanly', () => {
		render(
			<AppShell header={<HeaderShell left={<XernerxLogo />} right={<XernerxBanner label="PANEL" />} />}>
				<PageContainer>
					<span>Hello Xernerx</span>
				</PageContainer>
			</AppShell>
		);

		expect(screen.getByText('Hello Xernerx')).toBeInTheDocument();
		expect(screen.getByRole('img', { name: 'Xernerx PANEL' })).toBeInTheDocument();
	});

	it('positions and scales XernerxBanner labels clear of the crest wing and wordmark', () => {
		const { rerender, container } = render(<XernerxBanner label="COMPONENTS" />);
		let text = container.querySelector('text');
		expect(text).toHaveTextContent('COMPONENTS');
		expect(text?.getAttribute('y')).toBe('349');
		expect(Number(text?.getAttribute('font-size'))).toBe(84);

		rerender(<XernerxBanner label="ARCHITECTURE" />);
		text = container.querySelector('text');
		expect(Number(text?.getAttribute('font-size'))).toBeLessThan(84);
		expect(screen.getByRole('img', { name: 'Xernerx ARCHITECTURE' })).toBeInTheDocument();

		rerender(<XernerxBanner label="   " />);
		expect(container.querySelector('text')).toBeNull();
		expect(screen.getByRole('img', { name: 'Xernerx' })).toBeInTheDocument();
	});

	it('renders CodeBlock and Markdown subpath components including GFM tables', () => {
		render(
			<div>
				<CodeBlock tabs={[{ label: 'TypeScript', language: 'typescript', code: 'const x = 1;' }]} />
				<Markdown content={'**Bold** text\n\n| Prop | Type |\n| :--- | :--- |\n| `size` | `sm \\| md` |'} />
			</div>
		);

		expect(screen.getByText('TypeScript')).toBeInTheDocument();
		expect(screen.getByText('Bold')).toBeInTheDocument();
		expect(screen.getByRole('table')).toBeInTheDocument();
		expect(screen.getByRole('columnheader', { name: 'Prop' })).toBeInTheDocument();
		expect(screen.getByText('size')).toBeInTheDocument();
	});

	it('renders EmptyState with variants, shape, size, and action slot', () => {
		render(<EmptyState variant="primary" shape="squircle" size="sm" title="No deployments" description="Ship your first service." action={<button type="button">Deploy</button>} />);
		expect(screen.getByText('No deployments')).toBeInTheDocument();
		expect(screen.getByText('Ship your first service.')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Deploy' })).toBeInTheDocument();
	});

	it('renders Modal, Confirm, and PreventLossConfirmation overlay interactions', () => {
		const onConfirm = vi.fn();
		const onNavigate = vi.fn();

		function OverlayHarness() {
			const [modalOpen, setModalOpen] = useState(true);
			const [confirmOpen, setConfirmOpen] = useState(true);
			return (
				<div>
					<Modal
						open={modalOpen}
						onClose={() => setModalOpen(false)}
						shape="squircle"
						title="Inspect"
						description="Concentric dialog"
						footer={<button type="button">Save Changes</button>}>
						<span>Modal body</span>
					</Modal>
					<Modal variant="confirm" accent="danger" open={confirmOpen} onCancel={() => setConfirmOpen(false)} title="Delete?" message="Cannot be undone" onConfirm={onConfirm} />
					<a href="/other-page">Leave</a>
					<Modal variant="prevent-loss" active={true} onNavigate={onNavigate} />
				</div>
			);
		}

		const { container } = render(<OverlayHarness />);
		expect(container.querySelectorAll('dialog.xrx-dialog').length).toBe(2);
		expect(screen.getByText('Modal body')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Save Changes' })).toBeInTheDocument();
		fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
		expect(onConfirm).toHaveBeenCalledTimes(1);

		fireEvent.click(screen.getByRole('link', { name: 'Leave' }));
		expect(screen.getByRole('button', { name: /Leave/i })).toBeInTheDocument();
	});

	it('renders Avatar initials, status, AvatarGroup overflow, and dismissible Alert', () => {
		const onDismiss = vi.fn();
		render(
			<div>
				<AvatarGroup max={2}>
					<Avatar name="Xernerx Admin" status="online" />
					<Avatar name="Jane Doe" status="idle" />
					<Avatar name="Alex Rivera" />
				</AvatarGroup>
				<Alert variant="warning" title="Scheduled Maintenance" description="Cluster restarts at 03:00 UTC." dismissible onDismiss={onDismiss} />
			</div>
		);

		expect(screen.getByText('XA')).toBeInTheDocument();
		expect(screen.getByText('JD')).toBeInTheDocument();
		expect(screen.getByText('+1')).toBeInTheDocument();
		expect(screen.getByRole('alert')).toHaveTextContent('Scheduled Maintenance');
		fireEvent.click(screen.getByRole('button', { name: 'Dismiss alert' }));
		expect(onDismiss).toHaveBeenCalledTimes(1);
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});

	it('renders Breadcrumbs collapse/expand and Pagination navigation', () => {
		const onPageChange = vi.fn();
		render(
			<div>
				<Breadcrumbs
					maxItems={2}
					items={[
						{ label: 'Panel', href: '/panel' },
						{ label: 'EU-West', href: '/panel/eu' },
						{ label: 'xernerx-api' },
					]}
				/>
				<Pagination page={2} totalItems={50} pageSize={10} onPageChange={onPageChange} />
			</div>
		);

		expect(screen.getByText('Panel')).toBeInTheDocument();
		expect(screen.queryByText('EU-West')).not.toBeInTheDocument();
		fireEvent.click(screen.getByRole('button', { name: 'Show full breadcrumb path' }));
		expect(screen.getByText('EU-West')).toBeInTheDocument();

		expect(screen.getByText('11–20 of 50')).toBeInTheDocument();
		fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
		expect(onPageChange).toHaveBeenCalledWith(3);
	});

	it('opens Pagination Jump-to-Page modal from the ellipsis button and navigates with min/max validation', () => {
		const onPageChange = vi.fn();
		render(<Pagination page={3} totalPages={20} onPageChange={onPageChange} />);

		fireEvent.click(screen.getByRole('button', { name: 'Jump to page' }));
		const pageInput = screen.getByLabelText(/Page \(1–20\)/i) as HTMLInputElement;
		expect(pageInput).toHaveAttribute('min', '1');
		expect(pageInput).toHaveAttribute('max', '20');

		// Out-of-bounds value disables submit
		fireEvent.change(pageInput, { target: { value: '99' } });
		expect(screen.getByRole('button', { name: 'Go to page' })).toBeDisabled();

		// Valid page submits and calls onPageChange
		fireEvent.change(pageInput, { target: { value: '14' } });
		fireEvent.submit(pageInput.closest('form')!);
		expect(onPageChange).toHaveBeenCalledWith(14);
	});

	it('exposes data-pagination-shape and accessible Rows per page selector on Pagination', () => {
		const onPageSizeChange = vi.fn();
		const { container } = render(
			<Pagination
				page={1}
				totalItems={100}
				pageSize={10}
				size="lg"
				shape="chamfer"
				pageSizeOptions={[10, 25, 50]}
				onPageChange={() => {}}
				onPageSizeChange={onPageSizeChange}
			/>
		);

		const nav = container.querySelector('nav[aria-label="Pagination"]') as HTMLElement;
		expect(nav).toHaveAttribute('data-pagination-shape', 'chamfer');
		expect(screen.getByRole('button', { name: '10 / page' })).toBeInTheDocument();
		expect(nav.querySelector('.w-32')).toBeInTheDocument();
	});

	it('handles FileUpload file validation and removal', () => {
		const onReject = vi.fn();
		const { container } = render(<FileUpload label="Bundle" accept=".png" maxSize={100} onReject={onReject} />);
		const input = container.querySelector('input[type="file"]') as HTMLInputElement;

		const bigFile = new File(['x'.repeat(200)], 'huge.png', { type: 'image/png' });
		fireEvent.change(input, { target: { files: [bigFile] } });
		expect(onReject).toHaveBeenCalledTimes(1);

		const okFile = new File(['ok'], 'logo.png', { type: 'image/png' });
		fireEvent.change(input, { target: { files: [okFile] } });
		expect(screen.getByText('logo.png')).toBeInTheDocument();
		fireEvent.click(screen.getByRole('button', { name: 'Remove logo.png' }));
		expect(screen.queryByText('logo.png')).not.toBeInTheDocument();
	});

	it('applies uniform chamfer bevel shapes and tabular-nums file sizes across FileUpload inner rows', () => {
		const { container } = render(<FileUpload label="Config" shape="chamfer" />);
		const root = container.querySelector('[data-fileupload-shape="chamfer"]') as HTMLElement;
		const dropzone = screen.getByRole('button');
		expect(root).toBeInTheDocument();
		expect(dropzone.className).toContain('[corner-shape:bevel]');
		expect(dropzone.className).not.toContain('rounded-tl-none');

		const input = container.querySelector('input[type="file"]') as HTMLInputElement;
		const docFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
		fireEvent.change(input, { target: { files: [docFile] } });

		const row = container.querySelector('li') as HTMLElement;
		expect(row.className).toContain('[corner-shape:bevel]');
		expect(screen.getByText('5 B').className).toContain('tabular-nums');
	});

	it('applies uniform chamfer bevel geometry, data-graph-shape, and tabular-nums legend values on Graph', () => {
		const { container } = render(
			<Graph
				variant="donut"
				shape="chamfer"
				slices={[
					{ id: 'a', label: 'Images', value: 42 },
					{ id: 'b', label: 'Logs', value: 12 },
				]}
				unit=" GB"
			/>
		);

		const legendBtn = container.querySelector('button[aria-pressed]') as HTMLElement;
		expect(legendBtn.className).toContain('[corner-shape:bevel]');
		expect(legendBtn.className).not.toContain('rounded-tl-none');
		expect(legendBtn.textContent).toContain('42 GB');
		expect(legendBtn.querySelector('.tabular-nums')).toBeInTheDocument();

		const { container: areaContainer } = render(<Graph variant="area" shape="chamfer" labels={['A', 'B']} values={[10, 20]} />);
		expect(areaContainer.querySelector('[data-graph-shape="chamfer"]')).toBeInTheDocument();
		expect(container).toBeInTheDocument();
	});

	it('renders Hero with breadcrumbs, eyebrow, title, description, badge, and actions', () => {
		render(
			<Hero
				eyebrow="Infrastructure"
				title="Production Cluster"
				description="Manage active containers and edge routing."
				badge={<span>EU-West</span>}
				breadcrumbs={[{ label: 'Panel', href: '/panel' }, { label: 'Cluster' }]}
				actions={<button type="button">Deploy</button>}
			/>
		);

		expect(screen.getByRole('heading', { level: 1, name: 'Production Cluster' })).toBeInTheDocument();
		expect(screen.getByText('Infrastructure')).toBeInTheDocument();
		expect(screen.getByText('EU-West')).toBeInTheDocument();
		expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Deploy' })).toBeInTheDocument();
	});

	it('renders Banner semantic roles, edge-to-edge placement, and dismissible state with persistence', () => {
		const onDismiss = vi.fn();
		const storageKey = 'xrx-test-banner-dismissed';
		const store = new Map<string, string>();
		const mockStorage = {
			getItem: (k: string) => store.get(k) ?? null,
			setItem: (k: string, v: string) => {
				store.set(k, v);
			},
			removeItem: (k: string) => {
				store.delete(k);
			},
		};
		vi.stubGlobal('localStorage', mockStorage);
		Object.defineProperty(window, 'localStorage', { value: mockStorage, configurable: true });

		render(
			<div>
				<Banner variant="primary" placement="top" badge="LIVE" title="v2.0 shipped" description="Check out the release notes." dismissible storageKey={storageKey} onDismiss={onDismiss} />
				<Banner variant="danger" title="Outage" description="EU-West node unreachable." />
				<Banner variant="success" title="Recovered" description="All systems operational." />
			</div>
		);

		const region = screen.getByRole('region', { name: 'v2.0 shipped' });
		expect(region).toHaveTextContent('LIVE');
		expect(region.className).toContain('rounded-none');
		expect(screen.getByRole('alert')).toHaveTextContent('Outage');
		expect(screen.getByRole('status')).toHaveTextContent('Recovered');

		fireEvent.click(screen.getByRole('button', { name: 'Dismiss banner' }));
		expect(onDismiss).toHaveBeenCalledTimes(1);
		expect(screen.queryByRole('region', { name: 'v2.0 shipped' })).not.toBeInTheDocument();
		expect(store.get(storageKey)).toBe('1');
		vi.unstubAllGlobals();
	});

	it('supports Tabs variants, disabled items, and keyboard navigation', () => {
		function TabsHarness() {
			const [active, setActive] = useState('a');
			return (
				<Tabs
					variant="underline"
					shape="squircle"
					activeTab={active}
					onChange={setActive}
					tabs={[
						{ id: 'a', label: 'Alpha' },
						{ id: 'b', label: 'Beta', disabled: true },
						{ id: 'c', label: 'Gamma', count: 3 },
					]}
				/>
			);
		}

		render(<TabsHarness />);
		const alpha = screen.getByRole('tab', { name: 'Alpha' });
		const beta = screen.getByRole('tab', { name: 'Beta' });
		const gamma = screen.getByRole('tab', { name: /Gamma/i });

		expect(alpha).toHaveAttribute('aria-selected', 'true');
		expect(beta).toBeDisabled();

		fireEvent.keyDown(alpha, { key: 'ArrowRight' });
		expect(gamma).toHaveAttribute('aria-selected', 'true');
	});

	it('supports AppShell Alt+ArrowUp/ArrowDown sidebar navigation, collapsibleCategories, disabled items, shape="square", and insetGlow=false', () => {
		const onSelect = vi.fn();
		const { container } = render(
			<AppShell
				shape="square"
				gradient
				insetGlow={false}
				collapsibleCategories
				activeNavId="home"
				onSelectNav={onSelect}
				navItems={[
					{ id: 'home', label: 'Home', category: 'Main' },
					{ id: 'nodes', label: 'Nodes', category: 'Main', badge: '4' },
					{ id: 'locked', label: 'Locked', category: 'Main', disabled: true },
				]}>
				<div>Workspace</div>
			</AppShell>
		);

		// Alt + ArrowDown steps from home -> nodes
		fireEvent.keyDown(window, { key: 'ArrowDown', altKey: true });
		expect(onSelect).toHaveBeenLastCalledWith('nodes');

		// Alt + ArrowUp wraps from home -> nodes (skipping disabled 'locked')
		fireEvent.keyDown(window, { key: 'ArrowUp', altKey: true });
		expect(onSelect).toHaveBeenLastCalledWith('nodes');
		expect(onSelect).toHaveBeenCalledTimes(2);

		// Collapsible category folds and unfolds items
		fireEvent.click(screen.getByRole('button', { name: 'Main' }));
		expect(screen.queryByRole('button', { name: /Nodes/i })).not.toBeInTheDocument();
		fireEvent.click(screen.getByRole('button', { name: 'Main' }));
		expect(screen.getByRole('button', { name: /Nodes/i })).toBeInTheDocument();

		// shape="square" + insetGlow={false}
		const insetFrame = container.querySelector('[data-xrx-inset-frame]');
		const viewport = container.querySelector('#main-scroll-container');
		expect(insetFrame?.className).toContain('rounded-none');
		expect(viewport?.className).toContain('bg-(--foreground)/55');
	});

	it('mounts ReadingProgressBar into #page-progress-slot, supports gradient, and tracks scroll progress via fallback', () => {
		const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
			cb(0);
			return 1;
		});

		const { container } = render(
			<AppShell showReadingProgress gradient>
				<div style={{ height: 2000 }}>Tall Content</div>
			</AppShell>
		);

		const scroller = container.querySelector('#main-scroll-container') as HTMLElement;
		const bar = container.querySelector('.xrx-reading-progress-bar') as HTMLElement;
		expect(scroller).toBeTruthy();
		expect(bar).toBeTruthy();
		expect(bar.style.backgroundImage).toContain('--accent-gradient');

		Object.defineProperty(scroller, 'scrollHeight', { value: 1000, configurable: true });
		Object.defineProperty(scroller, 'clientHeight', { value: 500, configurable: true });
		Object.defineProperty(scroller, 'scrollTop', { value: 250, configurable: true, writable: true });

		fireEvent.scroll(scroller);
		expect(bar.style.transform).toBe('scaleX(0.5)');

		rafSpy.mockRestore();
	});

	it('renders Avatar platform device indicators (auto via PlatformProvider, explicit devices, and offline dot fallback)', () => {
		const { container } = render(
			<div>
				<Avatar name="Desktop User" platform="desktop" />
				<Avatar name="Mobile Idle" platform="mobile" status="idle" />
				<Avatar name="Offline User" platform="tablet" status="offline" />
			</div>
		);

		expect(screen.getByRole('img', { name: 'Desktop User (Online · Desktop)' })).toBeInTheDocument();
		expect(screen.getByRole('img', { name: 'Mobile Idle (Idle · Mobile)' })).toBeInTheDocument();
		expect(screen.getByRole('img', { name: 'Offline User (Offline)' })).toBeInTheDocument();

		const desktopBadge = container.querySelector('[data-platform="desktop"]');
		const mobileBadge = container.querySelector('[data-platform="mobile"]');
		const offlineBadge = container.querySelector('[data-status="offline"]');
		expect(desktopBadge?.className).toContain('text-(--accent-green)');
		expect(mobileBadge?.className).toContain('text-(--accent-yellow)');
		expect(offlineBadge?.getAttribute('data-platform')).toBeNull();
	});

	it('wraps real content in LoadingState with aria-busy, inert, live status region, and optional fallback Skeleton', () => {
		function Harness() {
			const [loading, setLoading] = useState(true);
			return (
				<div>
					<button type="button" onClick={() => setLoading((v) => !v)}>
						Toggle
					</button>
					<LoadingState loading={loading} label="Loading deployments" variant="shimmer" tone="accent">
						<h2>Deployments</h2>
						<p>Running smoothly.</p>
						<button type="button">Deploy</button>
					</LoadingState>
					<LoadingState loading={true} fallback={<Skeleton width={120} height={24} />}>
						<span>Hidden while fallback active</span>
					</LoadingState>
				</div>
			);
		}

		const { container } = render(<Harness />);
		const skeletons = container.querySelectorAll('.xrx-skeleton');
		expect(skeletons[0]).toHaveAttribute('aria-busy', 'true');
		expect(skeletons[0]).toHaveAttribute('aria-hidden', 'true');
		expect(skeletons[0]).toHaveAttribute('data-skeleton-variant', 'shimmer');
		expect(skeletons[0]).toHaveAttribute('data-skeleton-tone', 'accent');
		expect(container.querySelector('[role="status"]')).toBeInTheDocument();
		expect(skeletons[1]?.querySelector('[data-skeleton="block"]')).toBeInTheDocument();

		fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));
		expect(skeletons[0]).not.toHaveAttribute('aria-busy');
		expect(skeletons[0]).not.toHaveAttribute('aria-hidden');
		expect(screen.getByRole('heading', { name: 'Deployments' })).toBeInTheDocument();
	});

	it('supports LoadingState anti-flicker delay/minDuration and determinate progress banner', () => {
		vi.useFakeTimers();
		try {
			function DelayedHarness() {
				const [loading, setLoading] = useState(true);
				return (
					<div>
						<button type="button" onClick={() => setLoading(false)}>
							Finish
						</button>
						<LoadingState loading={loading} delay={500} minDuration={200} message="Syncing 3 of 5 accounts" progress={60}>
							<p>Loaded content</p>
						</LoadingState>
					</div>
				);
			}

			const { container } = render(<DelayedHarness />);
			const wrapper = container.querySelector('.xrx-skeleton')!;

			// Before 500ms delay, skeleton is not shown yet (prevents fast-fetch flicker)
			expect(wrapper).not.toHaveAttribute('aria-busy');
			act(() => {
				vi.advanceTimersByTime(500);
			});
			expect(wrapper).toHaveAttribute('aria-busy', 'true');
			expect(screen.getByText('Syncing 3 of 5 accounts')).toBeInTheDocument();
			expect(screen.getByText('60%')).toBeInTheDocument();

			// Finishing 50ms after appearing holds the skeleton for the remaining 150ms of minDuration
			act(() => {
				vi.advanceTimersByTime(50);
			});
			fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
			expect(wrapper).toHaveAttribute('aria-busy', 'true');

			act(() => {
				vi.advanceTimersByTime(150);
			});
			expect(wrapper).not.toHaveAttribute('aria-busy');
		} finally {
			vi.useRealTimers();
		}
	});

	it('renders EmptyState for all 3 reasons (empty, search with query/onClear, completed) and ErrorState with blame, retry, errorId copy & partial recovery', () => {
		const onClear = vi.fn();
		const onRetry = vi.fn();
		const onReconnect = vi.fn();

		render(
			<div>
				<EmptyState reason="search" query="gym" onClear={onClear} />
				<EmptyState reason="completed" />
				<ErrorState
					blame="server"
					title="Couldn't load your bills"
					description="Your saved rules are unaffected."
					errorId="ERR-9F42-B1"
					onRetry={onRetry}
					partial={{
						succeeded: 4,
						total: 5,
						unit: 'accounts',
						items: [{ id: 'acc-5', label: 'ING Business', reason: 'Token expired', actionLabel: 'Reconnect', onAction: onReconnect }],
					}}
				/>
			</div>
		);

		expect(screen.getByText('No results for "gym"')).toBeInTheDocument();
		fireEvent.click(screen.getByRole('button', { name: /Clear search/i }));
		expect(onClear).toHaveBeenCalledTimes(1);

		expect(screen.getByText('All caught up!')).toBeInTheDocument();

		expect(screen.getByText('On our end — not your fault')).toBeInTheDocument();
		expect(screen.getByText('4 of 5 accounts synced · 1 failed')).toBeInTheDocument();
		expect(screen.getByText('ERR-9F42-B1')).toBeInTheDocument();

		fireEvent.click(screen.getByRole('button', { name: /Try again/i }));
		expect(onRetry).toHaveBeenCalledTimes(1);

		fireEvent.click(screen.getByRole('button', { name: 'Reconnect' }));
		expect(onReconnect).toHaveBeenCalledTimes(1);
	});

	it('renders Graph area, bar (stacked), sparkline (dual-layer overlay), and donut variants with interactive keyboard tooltip & legend toggling', () => {
		const { container } = render(
			<div>
				<Graph
					variant="area"
					title="Cluster Requests"
					labels={['Mon', 'Tue', 'Wed', 'Thu']}
					series={[
						{ id: 'api', label: 'API', values: [120, 180, 150, 240], gradient: true },
						{ id: 'ws', label: 'WebSocket', values: [40, 75, 65, 95], color: '#06b6d4' },
					]}
					unit=" req/s"
				/>
				<Graph
					variant="sparkline"
					aria-label="CPU Telemetry"
					values={[32, 48, 54, 68, 62]}
					overlayValues={[18, 26, 22]}
					color="#f97316"
					overlayColor="#e879f9"
				/>
				<Graph
					variant="bar"
					stacked
					aria-label="Bandwidth Bar"
					labels={['EU', 'US']}
					series={[
						{ id: 'in', label: 'Inbound', values: [40, 60] },
						{ id: 'out', label: 'Outbound', values: [25, 35] },
					]}
				/>
				<Graph
					variant="donut"
					aria-label="Storage Breakdown"
					slices={[
						{ id: 'images', label: 'Images', value: 42 },
						{ id: 'volumes', label: 'Volumes', value: 28 },
					]}
					unit=" GB"
				/>
				<Graph variant="line" values={[]} emptyTitle="No metrics recorded" />
			</div>
		);

		// Area chart + keyboard arrow inspection opens tooltip
		const areaSvg = screen.getByRole('img', { name: 'Cluster Requests' });
		expect(container.querySelector('[data-graph-variant="area"]')).toBeInTheDocument();
		fireEvent.keyDown(areaSvg, { key: 'ArrowRight' });
		const tooltip = container.querySelector('[data-graph-tooltip="true"]');
		expect(tooltip).toBeInTheDocument();
		expect(tooltip).toHaveTextContent('Mon');
		expect(tooltip).toHaveTextContent('120 req/s');

		// Legend toggle hides secondary series
		const wsLegend = screen.getByRole('button', { name: /WebSocket/i });
		expect(wsLegend).toHaveAttribute('aria-pressed', 'true');
		fireEvent.click(wsLegend);
		expect(wsLegend).toHaveAttribute('aria-pressed', 'false');

		// Dual-layer Panel sparkline renders both primary and overlay layers
		expect(container.querySelector('[data-graph-variant="sparkline"]')).toBeInTheDocument();
		expect(container.querySelector('[data-graph-series="primary"]')).toBeInTheDocument();
		expect(container.querySelector('[data-graph-series="overlay"]')).toBeInTheDocument();

		// Stacked bar & donut slices + empty fallback
		expect(container.querySelector('[data-graph-variant="bar"]')).toBeInTheDocument();
		expect(container.querySelector('[data-graph-variant="donut"]')).toBeInTheDocument();
		expect(container.querySelector('[data-graph-slice="images"]')).toBeInTheDocument();
		expect(screen.getByText('No metrics recorded')).toBeInTheDocument();
	});

	it('renders Graph pie and seamless donut variants with controlled hover sync, keyboard focus, and slice click callbacks', () => {
		const onSliceHover = vi.fn();
		const onSliceClick = vi.fn();
		const slices = [
			{ id: 'accent-1', label: 'Primary', value: 1, color: '#06b6d4', detail: '215°' },
			{ id: 'accent-2', label: 'Secondary', value: 1, color: '#e1755a', detail: '35°' },
		];

		const { container, rerender } = render(
			<Graph
				variant="pie"
				slices={slices}
				showLegend={false}
				hoveredSlice={null}
				onSliceHover={onSliceHover}
				onSliceClick={onSliceClick}
			/>
		);

		const pieRoot = container.querySelector('[data-graph-variant="pie"]') as HTMLElement;
		expect(pieRoot).toHaveAttribute('data-graph-seamless', 'true');
		expect(container.querySelector('[data-graph-tooltip="true"]')).not.toBeInTheDocument();

		const slice1 = container.querySelector('[data-graph-slice="accent-1"]') as HTMLElement;
		expect(slice1).toHaveAttribute('role', 'button');
		expect(slice1).toHaveAttribute('tabindex', '0');

		// Hover & keyboard callbacks
		fireEvent.mouseEnter(slice1);
		expect(onSliceHover).toHaveBeenCalledWith(expect.objectContaining({ id: 'accent-1', detail: '215°' }), 0);
		fireEvent.click(slice1);
		fireEvent.keyDown(slice1, { key: 'Enter' });
		expect(onSliceClick).toHaveBeenCalledTimes(2);

		// Controlled hoveredSlice reveals floating pie readout pill
		rerender(
			<Graph
				variant="pie"
				slices={slices}
				showLegend={false}
				hoveredSlice="accent-1"
				onSliceHover={onSliceHover}
				onSliceClick={onSliceClick}
			/>
		);
		expect(container.querySelector('[data-graph-tooltip="true"]')).toHaveTextContent('Primary');
		expect(container.querySelector('[data-graph-tooltip="true"]')).toHaveTextContent('215°');

		// Seamless donut renders path-based ring wedges with detail readout in center
		rerender(
			<Graph
				variant="donut"
				seamless
				slices={slices}
				showLegend={false}
				hoveredSlice="accent-2"
				onSliceClick={onSliceClick}
			/>
		);
		const donutRoot = container.querySelector('[data-graph-variant="donut"]') as HTMLElement;
		expect(donutRoot).toHaveAttribute('data-graph-seamless', 'true');
		expect(donutRoot.querySelector('path')).toBeInTheDocument();
		expect(donutRoot).toHaveTextContent('35°');
		expect(donutRoot).toHaveTextContent('Secondary');
	});

	it('omits header cleanly with safe-area-inset-top and flush top edge when AppShell header={false}', () => {
		const { container } = render(
			<AppShell header={false}>
				<div>Headerless Content</div>
			</AppShell>
		);

		const shell = container.querySelector('[data-xrx-app-shell]') as HTMLElement;
		expect(shell).toHaveAttribute('data-xrx-header', 'false');
		expect(container.querySelector('header')).not.toBeInTheDocument();
		const body = container.querySelector('[data-xrx-shell-body]') as HTMLElement;
		expect(body.className).toContain('pt-[env(safe-area-inset-top,0rem)]');
		const frame = container.querySelector('[data-xrx-inset-frame]') as HTMLElement;
		expect(frame.className).toContain('rounded-none');
		expect(screen.getByText('Headerless Content')).toBeInTheDocument();
	});

	it('coordinates Dock offset CSS var with DirtyStateProvider and ToastProvider and blocks dirty navigation', () => {
		const onNavigate = vi.fn();

		function DirtyDockHarness() {
			const [dirty, setDirty] = useState(true);
			useDirtyTracker({ id: 'form-1', isDirty: dirty, label: 'Profile', onSave: () => setDirty(false), onReset: () => setDirty(false) });
			return (
				<Dock
					items={[
						{ id: 'home', label: 'Home', href: '/', active: true },
						{ id: 'games', label: 'Games', href: '/games' },
					]}
					commands={[
						{ id: 'cmd-home', label: 'Go Home', href: '/' },
						{ id: 'cmd-games', label: 'Open Games', href: '/games' },
					]}
					onNavigate={onNavigate}
				/>
			);
		}

		const { unmount } = render(
			<DirtyStateProvider>
				<ToastProvider location="middle bottom">
					<DirtyDockHarness />
				</ToastProvider>
			</DirtyStateProvider>
		);

		// Fixed bottom Dock publishes CSS offset & attribute for Toast/DirtyState coordination
		expect(document.documentElement.getAttribute('data-xrx-dock-bottom')).toBe('true');
		expect(document.documentElement.style.getPropertyValue('--xrx-dock-bottom-offset')).toMatch(/rem$/);

		// DirtyState bar shifts above the Dock via --xrx-dock-bottom-offset
		const dirtyBar = document.querySelector('[data-dirty-location="middle bottom"]') as HTMLElement;
		expect(dirtyBar).toBeInTheDocument();
		expect(dirtyBar.getAttribute('style') ?? dirtyBar.style.bottom).toContain('--xrx-dock-bottom-offset');

		// Clicking a Dock nav link while dirty is blocked by DirtyStateProvider
		fireEvent.click(screen.getByRole('link', { name: 'Games' }));
		expect(onNavigate).not.toHaveBeenCalled();

		// Expanding command search morphs the Dock and filters commands; Escape closes it
		fireEvent.click(screen.getByRole('button', { name: 'Open command search' }));
		const search = screen.getByRole('combobox');
		fireEvent.change(search, { target: { value: 'Games' } });
		expect(screen.getByRole('option', { name: /Open Games/i })).toBeInTheDocument();
		fireEvent.keyDown(window, { key: 'Escape' });
		expect(screen.queryByRole('combobox')).not.toBeInTheDocument();

		// Unmounting removes the CSS offset cleanly
		unmount();
		expect(document.documentElement.getAttribute('data-xrx-dock-bottom')).toBeNull();
		expect(document.documentElement.style.getPropertyValue('--xrx-dock-bottom-offset')).toBe('');
	});

	it('renders inline Dock without mutating global CSS dock offset vars', () => {
		render(<Dock position="inline" items={[{ id: 'home', label: 'Home', active: true }]} />);
		expect(document.documentElement.getAttribute('data-xrx-dock-bottom')).toBeNull();
		expect(document.documentElement.style.getPropertyValue('--xrx-dock-bottom-offset')).toBe('');
		expect(screen.getByText('Home')).toBeInTheDocument();
	});

	it('orchestrates full async lifecycle inside LoadingState (loading -> error -> empty -> ready) via JSX slots, component refs, and data prop', () => {
		const onRetry = vi.fn();

		function AsyncLifecycleHarness() {
			const [mode, setMode] = useState<'loading' | 'error' | 'empty' | 'ready'>('loading');
			const data = mode === 'loading' ? null : mode === 'empty' ? [] : ['node-1'];
			const err = mode === 'error' ? <ErrorState blame="server" title="Cluster unreachable" onRetry={onRetry} /> : null;

			return (
				<div>
					<button type="button" onClick={() => setMode('error')}>
						Set Error
					</button>
					<button type="button" onClick={() => setMode('empty')}>
						Set Empty
					</button>
					<button type="button" onClick={() => setMode('ready')}>
						Set Ready
					</button>

					<LoadingState data={data} error={err} empty={EmptyState}>
						<div>Active Node List</div>
					</LoadingState>
				</div>
			);
		}

		const { container } = render(<AsyncLifecycleHarness />);

		// 1. data === null -> skeleton loading (never flashes EmptyState!)
		expect(container.querySelector('[data-loading-state="loading"]')).toHaveAttribute('aria-busy', 'true');
		expect(screen.queryByText('Nothing here yet')).not.toBeInTheDocument();

		// 2. Error takes priority over empty/children
		fireEvent.click(screen.getByRole('button', { name: 'Set Error' }));
		expect(container.querySelector('[data-loading-state="error"]')).toBeInTheDocument();
		expect(screen.getByText('Cluster unreachable')).toBeInTheDocument();
		fireEvent.click(screen.getByRole('button', { name: /Try again/i }));
		expect(onRetry).toHaveBeenCalledTimes(1);

		// 3. data === [] with no error -> renders EmptyState component
		fireEvent.click(screen.getByRole('button', { name: 'Set Empty' }));
		expect(container.querySelector('[data-loading-state="empty"]')).toBeInTheDocument();
		expect(screen.getByText('Nothing here yet')).toBeInTheDocument();

		// 4. data populated -> renders ready children
		fireEvent.click(screen.getByRole('button', { name: 'Set Ready' }));
		expect(container.querySelector('[data-loading-state="ready"]')).toBeInTheDocument();
		expect(screen.getByText('Active Node List')).toBeInTheDocument();
	});

	it('keeps live children interactive during background refresh and bridges LoadingState refreshing to RefreshProvider & HeaderRefreshButton', () => {
		function BgRefreshHarness() {
			const [refreshing, setRefreshing] = useState(false);
			return (
				<RefreshProvider>
					<HeaderRefreshButton />
					<button type="button" onClick={() => setRefreshing((v) => !v)}>
						Toggle Bg Refresh
					</button>
					<LoadingState loading={false} refreshing={refreshing} refreshLabel="nodes:sync">
						<div>Live Cluster Table</div>
					</LoadingState>
				</RefreshProvider>
			);
		}

		const { container } = render(<BgRefreshHarness />);
		const refreshBtn = screen.getByRole('button', { name: 'Refresh data' });
		expect(refreshBtn).toHaveAttribute('data-refreshing', 'false');

		fireEvent.click(screen.getByRole('button', { name: 'Toggle Bg Refresh' }));
		// Live content stays visible (not aria-busy skeleton!) while background refresh hairline & header button activate
		expect(container.querySelector('[data-loading-state="refreshing"]')).not.toHaveAttribute('aria-busy');
		expect(container.querySelector('[data-xrx-bg-refresh]')).toBeInTheDocument();
		expect(screen.getByText('Live Cluster Table')).toBeInTheDocument();
		expect(refreshBtn).toHaveAttribute('data-refreshing', 'true');
	});

	it('supports CommandPalette grouped listbox filtering, ArrowDown/Up/Enter/Escape navigation, and live status feedback', async () => {
		const onCopy = vi.fn(() => 'Copied dummi@dummi.me');
		const onNavigate = vi.fn();
		const onClose = vi.fn();

		function PaletteHarness() {
			const [open, setOpen] = useState(true);
			return (
				<CommandPalette
					variant="inline"
					open={open}
					onOpenChange={setOpen}
					onClose={onClose}
					onNavigate={onNavigate}
					items={[
						{ id: 'home', group: 'Navigation', label: 'Home', subtitle: 'Back to overview', href: '/' },
						{ id: 'games', group: 'Navigation', label: 'Game Vault', subtitle: 'Personal reviews', href: '/games' },
						{ id: 'locked', group: 'Actions', label: 'Locked Action', disabled: true, onSelect: () => 'Should not run' },
						{ id: 'copy', group: 'Actions', label: 'Copy Email', keywords: 'mail contact', shortcut: 'Alt + C', onSelect: onCopy },
					]}
				/>
			);
		}

		render(<PaletteHarness />);
		const input = screen.getByRole('combobox', { name: 'Command palette' });
		expect(screen.getByRole('listbox', { name: 'Command palette' })).toBeInTheDocument();
		expect(screen.getByRole('group', { name: 'Navigation' })).toBeInTheDocument();
		expect(screen.getByRole('group', { name: 'Actions' })).toBeInTheDocument();

		// ArrowDown moves selection to Game Vault, ArrowDown skips disabled Locked Action -> Copy Email
		fireEvent.keyDown(input, { key: 'ArrowDown' });
		expect(screen.getByRole('option', { name: /Game Vault/i })).toHaveAttribute('aria-selected', 'true');
		fireEvent.keyDown(input, { key: 'ArrowDown' });
		expect(screen.getByRole('option', { name: /Copy Email/i })).toHaveAttribute('aria-selected', 'true');

		// Enter executes Copy Email and shows status feedback
		await act(async () => {
			fireEvent.keyDown(input, { key: 'Enter' });
		});
		expect(onCopy).toHaveBeenCalledTimes(1);
		expect(screen.getByRole('status')).toHaveTextContent('Copied dummi@dummi.me');

		// Search filters by keywords and shows EmptyState when unmatched
		fireEvent.change(input, { target: { value: 'mail' } });
		expect(screen.getAllByRole('option')).toHaveLength(1);
		expect(screen.getByRole('option', { name: /Copy Email/i })).toBeInTheDocument();

		fireEvent.change(input, { target: { value: 'zzzzz' } });
		expect(screen.getByText('No commands for "zzzzz"')).toBeInTheDocument();

		// Escape closes inline palette
		fireEvent.keyDown(input, { key: 'Escape' });
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('wires deterministic tab id and aria-controls via idPrefix and per-tab panelId on Tabs', () => {
		render(
			<div>
				<Tabs
					idPrefix="studio"
					activeTab="details"
					onChange={() => {}}
					tabs={[
						{ id: 'details', label: 'Details' },
						{ id: 'artwork', label: 'Artwork', panelId: 'custom-art-panel' },
					]}
				/>
				<div id="studio-panel-details" role="tabpanel" aria-labelledby="studio-tab-details">
					Details body
				</div>
				<div id="custom-art-panel" role="tabpanel" aria-labelledby="studio-tab-artwork" hidden>
					Artwork body
				</div>
			</div>
		);

		const detailsTab = screen.getByRole('tab', { name: 'Details' });
		const artworkTab = screen.getByRole('tab', { name: 'Artwork' });
		expect(detailsTab).toHaveAttribute('id', 'studio-tab-details');
		expect(detailsTab).toHaveAttribute('aria-controls', 'studio-panel-details');
		expect(artworkTab).toHaveAttribute('id', 'studio-tab-artwork');
		expect(artworkTab).toHaveAttribute('aria-controls', 'custom-art-panel');
	});

	it('collapses horizontal Tabs into a Selector when container width is narrower than scrollWidth', () => {
		const onChange = vi.fn();
		const origClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
		const origScrollWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth');
		let mockClientWidth = 220;

		Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
			configurable: true,
			get() {
				return mockClientWidth;
			},
		});
		Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
			configurable: true,
			get() {
				return this.getAttribute('role') === 'tablist' ? 380 : mockClientWidth;
			},
		});

		try {
			const { container, rerender } = render(
				<Tabs
					activeTab="showcase"
					onChange={onChange}
					tabs={[
						{ id: 'showcase', label: 'Showcase' },
						{ id: 'playground', label: 'Playground' },
						{ id: 'docs', label: 'Documentation' },
					]}
				/>
			);

			expect(container.querySelector('[data-xrx-tabs-collapsed="true"]')).toBeInTheDocument();
			expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
			expect(screen.getByRole('button', { name: 'Showcase' })).toBeInTheDocument();

			fireEvent.click(screen.getByRole('button', { name: 'Showcase' }));
			fireEvent.click(screen.getByText('Documentation'));
			expect(onChange).toHaveBeenCalledWith('docs');

			// Opting out keeps the tablist rendered
			rerender(
				<Tabs
					collapseToSelector={false}
					activeTab="showcase"
					onChange={onChange}
					tabs={[
						{ id: 'showcase', label: 'Showcase' },
						{ id: 'playground', label: 'Playground' },
						{ id: 'docs', label: 'Documentation' },
					]}
				/>
			);
			expect(screen.getByRole('tablist')).toBeInTheDocument();
			expect(container.querySelector('[data-xrx-tabs-collapsed="true"]')).not.toBeInTheDocument();

			// Restore wide viewport -> expands back to tablist
			mockClientWidth = 480;
			rerender(
				<Tabs
					activeTab="showcase"
					onChange={onChange}
					tabs={[
						{ id: 'showcase', label: 'Showcase' },
						{ id: 'playground', label: 'Playground' },
						{ id: 'docs', label: 'Documentation' },
					]}
				/>
			);
			expect(screen.getByRole('tablist')).toBeInTheDocument();
		} finally {
			if (origClientWidth) Object.defineProperty(HTMLElement.prototype, 'clientWidth', origClientWidth);
			if (origScrollWidth) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', origScrollWidth);
		}
	});

	it('ignores transient scrollWidth overshoot from active tab indicators when measuring Tabs collapse width', () => {
		const origClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
		const origScrollWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth');
		const origGetRect = HTMLElement.prototype.getBoundingClientRect;

		Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
			configurable: true,
			get() {
				return 960;
			},
		});
		// Simulate Framer Motion layoutId overshoot inflating tablist.scrollWidth beyond clientWidth
		Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
			configurable: true,
			get() {
				return this.getAttribute('role') === 'tablist' ? 1020 : 960;
			},
		});
		HTMLElement.prototype.getBoundingClientRect = function () {
			if (this.tagName === 'SPAN') {
				return { width: 80, height: 16, top: 0, left: 0, right: 80, bottom: 16, x: 0, y: 0, toJSON: () => {} } as DOMRect;
			}
			return origGetRect.call(this);
		};

		try {
			const { container } = render(
				<Tabs
					activeTab="docs"
					onChange={() => {}}
					tabs={[
						{ id: 'showcase', label: 'Showcase' },
						{ id: 'playground', label: 'Playground' },
						{ id: 'docs', label: 'Documentation' },
					]}
				/>
			);

			expect(container.querySelector('[data-xrx-tabs-collapsed="true"]')).not.toBeInTheDocument();
			expect(screen.getByRole('tablist')).toBeInTheDocument();
		} finally {
			HTMLElement.prototype.getBoundingClientRect = origGetRect;
			if (origClientWidth) Object.defineProperty(HTMLElement.prototype, 'clientWidth', origClientWidth);
			if (origScrollWidth) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', origScrollWidth);
		}
	});

	it('renders inline diagnostics on CodeBlock tabs, gutter lines, and offending tokens', () => {
		const { container } = render(
			<CodeBlock
				edit
				index
				tabs={[
					{
						id: 'demo',
						label: 'Demo.tsx',
						language: 'tsx',
						code: 'function Demo() {\n\treturn <Input value={nul} />;\n}',
						diagnostics: [{ line: 2, column: 23, length: 3, message: 'nul is not defined' }],
					},
				]}
			/>
		);

		expect(container.querySelector('[data-code-diagnostic-dot="error"]')).toBeInTheDocument();
		expect(container.querySelector('[data-code-diagnostic-line="2"]')).toBeInTheDocument();
		expect(container.querySelector('[data-code-diagnostic-message="2"]')).toHaveTextContent('← nul is not defined');
		expect(container.querySelector('[data-code-diagnostic-token="2"]')).toHaveTextContent('nul');
		expect(container.querySelector('[data-codeblock-shape]')).toBeInTheDocument();
	});

	it('applies 9-shape inheritance and aria-pressed mode buttons on Markdown', () => {
		const { container } = render(<Markdown editable defaultMode="split" shape="chamfer" value={'| A | B |\n| - | - |\n| 1 | 2 |'} />);
		const root = container.querySelector('[data-markdown-shape="chamfer"]') as HTMLElement;
		expect(root).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Split' })).toHaveAttribute('aria-pressed', 'true');
		expect(screen.getByRole('button', { name: 'Write' })).toHaveAttribute('aria-pressed', 'false');
		expect(screen.getByRole('button', { name: 'Split' }).className).toContain('[corner-shape:bevel]');
	});

	it('renders Drawer edgeHandle, opens dialog from side, renders h2 title, and closes via Escape or backdrop', () => {
		function DrawerHarness() {
			const [open, setOpen] = useState(false);
			return (
				<Drawer open={open} onOpenChange={setOpen} side="right" edgeHandle edgeHandleLabel="Customize" title="Customize" description="Theme options">
					<span>Drawer content</span>
				</Drawer>
			);
		}

		render(<DrawerHarness />);
		const handle = screen.getByRole('button', { name: 'Customize' });
		expect(document.querySelector('[data-xrx-drawer-edge-handle="right"]')).toBeInTheDocument();
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

		fireEvent.click(handle);
		const drawerDialog = screen.getByRole('dialog');
		expect(drawerDialog).toHaveAttribute('data-xrx-drawer', 'right');
		expect(drawerDialog.className).toContain('bg-(--background)');
		expect(drawerDialog.className).not.toContain('backdrop-blur');
		expect(drawerDialog.className).not.toContain('corner-shape');
		expect(drawerDialog.className.match(/inset-y-0/g)?.length).toBe(1);
		expect(screen.getByRole('heading', { level: 2, name: 'Customize' })).toBeInTheDocument();
		expect(screen.getByText('Drawer content')).toBeInTheDocument();

		fireEvent.keyDown(document, { key: 'Escape' });
		expect(document.querySelector('[data-xrx-drawer-edge-handle="right"]')).toBeInTheDocument();

		fireEvent.click(screen.getByRole('button', { name: 'Customize' }));
		expect(document.querySelector('[data-xrx-drawer-edge-handle="right"]')).not.toBeInTheDocument();
		const backdrop = document.querySelector('[data-xrx-drawer-backdrop]')!;
		expect(backdrop.className).toContain('bg-black/50');
		expect(backdrop.className).not.toContain('backdrop-blur');
		fireEvent.click(backdrop);
		expect(document.querySelector('[data-xrx-drawer-edge-handle="right"]')).toBeInTheDocument();
	});

	it('renders Drawer mode="docked" inline like AppShell Sidebar with collapse rail toggle and no backdrop', () => {
		function DockedHarness() {
			const [open, setOpen] = useState(true);
			return (
				<div className="flex">
					<main>Workspace</main>
					<Drawer
						open={open}
						onOpenChange={setOpen}
						mode="docked"
						side="right"
						collapsible
						title="Inspector"
						collapsedContent={<span>Icons</span>}
					>
						<span>Full details</span>
					</Drawer>
				</div>
			);
		}

		render(<DockedHarness />);
		const drawer = document.querySelector('[data-xrx-drawer-mode="docked"]');
		expect(drawer).toBeInTheDocument();
		expect(document.querySelector('[data-xrx-drawer-backdrop]')).toBeNull();
		expect(screen.getByText('Full details')).toBeInTheDocument();

		fireEvent.click(screen.getByRole('button', { name: 'Collapse panel' }));
		expect(drawer).toHaveAttribute('data-xrx-drawer-collapsed', 'true');
		expect(screen.getByText('Icons')).toBeInTheDocument();
		expect(screen.queryByText('Full details')).not.toBeInTheDocument();

		fireEvent.click(screen.getByRole('button', { name: 'Expand panel' }));
		expect(drawer).not.toHaveAttribute('data-xrx-drawer-collapsed');
		expect(screen.getByText('Full details')).toBeInTheDocument();
	});

	it('supports sidebarMode="close" and "hidden" cleanly with edge handle reopen and no desktop X row when header is visible', () => {
		const { rerender } = render(
			<AppShell
				sidebarMode="close"
				sidebarEdgeHandle
				navItems={[
					{ id: 'home', label: 'Home' },
					{ id: 'settings', label: 'Settings' },
				]}
				activeNavId="home"
			>
				<span>Canvas</span>
			</AppShell>
		);

		const sidebar = document.querySelector('[data-xrx-sidebar]') as HTMLElement;
		const sidebarBackdrop = document.querySelector('[data-xrx-sidebar-backdrop]') as HTMLElement;
		expect(sidebar).not.toHaveAttribute('data-xrx-sidebar-closed');
		expect(sidebar.className).toContain('inset-y-0');
		expect(sidebar.style.transitionProperty).toContain('translate');
		expect(sidebar.style.transitionProperty).toContain('transform');
		expect(sidebarBackdrop.className).toContain('bg-black/50');
		expect(sidebarBackdrop.className).not.toContain('backdrop-blur');

		// Single header button toggles open <-> closed cleanly (no awkward desktop X row inside sidebar)
		fireEvent.click(screen.getByRole('button', { name: 'Close sidebar' }));
		expect(sidebar).toHaveAttribute('data-xrx-sidebar-closed', 'true');
		expect(document.querySelector('[data-xrx-sidebar-edge-handle="left"]')).toBeInTheDocument();

		// Reopen from edge handle
		fireEvent.click(document.querySelector('[data-xrx-sidebar-edge-handle="left"] button')!);
		expect(sidebar).not.toHaveAttribute('data-xrx-sidebar-closed');

		// Hidden omits sidebar & toggle completely
		rerender(
			<AppShell
				sidebarMode="hidden"
				navItems={[{ id: 'home', label: 'Home' }]}
				activeNavId="home"
			>
				<span>Canvas</span>
			</AppShell>
		);
		expect(document.querySelector('[data-xrx-sidebar]')).toBeNull();
		expect(document.querySelector('[data-xrx-sidebar-toggle]')).toBeNull();
	});

	it('renders Terminal lines, search filter, wrap toggle, and interactive command history', () => {
		const onCommand = vi.fn();
		const onClear = vi.fn();
		render(
			<Terminal
				title="Deploy Logs"
				cwd="~/apps/panel"
				status="running"
				searchable
				clearable
				interactive
				showLineNumbers
				onCommand={onCommand}
				onClear={onClear}
				lines={[
					{ id: '1', type: 'command', text: 'pnpm build' },
					{ id: '2', type: 'success', text: 'Build complete' },
					{ id: '3', type: 'stderr', text: 'Warning: cache miss' },
				]}
			/>
		);

		expect(screen.getByRole('region', { name: 'Deploy Logs' })).toBeInTheDocument();
		expect(screen.getByText('Running')).toBeInTheDocument();
		expect(screen.getByText('Build complete')).toBeInTheDocument();

		// Search filter
		fireEvent.click(screen.getByRole('button', { name: 'Filter terminal output' }));
		fireEvent.change(screen.getByRole('searchbox', { name: 'Filter lines' }), { target: { value: 'cache' } });
		expect(screen.getByText('Warning: cache miss')).toBeInTheDocument();
		expect(screen.queryByText('Build complete')).not.toBeInTheDocument();

		// Interactive command submission + ArrowUp history
		const cmdInput = screen.getByRole('textbox', { name: 'Terminal command' });
		fireEvent.change(cmdInput, { target: { value: 'git status' } });
		fireEvent.keyDown(cmdInput, { key: 'Enter' });
		expect(onCommand).toHaveBeenCalledWith('git status');
		expect(cmdInput).toHaveValue('');

		fireEvent.keyDown(cmdInput, { key: 'ArrowUp' });
		expect(cmdInput).toHaveValue('git status');

		fireEvent.click(screen.getByRole('button', { name: 'Clear terminal' }));
		expect(onClear).toHaveBeenCalledTimes(1);
	});

	it('renders FileTree with folder expand/collapse, search auto-expand, git badges, and keyboard navigation', () => {
		const onSelect = vi.fn();
		render(
			<FileTree
				title="Workspace"
				searchable
				onSelect={onSelect}
				nodes={[
					{
						id: 'src',
						name: 'src',
						type: 'folder',
						children: [
							{ id: 'index', name: 'index.ts', type: 'file', status: 'modified' },
							{ id: 'app', name: 'App.tsx', type: 'file', status: 'added' },
						],
					},
					{ id: 'pkg', name: 'package.json', type: 'file' },
				]}
			/>
		);

		expect(screen.getByRole('tree', { name: 'File tree' })).toBeInTheDocument();
		expect(screen.queryByText('index.ts')).not.toBeInTheDocument();

		// Expand via ArrowRight
		const srcItem = screen.getByRole('treeitem', { name: /src/ });
		fireEvent.keyDown(srcItem, { key: 'ArrowRight' });
		expect(screen.getByText('index.ts')).toBeInTheDocument();
		expect(screen.getByText('M')).toBeInTheDocument();

		// Move down and select file
		fireEvent.keyDown(srcItem, { key: 'ArrowDown' });
		const indexItem = screen.getByRole('treeitem', { name: /index\.ts/ });
		fireEvent.click(indexItem);
		expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'index', name: 'index.ts' }));

		// Search auto-expands ancestors even when collapsed
		fireEvent.keyDown(srcItem, { key: 'ArrowLeft' });
		expect(screen.queryByText('App.tsx')).not.toBeInTheDocument();
		fireEvent.change(screen.getByRole('searchbox', { name: 'Filter files' }), { target: { value: 'App.tsx' } });
		expect(screen.getByText('App.tsx')).toBeInTheDocument();
	});

	it('supports Terminal ANSI colors, fill mode, header slots, hover line/group copy, and plain search', async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

		const { container } = render(
			<Terminal
				title="Live Logs"
				fill
				ansi
				searchable
				headerSlot={<span data-testid="switcher">Process | Deploy</span>}
				headerActions={<button type="button">Download</button>}
				lines={[
					{ id: 'a1', type: 'stdout', text: '\x1b[32mREADY\x1b[0m server listening' },
					{ id: 'g1', type: 'stderr', groupId: 'stack-1', text: '\x1b[1;38;2;248;113;113mTypeError:\x1b[0m boom' },
					{ id: 'g2', type: 'stderr', groupId: 'stack-1', text: '  at handler (index.ts:12)' },
				]}
			/>
		);

		const root = container.querySelector('[data-xrx-terminal]');
		expect(root?.getAttribute('data-fill')).toBe('true');
		expect(screen.getByTestId('switcher')).toHaveTextContent('Process | Deploy');
		expect(screen.getByRole('button', { name: 'Download' })).toBeInTheDocument();

		const readySpan = screen.getByText('READY');
		expect(readySpan.style.color).toBe('rgb(34, 197, 94)');
		expect(container.textContent).not.toContain('\x1b[');

		const groupEl = container.querySelector('[data-line-group="stack-1"]');
		expect(groupEl).not.toBeNull();

		// Hover copy button on grouped stack copies both lines without ANSI escapes
		await act(async () => {
			fireEvent.click(screen.getByRole('button', { name: 'Copy grouped lines' }));
		});
		expect(writeText).toHaveBeenCalledWith('TypeError: boom\n  at handler (index.ts:12)');

		// Search matches ANSI-stripped text
		fireEvent.click(screen.getByRole('button', { name: 'Filter terminal output' }));
		fireEvent.change(screen.getByRole('searchbox', { name: 'Filter lines' }), { target: { value: 'READY server' } });
		expect(screen.getByText('READY')).toBeInTheDocument();
		expect(screen.queryByText('TypeError:')).not.toBeInTheDocument();
	});

	it('supports FileTree lazy folder loading spinner, sibling renderActions without bubbling, and onContextMenu', () => {
		const onSelect = vi.fn();
		const onDelete = vi.fn();
		const onContextMenu = vi.fn();
		render(
			<FileTree
				title="Panel Files"
				onSelect={onSelect}
				onContextMenu={onContextMenu}
				renderActions={(node) => (
					<button type="button" aria-label={`Delete ${node.name}`} onClick={() => onDelete(node.id)}>
						Del
					</button>
				)}
				nodes={[
					{ id: 'remote', name: 'remote', type: 'folder', loading: true },
					{ id: 'env', name: '.env', type: 'file' },
				]}
			/>
		);

		const remoteItem = screen.getByRole('treeitem', { name: /remote/ });
		expect(remoteItem.getAttribute('aria-busy')).toBe('true');
		expect(remoteItem.getAttribute('data-node-loading')).toBe('true');
		expect(screen.getByLabelText('Loading folder')).toBeInTheDocument();

		// Action click does not trigger node selection
		fireEvent.click(screen.getByRole('button', { name: 'Delete .env' }));
		expect(onDelete).toHaveBeenCalledWith('env');
		expect(onSelect).not.toHaveBeenCalled();

		// Context menu fires with node metadata
		const envItem = screen.getByRole('treeitem', { name: /\.env/ });
		fireEvent.contextMenu(envItem);
		expect(onContextMenu).toHaveBeenCalledWith(expect.objectContaining({ id: 'env', name: '.env' }), expect.any(Object));
	});

	it('applies bevel/chamfer corner-shape concentrically on Modal and suppresses spurious onCancel on programmatic close', () => {
		const onConfirm = vi.fn();
		const onCancel = vi.fn();

		function ConfirmCloseHarness() {
			const [open, setOpen] = useState(true);
			return (
				<Modal
					variant="confirm"
					shape="bevel"
					accent="warning"
					open={open}
					onCancel={onCancel}
					title="Restart node?"
					description="Applies pending config."
					onConfirm={() => {
						onConfirm();
						setOpen(false);
					}}
				/>
			);
		}

		const { container, rerender } = render(<ConfirmCloseHarness />);
		const dialog = container.querySelector('dialog.xrx-dialog') as HTMLDialogElement;
		expect(dialog).toHaveAttribute('data-modal-shape', 'bevel');
		const surface = dialog.querySelector('.xrx-overlay-surface') as HTMLElement;
		expect(surface.className).toContain('[corner-shape:bevel]');
		expect(surface.style.getPropertyValue('--xrx-inner-radius')).toBe('0.5rem');

		fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
		expect(onConfirm).toHaveBeenCalledTimes(1);
		expect(onCancel).not.toHaveBeenCalled();

		// Chamfer also applies bevel geometry and concentric inner radius
		rerender(<Modal variant="confirm" shape="chamfer" open title="Chamfer" description="Geometry test" onConfirm={onConfirm} />);
		const chamferDialog = container.querySelector('dialog.xrx-dialog') as HTMLDialogElement;
		expect(chamferDialog).toHaveAttribute('data-modal-shape', 'chamfer');
		expect((chamferDialog.querySelector('.xrx-overlay-surface') as HTMLElement).className).toContain('[corner-shape:bevel]');
	});

	it('applies uniform bevel/chamfer shapes across CommandPalette panel, icon boxes, and focusable showSearch={false} container', () => {
		const { container, rerender } = render(
			<CommandPalette
				variant="inline"
				shape="chamfer"
				showSearch={false}
				items={[{ id: 'home', label: 'Home', icon: <span>H</span> }]}
			/>
		);

		const palette = container.querySelector('[data-command-palette="inline"]') as HTMLElement;
		expect(palette).toHaveAttribute('data-command-palette-shape', 'chamfer');
		expect(palette).toHaveAttribute('tabindex', '0');
		expect(palette.className).toContain('[corner-shape:bevel]');
		expect(palette.className).not.toContain('rounded-tl-none');
		const iconBox = palette.querySelector('span[aria-hidden="true"]') as HTMLElement;
		expect(iconBox.className).toContain('[corner-shape:bevel]');

		rerender(
			<CommandPalette
				variant="inline"
				shape="pill"
				showSearch={true}
				items={[{ id: 'home', label: 'Home', icon: <span>H</span> }]}
			/>
		);
		const pillIconBox = container.querySelector('[data-command-palette="inline"] span[aria-hidden="true"]') as HTMLElement;
		expect(pillIconBox.className).toContain('rounded-full');
	});

	it('applies uniform chamfer bevel geometry, ariaLabel, and tabular-nums count pills on Tabs', () => {
		render(
			<Tabs
				ariaLabel="Cluster tabs"
				shape="chamfer"
				activeTab="services"
				onChange={() => {}}
				tabs={[
					{ id: 'overview', label: 'Overview' },
					{ id: 'services', label: 'Services', count: 12 },
				]}
			/>
		);

		const tablist = screen.getByRole('tablist', { name: 'Cluster tabs' });
		expect(tablist).toHaveAttribute('data-tabs-shape', 'chamfer');
		expect(tablist.className).toContain('[corner-shape:bevel]');
		expect(tablist.className).not.toContain('rounded-tl-none');
		expect(screen.getByText('12').className).toContain('tabular-nums');
	});

	it('applies 9-shape concentric corner geometry on Breadcrumbs nav and buttons', () => {
		const { container, rerender } = render(
			<Breadcrumbs
				shape="chamfer"
				items={[
					{ label: 'Home', onClick: () => {} },
					{ label: 'Panel' },
				]}
			/>
		);

		const nav = container.querySelector('nav[aria-label="Breadcrumb"]') as HTMLElement;
		expect(nav).toHaveAttribute('data-breadcrumbs-shape', 'chamfer');
		expect(nav.className).toContain('[corner-shape:bevel]');
		expect(screen.getByRole('button', { name: 'Home' }).className).toContain('[corner-shape:bevel]');

		rerender(
			<Breadcrumbs
				shape="pill"
				items={[
					{ label: 'Home', onClick: () => {} },
					{ label: 'Panel' },
				]}
			/>
		);
		expect(nav.className).toContain('rounded-full');
		expect(screen.getByRole('button', { name: 'Home' }).className).toContain('rounded-full');
	});

	it('renders nested AppShell sidebar children with sibling expand toggle, defaultExpanded, and keyboard traversal', () => {
		const onSelectNav = vi.fn();

		render(
			<AppShell
				activeNavId="overview"
				onSelectNav={onSelectNav}
				navItems={[
					{ id: 'overview', label: 'Overview', category: 'Main' },
					{
						id: 'servers',
						label: 'Servers',
						category: 'Main',
						children: [
							{ id: 'srv-three', label: 'THREE-DUMMI' },
							{ id: 'srv-lynx', label: 'LYNX' },
						],
					},
					{
						id: 'archived',
						label: 'Archived',
						category: 'Main',
						defaultExpanded: false,
						children: [{ id: 'srv-old', label: 'OLD-NODE' }],
					},
				]}
			>
				<div>Content</div>
			</AppShell>
		);

		// Default expanded shows children under Servers with no nested buttons
		const serversBtn = screen.getByRole('button', { name: 'Servers' });
		const collapseBtn = screen.getByRole('button', { name: 'Collapse Servers' });
		expect(serversBtn.querySelector('button')).toBeNull();
		expect(collapseBtn).toHaveAttribute('aria-expanded', 'true');
		expect(screen.getByRole('button', { name: 'THREE-DUMMI' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'LYNX' })).toBeInTheDocument();

		// defaultExpanded=false keeps Archived folded initially
		expect(screen.queryByRole('button', { name: 'OLD-NODE' })).not.toBeInTheDocument();

		// Clicking Collapse hides children cleanly
		fireEvent.click(collapseBtn);
		expect(screen.queryByRole('button', { name: 'THREE-DUMMI' })).not.toBeInTheDocument();

		// Alt+ArrowDown from Overview goes to Servers, then into THREE-DUMMI after unfolding
		fireEvent.keyDown(window, { key: 'ArrowDown', altKey: true });
		expect(onSelectNav).toHaveBeenLastCalledWith('servers');
	});

	it('auto-expands collapsed parent item when stepping into a nested child with Alt+ArrowDown', () => {
		const onSelectNav = vi.fn();
		render(
			<AppShell
				activeNavId="archived"
				onSelectNav={onSelectNav}
				navItems={[
					{
						id: 'archived',
						label: 'Archived',
						defaultExpanded: false,
						children: [{ id: 'srv-old', label: 'OLD-NODE' }],
					},
				]}
			>
				<div>Content</div>
			</AppShell>
		);

		expect(screen.queryByRole('button', { name: 'OLD-NODE' })).not.toBeInTheDocument();
		fireEvent.keyDown(window, { key: 'ArrowDown', altKey: true });
		expect(onSelectNav).toHaveBeenCalledWith('srv-old');
		expect(screen.getByRole('button', { name: 'OLD-NODE' })).toBeInTheDocument();
	});

	it('supports generic CommandPalette filter chips for query prefixes, toggle filters, Backspace pop, and onFilterSelect cancellation', () => {
		const onFilterSelect = vi.fn((filter: { id: string }) => {
			if (filter.id === 'blocked') return false;
		});

		render(
			<CommandPalette
				variant="inline"
				open
				onFilterSelect={onFilterSelect}
				filters={[
					{ id: 'site-prefix', label: 'site:', prefix: 'site:' },
					{ id: 'servers', label: 'Servers', count: 2 },
					{ id: 'blocked', label: 'Blocked' },
				]}
				items={[
					{ id: 's1', label: 'THREE-DUMMI', group: 'Servers', keywords: ['site:home', 'os:windows'] },
					{ id: 's2', label: 'LYNX', group: 'Servers', keywords: ['site:lab', 'os:linux'] },
					{ id: 'a1', label: 'Settings', group: 'System', keywords: ['preferences'] },
				]}
			/>
		);

		// Toggle chip filters items by group/keywords
		const serversChip = screen.getByRole('button', { name: /Servers/i });
		fireEvent.click(serversChip);
		expect(serversChip).toHaveAttribute('aria-pressed', 'true');
		expect(screen.getByRole('option', { name: /THREE-DUMMI/i })).toBeInTheDocument();
		expect(screen.queryByRole('option', { name: /Settings/i })).not.toBeInTheDocument();

		// Backspace on empty search pops active toggle filter
		const input = screen.getByRole('combobox');
		fireEvent.keyDown(input, { key: 'Backspace' });
		expect(serversChip).toHaveAttribute('aria-pressed', 'false');
		expect(screen.getByRole('option', { name: /Settings/i })).toBeInTheDocument();

		// Prefix chip inserts prefix without hiding results for empty trailing 'site:'
		const prefixChip = screen.getByRole('button', { name: 'site:' });
		fireEvent.click(prefixChip);
		expect(input).toHaveValue('site:');
		expect(prefixChip).toHaveAttribute('aria-pressed', 'true');
		expect(screen.getByRole('option', { name: /THREE-DUMMI/i })).toBeInTheDocument();

		// Completing prefix narrows matches accurately
		fireEvent.change(input, { target: { value: 'site:lab' } });
		expect(screen.getByRole('option', { name: /LYNX/i })).toBeInTheDocument();
		expect(screen.queryByRole('option', { name: /THREE-DUMMI/i })).not.toBeInTheDocument();

		// onFilterSelect returning false prevents toggling
		const blockedChip = screen.getByRole('button', { name: 'Blocked' });
		fireEvent.click(blockedChip);
		expect(blockedChip).toHaveAttribute('aria-pressed', 'false');
	});

	it('renders all 14 new HeaderWindowControls styles, alignment="vertical", collapsible dot expand, and all 10 opt-in actions', () => {
		const styles = ['chamfer', 'led', 'tab', 'keycap', 'slanted', 'hex', 'cli', 'notch', 'inline', 'chip', 'endcap', 'corner-notch', 'split'] as const;
		for (const style of styles) {
			const { container, unmount } = render(<HeaderWindowControls isApp effectiveControls={style} />);
			const root = container.querySelector(`[data-window-controls="${style}"]`);
			expect(root).not.toBeNull();
			expect(screen.getByRole('button', { name: 'Minimize' })).toBeInTheDocument();
			expect(screen.getByRole('button', { name: 'Maximize' })).toBeInTheDocument();
			expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
			if (style === 'chamfer' || style === 'hex') {
				expect(root?.querySelectorAll('polygon').length).toBeGreaterThanOrEqual(style === 'hex' ? 6 : 3);
			}
			if (style === 'slanted') {
				expect(screen.getByRole('button', { name: 'Close' }).className).toContain('-skew-x-12');
			}
			if (style === 'cli') {
				expect(root?.textContent).toContain('[_]');
				expect(root?.textContent).toContain('[#]');
			}
			if (style === 'notch') {
				expect(root?.querySelectorAll('path').length).toBeGreaterThanOrEqual(1);
			}
			unmount();
		}

		// alignment="vertical" stacks any style in reverse order (Close at top)
		for (const style of ['tab', 'chip', 'endcap', 'led', 'notch', 'circle', 'corner-notch', 'split'] as const) {
			const { container, unmount } = render(<HeaderWindowControls isApp effectiveControls={style} alignment="vertical" />);
			const root = container.querySelector(`[data-window-controls="${style}"]`) as HTMLElement;
			expect(root).toHaveAttribute('data-alignment', 'vertical');
			const targetClass = style === 'notch' ? (root.querySelector('div')?.className ?? '') : root.className;
			expect(targetClass).toContain('flex-col-reverse');
			unmount();
		}

		// Unpinned Pin icon must stay hidden (opacity-0, no leaked opacity-85) in proximity-reveal style (led)
		const proximityTest = render(<HeaderWindowControls isApp showPin effectiveControls="led" />);
		const pinSvg = screen.getByRole('button', { name: 'Pin window on top' }).querySelector('svg');
		expect(pinSvg?.getAttribute('class') ?? '').toContain('opacity-0');
		expect(pinSvg?.getAttribute('class') ?? '').not.toContain('opacity-85');
		proximityTest.unmount();

		// collapsible="ribbon" collapses any style into hairline dashes and expands in place on hover/focus/click
		const ribbonTest = render(<HeaderWindowControls isApp collapsible="ribbon" showDock effectiveControls="circle" />);
		const ribbonWrapper = ribbonTest.container.querySelector('[data-window-controls-collapsible]') as HTMLElement;
		expect(ribbonWrapper).toHaveAttribute('data-collapsible-variant', 'ribbon');
		expect(ribbonWrapper).toHaveAttribute('data-expanded', 'false');
		const ribbonNode = screen.getByRole('button', { name: 'Expand window controls' });
		expect(ribbonNode.querySelectorAll('span[aria-hidden="true"]').length).toBe(4);
		fireEvent.mouseEnter(ribbonWrapper);
		expect(ribbonWrapper).toHaveAttribute('data-expanded', 'true');
		fireEvent.keyDown(ribbonWrapper, { key: 'Escape' });
		expect(ribbonWrapper).toHaveAttribute('data-expanded', 'false');
		ribbonTest.unmount();

		// Universal custom Electron bridge prop (works without window.electron) + onMaximizedChange subscription
		const customMinimize = vi.fn();
		const customClose = vi.fn();
		let emitMax: ((max: boolean) => void) | undefined;
		const customBridge = {
			isXernerxDesktop: true,
			minimize: customMinimize,
			close: customClose,
			isMaximized: async () => false,
			onMaximizedChange: (cb: (max: boolean) => void) => {
				emitMax = cb;
				return () => {
					emitMax = undefined;
				};
			},
		};
		const origElectronForBridge = (window as unknown as { electron?: unknown }).electron;
		delete (window as unknown as { electron?: unknown }).electron;
		try {
			const bridgeTest = render(<HeaderWindowControls bridge={customBridge} />);
			fireEvent.click(screen.getByRole('button', { name: 'Minimize' }));
			expect(customMinimize).toHaveBeenCalledTimes(1);
			fireEvent.click(screen.getByRole('button', { name: 'Close' }));
			expect(customClose).toHaveBeenCalledTimes(1);
			expect(emitMax).toBeTypeOf('function');
			bridgeTest.unmount();
		} finally {
			(window as unknown as { electron?: unknown }).electron = origElectronForBridge;
		}

		// AppShell defaults windowControlsCollapsible to 'ribbon' when window.electron is present
		const origElectron = (window as unknown as { electron?: unknown }).electron;
		(window as unknown as { electron?: unknown }).electron = { isXernerxDesktop: true, minimize: vi.fn(), maximize: vi.fn(), close: vi.fn() };
		try {
			const shellTest = render(
				<AppShell headerRight={<button type="button">Search</button>}>
					<div>Body</div>
				</AppShell>
			);
			const shellCollapsible = shellTest.container.querySelector('[data-window-controls-collapsible]') as HTMLElement;
			expect(shellCollapsible).toHaveAttribute('data-collapsible-variant', 'ribbon');
			shellTest.unmount();
		} finally {
			(window as unknown as { electron?: unknown }).electron = origElectron;
		}

		// showDock exposes the quick snap/dock button in previews and cycles states without Electron bridge
		const dockTest = render(<HeaderWindowControls isApp showDock effectiveControls="tab" align="right" />);
		const dockBtn = screen.getByRole('button', { name: 'Dock window' });
		expect(dockBtn).toBeInTheDocument();
		expect(dockBtn.className).toContain('rounded-bl-[0.7rem]');
		fireEvent.click(dockBtn);
		expect(dockBtn.className).toContain('text-(--accent)');
		dockTest.unmount();

		// collapsible collapses any style into a single micro-dot node; hover+click pins cleanly without toggling shut
		const { container, unmount } = render(<HeaderWindowControls isApp collapsible effectiveControls="cli" />);
		const wrapper = container.querySelector('[data-window-controls-collapsible]') as HTMLElement;
		expect(wrapper).toHaveAttribute('data-expanded', 'false');
		const node = screen.getByRole('button', { name: 'Expand window controls' });
		expect(node).toHaveAttribute('aria-expanded', 'false');
		fireEvent.mouseEnter(wrapper);
		expect(wrapper).toHaveAttribute('data-expanded', 'true');
		fireEvent.click(node);
		fireEvent.mouseLeave(wrapper);
		expect(wrapper).toHaveAttribute('data-expanded', 'true');
		expect(screen.getByRole('button', { name: 'Collapse window controls' })).toHaveAttribute('aria-expanded', 'true');
		fireEvent.keyDown(wrapper, { key: 'Escape' });
		expect(wrapper).toHaveAttribute('data-expanded', 'false');
		unmount();

		// All 10 optional utility actions + Snap Layout picker
		const onPinChange = vi.fn();
		const onOpacityChange = vi.fn();
		const onShadeChange = vi.fn();
		const onFullscreenChange = vi.fn();
		const onSnapChange = vi.fn();
		const onPopoutChange = vi.fn();
		const onMoveDisplay = vi.fn();
		const onDuplicate = vi.fn();
		const onReload = vi.fn();
		const onMuteChange = vi.fn();
		render(
			<HeaderWindowControls
				isApp
				effectiveControls="chip"
				showPin
				showOpacity
				showShade
				showFullscreen
				showDock
				showSnapLayout
				showPopout
				showMoveDisplay
				showDuplicate
				showReload
				showMute
				onPinChange={onPinChange}
				onOpacityChange={onOpacityChange}
				onShadeChange={onShadeChange}
				onFullscreenChange={onFullscreenChange}
				onSnapChange={onSnapChange}
				onPopoutChange={onPopoutChange}
				onMoveDisplay={onMoveDisplay}
				onDuplicate={onDuplicate}
				onReload={onReload}
				onMuteChange={onMuteChange}
			/>
		);
		fireEvent.click(screen.getByRole('button', { name: 'Pin window on top' }));
		expect(onPinChange).toHaveBeenCalledWith(true);
		fireEvent.click(screen.getByRole('button', { name: 'Toggle ghost opacity' }));
		expect(onOpacityChange).toHaveBeenCalledWith(true);
		fireEvent.click(screen.getByRole('button', { name: 'Roll up window' }));
		expect(onShadeChange).toHaveBeenCalledWith(true);
		fireEvent.click(screen.getByRole('button', { name: 'Enter fullscreen' }));
		expect(onFullscreenChange).toHaveBeenCalledWith(true);
		fireEvent.click(screen.getByRole('button', { name: 'Pop out mini window' }));
		expect(onPopoutChange).toHaveBeenCalledWith(true);
		fireEvent.click(screen.getByRole('button', { name: 'Move to next display' }));
		expect(onMoveDisplay).toHaveBeenCalledTimes(1);
		fireEvent.click(screen.getByRole('button', { name: 'Duplicate window' }));
		expect(onDuplicate).toHaveBeenCalledTimes(1);
		fireEvent.click(screen.getByRole('button', { name: 'Reload window' }));
		expect(onReload).toHaveBeenCalledTimes(1);
		fireEvent.click(screen.getByRole('button', { name: 'Mute notifications' }));
		expect(onMuteChange).toHaveBeenCalledWith(true);
		fireEvent.mouseEnter(screen.getByRole('button', { name: 'Maximize' }));
		expect(screen.getByRole('menu', { name: 'Snap layouts' })).toBeInTheDocument();
		fireEvent.click(screen.getByRole('menuitem', { name: 'Snap left half' }));
		expect(onSnapChange).toHaveBeenCalledWith('left');
	});
});
