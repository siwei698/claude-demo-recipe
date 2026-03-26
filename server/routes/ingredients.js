const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readJSON, writeJSON } = require('../utils/file');

const router = express.Router();

// GET /api/ingredients — 获取所有食材，支持 ?category= 筛选
router.get('/', async (req, res, next) => {
  try {
    let ingredients = await readJSON('ingredients.json');
    const { category } = req.query;
    if (category) {
      ingredients = ingredients.filter(item => item.category === category);
    }
    res.json(ingredients);
  } catch (err) {
    next(err);
  }
});

// POST /api/ingredients — 添加食材
router.post('/', async (req, res, next) => {
  try {
    const { name, category, quantity, unit, purchaseDate, shelfLifeDays } = req.body;

    // 校验
    if (!name || name.length > 20) {
      return res.status(400).json({ error: '食材名称不能为空，且不超过20个字符' });
    }
    if (!category) {
      return res.status(400).json({ error: '请选择食材分类' });
    }
    if (!quantity || quantity <= 0) {
      return res.status(400).json({ error: '数量必须大于0' });
    }
    if (!shelfLifeDays || shelfLifeDays <= 0 || !Number.isInteger(shelfLifeDays)) {
      return res.status(400).json({ error: '保质期天数必须是大于0的整数' });
    }
    if (!purchaseDate) {
      return res.status(400).json({ error: '请选择购买日期' });
    }

    // 计算过期日期
    const purchase = new Date(purchaseDate);
    const expiry = new Date(purchase);
    expiry.setDate(expiry.getDate() + shelfLifeDays);

    const now = new Date().toISOString();
    const ingredient = {
      id: uuidv4(),
      name,
      category,
      quantity,
      unit,
      purchaseDate,
      shelfLifeDays,
      expiryDate: expiry.toISOString().split('T')[0],
      createdAt: now,
      updatedAt: now,
    };

    const ingredients = await readJSON('ingredients.json');
    ingredients.push(ingredient);
    await writeJSON('ingredients.json', ingredients);

    res.status(201).json(ingredient);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/ingredients/:id — 更新食材（消耗扣减数量）
router.patch('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { quantity: consumeQuantity } = req.body;

    let ingredients = await readJSON('ingredients.json');
    const index = ingredients.findIndex(item => item.id === id);

    if (index === -1) {
      return res.status(404).json({ error: '食材不存在' });
    }

    const ingredient = ingredients[index];

    if (consumeQuantity !== undefined) {
      if (typeof consumeQuantity !== 'number' || consumeQuantity <= 0) {
        return res.status(400).json({ error: '消耗数量必须大于0' });
      }
      if (consumeQuantity > ingredient.quantity) {
        return res.status(400).json({ error: '消耗数量不能超过当前库存' });
      }
      ingredient.quantity -= consumeQuantity;
      ingredient.updatedAt = new Date().toISOString();

      if (ingredient.quantity <= 0) {
        // 剩余 <= 0 自动删除
        ingredients.splice(index, 1);
        await writeJSON('ingredients.json', ingredients);
        return res.json({ message: '食材已用完，已自动移除', removed: true });
      }
    }

    // 支持其他字段更新
    const allowedFields = ['name', 'category', 'unit', 'purchaseDate', 'shelfLifeDays'];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        ingredient[field] = req.body[field];
      }
    }
    ingredient.updatedAt = new Date().toISOString();

    ingredients[index] = ingredient;
    await writeJSON('ingredients.json', ingredients);

    res.json(ingredient);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/ingredients/:id — 删除食材
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    let ingredients = await readJSON('ingredients.json');
    const index = ingredients.findIndex(item => item.id === id);

    if (index === -1) {
      return res.status(404).json({ error: '食材不存在' });
    }

    ingredients.splice(index, 1);
    await writeJSON('ingredients.json', ingredients);

    res.json({ message: '删除成功' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
