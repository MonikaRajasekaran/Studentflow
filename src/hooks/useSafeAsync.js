import { useEffect, useRef, useCallback } from "react";

/**
 * Hook to manage async operations safely, preventing memory leaks and
 * state updates on unmounted components.
 */
export function useSafeAsync() {
    const isMounted = useRef(true);

    useEffect(() => {
        return () => {
            isMounted.current = false;
        };
    }, []);

    const runSafe = useCallback(async (promise) => {
        const result = await promise;
        if (isMounted.current) return result;
        throw new Error("Component Unmounted");
    }, []);

    return { isMounted: isMounted.current, runSafe };
}

/**
 * Safe setInterval hook that automatically cleans up on unmount
 */
export function useInterval(callback, delay) {
    const savedCallback = useRef();

    useEffect(() => {
        savedCallback.current = callback;
    }, [callback]);

    useEffect(() => {
        if (delay !== null) {
            const id = setInterval(() => savedCallback.current(), delay);
            return () => clearInterval(id);
        }
    }, [delay]);
}
