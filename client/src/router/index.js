import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('../views/Dashboard.vue'),
  },
  {
    path: '/add',
    name: 'AddIngredient',
    component: () => import('../views/AddIngredient.vue'),
  },
  {
    path: '/list',
    name: 'IngredientList',
    component: () => import('../views/IngredientList.vue'),
  },
  {
    path: '/recipe',
    name: 'Recipe',
    component: () => import('../views/Recipe.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
