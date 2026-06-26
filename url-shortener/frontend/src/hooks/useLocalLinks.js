import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'waypoint:codes';

function readStoredCodes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredCodes(codes) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(codes));
  } catch {
    // Storage might be unavailable (private browsing, quota). The app still
    // works for the current session, links just won't persist on reload.
  }
}

export function useLocalLinks() {
  const [codes, setCodes] = useState(readStoredCodes);

  useEffect(() => {
    writeStoredCodes(codes);
  }, [codes]);

  const addCode = useCallback((code) => {
    setCodes((prev) => (prev.includes(code) ? prev : [code, ...prev]));
  }, []);

  const removeCode = useCallback((code) => {
    setCodes((prev) => prev.filter((c) => c !== code));
  }, []);

  return { codes, addCode, removeCode };
}
