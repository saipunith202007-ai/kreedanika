import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.argv[2];

if (!supabaseUrl) {
  console.error('❌ Missing SUPABASE_URL environment variable.');
  process.exit(1);
}
if (!serviceRoleKey) {
  console.error('❌ Error: Service role key is required!');
  console.log('\nUsage: SUPABASE_SERVICE_ROLE_KEY=... node create-admin.mjs [email] [password]');
  console.log('   or: node create-admin.mjs YOUR_SERVICE_ROLE_KEY [email] [password]\n');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createAdmin() {
  const adminEmail = process.argv[serviceRoleKey === process.argv[2] ? 3 : 2] || 'admin@kreedanika.com';
  const adminPassword = process.argv[serviceRoleKey === process.argv[2] ? 4 : 3];

  if (!adminPassword) {
    console.error('❌ Password is required.');
    console.log('\nUsage: SUPABASE_SERVICE_ROLE_KEY=... node create-admin.mjs [email] <password>\n');
    process.exit(1);
  }

  try {
    console.log('🔄 Creating admin user...\n');

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: {
        role: 'admin'
      }
    });

    if (authError) {
      if (authError.message.includes('already registered')) {
        console.log('ℹ️  User already exists, updating password...\n');

        const { data: users } = await supabase.auth.admin.listUsers();
        const existingUser = users.users.find(u => u.email === adminEmail);

        if (existingUser) {
          await supabase.auth.admin.updateUserById(existingUser.id, {
            password: adminPassword
          });

          const { error: adminError } = await supabase
            .from('admin_users')
            .upsert({
              id: existingUser.id,
              email: adminEmail,
              role: 'super_admin'
            });

          if (adminError) {
            console.error('❌ Error adding to admin_users:', adminError.message);
            process.exit(1);
          }

          console.log('✅ Admin account updated successfully!\n');
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
          console.log('📧 Email:', adminEmail);
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
          console.log('🌐 Login at: /admin\n');
          process.exit(0);
        }
      } else {
        throw authError;
      }
    }

    const { error: adminError } = await supabase
      .from('admin_users')
      .insert({
        id: authData.user.id,
        email: adminEmail,
        role: 'super_admin'
      });

    if (adminError) {
      console.error('❌ Error adding to admin_users:', adminError.message);
      process.exit(1);
    }

    console.log('✅ Admin account created successfully!\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📧 Email:', adminEmail);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('🌐 Login at: /admin\n');
    console.log('⚠️  IMPORTANT: Change this password after first login!\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

createAdmin();
