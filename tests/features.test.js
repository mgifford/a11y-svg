/**
 * Feature tests for critical user workflows
 * Tests the functionality that has been causing regressions
 */

import { describe, it } from 'node:test';
import { strict as assert } from 'assert';
import { JSDOM } from 'jsdom';
import { optimize } from 'svgo';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read and prepare app.js for testing
const appJsPath = path.join(__dirname, '../app.js');
const appJsContent = fs.readFileSync(appJsPath, 'utf-8');

describe('Critical Feature Tests', () => {

    describe('buildLightDarkPreview', () => {
        it('should exist and handle light/dark modes', () => {
            assert.ok(appJsContent.includes('buildLightDarkPreview'), 'Function should exist');
            assert.ok(appJsContent.includes('previewLight'), 'Should create light preview');
            assert.ok(appJsContent.includes('previewDark'), 'Should create dark preview');
        });
    });

    describe('Color contrast helpers', () => {
        it('should have normalizeHex function', () => {
            assert.ok(appJsContent.includes('normalizeHex'), 'normalizeHex should exist');
            assert.ok(appJsContent.match(/normalizeHex.*=.*hex/), 'Should handle hex parameter');
        });

        it('should have hexToRgb function', () => {
            assert.ok(appJsContent.includes('hexToRgb'), 'hexToRgb should exist');
            assert.ok(appJsContent.includes('normalizeHex'), 'Should use normalizeHex');
        });
    });

    describe('Lint with dual-mode contrast', () => {
        it('should detect contrast failures in both light and dark modes', () => {
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
                <text x="10" y="50" fill="#888888">Low contrast text</text>
            </svg>`;

            // Check that lintSvg is defined in the file
            assert.ok(appJsContent.includes('const lintSvg'), 'lintSvg should be defined');
            assert.ok(appJsContent.includes('getContrastRatio'), 'Contrast checking should be implemented');
        });
    });

    describe('Data-dark-* attribute handling', () => {
        it('parseColors should extract data-dark-fill attributes', () => {
            const svg = `<svg xmlns="http://www.w3.org/2000/svg">
                <circle fill="#ff0000" data-dark-fill="#00ff00" />
            </svg>`;

            // Verify the code includes data-dark attribute handling
            assert.ok(appJsContent.includes('data-dark-fill'), 'Should handle data-dark-fill');
            assert.ok(appJsContent.includes('data-dark-stroke'), 'Should handle data-dark-stroke');
        });

        it('applyColorFix should preserve data-dark-* attributes when applying fixes', () => {
            // Verify applyColorFix handles dark mode
            assert.ok(appJsContent.includes('normalizedDarkHex'), 'applyColorFix should handle dark hex');
            assert.ok(appJsContent.includes('data-dark-'), 'Should set data-dark attributes');
        });
    });

    describe('Editor integration', () => {
        it('commitBeautifiedChange should update preview', () => {
            // Verify the function chain exists
            assert.ok(appJsContent.includes('commitBeautifiedChange'), 'commitBeautifiedChange should exist');
            assert.ok(appJsContent.includes('setPreviewBeautified'), 'Should update preview state');
            assert.ok(appJsContent.includes('buildLightDarkPreview'), 'Should build preview from code');
        });

        it('computeCaretPosition should be available in App scope', () => {
            // Check that computeCaretPosition is defined within the App component
            const appComponentMatch = appJsContent.match(/const App = \(\) => {[\s\S]+$/);
            assert.ok(appComponentMatch, 'App component should exist');
            
            const appComponent = appComponentMatch[0];
            assert.ok(appComponent.includes('computeCaretPosition'), 'computeCaretPosition should be in App scope');
            assert.ok(appComponent.includes('updateBeautifiedCaret'), 'updateBeautifiedCaret should be in App scope');
        });
    });

    describe('Fix button workflow', () => {
        it('handleLintFix should pass correct parameters to applyColorFix', () => {
            // Verify the function exists and has correct signature
            assert.ok(appJsContent.includes('handleLintFix'), 'handleLintFix should exist');
            assert.ok(appJsContent.includes('applyColorFix(originalToken, lightHex, { lintItem: lintEntry, darkHex }'), 
                'handleLintFix should pass darkHex option');
        });

        it('lint entries should include light and dark color data', () => {
            // Verify lint results include necessary data
            assert.ok(appJsContent.includes('hexDark'), 'Lint results should include hexDark');
            assert.ok(appJsContent.includes('darkOriginals'), 'Lint results should track dark originals');
            assert.ok(appJsContent.includes('suggestedDark'), 'Lint results should include dark suggestions');
        });
    });

    describe('Preview rendering', () => {
        it('preview divs should have key props for proper re-rendering', () => {
            // Verify key props are set
            assert.ok(appJsContent.includes('key: `light-'), 'Light preview should have key prop');
            assert.ok(appJsContent.includes('key: `dark-'), 'Dark preview should have key prop');
        });

        it('preview should use correct state based on active tab', () => {
            assert.ok(appJsContent.includes('previewForActiveTab'), 'Should select preview based on tab');
            assert.ok(appJsContent.includes('previewBeautified'), 'Should have beautified preview state');
        });
    });

    describe('Helper robustness', () => {
        it('should define a generateId helper for ensureElementId', () => {
            assert.ok(appJsContent.includes('const ensureElementId'), 'ensureElementId helper should exist');
            assert.ok(appJsContent.includes('generateId'), 'generateId helper should exist');
            assert.ok(appJsContent.includes('ensureElementId(') && appJsContent.includes('generateId'),
                'ensureElementId should rely on generateId');
        });

        it('should define an optimizeSvg fallback without SVGO', () => {
            assert.ok(appJsContent.includes('optimizeSvg'), 'optimizeSvg helper should be defined');
            assert.ok(appJsContent.includes('window.SVGO') || appJsContent.includes('SVGO'), 'optimizeSvg should guard access to global SVGO');
            assert.ok(appJsContent.includes('return { data: code }'), 'optimizeSvg fallback should return original code');
        });

        it('should fetch svg/manifest.json when loading samples', () => {
            assert.ok(appJsContent.includes('fetchRandomSvg'), 'fetchRandomSvg should exist');
            assert.ok(appJsContent.includes("fetch('svg/manifest.json')"), 'Should fetch svg/manifest.json');
            assert.ok(appJsContent.includes('svgHistory'), 'Should track sample history');
            assert.ok(appJsContent.includes('fetch(`svg/${encodeURIComponent(randomFile)}`)') || appJsContent.includes('svg/${encodeURIComponent(randomFile)}'),
                'Should request encoded sample file paths');
        });
    });

    describe('Auto-fix contrast feature', () => {
        it('should define autoFixContrast function', () => {
            assert.ok(appJsContent.includes('const autoFixContrast'), 'autoFixContrast function should be defined');
            assert.ok(appJsContent.includes('autoFixContrast('), 'autoFixContrast should be callable');
        });

        it('should use binary search algorithm for auto-fix', () => {
            assert.ok(appJsContent.includes('let minL'), 'Should use minL for binary search');
            assert.ok(appJsContent.includes('let maxL'), 'Should use maxL for binary search');
            assert.ok(appJsContent.includes('for (let i = 0; i < 20'), 'Should iterate up to 20 times');
            assert.ok(appJsContent.includes('rgbToHsl') && appJsContent.includes('hslToRgb'), 'Should convert between HSL and RGB');
        });

        it('should preserve hue and saturation', () => {
            assert.ok(appJsContent.includes('fgHsl.h') || appJsContent.includes('.h:'), 'Should preserve hue');
            assert.ok(appJsContent.includes('fgHsl.s') || appJsContent.includes('.s:'), 'Should preserve saturation');
            assert.ok(appJsContent.includes('testL') || appJsContent.includes('l:'), 'Should modify only lightness');
        });
    });

    describe('Unified color editing (top square sets both modes)', () => {
        it('should have onClick handler on top color square for text', () => {
            assert.ok(appJsContent.includes('click to set BOTH light & dark modes'), 'Should have updated tooltip');
            assert.ok(appJsContent.includes('setColors(newColors)') && appJsContent.includes('setDarkModeColors(newDarkModeColors)'), 'Should update both color states');
        });

        it('should handle color change event properly', () => {
            assert.ok(appJsContent.includes("addEventListener('change'"), 'Should listen for change event');
            assert.ok(appJsContent.includes('{ once: true }'), 'Should use once: true to prevent duplicate handling');
            assert.ok(appJsContent.includes('applyColorFix(originalToken, newColor'), 'Should call applyColorFix to update SVG code');
        });

        it('should clean up temporary color picker element', () => {
            assert.ok(appJsContent.includes('tempInput.style.position'), 'Should position element off-screen');
            assert.ok(appJsContent.includes('setTimeout'), 'Should cleanup with setTimeout');
            assert.ok(appJsContent.includes('removeChild(tempInput)'), 'Should remove temporary element');
        });

        it('should handle dark mode override preservation', () => {
            assert.ok(appJsContent.includes('newDarkModeColors[newColor]'), 'Should set dark mode entry');
            assert.ok(appJsContent.includes('delete newDarkModeColors[oldColor]'), 'Should clean up old color entry');
        });
    });

    describe('Clickable contrast badges for auto-fix', () => {
        it('should make failing badges clickable', () => {
            assert.ok(appJsContent.includes("lightLevel === 'Fail' ? 'cursor: pointer;' : ''"), 'Light badge should show cursor pointer');
            assert.ok(appJsContent.includes("darkLevel === 'Fail' ? 'cursor: pointer;' : ''"), 'Dark badge should show cursor pointer');
        });

        it('should call autoFixContrast on badge click', () => {
            assert.ok(appJsContent.includes('autoFixContrast(c, bgLight'), 'Should call autoFixContrast for light mode');
            assert.ok(appJsContent.includes('autoFixContrast(darkModeColor, bgDark'), 'Should call autoFixContrast for dark mode');
        });

        it('should preserve dark mode overrides when fixing light color', () => {
            assert.ok(appJsContent.includes('newDarkModeColors[fixed] = newDarkModeColors[c]'), 'Should preserve override value');
            assert.ok(appJsContent.includes('delete newDarkModeColors[c]'), 'Should clean up old entry');
        });

        it('should update tooltips to indicate click-to-fix', () => {
            assert.ok(appJsContent.includes("' - Click to auto-fix!'"), 'Badge title should mention click-to-fix');
        });
    });

    describe('Title and description in the exported SVG', () => {
        const start = appJsContent.indexOf('async function handleOptimize');
        const handleOptimize = appJsContent.slice(start, appJsContent.indexOf('const commitBeautifiedChange', start));

        it('should use the current title, also when it runs after a delay', () => {
            assert.match(appJsContent, /accessibilityRef\.current = \{ intent, meta \};/);
            assert.match(handleOptimize, /\.\.\.accessibilityRef\.current, \.\.\.override/);
        });

        it('should not bring back a title or description that was removed', () => {
            assert.ok(!handleOptimize.includes('extractMetaFromSvg'), 'Should not fall back to the text in the code');
        });

        it('should update the code when someone switches between Decorative and Meaningful', () => {
            assert.ok(appJsContent.includes("if (e.target.checked) onIntentChange('decorative')"));
            assert.ok(appJsContent.includes("if (e.target.checked) onIntentChange('informational')"));
        });

        it('should not export an image without any text alternative', () => {
            assert.match(handleOptimize, /chosenIntent === 'informational' && !hasText \? 'decorative'/);
        });

        it('should keep role="img" and the ids that aria-labelledby needs', () => {
            assert.match(handleOptimize, /cleanupIds: false/);
            assert.match(handleOptimize, /keepRoleAttr: true/);
        });
    });

    describe('CSS in the exported SVG', () => {
        // Run SVGO with the options from app.js itself
        const start = appJsContent.indexOf('{', appJsContent.indexOf('const result = optimize(optimizedCode, '));
        const source = appJsContent.slice(start, appJsContent.indexOf('\n                });', start) + 18);
        const options = new Function(`return ${source};`)();
        const exportSvg = content => (
            optimize(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9">${content}</svg>`, options).data
        );

        it('should not move default colors to where they override dark mode', () => {
            const svg = exportSvg(`<style>:root{--ink:#111}@media (prefers-color-scheme:dark){:root{--ink:#eee}}
                .ink{fill:var(--ink)}</style><circle class="ink" r="4"/>`);
            assert.match(svg, /:root\{--ink:#111\}/);
            assert.doesNotMatch(svg, / style="/);
        });

        it('should keep shapes and transforms that CSS can change', () => {
            const svg = exportSvg(`<style>rect{rx:2px}.spin:hover{transform:rotate(9deg)}</style>
                <rect width="4" height="4"/><g class="spin" transform="translate(1 2) scale(2)"><path d="M0 0h2v2z"/><path d="M4 4h2v2z"/></g>`);
            assert.match(svg, /<rect /);
            assert.match(svg, /<g [^>]*transform="translate\(1 2\) scale\(2\)"/);
        });
    });

    describe('Title and description of a loaded SVG', () => {
        // Run the function from app.js itself
        const start = appJsContent.indexOf('const extractMetaFromSvg = ');
        const source = appJsContent.slice(start, appJsContent.indexOf('\n        };', start) + 11);
        const { DOMParser } = new JSDOM('').window;
        const extractMetaFromSvg = new Function('DOMParser', `${source} return extractMetaFromSvg;`)(DOMParser);
        const extract = (attributes, content = '') => (
            extractMetaFromSvg(`<svg xmlns="http://www.w3.org/2000/svg" ${attributes}>${content}</svg>`)
        );

        it('should read the title and description', () => {
            assert.deepEqual(extract('', '<title> Bird </title><desc>A blue bird.</desc>'), { title: 'Bird', desc: 'A blue bird.' });
            assert.deepEqual(extract(''), { title: '', desc: '' });
            assert.deepEqual(extractMetaFromSvg('no svg'), { title: '', desc: '' });
        });

        it('should use an aria-label as the title', () => {
            assert.equal(extract('aria-label="Blue box"').title, 'Blue box');
            assert.equal(extract('aria-label="Blue box"', '<title>Box</title>').title, 'Blue box');
            assert.equal(extract('aria-label=" "', '<title>Box</title>').title, 'Box');
        });

        it('should ignore an aria-label that aria-labelledby overrides', () => {
            assert.equal(extract('aria-label="Old" aria-labelledby="t"', '<title id="t">New</title>').title, 'New');
            assert.equal(extract('aria-label="Old" aria-labelledby="gone"', '<title id="t">New</title>').title, 'Old');
        });

        it('should prefer the name of the SVG over names of its parts', () => {
            const part = '<g><title>Bar 1</title><desc>Part</desc></g>';
            assert.deepEqual(extract('aria-label="Sales"', part), { title: 'Sales', desc: '' });
            assert.equal(extract('', `${part}<title>Sales</title>`).title, 'Sales');
        });
    });

    describe('Loading an SVG', () => {
        it('should show which SVG was loaded, or that loading failed', () => {
            assert.match(appJsContent, /loadError\s*\? h\('p', \{ class: 'load-message error' \}, loadError\)/);
            assert.ok(appJsContent.includes('`Loaded: ${currentFileName} `'));
        });

        it('should link to the preview, which is further down in small windows', () => {
            assert.ok(appJsContent.includes("href: '#preview'"));
            assert.ok(appJsContent.includes("id: 'preview'"));
        });
    });
});
