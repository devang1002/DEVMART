const express = require('express');
const router = express.Router();
const dataStore = require('../utils/dataStore');
const { protect, authorize } = require('../middlewares/authMiddleware');

// GET /api/categories - Fetch all categories with product counts (Public Storefront)
router.get('/', async (req, res) => {
  try {
    const categories = await dataStore.getCategories();
    const products = await dataStore.getAllProducts();

    // Enrich categories with actual live catalog counts
    const enriched = categories.map(cat => {
      const pCount = cat.slug === 'all' 
        ? products.length 
        : products.filter(p => {
            const catField = (p.category || '').toLowerCase();
            const slug = (cat.slug || '').toLowerCase();
            const name = (cat.name || '').toLowerCase();
            return catField === slug || catField === name;
          }).length;

      return {
        ...cat,
        productCount: pCount
      };
    });

    res.json({
      success: true,
      count: enriched.length,
      data: enriched
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/categories - Create a new category (Admin Protected)
router.post('/', protect, authorize('ADMIN', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const { name, slug, icon, image, commissionRate } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Category name is required' });
    }

    const newCategory = await dataStore.addCategory({
      name: name.trim(),
      slug: slug ? slug.trim().toLowerCase() : undefined,
      icon: icon || 'Tag',
      image: image || '',
      commissionRate: commissionRate !== undefined ? Number(commissionRate) : 10
    });

    res.status(201).json({
      success: true,
      message: `Category "${newCategory.name}" created successfully`,
      data: newCategory
    });
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/categories/:id - Delete a category (Admin Protected)
router.delete('/:id', protect, authorize('ADMIN', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const { id } = req.params;
    await dataStore.deleteCategory(id);

    res.json({
      success: true,
      message: 'Category deleted successfully',
      id
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;

