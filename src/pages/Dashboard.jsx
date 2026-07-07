import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import { Link } from 'react-router-dom';

export const Dashboard = () => {
  const { userProfile } = useAuth();
  const [storesNeedingAttention, setStoresNeedingAttention] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalStores: 0,
    validationsSubmitted: 0,
    validationsPending: 0,
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        let storeIds = [];

        // Determine visible stores based on role
        if (userProfile?.role === 'retailer') {
          // Retailers see all stores in their org
          const { data } = await supabase
            .from('stores')
            .select('id')
            .eq('retailer_org_id', userProfile.org_id);
          storeIds = data?.map((s) => s.id) || [];
        } else if (
          userProfile?.role === 'distributor_bottler' ||
          userProfile?.role === 'manufacturer_rep'
        ) {
          // Validators see only assigned stores
          const { data } = await supabase
            .from('store_assignments')
            .select('store_id')
            .eq('user_id', userProfile.id);
          storeIds = data?.map((sa) => sa.store_id) || [];
        } else if (userProfile?.role === 'admin') {
          // Admins see all stores
          const { data } = await supabase.from('stores').select('id');
          storeIds = data?.map((s) => s.id) || [];
        }

        if (storeIds.length === 0) {
          setLoading(false);
          return;
        }

        // Fetch stores needing attention (with active projects and approaching/passed deadlines)
        const { data: stores } = await supabase
          .from('stores')
          .select(
            `
            id,
            store_number,
            name,
            address,
            market,
            planogram_projects (
              id,
              name,
              deadline,
              status,
              validations (
                id,
                status,
                submitted_by_user_id
              )
            )
          `
          )
          .in('id', storeIds)
          .limit(10);

        setStoresNeedingAttention(stores || []);

        // Calculate stats
        const totalStores = storeIds.length;
        let validationsSubmitted = 0;
        let validationsPending = 0;

        stores?.forEach((store) => {
          store.planogram_projects?.forEach((project) => {
            if (project.status === 'active') {
              const submitted = project.validations?.filter(
                (v) => v.submitted_by_user_id === userProfile.id && v.status === 'submitted'
              ).length;
              const pending = project.validations?.filter(
                (v) => v.submitted_by_user_id === userProfile.id && v.status === 'draft'
              ).length;

              validationsSubmitted += submitted || 0;
              validationsPending += pending || 0;
            }
          });
        });

        setStats({ totalStores, validationsSubmitted, validationsPending });
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (userProfile?.id) {
      fetchDashboardData();
    }
  }, [userProfile]);

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block text-gray-600">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div>
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Welcome, {userProfile?.name}</h1>
        <p className="text-gray-600 mt-2">
          {userProfile?.organizations?.name} • {userProfile?.role?.replace('_', ' ').toUpperCase()}
        </p>
        <p className="text-gray-500 text-sm mt-1">
          Today: {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-gray-500 text-sm font-medium">Total Stores</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">{stats.totalStores}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-gray-500 text-sm font-medium">Validations Submitted</div>
          <div className="text-3xl font-bold text-green-600 mt-2">{stats.validationsSubmitted}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-gray-500 text-sm font-medium">Pending Validations</div>
          <div className="text-3xl font-bold text-orange-600 mt-2">{stats.validationsPending}</div>
        </div>
      </div>

      {/* Stores Needing Attention */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">Stores Needing Your Attention</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Store</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Address</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Market</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Project</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Deadline</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {storesNeedingAttention.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                    No stores requiring attention at this time.
                  </td>
                </tr>
              ) : (
                storesNeedingAttention.map((store) => (
                  store.planogram_projects?.map((project) => (
                    <tr key={`${store.id}-${project.id}`} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <Link
                          to={`/store/${store.id}/validate`}
                          className="text-blue-600 hover:text-blue-700 font-medium"
                        >
                          {store.store_number}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{store.address}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{store.market}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{project.name}</td>
                      <td className="px-6 py-4 text-sm">
                        {new Date(project.deadline).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <Link
                          to={`/store/${store.id}/validate?project=${project.id}`}
                          className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                        >
                          Validate →
                        </Link>
                      </td>
                    </tr>
                  ))
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/stores"
          className="p-4 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100"
        >
          <h3 className="font-semibold text-blue-900">View All Stores</h3>
          <p className="text-sm text-blue-700 mt-1">Browse complete store list</p>
        </Link>
        <Link
          to="/support"
          className="p-4 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100"
        >
          <h3 className="font-semibold text-green-900">Get Support</h3>
          <p className="text-sm text-green-700 mt-1">Submit a support ticket</p>
        </Link>
        <Link
          to="/training"
          className="p-4 bg-purple-50 rounded-lg border border-purple-200 hover:bg-purple-100"
        >
          <h3 className="font-semibold text-purple-900">Training & Help</h3>
          <p className="text-sm text-purple-700 mt-1">Learn how to use the portal</p>
        </Link>
      </div>
    </div>
  );
};
