import type { RouteRecordRaw } from 'vue-router';
import { createRouter, createWebHistory } from 'vue-router';

import { requireAuth } from './guards';

declare module 'vue-router' {
  interface RouteMeta {
    /** Titulo de pagina; el router lo aplica al `document.title`. */
    title?: string;
    /** Rutas del panel que exigen sesion. */
    requiresAuth?: boolean;
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/storefront/HomeView.vue'),
    meta: { title: 'Ritualeé — rituales de descanso' },
  },
  {
    path: '/catalogo',
    name: 'catalog',
    component: () => import('@/views/storefront/CatalogView.vue'),
    meta: { title: 'Catálogo' },
  },
  {
    path: '/producto/:slug',
    name: 'product',
    component: () => import('@/views/storefront/ProductView.vue'),
    meta: { title: 'Producto' },
  },
  {
    path: '/carrito',
    name: 'cart',
    component: () => import('@/views/storefront/CartView.vue'),
    meta: { title: 'Tu carrito' },
  },

  // --- Panel de administracion --------------------------------------------
  {
    path: '/admin/login',
    name: 'admin-login',
    component: () => import('@/views/admin/LoginView.vue'),
    meta: { title: 'Entrar al panel' },
  },
  {
    path: '/admin',
    component: () => import('@/views/admin/AdminLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', redirect: '/admin/productos' },
      {
        path: 'productos',
        name: 'admin-products',
        component: () => import('@/views/admin/ProductsListView.vue'),
        meta: { title: 'Productos · Panel', requiresAuth: true },
      },
      {
        path: 'productos/nuevo',
        name: 'admin-product-new',
        component: () => import('@/views/admin/ProductFormView.vue'),
        meta: { title: 'Nuevo producto · Panel', requiresAuth: true },
      },
      {
        path: 'productos/:id',
        name: 'admin-product-edit',
        component: () => import('@/views/admin/ProductFormView.vue'),
        meta: { title: 'Editar producto · Panel', requiresAuth: true },
      },
      {
        path: 'categorias',
        name: 'admin-categories',
        component: () => import('@/views/admin/CategoriesView.vue'),
        meta: { title: 'Categorías · Panel', requiresAuth: true },
      },
      {
        path: 'colores-y-tallas',
        name: 'admin-colors-sizes',
        component: () => import('@/views/admin/ColorsAndSizesView.vue'),
        meta: { title: 'Colores y tallas · Panel', requiresAuth: true },
      },
    ],
  },

  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { title: 'Página no encontrada' },
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition ?? { top: 0 };
  },
});

router.beforeEach(requireAuth);

router.afterEach((to) => {
  document.title = to.meta.title ?? 'Ritualeé';
});

export default router;
