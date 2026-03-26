const express = require('express');
const { readJSON } = require('../utils/file');

const router = express.Router();

// GET /api/categories — 返回分类列表
router.get('/', async (req, res, next) => {
  try {
    const categories = await readJSON('categories.json');
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

// GET /api/common-ingredients — 返回常用食材模板
router.get('/common-ingredients', async (req, res, next) => {
  try {
    const commonIngredients = await readJSON('common-ingredients.json');
    res.json(commonIngredients);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
