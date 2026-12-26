/** @format */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppShell, HeaderShell, PageContainer, XernerxBanner, XernerxLogo } from '../src/index';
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

	it('renders CodeBlock and Markdown subpath components', () => {
		render(
			<div>
				<CodeBlock tabs={[{ label: 'TypeScript', language: 'typescript', code: 'const x = 1;' }]} />
				<Markdown content="**Bold** text" />
			</div>
		);

		expect(screen.getByText('TypeScript')).toBeInTheDocument();
		expect(screen.getByText('Bold')).toBeInTheDocument();
	});
});
