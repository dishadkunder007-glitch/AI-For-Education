import { createContext, useContext } from 'react';

/**
 * Adapter context for Member 3's shared authentication state.
 * Member 4 must NOT implement independent login/signup flows here.
 *
 * When integrated into the team shell, Member 3's AuthProvider can wrap
 * Member 4's routes or pass its value into SharedAuthContext.Provider.
 */
export const SharedAuthContext = createContext({
  user: null,
  role: 'student',
  isAuthenticated: false,
  isLoading: false,
});

/**
 * Consumes Member 3's existing authentication context.
 */
export function useAuth() {
  return useContext(SharedAuthContext);
}

export default useAuth;
