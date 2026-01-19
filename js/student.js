// Student Dashboard Logic
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Student Dashboard Initializing...');
    try {
        const session = await checkAuth();
        if (session) {
            console.log('Auth session found for user:', session.user.id);
            const { data: profile, error: profileError } = await supabaseClient
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .maybeSingle();

            if (profileError) {
                console.error('Error fetching profile:', profileError);
                throw profileError;
            }

            if (profile) {
                console.log('Profile loaded:', profile.full_name);
                document.getElementById('user-name').textContent = profile.full_name;
                if (profile.cgpa) document.getElementById('profile-cgpa').textContent = profile.cgpa;
                if (profile.interested_field) document.getElementById('profile-field').textContent = profile.interested_field;
                
                // Initialize sections
                loadRecommendations(profile);
                loadTestResults(session.user.id);
                loadAppliedColleges(session.user.id);
                setupRealtimeSubscriptions(session.user.id);
            } else {
                console.warn('No profile found for authenticated user');
                alert('Profile not found. Please contact support.');
            }
        } else {
            console.warn('No active session found, redirecting to login...');
            window.location.href = 'login.html';
        }
    } catch (err) {
        console.error('Dashboard initialization failed:', err);
    }
});

async function refreshDashboard() {
    const icon = document.getElementById('refresh-icon');
    if (icon) icon.classList.add('animate-spin');
    
    try {
        const session = await checkAuth();
        if (session) {
            const { data: profile } = await supabaseClient
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .maybeSingle();

            if (profile) {
                await Promise.all([
                    loadRecommendations(profile),
                    loadTestResults(session.user.id),
                    loadAppliedColleges(session.user.id)
                ]);
            }
        }
    } catch (err) {
        console.error('Refresh failed:', err);
    } finally {
        if (icon) {
            setTimeout(() => {
                icon.classList.remove('animate-spin');
            }, 500);
        }
    }
}

function setupRealtimeSubscriptions(userId) {
    console.log('Setting up realtime for student:', userId);
    const channel = supabaseClient
        .channel(`student-dashboard-${userId}`)
        .on('postgres_changes', { 
            event: 'UPDATE', 
            schema: 'public', 
            table: 'registrations',
            filter: `user_id=eq.${userId}`
        }, (payload) => {
            console.log('Realtime Update Received:', payload);
            loadAppliedColleges(userId);
            
            // Show a more descriptive notification
            alert(`Application Update: Your application status for a college is now ${payload.new.status}`);
        })
        .subscribe((status) => {
            console.log('Realtime Subscription Status:', status);
            if (status === 'CHANNEL_ERROR') {
                console.error('Realtime connection failed. Check if Realtime is enabled in Supabase for the "registrations" table.');
            }
        });
}

async function loadRecommendations(profile) {
    console.log('Loading recommendations based on profile:', profile.interested_field);
    const list = document.getElementById('recommended-list');
    
    try {
        let query = supabaseClient.from('colleges').select('*');
        
        // Use name for matching since description doesn't exist
        if (profile.interested_field) {
            query = query.ilike('name', `%${profile.interested_field}%`);
        }
        
        let { data: colleges, error } = await query.limit(4).order('ranking', { ascending: true });

        if (error) throw error;

        // If no matches for the specific field, just show top colleges
        if (!colleges || colleges.length === 0) {
            console.log('No matches for field, loading top ranked colleges');
            const { data: topColleges, error: topError } = await supabaseClient
                .from('colleges')
                .select('*')
                .order('ranking', { ascending: true })
                .limit(4);
            
            if (topError) throw topError;
            colleges = topColleges;
        }

        list.innerHTML = '';
        if (!colleges || colleges.length === 0) {
            list.innerHTML = `
                <div class="col-span-full py-8 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                    <p class="text-gray-500">No colleges available at the moment.</p>
                </div>
            `;
            return;
        }

        colleges.forEach(college => {
            const isMatch = profile.interested_field && college.name.toLowerCase().includes(profile.interested_field.toLowerCase());
            const card = document.createElement('div');
            card.className = 'bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition';
            card.innerHTML = `
                <div class="relative">
                    <img src="${college.image_url || 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80'}" class="w-full h-40 object-cover">
                    ${isMatch ? `
                        <div class="absolute top-2 right-2 px-2 py-1 bg-blue-600 text-white text-[10px] font-bold rounded-lg shadow-lg">
                            BEST MATCH
                        </div>
                    ` : ''}
                </div>
                <div class="p-6">
                    <div class="flex justify-between items-start mb-2">
                        <h4 class="font-bold text-gray-900">${college.name}</h4>
                        <span class="text-xs font-bold bg-blue-100 text-blue-700 px-2 py-1 rounded">#${college.ranking || 'N/A'}</span>
                    </div>
                    <p class="text-sm text-gray-500 mb-4 flex items-center">
                        <i data-lucide="map-pin" class="w-3 h-3 mr-1"></i> ${college.location}
                    </p>
                    <div class="flex justify-between items-center">
                        <span class="text-blue-600 font-bold">₹${(college.fees || 0).toLocaleString()}/yr</span>
                        <a href="college-details.html?id=${college.id}" class="text-sm font-semibold text-gray-700 hover:text-blue-600">Details</a>
                    </div>
                </div>
            `;
            list.appendChild(card);
        });
        lucide.createIcons();
    } catch (err) {
        console.error('Error loading recommendations:', err);
        list.innerHTML = '<p class="text-red-500 text-sm italic">Failed to load recommendations.</p>';
    }
}

let testChartInstance = null;

async function loadTestResults(userId) {
    console.log('Loading test results for user:', userId);
    try {
        const { data: results, error } = await supabaseClient
            .from('test_results')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(1);

        if (error) throw error;

        if (results && results.length > 0) {
            const noTestData = document.getElementById('no-test-data');
            const testChart = document.getElementById('testChart');
            
            if (noTestData) noTestData.classList.add('hidden');
            if (testChart) {
                testChart.classList.remove('hidden');
                const ctx = testChart.getContext('2d');
                
                // Destroy existing chart instance if it exists
                if (testChartInstance) {
                    testChartInstance.destroy();
                }

                const scores = results[0].details; // Assuming format: { verbal: 80, quant: 70, gk: 90 }
                
                testChartInstance = new Chart(ctx, {
                    type: 'radar',
                    data: {
                        labels: Object.keys(scores),
                        datasets: [{
                            label: 'Latest Score',
                            data: Object.values(scores),
                            backgroundColor: 'rgba(37, 99, 235, 0.2)',
                            borderColor: 'rgb(37, 99, 235)',
                            pointBackgroundColor: 'rgb(37, 99, 235)',
                        }]
                    },
                    options: {
                        scales: {
                            r: {
                                beginAtZero: true,
                                max: 100
                            }
                        }
                    }
                });
            }
        }
    } catch (err) {
        console.error('Error loading test results:', err);
    }
}

async function loadAppliedColleges(userId) {
    console.log('Loading applied colleges for:', userId);
    try {
        const { data: registrations, error } = await supabaseClient
            .from('registrations')
            .select('*, colleges(*)')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        const list = document.getElementById('applied-list');
        if (!registrations || registrations.length === 0) {
            list.innerHTML = '<p class="text-sm text-gray-500 italic">No applications yet.</p>';
            return;
        }

        list.innerHTML = '';
        registrations.forEach(reg => {
            if (!reg.colleges) {
                console.warn('Registration found but college data is missing:', reg);
                return;
            }

            const statusColors = {
                'Pending': 'text-yellow-600 bg-yellow-50 border-yellow-100',
                'Approved': 'text-green-600 bg-green-50 border-green-100',
                'Rejected': 'text-red-600 bg-red-50 border-red-100'
            };
            const colorClass = statusColors[reg.status] || 'text-gray-600 bg-gray-50 border-gray-100';

            const div = document.createElement('div');
            div.className = 'flex items-center justify-between p-4 bg-white border border-gray-100 rounded-2xl hover:shadow-sm transition mb-3 last:mb-0';
            div.innerHTML = `
                <div class="flex items-center">
                    <div class="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center mr-4">
                        <i data-lucide="building" class="w-5 h-5 text-blue-600"></i>
                    </div>
                    <div>
                        <p class="text-sm font-bold text-gray-900">${reg.colleges.name}</p>
                        <span class="inline-block px-2 py-0.5 mt-1 text-[10px] font-bold uppercase tracking-wider border rounded-md ${colorClass}">
                            ${reg.status}
                        </span>
                    </div>
                </div>
                <i data-lucide="chevron-right" class="w-4 h-4 text-gray-300"></i>
            `;
            list.appendChild(div);
        });
        lucide.createIcons();
    } catch (err) {
        console.error('Error loading applied colleges:', err);
        const list = document.getElementById('applied-list');
        list.innerHTML = '<p class="text-sm text-red-500 italic">Failed to load applications.</p>';
    }
}
