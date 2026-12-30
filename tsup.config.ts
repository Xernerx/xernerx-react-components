/** @format */

import { readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'tsup';

export default defineConfig({
	entry: {
		index: 'src/index.ts',
		code: 'src/CodeBlock.tsx',
		markdown: 'src/Markdown.tsx',
	},
	splitting: false,
	sourcemap: true,
	dts: true,
	clean: true,
	format: ['esm'],
	tsconfig: 'tsconfig.json',
	treeshake: true,
	target: 'es2022',
	external: [
		'react',
		'react-dom',
		'lucide-react',
		'framer-motion',
		'react-markdown',
		'remark-gfm',
		'react-syntax-highlighter',
		/^react-syntax-highlighter\/.*/,
		'@xernerx/react-providers',
		'@xernerx/react-ui',
	],
	async onSuccess() {
		for (const file of ['dist/index.js', 'dist/code.js', 'dist/markdown.js']) {
			const content = readFileSync(file, 'utf8');
			if (!content.startsWith("'use client';")) {
				writeFileSync(file, `'use client';\n${content}`, 'utf8');
			}
		}
		writeFileSync('dist/styles.css', "/** @format */\n\n@source './';\n", 'utf8');
	},
});
