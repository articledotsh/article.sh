import { createRouter, createWebHistory } from 'vue-router'
import EditorView from '../views/EditorView.vue'
import PostView from '../views/PostView.vue'

export const router = createRouter({
	history: createWebHistory(import.meta.env.BASE_URL),
	routes: [
		{ path: '/', name: 'editor', component: EditorView },
		{ path: '/:id', name: 'post', component: PostView },
	],
})
