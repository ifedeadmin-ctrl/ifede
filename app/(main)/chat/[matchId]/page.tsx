'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Send, ShieldCheck, Crown, Loader2, Coins, AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import OutOfCoinsModal from '@/components/chat/OutOfCoinsModal';
import { format } from 'date-fns';
import { hasContactDetails } from '@/lib/contact-filter';

interface MatchedUser {
  id: string;
  name: string;
  age: number;
  city: string;
  photo_urls: string[] | null;
  verification_status: 'unverified' | 'pending' | 'verified';
  is_founding_member: boolean;
  is_online: boolean;
}

interface Message {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
  is_blocked?: boolean;
}

export default function ChatRoomPage() {
  const router = useRouter();
  const params = useParams();
  const matchId = params.matchId as string;

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [coinBalance, setCoinBalance] = useState<number>(0);
  const [referralCode, setReferralCode] = useState<string>('');
  
  const [matchedUser, setMatchedUser] = useState<MatchedUser | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  
  const [inputText, setInputText] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);
  
  // UI Errors & Modals
  const [loading, setLoading] = useState<boolean>(true);
  const [localWarning, setLocalWarning] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [outOfCoinsOpen, setOutOfCoinsOpen] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom helper
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 1. Fetch current user and profile coins
  const fetchCurrentUser = async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }
    setCurrentUser(user);

    try {
      const res = await fetch('/api/profile/me');
      const data = await res.json();
      if (res.ok && data.success && data.profile) {
        setCoinBalance(data.profile.coin_balance ?? 0);
        setReferralCode(data.profile.referral_code ?? '');
      }
    } catch (err) {
      console.error('Failed to fetch user profile:', err);
    }
  };

  // 2. Fetch connection details and message history
  const fetchChatDetails = async () => {
    if (!currentUser) return;
    try {
      const supabase = createClient();

      // Fetch match participants
      const { data: match, error: matchError } = await supabase
        .from('matches')
        .select('user_a_id, user_b_id')
        .eq('id', matchId)
        .single();

      if (matchError || !match) {
        setServerError('Conversation not found.');
        setLoading(false);
        return;
      }

      const otherUserId = match.user_a_id === currentUser.id ? match.user_b_id : match.user_a_id;

      // Fetch other participant profile details
      const { data: otherProfile, error: otherProfileError } = await supabase
        .from('profiles')
        .select('id, name, age, city, photo_urls, is_online, verification_status, is_founding_member')
        .eq('id', otherUserId)
        .single();

      if (otherProfileError || !otherProfile) {
        setServerError('Participant profile not found.');
        setLoading(false);
        return;
      }

      setMatchedUser({
        id: otherProfile.id,
        name: otherProfile.name || 'Lagos Single',
        age: otherProfile.age || 18,
        city: otherProfile.city || 'Lagos',
        photo_urls: otherProfile.photo_urls,
        verification_status: otherProfile.verification_status,
        is_founding_member: otherProfile.is_founding_member,
        is_online: otherProfile.is_online,
      });

      // Fetch messages history
      const historyRes = await fetch(`/api/chat/messages?match_id=${matchId}`);
      const historyData = await historyRes.json();
      if (historyRes.ok && historyData.success) {
        setMessages(historyData.messages || []);
      }
    } catch (err: any) {
      console.error('Error fetching chat history:', err);
      setServerError('An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchChatDetails();
    }
  }, [currentUser]);

  // 3. Supabase Realtime Listener for incoming live messages
  useEffect(() => {
    if (!matchId) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`chat-messages-${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `match_id=eq.${matchId}`,
        },
        (payload: any) => {
          setMessages((prev) => {
            // Deduplicate if already added locally
            if (prev.some((m) => m.id === payload.new.id)) return prev;
            return [...prev, payload.new];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId]);

  // 4. Send Message Handler
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalWarning(null);
    setServerError(null);

    const messageText = inputText.trim();
    if (!messageText) return;

    // A. Local Client-Side Filter: Instant Warning Toast on Contact Sharing
    const containsContacts = hasContactDetails(messageText);
    if (containsContacts) {
      setLocalWarning('⚠️ Sharing links, phone numbers, or social handles is not allowed for your safety.');
      return;
    }

    setSending(true);

    try {
      const res = await fetch('/api/chat/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          match_id: matchId,
          content: messageText,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.outOfCoins) {
          setOutOfCoinsOpen(true);
          return;
        }
        if (data.contactBlocked) {
          setServerError(`⚠️ Message Blocked: ${data.message} (Strikes: ${data.strike_count}/3)`);
          if (data.isBanned) {
            router.push('/suspended');
          }
          return;
        }
        throw new Error(data.error || 'Failed to send message.');
      }

      if (data.success && data.message) {
        // Optimistically add to messages
        setMessages((prev) => [...prev, data.message]);
        setInputText('');

        // Update local coins balance if deducted
        if (data.new_balance !== undefined) {
          setCoinBalance(data.new_balance);
        }
      }
    } catch (err: any) {
      setServerError(err.message || 'Failed to deliver message. Please retry.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#08010f] text-white flex flex-col font-body">
      {/* Chat Header */}
      <header className="sticky top-0 z-40 bg-[#08010f]/90 backdrop-blur-md border-b border-white/5 py-3.5 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <Link
              href="/matches"
              className="p-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-gray-400 hover:text-white transition duration-200"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-full bg-white/5 animate-pulse" />
                <div className="w-24 h-4 bg-white/5 rounded animate-pulse" />
              </div>
            ) : matchedUser ? (
              <div className="flex items-center gap-2.5">
                {/* Profile Pic */}
                <div className="relative w-9 h-9 rounded-full overflow-hidden border border-white/10 bg-neutral-900 shrink-0">
                  {matchedUser.photo_urls?.[0] ? (
                    <img
                      src={matchedUser.photo_urls[0]}
                      alt={matchedUser.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-neutral-900 flex items-center justify-center text-xs">
                      👤
                    </div>
                  )}
                  {/* Online dot indicator */}
                  {matchedUser.is_online && (
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-[#08010f] ring-1 ring-emerald-500/50" />
                  )}
                </div>

                {/* Name & Badge details */}
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold font-serif text-white leading-none">
                      {matchedUser.name}
                    </span>
                    {matchedUser.verification_status === 'verified' && (
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    )}
                    {matchedUser.is_founding_member && (
                      <Crown className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
                    )}
                  </div>
                  <span className="text-[10px] text-gray-500 mt-0.5 leading-none">
                    {matchedUser.city} · {matchedUser.age} yrs
                  </span>
                </div>
              </div>
            ) : null}
          </div>

          {/* User coin status */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-[#f59e0b] font-body">
            <Coins className="w-3.5 h-3.5" />
            <span>{coinBalance} coins</span>
          </div>
        </div>
      </header>

      {/* Messages area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-4 overflow-y-auto space-y-4 flex flex-col">
        {loading ? (
          <div className="flex flex-col items-center justify-center flex-1 gap-2">
            <Loader2 className="w-8 h-8 text-[#f0a0b0] animate-spin" />
            <p className="text-xs text-gray-500">Loading conversation history...</p>
          </div>
        ) : serverError ? (
          <div className="flex items-center gap-2 p-4 text-sm text-red-300 bg-red-950/30 border border-red-900/50 rounded-2xl max-w-md mx-auto mt-10">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
            <span>{serverError}</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 text-center py-20 space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#f0a0b0]/10 flex items-center justify-center border border-[#f0a0b0]/20 text-xl animate-pulse">
              💬
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-white font-serif">Say hello to {matchedUser?.name}!</p>
              <p className="text-[11px] text-gray-500 max-w-xs leading-relaxed">
                Connect and keep it fun. Messages cost 5 coins (free for subscribers).
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5 flex-1">
            {messages.map((msg) => {
              const isMe = msg.sender_id === currentUser?.id;
              return (
                <div
                  key={msg.id}
                  className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                      isMe
                        ? 'bg-[#f0a0b0] text-[#08010f] font-bold rounded-tr-sm shadow-md shadow-[#f0a0b0]/5'
                        : 'bg-white/5 border border-white/10 text-gray-200 rounded-tl-sm'
                    }`}
                  >
                    <p className="break-words">{msg.content}</p>
                    <p
                      className={`text-[9px] mt-1.5 text-right ${
                        isMe ? 'text-[#08010f]/60' : 'text-gray-500'
                      }`}
                    >
                      {format(new Date(msg.created_at), 'HH:mm')}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </main>

      {/* Input container */}
      {matchedUser && (
        <footer className="sticky bottom-0 bg-[#08010f]/95 border-t border-white/5 p-4 z-40 backdrop-blur-md">
          <div className="max-w-4xl w-full mx-auto space-y-3">
            {localWarning && (
              <div className="flex items-center gap-1.5 p-2.5 text-[11px] text-red-300 bg-red-950/20 border border-red-900/40 rounded-xl max-w-lg mx-auto">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{localWarning}</span>
              </div>
            )}

            <form onSubmit={handleSendMessage} className="flex gap-2 items-end max-w-3xl mx-auto">
              <div className="flex-1 bg-white/5 border border-white/10 focus-within:border-[#f0a0b0] focus-within:ring-1 focus-within:ring-[#f0a0b0] rounded-2xl py-2.5 px-4 transition duration-200">
                <textarea
                  rows={1}
                  required
                  placeholder={`Message ${matchedUser.name}...`}
                  value={inputText}
                  onChange={(e) => {
                    setInputText(e.target.value);
                    if (localWarning) setLocalWarning(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                  className="w-full bg-transparent border-none focus:outline-none focus:ring-0 text-xs placeholder:text-gray-600 resize-none font-body max-h-24 overflow-y-auto leading-normal py-0.5"
                />
              </div>

              <button
                type="submit"
                disabled={sending || inputText.trim() === ''}
                className="bg-[#f0a0b0] hover:bg-[#eb8f9f] text-[#08010f] p-3 rounded-2xl transition-all duration-200 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-[#f0a0b0]/10"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#08010f]" />
                ) : (
                  <Send className="w-4 h-4 text-[#08010f] fill-[#08010f]" />
                )}
              </button>
            </form>
          </div>
        </footer>
      )}

      {/* Out of Coins Modal */}
      {matchedUser && (
        <OutOfCoinsModal
          isOpen={outOfCoinsOpen}
          onClose={() => setOutOfCoinsOpen(false)}
          matchName={matchedUser.name}
          trigger="message"
          referralCode={referralCode}
        />
      )}
    </div>
  );
}
