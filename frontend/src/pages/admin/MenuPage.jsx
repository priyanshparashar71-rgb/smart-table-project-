import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Upload,
  UtensilsCrossed,
  Tags,
  Loader2,
} from 'lucide-react';
import {
  getMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} from '../../services/menuService';
import {
  createCategory,
  deleteCategory,
  getAdminCategories,
  updateCategory,
} from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import FoodImage from '../../components/FoodImage';
import { formatCurrency, getErrorMessage } from '../../utils/formatters';

const DEFAULT_CATEGORIES = [
  'Starters',
  'Main Course',
  'Rice',
  'Breads',
  'Desserts',
  'Beverages',
];

const emptyForm = {
  name: '',
  description: '',
  price: '',
  category: 'Starters',
  prepTimeMinutes: '15',
  isVegetarian: true,
  available: true,
  image: '',
};

const MenuPage = () => {
  const [items, setItems] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [saving, setSaving] = useState(false);

  // Category Management Modal State
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  const { showToast } = useToast();

  const loadCategories = useCallback(async () => {
    try {
      const res = await getAdminCategories();
      setCategoriesList(res.data || []);
    } catch {
      // Fallback gracefully
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const itemCategories = categoriesList.length
    ? categoriesList.filter((c) => c.isActive !== false).map((c) => c.name)
    : DEFAULT_CATEGORIES;

  const filterCategories = ['All', ...itemCategories];

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (category !== 'All') params.category = category;
      if (search.trim()) params.search = search.trim();
      if (availabilityFilter === 'available') params.available = 'true';
      if (availabilityFilter === 'unavailable') params.available = 'false';

      const res = await getMenuItems(params);
      setItems(res.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load menu items.'));
    } finally {
      setLoading(false);
    }
  }, [category, search, availabilityFilter]);

  useEffect(() => {
    const t = setTimeout(() => loadMenu(), 200);
    return () => clearTimeout(t);
  }, [loadMenu]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({ ...emptyForm, category: itemCategories[0] || 'Starters' });
    setImageFile(null);
    setImagePreview('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description,
      price: String(item.price),
      category: item.category,
      prepTimeMinutes: String(item.prepTimeMinutes || 15),
      isVegetarian: Boolean(item.isVegetarian),
      available: Boolean(item.available),
      image: item.image || '',
    });
    setImageFile(null);
    setImagePreview(item.image || '');
    setModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('description', form.description.trim());
      fd.append('price', form.price);
      fd.append('category', form.category);
      fd.append('prepTimeMinutes', form.prepTimeMinutes || '15');
      fd.append('isVegetarian', String(form.isVegetarian));
      fd.append('available', String(form.available));

      if (imageFile) {
        fd.append('imageFile', imageFile);
      } else {
        fd.append('image', form.image.trim());
      }

      if (editingItem) {
        await updateMenuItem(editingItem._id, fd);
        showToast(`${form.name} updated successfully.`, 'success');
      } else {
        await createMenuItem(fd);
        showToast(`${form.name} added to the menu!`, 'success');
      }

      setModalOpen(false);
      await loadMenu();
      await loadCategories();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save menu item.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (item) => {
    try {
      const next = !item.available;
      await updateMenuItem(item._id, { available: next });
      showToast(
        `${item.name} marked as ${next ? 'Available' : 'Unavailable'}.`,
        'info'
      );
      setItems((prev) =>
        prev.map((m) => (m._id === item._id ? { ...m, available: next } : m))
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update availability.'), 'error');
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    try {
      await deleteMenuItem(item._id);
      showToast(`${item.name} deleted.`, 'info');
      setItems((prev) => prev.filter((m) => m._id !== item._id));
      await loadCategories();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete menu item.'), 'error');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setSavingCat(true);
    try {
      await createCategory({
        name: newCatName.trim(),
        displayOrder: categoriesList.length + 1,
      });
      showToast(`Category "${newCatName.trim()}" added!`, 'success');
      setNewCatName('');
      await loadCategories();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to create category.'), 'error');
    } finally {
      setSavingCat(false);
    }
  };

  const handleRenameCategory = async (cat) => {
    const next = window.prompt(`Rename category "${cat.name}" to:`, cat.name);
    if (!next || next.trim() === cat.name) return;
    try {
      await updateCategory(cat._id, { name: next.trim() });
      showToast('Category renamed!', 'success');
      await loadCategories();
      await loadMenu();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to rename category.'), 'error');
    }
  };

  const handleDeleteCategory = async (cat) => {
    try {
      await deleteCategory(cat._id);
      showToast(`Category "${cat.name}" deleted.`, 'info');
      await loadCategories();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete category.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">
            Menu & Category Management
          </h1>
          <p className="text-sm text-espresso-600">
            Add dishes, manage food categories, upload photos, and control availability
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setCatModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cream-50 border border-cream-300 hover:bg-cream-200 text-espresso-800 text-sm font-semibold transition-colors"
          >
            <Tags className="w-4 h-4 text-gold-600" />
            <span>Manage Categories</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Menu Item</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-cream-50 rounded-2xl border border-cream-300 p-4 space-y-3 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes by name or description..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>

          <select
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-cream-300 text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
          >
            <option value="all">All Availability</option>
            <option value="available">Available Only</option>
            <option value="unavailable">Unavailable Only</option>
          </select>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {filterCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                category === cat
                  ? 'bg-espresso-900 text-gold-200 border border-gold-500/40'
                  : 'bg-cream-200 text-espresso-700 hover:bg-cream-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Grid */}
      {loading ? (
        <LoadingSpinner label="Loading menu catalog..." />
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : !items.length ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No menu items match your filters"
          description="Add a new dish or reset your search filters."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-gold-500 text-white text-sm font-semibold"
            >
              Add Menu Item
            </button>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <div
              key={item._id}
              className="bg-cream-50 rounded-2xl border border-cream-300 overflow-hidden flex flex-col justify-between shadow-sm"
            >
              <div>
                <div className="relative">
                  <FoodImage
                    src={item.image}
                    alt={item.name}
                    className="w-full aspect-[16/10] object-cover"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-espresso-900/85 text-gold-200">
                      {item.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold bg-cream-50/95 border ${
                        item.isVegetarian
                          ? 'text-emerald-700 border-emerald-300'
                          : 'text-rose-700 border-rose-300'
                      }`}
                    >
                      {item.isVegetarian ? 'VEG' : 'NON-VEG'}
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-espresso-900">{item.name}</h3>
                    <span className="text-base font-bold text-gold-700 whitespace-nowrap">
                      {formatCurrency(item.price)}
                    </span>
                  </div>
                  <p className="text-xs text-espresso-600 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="px-4 py-3 bg-cream-100 border-t border-cream-200 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleAvailability(item)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    item.available
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                  }`}
                >
                  {item.available ? '● Available' : '○ Unavailable'}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="p-2 rounded-lg bg-white border border-cream-300 text-espresso-700 hover:text-gold-700 hover:border-gold-300"
                    title="Edit item"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="p-2 rounded-lg bg-white border border-cream-300 text-espresso-700 hover:text-rose-600 hover:border-rose-200"
                    title="Delete item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Item Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? `Edit "${editingItem.name}"` : 'Add New Menu Item'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1">
                Dish Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Paneer Butter Masala"
                className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1">
                Category *
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-cream-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
              >
                {itemCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1">
                Price (INR) *
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={form.price}
                onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                placeholder="250"
                className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1">
                Prep Time (mins)
              </label>
              <input
                type="number"
                min="1"
                max="180"
                value={form.prepTimeMinutes}
                onChange={(e) => setForm((p) => ({ ...p, prepTimeMinutes: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-espresso-800 mb-1">
              Description *
            </label>
            <textarea
              rows={2}
              required
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Describe ingredients, flavor, and serving style..."
              className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-espresso-800">Food Image</label>
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-cream-300 bg-cream-100 hover:bg-cream-200 text-xs font-semibold text-espresso-800 cursor-pointer">
                <Upload className="w-4 h-4 text-gold-600" />
                <span>{imageFile ? imageFile.name : 'Upload Image File'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              <span className="text-xs text-espresso-500">or paste URL:</span>
              <input
                type="url"
                value={form.image}
                onChange={(e) => {
                  setImageFile(null);
                  setForm((p) => ({ ...p, image: e.target.value }));
                  setImagePreview(e.target.value);
                }}
                placeholder="https://..."
                className="flex-1 w-full px-3 py-2 rounded-xl border border-cream-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>
            {imagePreview && (
              <div className="mt-2">
                <FoodImage
                  src={imagePreview}
                  alt="Preview"
                  className="w-full aspect-[16/9] object-cover rounded-xl border border-cream-300"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-espresso-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isVegetarian}
                onChange={(e) => setForm((p) => ({ ...p, isVegetarian: e.target.checked }))}
                className="rounded text-gold-600 focus:ring-gold-400"
              />
              <span>Vegetarian Dish</span>
            </label>

            <label className="inline-flex items-center gap-2 text-sm font-medium text-espresso-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.available}
                onChange={(e) => setForm((p) => ({ ...p, available: e.target.checked }))}
                className="rounded text-gold-600 focus:ring-gold-400"
              />
              <span>Available for Ordering</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-cream-300 bg-white text-sm font-semibold text-espresso-700 hover:bg-cream-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingItem ? 'Save Changes' : 'Add Dish'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Manage Categories Modal */}
      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Manage Food Categories"
      >
        <div className="space-y-4">
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              type="text"
              required
              minLength={2}
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="New category name (e.g. Soups)"
              className="flex-1 px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
            <button
              type="submit"
              disabled={savingCat}
              className="px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-sm font-semibold inline-flex items-center gap-1.5"
            >
              {savingCat ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>Add</span>
            </button>
          </form>

          <div className="divide-y divide-cream-200 border border-cream-300 rounded-xl overflow-hidden bg-white">
            {categoriesList.map((cat) => (
              <div
                key={cat._id}
                className="px-4 py-3 flex items-center justify-between gap-2 text-sm"
              >
                <div>
                  <p className="font-semibold text-espresso-900">{cat.name}</p>
                  <p className="text-xs text-espresso-500">{cat.itemCount || 0} dishes</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleRenameCategory(cat)}
                    className="p-1.5 rounded-lg border border-cream-300 text-espresso-700 hover:bg-cream-100"
                    title="Rename Category"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat)}
                    className="p-1.5 rounded-lg border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100"
                    title="Delete Category"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default MenuPage;
