'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Crown, Heart, Check, Loader2, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import PhotoUpload from '@/components/profile/PhotoUpload';
import SelfieUpload from '@/components/profile/SelfieUpload';

export default function OnboardingPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Form State
  const [step, setStep] = useState(1);
  const [gender, setGender] = useState<'male' | 'female' | null>(null);
  const [name, setName] = useState('');
  const [age, setAge] = useState<number | ''>('');
  const [city, setCity] = useState('Lagos');
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [selfieUrl, setSelfieUrl] = useState<string | null>(null);

  // UI state
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState<{
    is_founding_member: boolean;
    coin_balance: number;
    profile_count: number;
  } | null>(null);

  useEffect(() => {
    const checkUser = async () => {
      const supabase = createClient();
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) {
        router.push('/login');
      } else {
        setUser(user);
      }
      setLoadingUser(false);
    };
    checkUser();
  }, [router]);

  const totalSteps = gender === 'female' ? 6 : 5;

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (!gender) {
        setError('Please select your gender.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (name.trim().length < 2) {
        setError('Name must be at least 2 characters.');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      const ageNum = Number(age);
      if (!age || isNaN(ageNum)) {
        setError('Please enter a valid age.');
        return;
      }
      if (ageNum < 18) {
        setError('You must be 18 or older to join Ifede.');
        return;
      }
      setStep(4);
    } else if (step === 4) {
      if (city.trim().length === 0) {
        setError('Please enter your city.');
        return;
      }
      setStep(5);
    } else if (step === 5) {
      if (photoUrls.length === 0) {
        setError('Please upload at least one photo.');
        return;
      }
      if (gender === 'female') {
        setStep(6);
      } else {
        handleSubmit();
      }
    }
  };

  const handleBack = () => {
    setError(null);
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleSubmit = async (skippedSelfie = false) => {
    setError(null);
    setSubmitting(true);

    try {
      const refCode = localStorage.getItem('ifede_referral_code') || localStorage.getItem('referred_by');

      const response = await fetch('/api/profile/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          gender,
          name,
          age,
          city,
          photo_urls: photoUrls,
          selfie_url: skippedSelfie ? null : selfieUrl,
          referral_code_from_local_storage: refCode || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to complete profile creation.');
      }

      // Handle referral validation call if code was present
      if (refCode && user) {
        try {
          const valResponse = await fetch('/api/referral/validate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              code: refCode,
              new_user_id: user.id,
            }),
          });
          const valData = await valResponse.json();
          if (valResponse.ok) {
            console.log('Referral validated successfully:', valData);
          } else {
            console.error('Referral validation failed:', valData.error);
          }
        } catch (valErr) {
          console.error('Error during referral validation endpoint call:', valErr);
        } finally {
          localStorage.removeItem('ifede_referral_code');
          localStorage.removeItem('referred_by');
        }
      }

      setSuccessData({
        is_founding_member: data.is_founding_member,
        coin_balance: data.coin_balance,
        profile_count: data.profile_count,
      });
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  };

  if (loadingUser) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#08010f] text-white">
        <Loader2 className="w-8 h-8 text-[#f0a0b0] animate-spin" />
      </div>
    );
  }

  // Success view (Founding member or regular welcome banner)
  if (successData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#08010f] text-white p-6 relative">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-72 h-72 bg-[#f0a0b0] opacity-5 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-md bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md text-center space-y-6 z-10 shadow-2xl">
          {successData.is_founding_member ? (
            <>
              {/* Founding Member Reward View */}
              <div className="mx-auto w-20 h-20 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                <Crown className="w-10 h-10 text-[#f59e0b] animate-bounce" />
              </div>
              <h1 className="text-3xl font-serif font-bold tracking-wide text-[#f59e0b]">
                Welcome, Founding Member!
              </h1>
              <div className="p-4 bg-gradient-to-r from-amber-600/20 to-amber-500/10 border border-amber-500/20 rounded-2xl">
                <p className="text-sm font-body text-gray-300 font-semibold leading-relaxed">
                  👑 You are Founding Member #{successData.profile_count}
                </p>
                <p className="text-xs text-amber-500/80 mt-1 font-body">
                  Your permanent badge has been added to your profile card.
                </p>
              </div>
              <p className="text-sm text-gray-400 font-body">
                As an early adopter in Lagos, <span className="text-white font-bold">{successData.coin_balance} bonus coins</span> have been credited to your wallet!
              </p>
            </>
          ) : (
            <>
              {/* Standard Member Reward View */}
              <div className="mx-auto w-20 h-20 rounded-full bg-pink-500/10 border border-pink-500/20 flex items-center justify-center">
                <Heart className="w-10 h-10 text-[#f0a0b0] animate-pulse" />
              </div>
              <h1 className="text-3xl font-serif font-bold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-[#f0a0b0] to-pink-400">
                Profile Completed!
              </h1>
              <p className="text-sm text-gray-300 font-body">
                Welcome to the Ifede family! Your profile is all set.
              </p>
              <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                <p className="text-sm font-semibold text-[#f0a0b0] font-body">
                  🎁 {successData.coin_balance} free coins have been added
                </p>
                <p className="text-xs text-gray-400 mt-1 font-body">
                  Use them to like profiles and send messages!
                </p>
              </div>
            </>
          )}

          <button
            onClick={() => {
              window.location.href = '/discover';
            }}
            className="w-full bg-[#f0a0b0] hover:bg-[#eb8f9f] text-[#08010f] font-bold rounded-xl py-3.5 text-sm transition-all duration-200 shadow-lg shadow-[#f0a0b0]/20 font-body cursor-pointer"
          >
            Start Discovering
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#08010f] text-white relative">
      {/* Step Progress Bar */}
      <div className="w-full bg-white/5 h-1.5 sticky top-0 z-50">
        <div
          className="bg-[#f0a0b0] h-full transition-all duration-300"
          style={{ width: `${(step / totalSteps) * 100}%` }}
        />
      </div>

      <div className="flex-1 flex flex-col justify-center p-6 relative">
        {/* Pink Glow Background */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-72 h-72 bg-[#f0a0b0] opacity-5 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-md mx-auto space-y-8 z-10">
          {/* Back Button and Step Indicator */}
          <div className="flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                disabled={submitting}
                className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-white transition-colors duration-200"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            ) : (
              <div />
            )}
            <span className="text-xs font-semibold text-gray-500 font-body">
              Step {step} of {totalSteps}
            </span>
          </div>

          {/* Form Card */}
          <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md shadow-xl space-y-6">
            {error && (
              <div className="p-3.5 text-sm text-red-300 bg-red-950/30 border border-red-900/50 rounded-xl font-body">
                {error}
              </div>
            )}

            {/* STEP 1: Gender */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-serif font-bold">What is your gender?</h2>
                  <p className="text-xs text-gray-400 font-body">We will show you people of the opposite gender</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setGender('male');
                      setStep(2);
                    }}
                    className={`flex flex-col items-center gap-3 py-6 rounded-2xl border transition-all duration-200 font-body ${
                      gender === 'male'
                        ? 'bg-[#f0a0b0] text-[#08010f] border-[#f0a0b0] shadow-lg shadow-[#f0a0b0]/20'
                        : 'bg-white/5 border-white/10 text-white hover:border-[#f0a0b0]/40'
                    }`}
                  >
                    <span className="text-4xl">👨</span>
                    <span className="font-bold text-sm">Man</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGender('female');
                      setStep(2);
                    }}
                    className={`flex flex-col items-center gap-3 py-6 rounded-2xl border transition-all duration-200 font-body ${
                      gender === 'female'
                        ? 'bg-[#f0a0b0] text-[#08010f] border-[#f0a0b0] shadow-lg shadow-[#f0a0b0]/20'
                        : 'bg-white/5 border-white/10 text-white hover:border-[#f0a0b0]/40'
                    }`}
                  >
                    <span className="text-4xl">👩</span>
                    <span className="font-bold text-sm">Woman</span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: First Name */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-serif font-bold">What is your first name?</h2>
                  <p className="text-xs text-gray-400 font-body">Use the name you want matches to call you</p>
                </div>
                <div className="space-y-2">
                  <input
                    type="text"
                    required
                    placeholder="e.g. Chidinma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#f0a0b0] focus:ring-1 focus:ring-[#f0a0b0] transition duration-200 font-body text-white"
                  />
                </div>
              </div>
            )}

            {/* STEP 3: Age */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-serif font-bold">How old are you?</h2>
                  <p className="text-xs text-gray-400 font-body">You must be 18 or older to join Ifede</p>
                </div>
                <div className="space-y-2">
                  <input
                    type="number"
                    required
                    min={18}
                    placeholder="Age"
                    value={age}
                    onChange={(e) => setAge(e.target.value ? parseInt(e.target.value, 10) : '')}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#f0a0b0] focus:ring-1 focus:ring-[#f0a0b0] transition duration-200 font-body text-white"
                  />
                </div>
              </div>
            )}

            {/* STEP 4: City */}
            {step === 4 && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-serif font-bold">Where do you live?</h2>
                  <p className="text-xs text-gray-400 font-body">Lagos is pre-filled as our launch location</p>
                </div>
                <div className="space-y-2">
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#f0a0b0] focus:ring-1 focus:ring-[#f0a0b0] transition duration-200 font-body text-white"
                  />
                </div>
              </div>
            )}

            {/* STEP 5: Photo Upload */}
            {step === 5 && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-serif font-bold">Add your photos</h2>
                  <p className="text-xs text-gray-400 font-body">Upload up to 3 profile photos</p>
                </div>
                <PhotoUpload photos={photoUrls} onPhotosChange={setPhotoUrls} />
              </div>
            )}

            {/* STEP 6: Selfie Upload (Women Only) */}
            {step === 6 && gender === 'female' && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <div className="inline-flex items-center gap-1 text-xs text-[#f0a0b0] bg-pink-500/10 border border-pink-500/20 px-3 py-1 rounded-full font-semibold font-body mb-2">
                    <ShieldCheck className="w-3.5 h-3.5" /> Get your Verified badge ✅
                  </div>
                  <h2 className="text-2xl font-serif font-bold">Verify your profile</h2>
                  <p className="text-xs text-gray-400 leading-relaxed font-body">
                    Take a quick selfie to show you're real. Verified profiles get 2× more matches.
                  </p>
                </div>
                <SelfieUpload
                  selfieUrl={selfieUrl}
                  onSelfieChange={setSelfieUrl}
                  onSkip={() => handleSubmit(true)}
                />
              </div>
            )}

            {/* Next / Submit Buttons */}
            {step < totalSteps && (
              <button
                type="button"
                onClick={handleNext}
                className="w-full bg-[#f0a0b0] hover:bg-[#eb8f9f] text-[#08010f] font-bold rounded-xl py-3.5 text-sm transition-all duration-200 shadow-lg shadow-[#f0a0b0]/20 flex items-center justify-center gap-1.5 font-body"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === totalSteps && (step !== 6 || selfieUrl) && (
              <button
                type="button"
                onClick={() => handleSubmit(false)}
                disabled={submitting}
                className="w-full bg-[#f0a0b0] hover:bg-[#eb8f9f] text-[#08010f] font-bold rounded-xl py-3.5 text-sm transition-all duration-200 shadow-lg shadow-[#f0a0b0]/20 flex items-center justify-center gap-1.5 font-body disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Saving Profile...
                  </>
                ) : (
                  <>
                    Complete my profile <Check className="w-4 h-4" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
