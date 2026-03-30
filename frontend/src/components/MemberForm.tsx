import { useState } from 'react';

interface MemberFormProps {
  onSubmit: (data: { first_name: string; last_name: string; gender: 'M' | 'F' }) => void;
  onCancel: () => void;
  initialData?: { first_name: string; last_name: string; gender: 'M' | 'F' };
  title?: string;
}

const MemberForm = ({ onSubmit, onCancel, initialData, title }: MemberFormProps) => {
  const [firstName, setFirstName] = useState(initialData?.first_name || '');
  const [lastName, setLastName] = useState(initialData?.last_name || '');
  const [gender, setGender] = useState<'M' | 'F'>(initialData?.gender || 'M');
  const [errors, setErrors] = useState<{ firstName?: string; lastName?: string }>({});

  const validate = () => {
    const newErrors: { firstName?: string; lastName?: string } = {};
    const nameRegex = /^[a-zA-ZÀ-ÿ\s'-]+$/;

    if (!firstName.trim()) {
      newErrors.firstName = 'First name is required';
    } else if (firstName.length < 2) {
      newErrors.firstName = 'First name must be at least 2 characters';
    } else if (!nameRegex.test(firstName)) {
      newErrors.firstName = 'First name contains invalid characters';
    }

    if (lastName.trim() && !nameRegex.test(lastName)) {
      newErrors.lastName = 'Last name contains invalid characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit({ 
        first_name: firstName.trim(), 
        last_name: lastName.trim(), 
        gender 
      });
    }
  };

  return (
    <div className="absolute top-4 right-4 z-50 bg-white p-6 rounded-xl shadow-2xl border border-gray-200 w-80 animate-in fade-in slide-in-from-right-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold text-gray-800">{title || (initialData ? 'Update Member' : 'Add Family Member')}</h2>
        <button onClick={onCancel} className="text-gray-400 hover:text-gray-600">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
          <input
            autoFocus
            type="text"
            value={firstName}
            onChange={(e) => {
              setFirstName(e.target.value);
              if (errors.firstName) setErrors({ ...errors, firstName: undefined });
            }}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 outline-none transition-all ${
              errors.firstName ? 'border-red-500 focus:ring-red-200' : 'border-gray-300 focus:ring-indigo-500 focus:border-indigo-500'
            }`}
            placeholder="e.g. John"
          />
          {errors.firstName && <p className="text-red-500 text-xs mt-1 font-medium">{errors.firstName}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
          <input
            type="text"
            value={lastName}
            onChange={(e) => {
              setLastName(e.target.value);
              if (errors.lastName) setErrors({ ...errors, lastName: undefined });
            }}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 outline-none transition-all ${
              errors.lastName ? 'border-red-500 focus:ring-red-200' : 'border-gray-300 focus:ring-indigo-500 focus:border-indigo-500'
            }`}
            placeholder="e.g. Doe"
          />
          {errors.lastName && <p className="text-red-500 text-xs mt-1 font-medium">{errors.lastName}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
          <div className="flex gap-4 mt-1">
            <label className="flex items-center gap-2 cursor-pointer group">
              <input
                type="radio"
                name="gender"
                value="M"
                checked={gender === 'M'}
                onChange={() => setGender('M')}
                className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <span className="text-sm text-gray-700 group-hover:text-indigo-600 transition-colors">Male</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer group">
              <input
                type="radio"
                name="gender"
                value="F"
                checked={gender === 'F'}
                onChange={() => setGender('F')}
                className="w-4 h-4 text-pink-600 focus:ring-pink-500 cursor-pointer"
              />
              <span className="text-sm text-gray-700 group-hover:text-pink-600 transition-colors">Female</span>
            </label>
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 shadow-md hover:shadow-lg transition-all"
          >
            {initialData ? 'Update' : 'Create'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default MemberForm;
