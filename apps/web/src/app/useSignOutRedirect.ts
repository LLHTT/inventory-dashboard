import { useNavigate } from 'react-router';
import { useSession } from './session';

/** What every signed-in screen does after sign-out. */
export function useSignOutRedirect() {
  const navigate = useNavigate();
  const { renew } = useSession();

  return () => {
    void navigate('/login', { replace: true });
    renew();
  };
}
