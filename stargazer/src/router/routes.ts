import { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('layouts/MainLayout.vue'),
    children: [{ path: '', component: () => import('pages/Character.vue') }],
  },

  {
    path: '/assets',
    component: () => import('layouts/MainLayout.vue'),
    children: [{ path: '', component: () => import('pages/Assets.vue') }],
  },

  {
    path: '/campaign',
    component: () => import('layouts/MainLayout.vue'),
    children: [{ path: '', component: () => import('src/pages/Campaign.vue') }],
  },

  {
    path: '/journal',
    component: () => import('layouts/MainLayout.vue'),
    children: [{ path: '', component: () => import('src/pages/Journal.vue') }],
  },

  {
    path: '/sector',
    component: () => import('layouts/MainLayout.vue'),
    children: [{ path: '', component: () => import('pages/Sector.vue') }],
  },

  {
    path: '/challenges',
    component: () => import('layouts/MainLayout.vue'),
    children: [{ path: '', component: () => import('pages/Challenges.vue') }],
  },

  {
    path: '/combat',
    component: () => import('layouts/MainLayout.vue'),
    children: [{ path: '', component: () => import('pages/Combat.vue') }],
  },

  {
    path: '/radio',
    component: () => import('layouts/MainLayout.vue'),
    children: [{ path: '', component: () => import('pages/Radio.vue') }],
  },

  // Always leave this as last one,
  // but you can also remove it
  {
    path: '/:catchAll(.*)*',
    component: () => import('pages/Error404.vue'),
  },
];

export default routes;
