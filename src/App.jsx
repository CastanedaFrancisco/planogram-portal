import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Stores } from './pages/Stores';
import { StoreValidation } from './pages/StoreValidation';
import { PlaceholderPage } from './pages/PlaceholderPage';
import './App.css';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={
            <PlaceholderPage
              title="Forgot Password"
              description="Password reset feature coming soon. Contact support for assistance."
            />
          } />
          <Route path="/signup" element={
            <PlaceholderPage
              title="Sign Up"
              description="Self-service signup feature coming soon. Contact your administrator to be added."
            />
          } />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/stores"
            element={
              <ProtectedRoute>
                <Layout>
                  <Stores />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/store/:storeId/validate"
            element={
              <ProtectedRoute>
                <Layout>
                  <StoreValidation />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/reports"
            element={
              <ProtectedRoute>
                <Layout>
                  <PlaceholderPage
                    title="Reports"
                    description="Validation reports feature coming soon. Check back after v1."
                  />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/project-info"
            element={
              <ProtectedRoute>
                <Layout>
                  <PlaceholderPage
                    title="Project Info"
                    description="Project timeline and milestones feature coming soon."
                  />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/support"
            element={
              <ProtectedRoute>
                <Layout>
                  <PlaceholderPage
                    title="Support"
                    description="Support ticket system coming soon. Email support@planogram.local in the meantime."
                  />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/training"
            element={
              <ProtectedRoute>
                <Layout>
                  <PlaceholderPage
                    title="Training & Help"
                    description="Training videos and documentation coming soon."
                  />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/contacts"
            element={
              <ProtectedRoute>
                <Layout>
                  <PlaceholderPage
                    title="Key Contacts"
                    description="Contact directory coming soon."
                  />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Layout>
                  <PlaceholderPage
                    title="Profile Settings"
                    description="Profile management feature coming soon."
                  />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <Layout>
                  <PlaceholderPage
                    title="Admin Panel"
                    description="Admin management interface coming soon."
                  />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Error Routes */}
          <Route path="/unauthorized" element={
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
              <div className="text-center">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Access Denied</h1>
                <p className="text-gray-600 mb-6">You do not have permission to access this page.</p>
                <a href="/dashboard" className="text-blue-600 hover:text-blue-700">
                  ← Back to Dashboard
                </a>
              </div>
            </div>
          } />

          {/* Default Redirect */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
