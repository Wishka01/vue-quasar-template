import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'records',
    component: () => import('../modules/records/pages/RecordsPage.vue'),
  },
  { path: '/:pathMatch(.*)*', redirect: { name: 'records' } },
];

export default routes;
