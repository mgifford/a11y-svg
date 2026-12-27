/*
 * A11y-SVG-Studio
 * Copyright (C) 2026 Mike Gifford and contributors
 * Licensed under the GNU Affero General Public License, version 3 or later.
 *
 * Checks SVG files for malformed markup, a missing SVG namespace and duplicate
 * ids. Fails if any file has a problem, or if no files are given.
 *
 * Usage: node tests/svg.check.js svg/*.svg
 */

import fs from 'fs';
import { JSDOM } from 'jsdom';

const SVG_NS = 'http://www.w3.org/2000/svg';
const { DOMParser } = new JSDOM('').window;

function findProblems(source) {
    const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
    const parseError = doc.querySelector('parsererror');
    if (parseError) return [`malformed markup: ${parseError.textContent.trim()}`];

    const problems = [];
    const root = doc.documentElement;
    if (root.localName !== 'svg' || root.namespaceURI !== SVG_NS) {
        problems.push('the root is not an <svg> element in the SVG namespace');
    }
    const ids = [...doc.querySelectorAll('[id]')].map(element => element.id);
    const duplicates = new Set(ids.filter((id, index) => ids.indexOf(id) !== index));
    duplicates.forEach(id => problems.push(`duplicate id "${id}"`));
    return problems;
}

const files = process.argv.slice(2);
if (!files.length) {
    console.error('Usage: node tests/svg.check.js <file.svg>...');
    process.exit(2);
}

for (const file of files) {
    const problems = findProblems(fs.readFileSync(file, 'utf8'));
    console.log(`${problems.length ? '✗' : '✓'} ${file}`);
    problems.forEach(problem => console.log(`  ${problem}`));
    if (problems.length) process.exitCode = 1;
}
