import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const configured = Boolean(url && key);

// Заглушки нужны, чтобы сборка не падала, если ключей ещё нет.
export const supabase = createClient(url || 'http://localhost:54321', key || 'anon-key-missing');
