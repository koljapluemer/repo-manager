import { createApp } from 'vue';

import AppRoot from './app/AppRoot.vue';
import { router } from './app/router';
import './style.css';

const app = createApp(AppRoot);
app.use(router);
app.mount('#app');
