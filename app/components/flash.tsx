"use client";

import { useEffect, useState } from "react";

interface FlashProps {
    status: string | null;
    error: string | null;
}

export function Flash({ status, error }: FlashProps) {
    const [savedStatus, setSavedStatus] = useState<string | null>(null);
    useEffect(() => {
        const saved = window.sessionStorage.getItem("page-permissions-status");
        if (saved) {
            setSavedStatus(saved);
            window.sessionStorage.removeItem("page-permissions-status");
        }
    }, []);

    if (error) {
        return <div className="mb-4 px-4 py-3 bg-red-50 border border-red-300 text-red-700 rounded">{error}</div>;
    }

    if (status || savedStatus) {
        return (
            <div className="mb-4 px-4 py-3 bg-green-100 border border-green-400 text-green-700 rounded">{status || savedStatus}</div>
        );
    }

    return null;
}
