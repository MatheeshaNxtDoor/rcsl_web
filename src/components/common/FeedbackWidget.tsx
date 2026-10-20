'use client';

import dynamic from 'next/dynamic';

const DynamicFeedbackButton = dynamic(
    () => import('@/components/common/pushfeedback'),
    { ssr: false }
);

interface FeedbackWidgetProps {
    project?: string;
    buttonPosition?: string;
    modalPosition?: string;
}

export default function FeedbackWidget({
    project = process.env.PUSHFEEDBACK_PROJECT_ID || "<YOUR_PROJECT_ID>",
    buttonPosition = "bottom-right",
    modalPosition = "bottom-right",
}: FeedbackWidgetProps) {
    return (
        <DynamicFeedbackButton
            project={project}
            button-position={buttonPosition}
            modal-position={modalPosition}
        />
    );
}
