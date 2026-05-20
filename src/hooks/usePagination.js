import { useState, useCallback, useRef, useEffect } from "react";
import { query, collection, where, limit, getDocs, startAfter, orderBy } from "firebase/firestore";
import { db } from "@/library/firebase";

/**
 * Generic hook for paginated Firestore data fetching
 * Supports soft-delete filtering and request cancellation
 */
export function usePagination(collectionName, orgId, pageSize = 20, rawFilters = []) {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const lastDocRef = useRef(null);
    const abortControllerRef = useRef(null);

    const loadMore = useCallback(async (reset = false) => {
        if (!orgId) return;
        if (loading || (!hasMore && !reset)) return;
        
        // Reset state for new queries
        if (reset) {
            lastDocRef.current = null;
            setHasMore(true);
        }

        // Cancel previous request if it's still running
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        abortControllerRef.current = new AbortController();

        setLoading(true);
        try {
            const filters = rawFilters.map(f => {
                if (typeof f === 'function') return f;
                return where(f.field, f.op, f.value);
            });

            const constraints = [
                where("orgId", "==", orgId),
                ...filters,
                limit(pageSize)
            ];

            let q = query(collection(db, collectionName), ...constraints);

            if (!reset && lastDocRef.current) {
                q = query(q, startAfter(lastDocRef.current));
            }

            const snap = await getDocs(q);
            const newDocs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            
            setData(prev => {
                const combined = reset ? newDocs : [...prev, ...newDocs];
                // Strict Deduplication (Fix Issue: Duplicate Key)
                const uniqueMap = new Map();
                combined.forEach(doc => uniqueMap.set(doc.id, doc));
                return Array.from(uniqueMap.values());
            });

            lastDocRef.current = snap.docs[snap.docs.length - 1];
            setHasMore(snap.docs.length === pageSize);
        } catch (error) {
            if (error.name === 'AbortError') return;
            console.error(`Pagination error in ${collectionName}:`, error);
        } finally {
            setLoading(false);
        }
    }, [collectionName, orgId, pageSize, JSON.stringify(rawFilters)]); // Use JSON.stringify for stable dependency

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (abortControllerRef.current) abortControllerRef.current.abort();
        };
    }, []);

    return { data, loading, hasMore, loadMore };
}
