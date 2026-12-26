<!-- @format -->

# `@xernerx/react-components`

Composed React 19 brand, layout, desktop, code, and markdown components for the Xernerx Design System.

## Installation

```bash
pnpm add @xernerx/styles @xernerx/react-providers @xernerx/react-ui @xernerx/react-components lucide-react
```

## Usage

```css
@import '@xernerx/styles/globals.css';
@import '@xernerx/react-providers/styles.css';
@import '@xernerx/react-ui/styles.css';
@import '@xernerx/react-components/styles.css';
```

```tsx
import { AppShell, HeaderShell, PageContainer, XernerxLogo, XernerxBanner, ThemeScript, HeaderWindowControls } from '@xernerx/react-components';

// Optional rich content subpaths (install react-syntax-highlighter / react-markdown when used)
import { CodeBlock } from '@xernerx/react-components/code';
import { Markdown } from '@xernerx/react-components/markdown';
```

## License

Apache-2.0 © Xernerx Studios
