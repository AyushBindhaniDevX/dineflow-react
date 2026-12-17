import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useDineFlow } from '../store/DineFlowContext';

export const MenuPage: React.FC = () => {
  const { categories, menuItems, settings, addMenuItem, updateMenuItem, deleteMenuItem, addCategory } =
    useDineFlow();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [station, setStation] = useState('Main Wok');
  const [isVeg, setIsVeg] = useState(true);
  const [newCat, setNewCat] = useState('');

  const handleAddDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !parseFloat(price)) return;
    addMenuItem({
      name: name.trim(),
      description: 'Freshly prepared cafe signature',
      price: parseFloat(price),
      categoryId: categoryId || categories[0]?.id || 'cat-1',
      isVeg,
      isAvailable: true,
      station,
      prepTimeMin: 8,
    });
    setName('');
    setPrice('');
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      <div>
        <h1 className="font-display font-extrabold text-xl text-slate-900">Menu Catalog</h1>
        <p className="text-xs text-slate-500">
          Add dishes, toggle availability live (syncs to POS &amp; Guest QR Menu immediately)
        </p>
      </div>

      {/* Quick Category & Dish Creators */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleAddDish}
          className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">Dish Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Iced Caramel Macchiato"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Price</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="190"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={station}
              onChange={(e) => setStation(e.target.value)}
              className="px-2 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option>Barista</option>
              <option>Tandoor</option>
              <option>Hot Fry</option>
              <option>Main Wok</option>
              <option>Dessert</option>
            </select>
            <button
              type="button"
              onClick={() => setIsVeg((v) => !v)}
              className={`px-2.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                isVeg ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
              }`}
            >
              {isVeg ? 'Veg' : 'Non-Veg'}
            </button>
          </div>
          <button
            type="submit"
            className="sm:col-span-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Item to Menu
          </button>
        </form>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <div className="text-xs font-bold text-slate-700">Quick Add Category</div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              placeholder="e.g. Bakery & Croissants"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                if (!newCat.trim()) return;
                addCategory(newCat.trim());
                setNewCat('');
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
            >
              Add
            </button>
          </div>
        </div>
      </div>

      {/* Menu Table */}
      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        {menuItems.map((item) => (
          <div key={item.id} className="p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                }`}
              />
              <div className="min-w-0">
                <div className="font-bold text-sm text-slate-900 truncate">{item.name}</div>
                <div className="text-xs text-slate-500">
                  {settings.currencySymbol}
                  {item.price} &bull; {item.station} &bull;{' '}
                  {categories.find((c) => c.id === item.categoryId)?.name || 'General'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => updateMenuItem(item.id, { isAvailable: !item.isAvailable })}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                  item.isAvailable
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {item.isAvailable ? 'In Stock' : 'Sold Out'}
              </button>
              <button
                type="button"
                onClick={() => deleteMenuItem(item.id)}
                className="text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
