// Admin Dashboard Logic
let currentSection = 'dashboard';

document.addEventListener('DOMContentLoaded', async () => {
    // Check if user is logged in and is admin
    const session = await checkAuth();
    if (session) {
        const { data: profile } = await supabaseClient
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

        if (!profile || profile.role !== 'admin') {
            window.location.href = 'index.html';
        }
        document.getElementById('admin-name').textContent = profile.full_name;
    }

    // Initial load
    loadStats();
    loadColleges();
    setupRealtimeSubscriptions();

    // Form submission
    const collegeForm = document.getElementById('college-form');
    if (collegeForm) {
        collegeForm.addEventListener('submit', handleCollegeSubmit);
    }
});

function showSection(section) {
    document.getElementById('stats-grid').classList.toggle('hidden', section !== 'dashboard');
    document.getElementById('colleges-section').classList.toggle('hidden', section !== 'colleges');
    
    // Create students section if it doesn't exist
    let studentsSection = document.getElementById('students-section');
    if (!studentsSection) {
        studentsSection = document.createElement('div');
        studentsSection.id = 'students-section';
        studentsSection.className = 'hidden';
        studentsSection.innerHTML = `
            <div class="flex justify-between items-center mb-6">
                <h3 class="text-lg font-bold text-gray-900">Registered Students</h3>
            </div>
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <table class="w-full text-left border-collapse">
                    <thead class="bg-gray-50 border-b border-gray-100">
                        <tr>
                            <th class="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Student Name</th>
                            <th class="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Interested Field</th>
                            <th class="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">CGPA</th>
                            <th class="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Test Score</th>
                        </tr>
                    </thead>
                    <tbody id="student-table-body" class="divide-y divide-gray-100"></tbody>
                </table>
            </div>
        `;
        document.querySelector('main > div.p-8').appendChild(studentsSection);
    }

    // Create applications section if it doesn't exist
    let applicationsSection = document.getElementById('applications-section');
    if (!applicationsSection) {
        applicationsSection = document.createElement('div');
        applicationsSection.id = 'applications-section';
        applicationsSection.className = 'hidden';
        applicationsSection.innerHTML = `
            <div class="flex justify-between items-center mb-6">
                <h3 class="text-lg font-bold text-gray-900">Recent Applications</h3>
            </div>
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <table class="w-full text-left border-collapse">
                    <thead class="bg-gray-50 border-b border-gray-100">
                        <tr>
                            <th class="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Student</th>
                            <th class="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">College</th>
                            <th class="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                            <th class="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Date</th>
                            <th class="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody id="application-table-body" class="divide-y divide-gray-100"></tbody>
                </table>
            </div>
        `;
        document.querySelector('main > div.p-8').appendChild(applicationsSection);
    }
    
    studentsSection.classList.toggle('hidden', section !== 'students');
    applicationsSection.classList.toggle('hidden', section !== 'applications');
    document.getElementById('section-title').textContent = section.charAt(0).toUpperCase() + section.slice(1);
    currentSection = section;
    
    // Update nav active state
    document.querySelectorAll('aside nav a').forEach(a => {
        a.classList.remove('bg-blue-800');
    });
    const activeNav = document.getElementById(`nav-${section}`) || document.querySelector('aside nav a');
    activeNav.classList.add('bg-blue-800');

    if (section === 'students') loadStudents();
    if (section === 'applications') loadApplications();
}

async function loadApplications() {
    const { data: apps, error } = await supabaseClient
        .from('registrations')
        .select('*, profiles(full_name), colleges(name)')
        .order('created_at', { ascending: false });

    if (error) return;

    const tableBody = document.getElementById('application-table-body');
    tableBody.innerHTML = '';

    apps.forEach(app => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-gray-50 transition';
        const date = new Date(app.created_at).toLocaleDateString();
        
        tr.innerHTML = `
            <td class="px-6 py-4 font-medium text-gray-900">${app.profiles.full_name}</td>
            <td class="px-6 py-4 text-gray-600">${app.colleges.name}</td>
            <td class="px-6 py-4">
                <span class="px-3 py-1 ${getStatusClass(app.status)} rounded-full text-xs font-semibold">${app.status}</span>
            </td>
            <td class="px-6 py-4 text-gray-600">${date}</td>
            <td class="px-6 py-4 text-right">
                <div class="flex justify-end space-x-2">
                    ${app.status === 'Pending' ? `
                        <button onclick="updateAppStatus(event, '${app.id}', 'Approved')" 
                            class="flex items-center space-x-1 px-3 py-1 bg-green-50 text-green-600 hover:bg-green-100 rounded-md transition duration-200 border border-green-200" title="Approve">
                            <i data-lucide="check" class="w-4 h-4"></i>
                            <span class="text-xs font-bold">Approve</span>
                        </button>
                        <button onclick="updateAppStatus(event, '${app.id}', 'Rejected')" 
                            class="flex items-center space-x-1 px-3 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded-md transition duration-200 border border-red-200" title="Decline">
                            <i data-lucide="x" class="w-4 h-4"></i>
                            <span class="text-xs font-bold">Decline</span>
                        </button>
                    ` : `
                        <span class="text-xs text-gray-400 italic">No actions available</span>
                    `}
                </div>
            </td>
        `;
        tableBody.appendChild(tr);
    });
    lucide.createIcons();
}

function getStatusClass(status) {
    switch (status) {
        case 'Approved': return 'bg-green-100 text-green-700';
        case 'Rejected': return 'bg-red-100 text-red-700';
        default: return 'bg-yellow-100 text-yellow-700';
    }
}

async function updateAppStatus(e, id, status) {
    console.log(`Updating application ${id} to ${status}`);
    const btn = e.currentTarget;
    const originalContent = btn.innerHTML;
    
    try {
        btn.disabled = true;
        btn.innerHTML = '<i class="w-4 h-4 animate-spin" data-lucide="loader-2"></i>';
        lucide.createIcons();

        const { error } = await supabaseClient
            .from('registrations')
            .update({ status: status })
            .eq('id', id);

        if (error) {
            console.error('Update error:', error);
            alert('Error updating status: ' + error.message);
            btn.disabled = false;
            btn.innerHTML = originalContent;
            lucide.createIcons();
        } else {
            console.log('Status updated successfully');
            // Immediate feedback
            const statusBadge = btn.closest('tr').querySelector('span');
            statusBadge.textContent = status;
            statusBadge.className = `px-3 py-1 ${getStatusClass(status)} rounded-full text-xs font-semibold`;
            
            // Remove actions div
            const actionsDiv = btn.closest('div');
            actionsDiv.innerHTML = '<span class="text-xs text-gray-400 italic">Updated</span>';
            
            // Refresh in background
            loadApplications();
            loadStats();
        }
    } catch (err) {
        console.error('Unexpected error:', err);
        alert('An unexpected error occurred: ' + err.message);
        btn.disabled = false;
        btn.innerHTML = originalContent;
        lucide.createIcons();
    }
}

async function loadStudents() {
    const { data: students, error } = await supabaseClient
        .from('profiles')
        .select('*, test_results(score)')
        .eq('role', 'student');

    if (error) return;

    const tableBody = document.getElementById('student-table-body');
    tableBody.innerHTML = '';

    students.forEach(student => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-gray-50 transition';
        const latestScore = student.test_results && student.test_results.length > 0 
            ? student.test_results[0].score + '%' 
            : 'Not taken';
            
        tr.innerHTML = `
            <td class="px-6 py-4 font-medium text-gray-900">${student.full_name}</td>
            <td class="px-6 py-4 text-gray-600">${student.interested_field || 'N/A'}</td>
            <td class="px-6 py-4 text-gray-600">${student.cgpa || 'N/A'}</td>
            <td class="px-6 py-4">
                <span class="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">${latestScore}</span>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

async function loadStats() {
    const { count: collegeCount } = await supabaseClient.from('colleges').select('*', { count: 'exact', head: true });
    const { count: studentCount } = await supabaseClient.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student');
    const { count: appCount } = await supabaseClient.from('registrations').select('*', { count: 'exact', head: true });

    document.getElementById('total-colleges').textContent = collegeCount || 0;
    document.getElementById('total-students').textContent = studentCount || 0;
    document.getElementById('total-applications').textContent = appCount || 0;
}

async function loadColleges() {
    const { data: colleges, error } = await supabaseClient
        .from('colleges')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error loading colleges:', error);
        return;
    }

    const tableBody = document.getElementById('college-table-body');
    tableBody.innerHTML = '';

    colleges.forEach(college => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-gray-50 transition';
        tr.innerHTML = `
            <td class="px-6 py-4">
                <div class="flex items-center">
                    <img src="${college.image_url || 'https://via.placeholder.com/40'}" class="w-10 h-10 rounded-lg object-cover mr-3">
                    <div class="font-medium text-gray-900">${college.name}</div>
                </div>
            </td>
            <td class="px-6 py-4 text-gray-600">${college.location}</td>
            <td class="px-6 py-4 text-gray-600">₹${college.fees.toLocaleString()}</td>
            <td class="px-6 py-4">
                <span class="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">#${college.ranking}</span>
            </td>
            <td class="px-6 py-4 text-right space-x-2">
                <button onclick="viewCollege('${college.id}')" class="text-gray-600 hover:text-gray-900" title="View Details"><i data-lucide="eye" class="w-4 h-4"></i></button>
                <button onclick="editCollege('${college.id}')" class="text-blue-600 hover:text-blue-900" title="Edit"><i data-lucide="edit-2" class="w-4 h-4"></i></button>
                <button onclick="deleteCollege('${college.id}')" class="text-red-600 hover:text-red-900" title="Delete"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
    lucide.createIcons();
}

async function handleCollegeSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('college-id').value;
    const collegeData = {
        name: document.getElementById('college-name').value,
        location: document.getElementById('college-location').value,
        fees: parseInt(document.getElementById('college-fees').value),
        ranking: parseInt(document.getElementById('college-ranking').value),
        eligibility: parseFloat(document.getElementById('college-eligibility').value),
        image_url: document.getElementById('college-image').value
    };

    try {
        if (id) {
            const { error } = await supabaseClient.from('colleges').update(collegeData).eq('id', id);
            if (error) throw error;
        } else {
            const { error } = await supabaseClient.from('colleges').insert([collegeData]);
            if (error) throw error;
        }
        closeModal('college-modal');
        loadColleges();
        loadStats();
    } catch (error) {
        alert(error.message);
    }
}

async function editCollege(id) {
    const { data: college, error } = await supabaseClient.from('colleges').select('*').eq('id', id).single();
    if (error) return;

    document.getElementById('modal-title').textContent = 'Edit College';
    document.getElementById('college-id').value = college.id;
    document.getElementById('college-name').value = college.name;
    document.getElementById('college-location').value = college.location;
    document.getElementById('college-fees').value = college.fees;
    document.getElementById('college-ranking').value = college.ranking;
    document.getElementById('college-eligibility').value = college.eligibility;
    document.getElementById('college-image').value = college.image_url;

    openModal('college-modal');
}

async function deleteCollege(id) {
    if (confirm('Are you sure you want to delete this college?')) {
        const { error } = await supabaseClient.from('colleges').delete().eq('id', id);
        if (error) alert(error.message);
        else {
            loadColleges();
            loadStats();
        }
    }
}

function setupRealtimeSubscriptions() {
    supabaseClient
        .channel('schema-db-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'colleges' }, () => {
            loadColleges();
            loadStats();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'registrations' }, (payload) => {
            loadStats();
            if (currentSection === 'students') loadStudents();
            if (currentSection === 'applications') loadApplications();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'test_results' }, () => {
            loadStats();
        })
        .subscribe();
}

async function viewCollege(id) {
    const { data: college, error } = await supabaseClient.from('colleges').select('*').eq('id', id).single();
    if (error) return;

    const content = document.getElementById('view-college-content');
    content.innerHTML = `
        <div class="space-y-6">
            <img src="${college.image_url || 'https://via.placeholder.com/800x400'}" class="w-full h-48 object-cover rounded-xl">
            <div class="grid grid-cols-2 gap-6">
                <div>
                    <p class="text-sm text-gray-500 uppercase font-bold">College Name</p>
                    <p class="text-lg font-bold text-gray-900">${college.name}</p>
                </div>
                <div>
                    <p class="text-sm text-gray-500 uppercase font-bold">Location</p>
                    <p class="text-lg font-bold text-gray-900">${college.location}</p>
                </div>
                <div>
                    <p class="text-sm text-gray-500 uppercase font-bold">Annual Fees</p>
                    <p class="text-lg font-bold text-gray-900">₹${college.fees.toLocaleString()}</p>
                </div>
                <div>
                    <p class="text-sm text-gray-500 uppercase font-bold">Ranking</p>
                    <p class="text-lg font-bold text-gray-900">#${college.ranking}</p>
                </div>
                <div>
                    <p class="text-sm text-gray-500 uppercase font-bold">Min Eligibility</p>
                    <p class="text-lg font-bold text-gray-900">${college.eligibility} CGPA</p>
                </div>
            </div>
            <div class="pt-6 border-t border-gray-100 flex justify-end">
                <button onclick="editCollege('${college.id}'); closeModal('view-college-modal');" class="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700 transition">
                    Edit College
                </button>
            </div>
        </div>
    `;
    openModal('view-college-modal');
}

// UI Helpers
function openModal(id) {
    document.getElementById(id).classList.remove('hidden');
    document.getElementById(id).classList.add('flex');
}

function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
    document.getElementById(id).classList.remove('flex');
    if (id === 'college-modal') {
        document.getElementById('college-form').reset();
        document.getElementById('college-id').value = '';
        document.getElementById('modal-title').textContent = 'Add New College';
    }
}
