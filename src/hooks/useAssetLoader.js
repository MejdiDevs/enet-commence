import { useState, useEffect } from 'react';

export function useAssetLoader(assets = []) {
    const [progress, setProgress] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!assets || assets.length === 0) {
            setProgress(100);
            setIsLoading(false);
            return;
        }

        let loadedCount = 0;
        const total = assets.length;
        let isMounted = true;

        const updateProgress = () => {
            loadedCount++;
            if (isMounted) {
                const currentProgress = (loadedCount / total) * 100;
                setProgress(currentProgress);
                if (loadedCount === total) {
                    // Small delay to let progress bar hit 100% visually
                    setTimeout(() => {
                        if (isMounted) {
                            setIsLoading(false);
                        }
                    }, 400); 
                }
            }
        };

        // Ensure we load everything accurately
        assets.forEach((src) => {
            const img = new Image();
            img.src = src;
            img.onload = updateProgress;
            img.onerror = updateProgress; // Even if it fails, we shouldn't block the app forever
        });

        return () => {
            isMounted = false;
        };
    }, []); // Only run once on mount!

    return { progress, isLoading };
}
