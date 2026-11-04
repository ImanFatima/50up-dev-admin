import { useEffect, useRef, useState } from "react";

const SEARCH_DEBOUNCE_MS = 400;

/**
 * Local input state for a search term that lives in the URL. Keystrokes are
 * debounced before `onSearchChange` is called, and the input follows the URL
 * when something else changes it (e.g. clicking the sidebar link).
 */
export function useDebouncedSearchInput(search: string, onSearchChange: (value: string) => void) {
  const [searchInput, setSearchInput] = useState(search);
  // router.replace commits asynchronously, so `search` can lag behind a
  // navigation that's still in flight. Comparing the input against it would
  // skip an edit that lands in that window and leave the list on the old term.
  const requestedSearchRef = useRef(search);
  // The timer can outlive the render that scheduled it; always call the latest
  // callback so it doesn't navigate using outdated URL params.
  const onSearchChangeRef = useRef(onSearchChange);

  useEffect(() => {
    onSearchChangeRef.current = onSearchChange;
  });

  useEffect(() => {
    if (search === requestedSearchRef.current) return;
    requestedSearchRef.current = search;
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    const handle = setTimeout(() => {
      if (searchInput !== requestedSearchRef.current) {
        requestedSearchRef.current = searchInput;
        onSearchChangeRef.current(searchInput);
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [searchInput]);

  return { searchInput, setSearchInput };
}
