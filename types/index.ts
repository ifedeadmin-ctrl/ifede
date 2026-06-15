export interface Waitlist {
  id: string;
  name: string;
  gender: string;
  age_range: string;
  area: string;
  whatsapp?: string;
  email?: string;
  created_at?: string;
}

export interface Profile {
  id: string;
  gender?: 'male' | 'female';
  name?: string;
  age?: number;
  city?: string;
  bio?: string;
  interests?: string[];
  photo_urls?: string[];
  is_online?: boolean;
  coin_balance?: number;
  free_coins_claimed?: boolean;
  is_founding_member?: boolean;
  referral_code?: string;
  referred_by?: string;
  verification_status?: 'unverified' | 'pending' | 'verified';
  selfie_url?: string;
  strike_count?: number;
  is_banned?: boolean;
  is_admin?: boolean;
  last_seen?: string;
  created_at?: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan: 'daily' | 'weekly' | 'monthly';
  currency: 'NGN' | 'USD';
  provider: 'paystack' | 'flutterwave';
  payment_ref: string;
  starts_at: string;
  expires_at: string;
  is_active?: boolean;
  created_at?: string;
}

export interface Referral {
  id: string;
  referrer_id: string;
  referred_id: string;
  signup_coins_paid?: boolean;
  sub_coins_paid?: boolean;
  created_at?: string;
}

export interface Like {
  id: string;
  from_user_id: string;
  to_user_id: string;
  created_at?: string;
}

export interface Match {
  id: string;
  user_a_id: string;
  user_b_id: string;
  matched_at?: string;
}

export interface Message {
  id: string;
  match_id: string;
  sender_id: string;
  content: string;
  is_blocked?: boolean;
  created_at?: string;
}

export interface CoinLedger {
  id: string;
  user_id: string;
  type: 'signup_bonus' | 'referral_bonus' | 'purchase' | 'gift_sent' | 'gift_received' | 'spent_like' | 'spent_message';
  amount: number;
  balance_after: number;
  ref?: string;
  provider?: 'paystack' | 'flutterwave';
  created_at?: string;
}

export interface CoinRequest {
  id: string;
  from_user_id: string;
  to_user_id: string;
  amount: number;
  status: 'pending' | 'accepted' | 'declined';
  created_at?: string;
}

export interface PushSubscriptionDetails {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  created_at?: string;
}
