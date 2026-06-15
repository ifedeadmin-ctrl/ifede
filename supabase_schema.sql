-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: waitlist
CREATE TABLE IF NOT EXISTS waitlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    gender TEXT NOT NULL,  -- 'Man' | 'Woman'
    age_range TEXT NOT NULL,
    area TEXT NOT NULL,  -- Lagos area
    whatsapp TEXT,
    email TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Table: profiles
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
    gender TEXT CHECK (gender IN ('male', 'female')),
    name TEXT,
    age INTEGER CHECK (age >= 18),
    city TEXT,
    bio TEXT,
    interests TEXT[],
    photo_urls TEXT[], -- max 3
    is_online BOOLEAN DEFAULT false,
    coin_balance INTEGER DEFAULT 0,
    free_coins_claimed BOOLEAN DEFAULT false,
    is_founding_member BOOLEAN DEFAULT false,
    referral_code TEXT UNIQUE,
    referred_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    verification_status TEXT DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified')),
    selfie_url TEXT,
    strike_count INTEGER DEFAULT 0,
    is_banned BOOLEAN DEFAULT false,
    is_admin BOOLEAN DEFAULT false,
    last_seen TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Table: subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    plan TEXT NOT NULL,  -- 'daily' | 'weekly' | 'monthly'
    currency TEXT DEFAULT 'NGN',  -- 'NGN' | 'USD'
    provider TEXT NOT NULL,  -- 'paystack' | 'flutterwave'
    payment_ref TEXT NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Table: referrals
CREATE TABLE IF NOT EXISTS referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referrer_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    referred_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
    signup_coins_paid BOOLEAN DEFAULT false,
    sub_coins_paid BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Table: likes
CREATE TABLE IF NOT EXISTS likes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    to_user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(from_user_id, to_user_id)
);

-- Table: matches
CREATE TABLE IF NOT EXISTS matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_a_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    user_b_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    matched_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_a_id, user_b_id)
);

-- Table: messages
CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_blocked BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Table: coin_ledger
CREATE TABLE IF NOT EXISTS coin_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL,  -- 'signup_bonus' | 'referral_bonus' | 'purchase' | 'gift_sent' | 'gift_received' | 'spent_like' | 'spent_message'
    amount INTEGER NOT NULL,  -- positive = credit, negative = debit
    balance_after INTEGER NOT NULL,
    ref TEXT,
    provider TEXT,  -- 'paystack' | 'flutterwave' | null
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Table: coin_requests
CREATE TABLE IF NOT EXISTS coin_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    to_user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Table: push_subscriptions
CREATE TABLE IF NOT EXISTS push_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security (RLS)
ALTER TABLE waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE coin_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE coin_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Waitlist
DROP POLICY IF EXISTS "Allow public waitlist signup" ON waitlist;
DROP POLICY IF EXISTS "Allow authenticated waitlist signup" ON waitlist;
CREATE POLICY "Allow public waitlist signup" ON waitlist
    FOR INSERT WITH CHECK (
        name IS NOT NULL AND 
        gender IN ('Man', 'Woman') AND 
        age_range IS NOT NULL AND 
        area IS NOT NULL
    );
CREATE POLICY "Allow admins to read waitlist" ON waitlist
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() AND profiles.is_admin = true
        )
    );

-- Profiles
CREATE POLICY "Allow public read access to active profiles" ON profiles
    FOR SELECT USING (is_banned = false);
CREATE POLICY "Allow users to update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Allow users to insert own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Subscriptions
CREATE POLICY "Allow users to view own subscriptions" ON subscriptions
    FOR SELECT USING (auth.uid() = user_id);

-- Referrals
CREATE POLICY "Allow users to view own referral details" ON referrals
    FOR SELECT USING (auth.uid() = referrer_id OR auth.uid() = referred_id);

-- Likes
CREATE POLICY "Allow users to view own likes" ON likes
    FOR SELECT USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);
CREATE POLICY "Allow users to send likes" ON likes
    FOR INSERT WITH CHECK (auth.uid() = from_user_id);
CREATE POLICY "Allow users to delete own likes" ON likes
    FOR DELETE USING (auth.uid() = from_user_id);

-- Matches
CREATE POLICY "Allow users to view own matches" ON matches
    FOR SELECT USING (auth.uid() = user_a_id OR auth.uid() = user_b_id);

-- Messages
CREATE POLICY "Allow participants to read messages" ON messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM matches
            WHERE matches.id = match_id AND (matches.user_a_id = auth.uid() OR matches.user_b_id = auth.uid())
        )
    );
CREATE POLICY "Allow participants to send messages" ON messages
    FOR INSERT WITH CHECK (
        auth.uid() = sender_id AND
        EXISTS (
            SELECT 1 FROM matches
            WHERE matches.id = match_id AND (matches.user_a_id = auth.uid() OR matches.user_b_id = auth.uid())
        )
    );

-- Coin Ledger
CREATE POLICY "Allow users to read own ledger" ON coin_ledger
    FOR SELECT USING (auth.uid() = user_id);

-- Coin Requests
CREATE POLICY "Allow users to read own coin requests" ON coin_requests
    FOR SELECT USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);
CREATE POLICY "Allow users to create coin requests" ON coin_requests
    FOR INSERT WITH CHECK (auth.uid() = from_user_id);
CREATE POLICY "Allow users to update own coin requests" ON coin_requests
    FOR UPDATE USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);

-- Push Subscriptions
CREATE POLICY "Allow users to manage own push subscriptions" ON push_subscriptions
    FOR ALL USING (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- ROLE GRANTS
-- Required so Supabase PostgREST (anon + authenticated roles)
-- can actually reach the tables. RLS policies alone are not
-- enough — Postgres checks GRANT before evaluating policies.
-- ─────────────────────────────────────────────────────────────

-- Schema usage
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Waitlist: anon can INSERT (sign up) — no SELECT for privacy
GRANT INSERT ON waitlist TO anon;
GRANT SELECT ON waitlist TO authenticated, service_role;

-- Profiles: anon can SELECT (discover page); authenticated can INSERT/UPDATE own
GRANT SELECT ON profiles TO anon, authenticated, service_role;
GRANT INSERT, UPDATE ON profiles TO authenticated, service_role;

-- All other tables: authenticated users only
GRANT SELECT, INSERT, UPDATE, DELETE ON subscriptions TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON referrals TO authenticated, service_role;
GRANT SELECT, INSERT, DELETE ON likes TO authenticated, service_role;
GRANT SELECT, INSERT ON matches TO authenticated, service_role;
GRANT SELECT, INSERT ON messages TO authenticated, service_role;
GRANT SELECT, INSERT ON coin_ledger TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE ON coin_requests TO authenticated, service_role;
GRANT SELECT, INSERT, DELETE ON push_subscriptions TO authenticated, service_role;

-- Sequences (needed for UUID generation in some Postgres versions)
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

