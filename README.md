# CareerGuide - End-to-End Career Guidance Web App

CareerGuide is a comprehensive web application designed to help students discover their career paths and manage college applications. It features a student portal with gamified aptitude tests and an admin portal for institutional management.
## Live Demo
https://navileo.github.io/Career-Guidance/

## 🚀 Features

### **Student Portal**
- **Authentication**: Secure login and profile management using Supabase.
- **Aptitude Test**: AI-powered, timed aptitude test to discover career strengths.
- **College Exploration**: Filterable list of colleges (Location, Fees, Ranking).
- **Application Tracking**: Real-time updates on application status (Pending, Approved, Rejected).
- **Data Visualization**: Interactive radar charts for aptitude profiles using Chart.js.

### **Admin Portal**
- **Dashboard**: Real-time statistics on colleges, students, and applications.
- **College Management**: Full CRUD operations for managing college listings.
- **Application Review**: Approve or decline student applications with immediate feedback.
- **Student Monitoring**: View registered students and their latest test results.

## 🛠️ Tech Stack
- **Frontend**: HTML5, Tailwind CSS (CLI), JavaScript (ES6+).
- **Backend/Database**: Supabase (PostgreSQL, Auth, Realtime).
- **Icons**: Lucide Icons.
- **Charts**: Chart.js.

## ⚙️ Setup Instructions

### **1. Supabase Configuration**
Create the following tables in your Supabase project:

```sql
-- Profiles table
CREATE TABLE profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    full_name TEXT,
    role TEXT DEFAULT 'student',
    cgpa DECIMAL,
    interested_field TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Colleges table
CREATE TABLE colleges (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT,
    fees INTEGER,
    ranking INTEGER,
    eligibility DECIMAL,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Registrations table
CREATE TABLE registrations (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id),
    college_id UUID REFERENCES colleges(id),
    status TEXT DEFAULT 'Pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Test Results table
CREATE TABLE test_results (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id),
    score INTEGER,
    recommended_career TEXT,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### **2. Environment Variables**
Update [config.js](js/config.js) with your Supabase credentials:
```javascript
const SUPABASE_URL = 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
```

### **3. Tailwind CSS CLI**
To compile styles during development:
```bash
npx tailwindcss -i ./css/input.css -o ./css/style.css --watch
```

### **4. Running the Project**
Use a local server to run the project (e.g., VS Code Live Server or `npx serve .`):
```bash
npx serve . -p 8080
```

## 📁 Project Structure
- `/css`: Tailwind source (`input.css`) and compiled (`style.css`).
- `/js`: Core logic for auth, admin, student, and aptitude test.
- `index.html`: Landing page.
- `login.html` / `register.html`: Authentication pages.
- `student-dashboard.html`: Student portal.
- `admin-dashboard.html`: Admin portal.

## 🌐 Deployment to GitHub Pages

You can easily deploy this project to GitHub Pages:

1. **Initialize Git**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   ```

2. **Create a Repository**:
   Create a new repository on GitHub and link it:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
   git branch -M main
   git push -u origin main
   ```

3. **Enable GitHub Pages**:
   - Go to your repository **Settings** on GitHub.
   - Click on **Pages** in the left sidebar.
   - Under **Build and deployment > Branch**, select `main` and `/ (root)`, then click **Save**.

4. **Update Supabase Redirects**:
   - In your Supabase Dashboard, go to **Authentication > URL Configuration**.
   - Add your GitHub Pages URL (e.g., `https://YOUR_USERNAME.github.io/YOUR_REPO_NAME/`) to the **Redirect URLs**.

## 📄 License
This project is for educational purposes.
