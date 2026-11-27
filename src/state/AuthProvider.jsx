import { createContext, useContext, useEffect, useReducer } from 'react';
import { DEMO_CREDENTIALS } from '../data/seed.js';
import { loadSession, saveSession } from '../services/storage.js';

const AuthContext = createContext(null);

export const initialSession = {
  signedIn: false,
  role: 'renter',
  email: '',
  name: '',
  remember: false,
};

function authReducer(state, action) {
  switch (action.type) {
    case 'SESSION/SIGN_IN':
      return {
        signedIn: true,
        role: action.role || state.role,
        email: action.email || state.email,
        name: action.name || state.name,
        remember: !!action.remember,
      };
    case 'SESSION/SIGN_OUT':
      return { ...initialSession, role: state.role };
    case 'SESSION/SET_ROLE': {
      const credentials = DEMO_CREDENTIALS[action.role] || DEMO_CREDENTIALS.renter;
      return { ...state, role: action.role, email: credentials.email, name: credentials.name };
    }
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [session, dispatch] = useReducer(authReducer, loadSession() || initialSession);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  const value = {
    session,
    signIn: ({ email, role, name, remember }) => dispatch({ type: 'SESSION/SIGN_IN', email, role, name, remember }),
    signOut: () => dispatch({ type: 'SESSION/SIGN_OUT' }),
    setRole: (role) => dispatch({ type: 'SESSION/SET_ROLE', role }),
    sendResetLink: () => true,
    resetPassword: () => true,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
