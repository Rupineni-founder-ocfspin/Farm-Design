import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sprout } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Login = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is already logged in
    const checkAuth = async () => {
      try {
        const response = await fetch(`${BACKEND_URL}/api/auth/me`, {
          credentials: 'include'
        });
        if (response.ok) {
          navigate('/dashboard');
        }
      } catch (error) {
        // User not authenticated, stay on login page
      }
    };
    checkAuth();
  }, [navigate]);

  const handleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/dashboard';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-lg shadow-xl p-8 border border-slate-200">
          <div className="flex flex-col items-center mb-8">
            <div className="bg-emerald-600 p-4 rounded-full mb-4">
              <Sprout className="w-12 h-12 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Food Forest Planner</h1>
            <p className="text-slate-600 text-center">Design sustainable polyculture farms with precision</p>
          </div>
          
          <Button 
            onClick={handleLogin}
            className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
            data-testid="google-login-button"
          >
            Continue with Google
          </Button>
          
          <p className="text-xs text-slate-500 text-center mt-6">
            Professional farm design tool for Zone 11B regions
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;