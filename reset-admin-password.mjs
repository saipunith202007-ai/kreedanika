import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.argv[2];

if (!supabaseUrl) {
  console.error('❌ Missing SUPABASE_URL environment variable.');
  process.exit(1);
}
if (!serviceRoleKey) {
  console.error('❌ Error: Service role key is required!');
  console.log('\nUsage: SUPABASE_SERVICE_ROLE_KEY=... node reset-admin-password.mjs <userId> <newPassword>');
  console.log('   or: node reset-admin-password.mjs YOUR_SERVICE_ROLE_KEY <userId> <newPassword>\n');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function resetPassword() {
  const keyArgStart = serviceRoleKey === process.argv[2] ? 3 : 2;
  const userId = process.argv[keyArgStart];
  const newPassword = process.argv[keyArgStart + 1];

  if (!userId || !newPassword) {
    console.error('❌ User ID and new password are required.');
    console.log('\nUsage: SUPABASE_SERVICE_ROLE_KEY=... node reset-admin-password.mjs <userId> <newPassword>\n');
    process.exit(1);
  }

  console.log('🔄 Updating password for user ID:', userId);

  const { data, error } = await supabase.auth.admin.updateUserById(
    userId,
    { password: newPassword }
  );

  if (error) {
    console.error('❌ Error updating password:', error.message);
    process.exit(1);
  }

  console.log('✅ Password updated successfully!');
  console.log('\n⚠️  IMPORTANT: Change this password after logging in!');
}

resetPassword();
