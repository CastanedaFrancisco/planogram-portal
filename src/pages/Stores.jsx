import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import { Link } from 'react-router-dom';

export const Stores = () => {
  const { userProfile } = useAuth();
  const [stores, setStores] = useState([]);
  const [filteredStores, setFilteredStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMarket, setFilterMarket] = useState('');
  const [filterBanner, setFilterBanner] = useState('');
  const [markets, setMarkets] = useState([]);
  const [banners, setBanners] = useState([]);

  useEffect(() => {
    const fetchStores = async () => {
      try {
        setLoading(true);

        let query = supabase.from('stores').select(
          `
          *,
          validations (
            id,
            status,
            submitted_by_user_id
          )
        `
        );

        // Filter by role
        if (userProfile?.role === 'retailer') {
          query = query.eq('retailer_org_id', userProfile.org_id);
        } else if (
          userProfile?.role === 'distributor_bottler' ||
          userProfile?.role === 'manufacturer_rep'
        ) {
          query = query.in(
            'id',
            supabase
              .from('store_assignments')
              .select('store_id')
              .eq('user_id', userProfile.id)
          );
        }

        const { data, error } = await query;

        if (error) throw error;

        setStores(data || []);

        // Extract unique markets and banners
        const uniqueMarkets = [...new Set(data?.map((s) => s.market).filter(Boolean))];
        const uniqueBanners = [...new Set(data?.map((s) => s.banner).filter(Boolean))];

        setMarkets(uniqueMarkets);
        setBanners(uniqueBanners);

        // Apply initial filters
        applyFilters(data, '', '', '');
      } catch (error) {
        console.error('Error fetching stores:', error);
      } finally {
        setLoading(false);
      }
    };

    if (userProfile?.id) {
      fetchStores();
    }
  }, [userProfile]);

  const applyFilters = (storeList, search, market, banner) => {
    let filtered = storeList;

    if (search.trim()) {
      filtered = filtered.filter(
        (s) =>
          s.store_number.toLowerCase().includes(search.toLowerCase()) ||
          s.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (market) {
      filtered = filtered.filter((s) => s.market === market);
    }

    if (banner) {
      filtered = filtered.filter((s) => s.banner === banner);
    }

    setFilteredStores(filtered);
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    applyFilters(stores, value, filterMarket, filterBanner);
  };

  const handleMarketChange = (e) => {
    const value = e.target.value;
    setFilterMarket(value);
    applyFilters(stores, searchTerm, value, filterBanner);
  };

  const handleBannerChange = (e) => {
    const value = e.target.value;
    setFilterBanner(value);
    applyFilters(stores, searchTerm, filterMarket, value);
  };

  const getValidationStatus = (store) => {
    const submitted = store.validations?.filter((v) => v.status === 'submitted').length || 0;
    const draft = store.validations?.filter((v) => v.status === 'draft').length || 0;

    if (draft > 0) return { status: 'in_progress', label: `${draft} Draft(s)` };
    if (submitted > 0) return { status: 'complete', label: 'Submitted' };
    return { status: 'pending', label: 'Not Started' };
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block text-gray-600">Loading stores...</div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">All Stores</h1>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="Search by store # or name..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500"
          />
          <select
            value={filterMarket}
            onChange={handleMarketChange}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500"
          >
            <option value="">All Markets</option>
            {markets.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={filterBanner}
            onChange={handleBannerChange}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500"
          >
            <option value="">All Banners</option>
            {banners.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Stores Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Store #</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Address</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Market</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Banner</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredStores.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-6 py-4 text-center text-gray-500">
                  No stores found matching your filters.
                </td>
              </tr>
            ) : (
              filteredStores.map((store) => {
                const validationStatus = getValidationStatus(store);
                return (
                  <tr key={store.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-semibold text-gray-900">{store.store_number}</td>
                    <td className="px-6 py-4 text-gray-600">{store.name}</td>
                    <td className="px-6 py-4 text-gray-600 text-sm">{store.address}</td>
                    <td className="px-6 py-4 text-gray-600">{store.market}</td>
                    <td className="px-6 py-4 text-gray-600">{store.banner}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                          validationStatus.status === 'complete'
                            ? 'bg-green-100 text-green-800'
                            : validationStatus.status === 'in_progress'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {validationStatus.label}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        to={`/store/${store.id}/validate`}
                        className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                      >
                        Validate →
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Results Count */}
      <div className="mt-4 text-sm text-gray-600">
        Showing {filteredStores.length} of {stores.length} stores
      </div>
    </div>
  );
};
