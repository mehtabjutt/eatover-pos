import React, { useState, useEffect, useRef } from 'react';
import api from '../api';
import './MenuManagement.css';

export default function MenuManagement({ showToast }) {
  const [items, setItems]           = useState([]);
  const [categories, setCategories] = useState([]);
  const [showItemModal, setShowItemModal] = useState(false);
  const [showCatModal,  setShowCatModal]  = useState(false);
  const [editItem, setEditItem]     = useState(null);
  const [newCat, setNewCat]         = useState('');
  const [form, setForm]             = useState({ name: '', price: '', category_id: '', image_path: '', image_preview: '', available: 1 });
  const [filterCat, setFilterCat]   = useState('All');
  const [search, setSearch]         = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const [itemsData, catsData] = await Promise.all([api.getItems(), api.getCategories()]);
    setItems(itemsData);
    setCategories(catsData);
  };

  const openAdd  = () => {
    setEditItem(null);
    setForm({ name: '', price: '', category_id: '', image_path: '', image_preview: '', available: 1 });
    setShowItemModal(true);
  };
  const openEdit = (item) => {
    setEditItem(item);
    setForm({ name: item.name, price: item.price, category_id: item.category_id || '', image_path: item.image_path || '', image_preview: item.image_path || '', available: item.available });
    setShowItemModal(true);
  };

  const pickImage = () => {
    if (window.api) {
      window.api.selectImage().then(path => {
        if (path) setForm(p => ({ ...p, image_path: path, image_preview: `file://${path}` }));
      });
    } else {
      fileInputRef.current && fileInputRef.current.click();
    }
  };
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setForm(p => ({ ...p, image_path: ev.target.result, image_preview: ev.target.result }));
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const saveItem = async () => {
    if (!form.name.trim())             { showToast('Item name is required', 'error'); return; }
    if (!form.price || isNaN(form.price)) { showToast('Valid price is required', 'error'); return; }
    if (editItem) { await api.updateItem({ ...form, id: editItem.id }); showToast('Item updated'); }
    else          { await api.addItem(form); showToast('Item added to menu'); }
    setShowItemModal(false);
    loadData();
  };

  const deleteItem = async (id) => {
    if (!window.confirm('Delete this item?')) return;
    await api.deleteItem(id);
    showToast('Item deleted');
    loadData();
  };

  const addCategory = async () => {
    if (!newCat.trim()) return;
    const r = await api.addCategory(newCat.trim());
    if (r.success) { setNewCat(''); showToast('Category added'); loadData(); }
    else showToast(r.error || 'Failed', 'error');
  };

  const deleteCategory = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    await api.deleteCategory(id);
    showToast('Category deleted');
    loadData();
  };

  const filtered = items.filter(item => {
    const matchCat    = filterCat === 'All' || item.category_name === filterCat;
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const thumb = (item) => {
    if (!item.image_path) return null;
    return item.image_path.startsWith('data:') ? item.image_path : `file://${item.image_path}`;
  };

  return (
    <div className="menu-page">

      {/* ── Header ── */}
      <div className="mn-header">
        <div className="mn-header-left">
          <div className="mn-header-icon">🍽️</div>
          <div>
            <div className="mn-header-title">Menu Management</div>
            <div className="mn-header-sub">Add, edit and manage your food items</div>
          </div>
        </div>
        <div className="mn-header-actions">
          <button className="mn-btn mn-btn-outline" onClick={() => setShowCatModal(true)}>📂 Categories</button>
          <button className="mn-btn mn-btn-primary" onClick={openAdd}>+ Add Item</button>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="mn-stats">
        <div className="mn-stat">
          <div className="mn-stat-icon mn-stat-icon-red">🍽️</div>
          <div>
            <div className="mn-stat-val">{items.length}</div>
            <div className="mn-stat-label">Total Items</div>
          </div>
        </div>
        <div className="mn-stat">
          <div className="mn-stat-icon mn-stat-icon-green">✅</div>
          <div>
            <div className="mn-stat-val">{items.filter(i => i.available).length}</div>
            <div className="mn-stat-label">Available</div>
          </div>
        </div>
        <div className="mn-stat">
          <div className="mn-stat-icon mn-stat-icon-blue">📂</div>
          <div>
            <div className="mn-stat-val">{categories.length}</div>
            <div className="mn-stat-label">Categories</div>
          </div>
        </div>
        <div className="mn-stat">
          <div className="mn-stat-icon mn-stat-icon-yellow">❌</div>
          <div>
            <div className="mn-stat-val">{items.filter(i => !i.available).length}</div>
            <div className="mn-stat-label">Unavailable</div>
          </div>
        </div>
      </div>

      {/* ── Filters ── */}
      <div className="mn-filters">
        <div className="mn-search">
          <span>🔍</span>
          <input placeholder="Search items..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="mn-pills">
          <button className={`mn-pill ${filterCat === 'All' ? 'active' : ''}`} onClick={() => setFilterCat('All')}>
            All <span className="mn-pill-count">{items.length}</span>
          </button>
          {categories.map(c => (
            <button key={c.id} className={`mn-pill ${filterCat === c.name ? 'active' : ''}`} onClick={() => setFilterCat(c.name)}>
              {c.name} <span className="mn-pill-count">{items.filter(i => i.category_name === c.name).length}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Table ── */}
      <div className="mn-table-wrap">
        <table className="mn-table">
          <thead>
            <tr>
              <th style={{ width: 60 }}>Image</th>
              <th>Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Status</th>
              <th style={{ width: 140 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6}>
                  <div className="mn-empty">
                    <span>🍽️</span>
                    <span>No items found</span>
                  </div>
                </td>
              </tr>
            )}
            {filtered.map(item => (
              <tr key={item.id}>
                <td>
                  {thumb(item)
                    ? <img src={thumb(item)} alt="" className="mn-item-thumb" onError={e => { e.target.style.display = 'none'; }} />
                    : <div className="mn-item-thumb-ph">🍽️</div>
                  }
                </td>
                <td><div className="mn-item-name">{item.name}</div></td>
                <td>
                  {item.category_name
                    ? <span className="mn-badge mn-badge-blue">{item.category_name}</span>
                    : <span style={{ color: '#ccc' }}>—</span>
                  }
                </td>
                <td><div className="mn-item-price">Rs. {item.price}</div></td>
                <td>
                  <span className={`mn-badge ${item.available ? 'mn-badge-green' : 'mn-badge-red'}`}>
                    {item.available ? '● Available' : '● Unavailable'}
                  </span>
                </td>
                <td>
                  <div className="mn-action-btns">
                    <button className="mn-action-btn mn-action-btn-edit" onClick={() => openEdit(item)}>✏️ Edit</button>
                    <button className="mn-action-btn mn-action-btn-del"  onClick={() => deleteItem(item.id)}>🗑️</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Hidden file input */}
      <input type="file" accept="image/*" ref={fileInputRef} style={{ display: 'none' }} onChange={handleFileChange} />

      {/* ── Add / Edit Modal ── */}
      {showItemModal && (
        <div className="mn-modal-overlay" onClick={() => setShowItemModal(false)}>
          <div className="mn-modal" onClick={e => e.stopPropagation()}>
            <div className="mn-modal-header">
              <h2>{editItem ? '✏️ Edit Item' : '➕ Add New Item'}</h2>
              <button className="mn-modal-close" onClick={() => setShowItemModal(false)}>✕</button>
            </div>

            <div className="mn-form-group">
              <label>Item Name *</label>
              <input placeholder="e.g. Zinger Burger" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="mn-form-group">
              <label>Price (Rs.) *</label>
              <input type="number" placeholder="e.g. 280" value={form.price} onChange={e => setForm(p => ({ ...p, price: e.target.value }))} />
            </div>
            <div className="mn-form-group">
              <label>Category</label>
              <select value={form.category_id} onChange={e => setForm(p => ({ ...p, category_id: e.target.value }))}>
                <option value="">— Select category —</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="mn-form-group">
              <label>Image</label>
              <div className="mn-img-picker">
                {form.image_preview ? (
                  <>
                    <div className="mn-img-preview-wrap">
                      <img src={form.image_preview} alt="Preview" className="mn-img-preview" onError={e => { e.target.style.display = 'none'; }} />
                      <button className="mn-img-remove" type="button" onClick={() => setForm(p => ({ ...p, image_path: '', image_preview: '' }))}>✕</button>
                    </div>
                    <button className="mn-btn mn-btn-outline" type="button" onClick={pickImage} style={{ borderRadius: 8, fontSize: 12, padding: '7px 14px' }}>🔄 Change Image</button>
                  </>
                ) : (
                  <button className="mn-img-upload-btn" type="button" onClick={pickImage}>
                    <span style={{ fontSize: 28 }}>📷</span>
                    <span style={{ fontWeight: 600 }}>Click to choose image</span>
                    <span style={{ fontSize: 11, color: '#bbb' }}>JPG, PNG, WebP supported</span>
                  </button>
                )}
              </div>
            </div>
            {editItem && (
              <div className="mn-form-group">
                <label>Availability</label>
                <select value={form.available} onChange={e => setForm(p => ({ ...p, available: parseInt(e.target.value) }))}>
                  <option value={1}>✅ Available</option>
                  <option value={0}>❌ Unavailable</option>
                </select>
              </div>
            )}

            <div className="mn-modal-footer">
              <button className="mn-btn mn-btn-outline" onClick={() => setShowItemModal(false)}>Cancel</button>
              <button className="mn-btn mn-btn-primary" onClick={saveItem}>{editItem ? 'Save Changes' : 'Add Item'}</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Category Modal ── */}
      {showCatModal && (
        <div className="mn-modal-overlay" onClick={() => setShowCatModal(false)}>
          <div className="mn-modal" onClick={e => e.stopPropagation()}>
            <div className="mn-modal-header">
              <h2>📂 Manage Categories</h2>
              <button className="mn-modal-close" onClick={() => setShowCatModal(false)}>✕</button>
            </div>
            <div className="mn-cat-input-row">
              <input
                placeholder="New category name..."
                value={newCat}
                onChange={e => setNewCat(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addCategory()}
              />
              <button className="mn-btn mn-btn-primary" onClick={addCategory}>Add</button>
            </div>
            <div>
              {categories.length === 0 && <div className="mn-cat-no">No categories yet</div>}
              {categories.map(c => (
                <div key={c.id} className="mn-cat-row">
                  <span className="mn-cat-row-name">📂 {c.name}</span>
                  <span className="mn-cat-row-count">{items.filter(i => i.category_name === c.name).length} items</span>
                  <button className="mn-action-btn mn-action-btn-del" onClick={() => deleteCategory(c.id)}>🗑️ Delete</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
