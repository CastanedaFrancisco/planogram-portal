import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';

export const Layout = ({ children }) => {
  const { userProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSignOut = async () => {
    const { success } = await signOut();
    if (success) {
      navigate('/login');
    }
  };

  const isAdmin = userProfile?.role === 'admin';
  const isRetailer = userProfile?.role === 'retailer';
  const isValidator = ['distributor_bottler', 'manufacturer_rep'].includes(userProfile?.role);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo and Title */}
            <Link to="/dashboard" className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">P</span>
              </div>
              <span className="text-xl font-bold text-gray-900">Planogram Portal</span>
            </Link>

            {/* Org and User Info */}
            <div className="flex-1 mx-8">
              <div className="text-sm">
                <span className="text-gray-500">Org:</span>
                <span className="ml-2 font-semibold text-gray-900">
                  {userProfile?.organizations?.name}
                </span>
              </div>
            </div>

            {/* Navigation and User Menu */}
            <div className="flex items-center space-x-4">
              {/* Search Bar */}
              <div className="hidden md:block">
                <input
                  type="text"
                  placeholder="Search stores..."
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* User Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="flex items-center space-x-2 text-sm text-gray-700 hover:text-gray-900"
                >
                  <span>{userProfile?.name}</span>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50">
                    <Link
                      to="/profile"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setMenuOpen(false)}
                    >
                      Profile Settings
                    </Link>
                    <button
                      onClick={handleSignOut}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Sidebar Navigation */}
      <div className="flex">
        <nav className="w-64 bg-white shadow-sm min-h-screen">
          <div className="p-4 space-y-2">
            {/* Home */}
            <Link
              to="/dashboard"
              className="block px-4 py-2 rounded-md text-gray-700 hover:bg-blue-50 hover:text-blue-600"
            >
              Dashboard
            </Link>

            {/* Stores */}
            <div className="space-y-1">
              <button className="w-full text-left px-4 py-2 rounded-md text-gray-700 hover:bg-blue-50 hover:text-blue-600">
                Stores
              </button>
              <div className="pl-4 space-y-1">
                <Link
                  to="/stores"
                  className="block px-4 py-2 rounded-md text-sm text-gray-600 hover:bg-blue-50"
                >
                  All Stores
                </Link>
                <Link
                  to="/stores/search"
                  className="block px-4 py-2 rounded-md text-sm text-gray-600 hover:bg-blue-50"
                >
                  Find a Store
                </Link>
              </div>
            </div>

            {/* Reports - Retailer & Admin Only */}
            {(isRetailer || isAdmin) && (
              <Link
                to="/reports"
                className="block px-4 py-2 rounded-md text-gray-700 hover:bg-blue-50 hover:text-blue-600"
              >
                Reports
              </Link>
            )}

            {/* Project Info - Retailer & Admin Only */}
            {(isRetailer || isAdmin) && (
              <Link
                to="/project-info"
                className="block px-4 py-2 rounded-md text-gray-700 hover:bg-blue-50 hover:text-blue-600"
              >
                Project Info
              </Link>
            )}

            {/* Support */}
            <Link
              to="/support"
              className="block px-4 py-2 rounded-md text-gray-700 hover:bg-blue-50 hover:text-blue-600"
            >
              Support
            </Link>

            {/* Training - All Users */}
            <Link
              to="/training"
              className="block px-4 py-2 rounded-md text-gray-700 hover:bg-blue-50 hover:text-blue-600"
            >
              Training & Help
            </Link>

            {/* Key Contacts */}
            <Link
              to="/contacts"
              className="block px-4 py-2 rounded-md text-gray-700 hover:bg-blue-50 hover:text-blue-600"
            >
              Key Contacts
            </Link>

            {/* Admin Panel */}
            {isAdmin && (
              <Link
                to="/admin"
                className="block px-4 py-2 rounded-md text-gray-700 hover:bg-red-50 hover:text-red-600 font-semibold"
              >
                Admin Panel
              </Link>
            )}
          </div>
        </nav>

        {/* Main Content */}
        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  );
};
