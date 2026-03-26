const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readJSON, writeJSON } = require('../utils/file');
const { streamRecipeRecommendation } = require('../services/ai');

const router = express.Router();

// POST /api/recipe/recommend — SSE 流式菜谱推荐
router.post('/recommend', async (req, res, next) => {
  try {
    const userRequest = {
      preference: req.body.preference || '',
      difficulty: req.body.difficulty || '',
      servings: req.body.servings || 2,
      extra: req.body.extra || '',
    };

    const ingredients = await readJSON('ingredients.json');

    // 设置 SSE 响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    let fullContent = '';

    const stream = streamRecipeRecommendation(ingredients, userRequest);

    for await (const text of stream) {
      fullContent += text;
      res.write(`data: ${JSON.stringify({ text })}\n\n`);
    }

    // 流式结束标记
    res.write(`data: [DONE]\n\n`);
    res.end();

    // 保存推荐历史
    const history = await readJSON('recipes-history.json');
    history.unshift({
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      usedIngredients: ingredients.map(i => i.name),
      userRequest,
      content: fullContent,
    });
    // 只保留最近 50 条历史
    if (history.length > 50) {
      history.length = 50;
    }
    await writeJSON('recipes-history.json', history);
  } catch (err) {
    // 如果 SSE 已经开始发送，通过 SSE 发送错误
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.end();
    } else {
      next(err);
    }
  }
});

// GET /api/recipe/history — 获取推荐历史
router.get('/history', async (req, res, next) => {
  try {
    const history = await readJSON('recipes-history.json');
    res.json(history);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
