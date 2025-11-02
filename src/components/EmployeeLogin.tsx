import { useState } from 'react';
import { supabase, type Employee } from '../lib/supabase';
import { Users, ArrowRight } from 'lucide-react';

type EmployeeLoginProps = {
  onLogin: (employee: Employee) => void;
};

export function EmployeeLogin({ onLogin }: EmployeeLoginProps) {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (pin.length !== 4) {
      setError('PIN must be 4 digits');
      return;
    }

    setLoading(true);

    try {
      const { data, error: queryError } = await supabase
        .from('employees')
        .select('*')
        .eq('pin', pin)
        .eq('is_active', true)
        .maybeSingle();

      if (queryError) throw queryError;

      if (!data) {
        setError('Invalid PIN code');
        setPin('');
        return;
      }

      onLogin(data);
    } catch (err) {
      console.error('Error logging in:', err);
      setError('Login failed. Please try again.');
      setPin('');
    } finally {
      setLoading(false);
    }
  }

  function handlePinChange(value: string) {
    const numericValue = value.replace(/\D/g, '').slice(0, 4);
    setPin(numericValue);
    setError('');
  }

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl shadow-2xl p-8">
          <div className="flex items-center justify-center mb-8">
            <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center">
              <Users className="w-8 h-8 text-white" />
            </div>
          </div>

          <h1 className="text-3xl font-bold text-white text-center mb-2">
            GDN Industrial Services
          </h1>
          <p className="text-gray-400 text-center mb-8">
            Enter your 4-digit PIN code
          </p>

          <form onSubmit={handleLogin} className="space-y-6">
            {error && (
              <div className="p-4 bg-red-900/30 border border-red-800 rounded-lg text-center">
                <p className="text-red-400 font-medium">{error}</p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2 text-center">
                PIN Code
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => handlePinChange(e.target.value)}
                className="w-full px-4 py-4 bg-neutral-800 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 text-center text-3xl font-mono tracking-widest"
                placeholder="••••"
                maxLength={4}
                autoFocus
              />
            </div>

            <button
              type="submit"
              disabled={loading || pin.length !== 4}
              className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Logging in...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 grid grid-cols-3 gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, '←', 0, '✓'].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => {
                  if (num === '←') {
                    setPin(pin.slice(0, -1));
                  } else if (num === '✓' && pin.length === 4) {
                    handleLogin(new Event('submit') as any);
                  } else if (typeof num === 'number' && pin.length < 4) {
                    setPin(pin + num);
                  }
                }}
                disabled={loading || (num === '✓' && pin.length !== 4)}
                className="py-4 bg-neutral-800 text-white rounded-lg hover:bg-neutral-700 transition-colors font-semibold text-xl disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 text-center">
          <a
            href="/admin"
            className="text-gray-400 hover:text-white transition-colors text-sm"
          >
            Admin Login
          </a>
        </div>
      </div>
    </div>
  );
}
