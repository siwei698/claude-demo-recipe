require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');

const ingredientsRouter = require('./routes/ingredients');
const categoriesRouter = require('./routes/categories');
const recipeRouter = require('./routes/recipe');

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(express.json());

// 路由
app.use('/api/ingredients', ingredientsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/recipe', recipeRouter);

// 常用食材快捷路径
const { readJSON } = require('./utils/file');
app.get('/api/common-ingredients', async (req, res, next) => {
  try {
    res.json(await readJSON('common-ingredients.json'));
  } catch (err) { next(err); }
});

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 统一错误处理
app.use((err, req, res, next) => {
  console.error('Server Error:', err.message);
  res.status(500).json({ error: '服务器内部错误', detail: err.message });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
