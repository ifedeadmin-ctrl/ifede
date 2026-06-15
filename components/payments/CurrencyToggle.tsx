'use client';

interface CurrencyToggleProps {
  currency: 'NGN' | 'USD';
  onChange: (currency: 'NGN' | 'USD') => void;
}

export default function CurrencyToggle({ currency, onChange }: CurrencyToggleProps) {
  return (
    <div className="flex justify-center mb-6 font-body">
      <div className="bg-white/5 border border-white/10 rounded-2xl p-1 flex gap-1">
        <button
          type="button"
          onClick={() => onChange('NGN')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 focus:outline-none ${
            currency === 'NGN'
              ? 'bg-[#f0a0b0] text-[#08010f] shadow-md shadow-[#f0a0b0]/15'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <span>🇳🇬</span> I'm in Nigeria (NGN)
        </button>
        <button
          type="button"
          onClick={() => onChange('USD')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 focus:outline-none ${
            currency === 'USD'
              ? 'bg-[#f0a0b0] text-[#08010f] shadow-md shadow-[#f0a0b0]/15'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <span>🌍</span> I'm Outside Nigeria (USD)
        </button>
      </div>
    </div>
  );
}
