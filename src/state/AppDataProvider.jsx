import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { loadState, saveState } from '../services/storage.js';
import { appReducer, initialAppState } from './reducer.js';

const AppDataContext = createContext(null);

export function AppDataProvider({ children }) {
  const restored = useMemo(() => {
    const stored = loadState();
    return stored ? { ...initialAppState, ...stored } : initialAppState;
  }, []);

  const [state, dispatch] = useReducer(appReducer, restored);

  useEffect(() => {
    saveState(state);
  }, [state]);

  return <AppDataContext.Provider value={{ state, dispatch }}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (!context) throw new Error('useAppData must be used inside AppDataProvider');
  return context;
}
