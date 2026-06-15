import { createAdminClient } from './supabase/admin';

/**
 * Checks if a user has an active, non-expired subscription.
 */
export async function isSubscribed(userId: string): Promise<boolean> {
  try {
    const adminSupabase = createAdminClient();
    const now = new Date().toISOString();

    const { data, error } = await adminSupabase
      .from('subscriptions')
      .select('id')
      .eq('user_id', userId)
      .eq('is_active', true)
      .gt('expires_at', now)
      .maybeSingle();

    if (error || !data) {
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error in isSubscribed helper:', error);
    return false;
  }
}

/**
 * Atomically (via read-then-write check) deducts coins from a profile.
 * Inserts a transaction record in coin_ledger.
 */
export async function deductCoins(
  userId: string,
  amount: number,
  type: string,
  ref?: string
): Promise<{ success: boolean; newBalance: number }> {
  try {
    const adminSupabase = createAdminClient();

    // 1. Get current balance
    const { data: profile, error: profileError } = await adminSupabase
      .from('profiles')
      .select('coin_balance')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      throw new Error(profileError?.message || 'Profile not found.');
    }

    const currentBalance = profile.coin_balance ?? 0;

    // 2. Check if sufficient
    if (currentBalance < amount) {
      return { success: false, newBalance: currentBalance };
    }

    const newBalance = currentBalance - amount;

    // 3. Deduct balance
    const { error: updateError } = await adminSupabase
      .from('profiles')
      .update({ coin_balance: newBalance })
      .eq('id', userId);

    if (updateError) {
      throw new Error(`Failed to deduct coins: ${updateError.message}`);
    }

    // 4. Write to ledger
    const { error: ledgerError } = await adminSupabase
      .from('coin_ledger')
      .insert({
        user_id: userId,
        type: type,
        amount: -amount,
        balance_after: newBalance,
        ref: ref || null,
      });

    if (ledgerError) {
      console.error('Ledger logging failed but balance was updated:', ledgerError);
    }

    return { success: true, newBalance };
  } catch (error) {
    console.error('Error in deductCoins helper:', error);
    throw error;
  }
}

/**
 * Credits coins to a profile and logs to coin_ledger.
 * Returns the updated balance.
 */
export async function creditCoins(
  userId: string,
  amount: number,
  type: string,
  ref?: string,
  provider?: string
): Promise<number> {
  try {
    const adminSupabase = createAdminClient();

    // 1. Get current balance
    const { data: profile, error: profileError } = await adminSupabase
      .from('profiles')
      .select('coin_balance')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      throw new Error(profileError?.message || 'Profile not found.');
    }

    const currentBalance = profile.coin_balance ?? 0;
    const newBalance = currentBalance + amount;

    // 2. Update balance
    const { error: updateError } = await adminSupabase
      .from('profiles')
      .update({ coin_balance: newBalance })
      .eq('id', userId);

    if (updateError) {
      throw new Error(`Failed to credit coins: ${updateError.message}`);
    }

    // 3. Write to ledger
    const { error: ledgerError } = await adminSupabase
      .from('coin_ledger')
      .insert({
        user_id: userId,
        type: type,
        amount: amount,
        balance_after: newBalance,
        ref: ref || null,
        provider: provider || null,
      });

    if (ledgerError) {
      console.error('Ledger logging failed but balance was updated:', ledgerError);
    }

    return newBalance;
  } catch (error) {
    console.error('Error in creditCoins helper:', error);
    throw error;
  }
}

