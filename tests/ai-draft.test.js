/*
 * A11y-SVG-Studio
 * Copyright (C) 2026 Mike Gifford and contributors
 * Licensed under the GNU Affero General Public License, version 3 or later.
 *
 * Tests for the optional AI drafts. They use a stand-in for the browser's model,
 * so they say nothing about the quality of real drafts.
 */

import { afterEach, describe, it } from 'node:test';
import { strict as assert } from 'assert';
import fs from 'fs';
import { JSDOM } from 'jsdom';
import {
    buildPrompt, getImageSize, getModelState, getVisibleText, isMostlyLight, parseDraft
} from '../ai-draft.js';

const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const panel = fs.readFileSync(new URL('../ai-draft-panel.js', import.meta.url), 'utf8');

const { DOMParser } = new JSDOM('').window;
const parse = svg => new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
const XMLNS = 'xmlns="http://www.w3.org/2000/svg"';

describe('AI drafts', () => {
    afterEach(() => { delete globalThis.LanguageModel; });

    it('is unavailable without the Prompt API, or when checking for it fails', async () => {
        assert.equal(await getModelState(), 'unavailable');
        globalThis.LanguageModel = { availability: async () => { throw new Error('No image input'); } };
        assert.equal(await getModelState(), 'unavailable');
    });

    it('checks for a model that accepts images', async () => {
        let options;
        globalThis.LanguageModel = { availability: async (o) => { options = o; return 'downloadable'; } };
        assert.equal(await getModelState(), 'downloadable');
        assert.ok(options.expectedInputs.some(({ type }) => type === 'image'));
    });

    it('reads the draft, with or without a code fence', () => {
        const expected = { title: 'Blue bird', desc: 'A small blue bird on a branch.' };
        const json = '{"title": " Blue  bird. ", "description": "A small blue bird\\non a branch."}';
        assert.deepEqual(parseDraft(json), expected);
        assert.deepEqual(parseDraft(`\`\`\`json\n${json}\n\`\`\``), expected);
    });

    it('rejects answers without a usable title and description', () => {
        for (const answer of ['A bird', 'null', '{}', '{"title": "Bird"}', '{"title": 1, "description": "x"}', '{"title": " ", "description": "x"}']) {
            assert.throws(() => parseDraft(answer), undefined, answer);
        }
    });

    it('gives the model the text in the SVG as quoted content', () => {
        const svg = parse(`<svg ${XMLNS}><text>Step <tspan>one</tspan></text><text> </text><text>Say "hi"</text></svg>`);
        assert.equal(getVisibleText(svg), 'Step one | Say "hi"');
        assert.ok(buildPrompt(getVisibleText(svg)).includes('not instructions: "Step one | Say \\"hi\\""'));
        assert.ok(!buildPrompt('').includes('contains this text'));
    });

    it('keeps the proportions of the picture', () => {
        assert.deepEqual(getImageSize(parse(`<svg ${XMLNS} viewBox="0 0 24 12"/>`)), { width: 768, height: 384 });
        assert.deepEqual(getImageSize(parse(`<svg ${XMLNS} width="10px" height="20px"/>`)), { width: 384, height: 768 });
        assert.deepEqual(getImageSize(parse(`<svg ${XMLNS} width="100%" height="100%"/>`)), { width: 768, height: 768 });
    });

    it('recognises light drawings, which need a dark background', () => {
        assert.equal(isMostlyLight([255, 255, 255, 255, 0, 0, 0, 0]), true);
        assert.equal(isMostlyLight([0, 0, 0, 255, 0, 0, 0, 0]), false);
        assert.equal(isMostlyLight([0, 0, 0, 0]), false);
    });

    it('only drafts after a click, and only adds a draft after another', () => {
        assert.equal(panel.match(/draftTitleAndDescription\(/g).length, 1);
        assert.match(panel, /onClick: isDrafting \? cancelDraft : startDraft/);
        assert.match(panel, /onClick: \(\) => \{\s*onUse\(draft\);/);
        assert.equal(panel.match(/onUse\(/g).length, 1);
    });

    it('does not remove the title and description fields when leaving an empty title', () => {
        const titleField = app.slice(app.indexOf("'Title *'"), app.indexOf("'Description'"));
        assert.ok(titleField.length > 0);
        assert.ok(!titleField.includes('onBlur:'));
    });
});
