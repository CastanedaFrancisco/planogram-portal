import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';

export const StoreValidation = () => {
  const { storeId } = useParams();
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('project');
  const { userProfile } = useAuth();

  const [store, setStore] = useState(null);
  const [project, setProject] = useState(null);
  const [validation, setValidation] = useState(null);
  const [planogramFiles, setPlanogramFiles] = useState([]);
  const [validationItems, setValidationItems] = useState([]);
  const [generalComments, setGeneralComments] = useState('');
  const [noChangesNeeded, setNoChangesNeeded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deadlineExpired, setDeadlineExpired] = useState(false);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');

        // Fetch store details
        const { data: storeData, error: storeError } = await supabase
          .from('stores')
          .select('*')
          .eq('id', storeId)
          .single();

        if (storeError) throw storeError;
        setStore(storeData);

        // Fetch project
        let projectQuery = supabase
          .from('planogram_projects')
          .select('*');

        if (projectId) {
          projectQuery = projectQuery.eq('id', projectId);
        } else {
          projectQuery = projectQuery
            .eq('status', 'active')
            .eq('retailer_org_id', storeData?.retailer_org_id)
            .order('deadline', { ascending: false });
        }

        const { data: projects } = await projectQuery;
        const activeProject = projects?.[0];

        if (!activeProject) {
          setError('No active projects found for this store.');
          setLoading(false);
          return;
        }

        setProject(activeProject);

        // Check deadline
        const now = new Date();
        const deadline = new Date(activeProject.deadline);
        if (now > deadline) {
          setDeadlineExpired(true);
        }

        // Fetch planogram files
        const { data: filesData } = await supabase
          .from('planogram_files')
          .select('*')
          .eq('store_id', storeId)
          .eq('project_id', activeProject.id);

        setPlanogramFiles(filesData || []);

        // Fetch existing validation for this user
        const { data: validationData } = await supabase
          .from('validations')
          .select(`
            *,
            validation_items (*)
          `)
          .eq('store_id', storeId)
          .eq('project_id', activeProject.id)
          .eq('submitted_by_user_id', userProfile.id)
          .single();

        if (validationData) {
          setValidation(validationData);
          setValidationItems(validationData.validation_items || []);
          setGeneralComments(validationData.general_comments || '');
          setNoChangesNeeded(validationData.no_changes_needed || false);
        } else {
          // Create new validation draft
          setValidationItems([]);
        }

        // Fetch product catalog for typeahead
        const { data: productsData } = await supabase
          .from('products')
          .select('*')
          .order('name');

        setProducts(productsData || []);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (storeId && userProfile?.id) {
      fetchData();
    }
  }, [storeId, projectId, userProfile?.id]);

  const handleAddValidationItem = () => {
    const newItem = {
      action_type: 'add',
      item_name: '',
      sku: '',
      exchange_type: null,
      swap_item_name: '',
      swap_sku: '',
      comments: '',
      priority_order: validationItems.length,
    };
    setValidationItems([...validationItems, newItem]);
  };

  const handleRemoveValidationItem = (index) => {
    setValidationItems(validationItems.filter((_, i) => i !== index));
  };

  const handleValidationItemChange = (index, field, value) => {
    const updatedItems = [...validationItems];
    updatedItems[index][field] = value;
    setValidationItems(updatedItems);
  };

  const handleSaveValidation = async (status = 'draft') => {
    try {
      setSaving(true);
      setError('');
      setSuccess('');

      if (validation?.id) {
        // Update existing validation
        const { error: updateError } = await supabase
          .from('validations')
          .update({
            general_comments: generalComments,
            no_changes_needed: noChangesNeeded,
            status,
            submitted_at: status === 'submitted' ? new Date().toISOString() : validation.submitted_at,
            updated_at: new Date().toISOString(),
          })
          .eq('id', validation.id);

        if (updateError) throw updateError;

        // Delete old validation items and insert new ones
        await supabase
          .from('validation_items')
          .delete()
          .eq('validation_id', validation.id);

        if (validationItems.length > 0) {
          const { error: itemsError } = await supabase
            .from('validation_items')
            .insert(
              validationItems.map((item, idx) => ({
                validation_id: validation.id,
                action_type: item.action_type,
                item_name: item.item_name || null,
                sku: item.sku || null,
                exchange_type: item.exchange_type || null,
                swap_item_name: item.swap_item_name || null,
                swap_sku: item.swap_sku || null,
                comments: item.comments || null,
                priority_order: idx,
              }))
            );

          if (itemsError) throw itemsError;
        }
      } else {
        // Create new validation
        const { data: newValidation, error: insertError } = await supabase
          .from('validations')
          .insert([
            {
              store_id: storeId,
              project_id: project.id,
              submitted_by_user_id: userProfile.id,
              general_comments: generalComments,
              no_changes_needed: noChangesNeeded,
              status,
              submitted_at: status === 'submitted' ? new Date().toISOString() : null,
            },
          ])
          .select()
          .single();

        if (insertError) throw insertError;

        setValidation(newValidation);

        // Insert validation items
        if (validationItems.length > 0) {
          const { error: itemsError } = await supabase
            .from('validation_items')
            .insert(
              validationItems.map((item, idx) => ({
                validation_id: newValidation.id,
                action_type: item.action_type,
                item_name: item.item_name || null,
                sku: item.sku || null,
                exchange_type: item.exchange_type || null,
                swap_item_name: item.swap_item_name || null,
                swap_sku: item.swap_sku || null,
                comments: item.comments || null,
                priority_order: idx,
              }))
            );

          if (itemsError) throw itemsError;
        }
      }

      setSuccess(
        status === 'submitted'
          ? 'Validation submitted successfully!'
          : 'Validation saved as draft.'
      );
    } catch (err) {
      console.error('Error saving validation:', err);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block text-gray-600">Loading store validation form...</div>
      </div>
    );
  }

  if (!store || !project) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600">{error || 'Could not load store or project data.'}</div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">{store.name}</h1>
        <p className="text-gray-600 mt-1">Store #{store.store_number}</p>
        <p className="text-gray-500 text-sm mt-1">{store.address}</p>
      </div>

      {/* Project and Deadline Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-gray-600 uppercase">Project</p>
            <p className="font-semibold text-gray-900">{project.name}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600 uppercase">Deadline</p>
            <p className="font-semibold text-gray-900">
              {new Date(project.deadline).toLocaleDateString()}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-600 uppercase">Market</p>
            <p className="font-semibold text-gray-900">{store.market}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600 uppercase">Status</p>
            <p className={`font-semibold ${deadlineExpired ? 'text-red-600' : 'text-green-600'}`}>
              {deadlineExpired ? 'Deadline Expired' : 'Active'}
            </p>
          </div>
        </div>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
          {success}
        </div>
      )}

      {/* Planogram Files */}
      {planogramFiles.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Planogram Files</h2>
          <div className="space-y-2">
            {planogramFiles.map((file) => (
              <div key={file.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{file.file_name}</p>
                  <p className="text-xs text-gray-500">
                    {(file.file_size_bytes / 1024).toFixed(1)} KB • Updated {new Date(file.last_modified).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <a
                    href={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/${file.storage_path}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                  >
                    Download
                  </a>
                  {file.file_type === 'pdf' && (
                    <button className="px-3 py-1 bg-gray-600 text-white text-sm rounded hover:bg-gray-700">
                      Preview
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Validation Form */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-bold text-gray-900 mb-6">Validation Form</h2>

        {/* Validation Items */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-gray-900">Line Item Changes</h3>
            <button
              onClick={handleAddValidationItem}
              disabled={deadlineExpired}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              + Add Item
            </button>
          </div>

          <div className="space-y-4">
            {validationItems.length === 0 ? (
              <p className="text-gray-500 text-sm">No items added yet.</p>
            ) : (
              validationItems.map((item, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-gray-900">Item {index + 1}</span>
                    <button
                      onClick={() => handleRemoveValidationItem(index)}
                      className="text-red-600 hover:text-red-700 text-sm"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Action Type</label>
                      <select
                        value={item.action_type}
                        onChange={(e) => handleValidationItemChange(index, 'action_type', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500"
                      >
                        <option value="add">Add Item</option>
                        <option value="delete">Delete Item</option>
                        <option value="swap">Swap Item Into Set</option>
                        <option value="change_space">Change Space For</option>
                        <option value="housekeeping">Housekeeping</option>
                        <option value="comment_only">Comments Only</option>
                      </select>
                    </div>

                    {item.action_type !== 'comment_only' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">SKU</label>
                        <input
                          type="text"
                          value={item.sku}
                          onChange={(e) => handleValidationItemChange(index, 'sku', e.target.value)}
                          placeholder="Enter SKU"
                          list={`skus-${index}`}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500"
                        />
                        <datalist id={`skus-${index}`}>
                          {products.map((p) => (
                            <option key={p.id} value={p.sku}>
                              {p.name}
                            </option>
                          ))}
                        </datalist>
                      </div>
                    )}

                    {item.action_type !== 'comment_only' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Item Name</label>
                        <input
                          type="text"
                          value={item.item_name}
                          onChange={(e) => handleValidationItemChange(index, 'item_name', e.target.value)}
                          placeholder="Item name"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500"
                        />
                      </div>
                    )}

                    {item.action_type === 'swap' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Exchange Type</label>
                        <select
                          value={item.exchange_type || ''}
                          onChange={(e) => handleValidationItemChange(index, 'exchange_type', e.target.value || null)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500"
                        >
                          <option value="">Select type</option>
                          <option value="by_moving_space">By Moving Space On</option>
                          <option value="because">Because</option>
                          <option value="comments_only">Comments Only</option>
                        </select>
                      </div>
                    )}

                    {item.action_type === 'swap' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Swap Item SKU</label>
                        <input
                          type="text"
                          value={item.swap_sku}
                          onChange={(e) => handleValidationItemChange(index, 'swap_sku', e.target.value)}
                          placeholder="Swap item SKU"
                          list={`swap-skus-${index}`}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500"
                        />
                        <datalist id={`swap-skus-${index}`}>
                          {products.map((p) => (
                            <option key={p.id} value={p.sku}>
                              {p.name}
                            </option>
                          ))}
                        </datalist>
                      </div>
                    )}

                    {item.action_type === 'swap' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Swap Item Name</label>
                        <input
                          type="text"
                          value={item.swap_item_name}
                          onChange={(e) => handleValidationItemChange(index, 'swap_item_name', e.target.value)}
                          placeholder="Swap item name"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Comments / Reason</label>
                    <textarea
                      value={item.comments}
                      onChange={(e) => handleValidationItemChange(index, 'comments', e.target.value)}
                      placeholder="Provide detailed comments or reason for this change..."
                      rows="3"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* General Comments */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            General Store-Level Comments
          </label>
          <textarea
            value={generalComments}
            onChange={(e) => setGeneralComments(e.target.value)}
            placeholder="Any assortment, merchandising, or other store-level concerns..."
            rows="4"
            disabled={deadlineExpired}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 disabled:bg-gray-100"
          />
        </div>

        {/* No Changes Option */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <label className="flex items-center space-x-3 cursor-pointer">
            <input
              type="checkbox"
              checked={noChangesNeeded}
              onChange={(e) => setNoChangesNeeded(e.target.checked)}
              disabled={deadlineExpired}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-gray-700">
              I reviewed this planogram and have NO changes needed
            </span>
          </label>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <button
            onClick={() => handleSaveValidation('draft')}
            disabled={saving || deadlineExpired}
            className="px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save as Draft'}
          </button>
          <button
            onClick={() => handleSaveValidation('submitted')}
            disabled={saving || deadlineExpired}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Submitting...' : 'Submit Validation'}
          </button>
        </div>

        {deadlineExpired && (
          <p className="mt-4 text-red-600 text-sm font-medium">
            ⚠️ The deadline for this project has passed. You cannot submit new validations.
          </p>
        )}
      </div>
    </div>
  );
};
