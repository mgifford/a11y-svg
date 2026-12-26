/*
 * A11y-SVG-Studio
 * Copyright (C) 2026 Mike Gifford and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version. See index.html and LICENSE.
 */

// The same URLs as in app.js, so that both files share one copy of Preact
import { h } from 'https://esm.sh/preact@10.19.3';
import { useEffect, useRef, useState } from 'https://esm.sh/preact@10.19.3/hooks';
import { draftTitleAndDescription, getModelState } from './ai-draft.js';

/** Optional drafts from the browser's own AI model. Shows nothing if there is none. */
export const AiDraft = ({ getSvg, onUse }) => {
    const [modelState, setModelState] = useState('unavailable');
    const [status, setStatus] = useState('');
    const [draft, setDraft] = useState(null);
    const [isDrafting, setIsDrafting] = useState(false);
    const buttonRef = useRef(null);
    const controllerRef = useRef(null);

    useEffect(() => {
        let isMounted = true;
        getModelState().then(state => { if (isMounted) setModelState(state); });
        return () => {
            isMounted = false;
            if (controllerRef.current) controllerRef.current.abort();
        };
    }, []);

    if (modelState === 'unavailable') return null;
    const needsDownload = modelState !== 'available';

    const startDraft = async () => {
        const controller = new AbortController();
        controllerRef.current = controller;
        setDraft(null);
        setIsDrafting(true);
        setStatus(needsDownload ? 'Downloading the AI model…' : 'Drafting…');
        let lastStep = 0;
        try {
            const result = await draftTitleAndDescription(getSvg(), {
                signal: controller.signal,
                onProgress: percent => {
                    // In steps, so that screen readers are not interrupted all the time
                    const step = Math.floor(percent / 25) * 25;
                    if (!needsDownload || step <= lastStep || controller.signal.aborted) return;
                    lastStep = step;
                    setStatus(step < 100 ? `Downloading the AI model: ${step}%` : 'Model downloaded. Drafting…');
                }
            });
            if (controller.signal.aborted) return;
            setModelState('available');
            setDraft(result);
            setStatus('AI draft ready. Check it before you use it.');
        } catch (e) {
            if (controller.signal.aborted) return;
            console.error('AI draft failed:', e);
            setStatus('The AI model could not draft a title and description. You can write them yourself or try again.');
        }
        setIsDrafting(false);
    };

    const cancelDraft = () => {
        controllerRef.current.abort();
        setIsDrafting(false);
        setStatus('Cancelled.');
    };

    const closeDraft = (message) => {
        setDraft(null);
        setStatus(message);
        buttonRef.current.focus(); // The button that had the focus is gone
    };

    return h('div', { class: 'ai-draft' }, [
        h('button', {
            type: 'button',
            class: 'small secondary',
            ref: buttonRef,
            onClick: isDrafting ? cancelDraft : startDraft
        }, isDrafting ? 'Cancel AI draft' : needsDownload ? 'Download AI model and draft' : 'Draft with AI'),
        h('p', {}, needsDownload
            ? 'Optional. Your browser downloads its AI model once, which can be several gigabytes. The SVG stays on this device.'
            : 'Optional. Uses the AI model in your browser. The SVG stays on this device.'),
        h('p', { role: 'status' }, status),
        draft && h('div', { class: 'ai-draft-result', role: 'group', 'aria-label': 'AI draft' }, [
            h('dl', {}, [
                h('dt', {}, 'Title'),
                h('dd', {}, draft.title),
                h('dt', {}, 'Description'),
                h('dd', {}, draft.desc)
            ]),
            h('p', {}, 'AI can be wrong, and does not know why you use this image. You can edit the text after adding it.'),
            h('div', { class: 'btn-group' }, [
                h('button', {
                    type: 'button',
                    class: 'small',
                    onClick: () => {
                        onUse(draft);
                        closeDraft('Draft added to the title and description.');
                    }
                }, 'Use this draft'),
                h('button', {
                    type: 'button',
                    class: 'small secondary',
                    onClick: () => closeDraft('Draft discarded.')
                }, 'Discard')
            ])
        ])
    ]);
};
