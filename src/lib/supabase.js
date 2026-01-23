import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
// ★ @env에서 가져오기 (이제 소스코드에 키가 안 보입니다!)
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '@env';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);