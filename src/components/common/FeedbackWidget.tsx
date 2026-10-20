'use client';

import React from 'react';
import Script from 'next/script';

const projectId = process.env.PUSHFEEDBACK_PROJECT_ID;

export default function FeedbackWidget() {
    return (
        <>
            <link
                rel="stylesheet"
                href="https://cdn.jsdelivr.net/npm/pushfeedback/dist/pushfeedback/pushfeedback.css"
            />
            <Script
                type="module"
                src="https://cdn.jsdelivr.net/npm/pushfeedback/dist/pushfeedback/pushfeedback.esm.js"
                strategy="afterInteractive"
            />
            <style>{`:root { --feedback-primary-color: #601b59; }`}</style>
            {React.createElement(
                'feedback-button',
                {
                    project: projectId,
                    'button-position': 'center-right',
                    'modal-position': 'sidebar-right',
                    'button-style': 'dark',
                    'rating-mode': 'stars',
                },
                'Feedback'
            )}
        </>
    );
}
