import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { X } from 'lucide-react';

type AddEmployeeModalProps = {
  onClose: () => void;
  onSuccess: () => void;
};

export function AddEmployeeModal({ onClose, onSuccess }: AddEmployeeModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function generateRandomPin() {
    const randomPin = Math.floor(1000 + Math.random() * 9000).toString();
    setPin(randomPin);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!name.trim() || !email.trim() || !pin.trim()) {
      setError('All fields are required');
      return;
    }

    if (pin.length !== 4 || !/^\d+$/.test(pin)) {
      setError('PIN must be exactly 4 digits');
      return;
    }

    setLoading(true);

    try {
      const { error: insertError } = await supabase.from('employees').insert({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        pin: pin,
        is_active: true,
      });

      if (insertError) {
        if (insertError.code === '23505') {
          setError('An employee with this email already exists');
        } else {
          throw insertError;
        }
        return;
      }

      onSuccess();
    } catch (err) {
      console.error('Error adding employee:', err);
      setError('Failed to add employee. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-neutral-800 border border-neutral-700 rounded-xl shadow-2xl max-w-md w-full">
        <div className="flex items-center justify-between p-6 border-b border-neutral-700">
          <h2 className="text-2xl font-semibold text-white">Add New Employee</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-4 bg-red-900/30 border border-red-800 rounded-lg text-sm text-red-400">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-white mb-1">
              Full Name
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              placeholder="John Doe"
              required
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-white mb-1">
              Email Address
            </label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              placeholder="john@example.com"
              required
            />
          </div>

          <div>
            <label htmlFor="pin" className="block text-sm font-medium text-white mb-1">
              4-Digit PIN
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                id="pin"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="flex-1 px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 font-mono transition-colors"
                placeholder="1234"
                maxLength={4}
                required
              />
              <button
                type="button"
                onClick={generateRandomPin}
                className="px-4 py-3 bg-neutral-700 text-white rounded-lg hover:bg-neutral-600 transition-colors text-sm font-medium"
              >
                Generate
              </button>
            </div>
            <p className="mt-1 text-xs text-white">
              This PIN will be used by the employee to clock in/out
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-neutral-700 text-white rounded-lg hover:bg-neutral-600 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              {loading ? 'Adding...' : 'Add Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
