import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing required environment variables.');
  console.log('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createAdminUser() {
  const adminEmail = process.argv[2] || 'admin@kreedanika.com';
  const adminPassword = process.argv[3];

  if (!adminPassword) {
    console.error('❌ Password is required.');
    console.log('\nUsage: node create-admin-user.mjs [email] <password>\n');
    process.exit(1);
  }

  try {
    console.log('Creating admin user...');

    try {
      const { data: existingUsers } = await supabase.auth.admin.listUsers();
      const existingUser = existingUsers.users.find(u => u.email === adminEmail);

      if (existingUser) {
        console.log('Deleting existing user...');
        await supabase.auth.admin.deleteUser(existingUser.id);
      }
    } catch (err) {
      console.log('No existing user to delete');
    }

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: {
        role: 'admin'
      }
    });

    if (authError) {
      console.error('Error creating user:', authError);
      process.exit(1);
    }

    console.log('User created successfully!');
    console.log('User ID:', authData.user.id);

    const { error: adminError } = await supabase
      .from('admin_users')
      .upsert({
        id: authData.user.id,
        email: adminEmail,
        role: 'super_admin'
      });

    if (adminError) {
      console.error('Error adding to admin_users:', adminError);
      process.exit(1);
    }

    console.log('\n✅ Admin user created successfully!');
    console.log('\n📧 Email:', adminEmail);
    console.log('\n⚠️  Please change the password after first login!');

  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

createAdminUser();
