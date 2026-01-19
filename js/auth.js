// Authentication Logic
document.addEventListener('DOMContentLoaded', () => {
    const signupForm = document.getElementById('signup-form');
    const loginForm = document.getElementById('login-form');

    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const fullname = document.getElementById('fullname').value;
            const role = document.querySelector('input[name="role"]:checked').value;

            try {
                const { data, error } = await supabaseClient.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            full_name: fullname,
                            role: role
                        }
                    }
                });

                if (error) throw error;

                if (data.user) {
                    // Create profile in 'profiles' table
                    const { error: profileError } = await supabaseClient
                        .from('profiles')
                        .insert([
                            { id: data.user.id, full_name: fullname, role: role }
                        ]);

                    if (profileError) console.error('Profile creation error:', profileError);
                    
                    alert('Sign up successful! Please check your email for verification.');
                    window.location.href = 'login.html';
                }
            } catch (error) {
                alert(error.message);
            }
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            try {
                const { data, error } = await supabaseClient.auth.signInWithPassword({
                    email,
                    password
                });

                if (error) throw error;

                if (data.user) {
                    // Fetch user profile to check role
                    const { data: profile, error: profileError } = await supabaseClient
                        .from('profiles')
                        .select('role')
                        .eq('id', data.user.id)
                        .maybeSingle();

                    if (profileError) throw profileError;

                    if (!profile) {
                        alert('Profile not found. Please sign up again to create a complete account.');
                        await logout();
                        return;
                    }

                    // Redirect based on role
                    if (profile.role === 'admin') {
                        window.location.href = 'admin-dashboard.html';
                    } else {
                        window.location.href = 'student-dashboard.html';
                    }
                }
            } catch (error) {
                alert(error.message);
            }
        });
    }
});

// Helper function to check auth state
async function checkAuth() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) {
        window.location.href = 'login.html';
    }
    return session;
}

// Logout function
async function logout() {
    try {
        // We use a small delay or check to ensure the signout request is processed
        await supabaseClient.auth.signOut();
    } catch (error) {
        console.error('Logout error:', error);
    } finally {
        // Always redirect to home, even if the network request was aborted
        window.location.replace('index.html');
    }
}
