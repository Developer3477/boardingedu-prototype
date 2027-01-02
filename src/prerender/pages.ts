/**
 * Eager re-exports for the prerenderer. Keeping them in one file makes the
 * "these pages are published as static HTML" list obvious, and a test asserts
 * the list stays in step with the public routes in App.tsx.
 */
export { HomePage } from '@/pages/HomePage'
export { SchoolsPage } from '@/pages/SchoolsPage'
export { SchoolProfilePage } from '@/pages/SchoolProfilePage'
export { QuizPage } from '@/pages/QuizPage'
export { ComparePage } from '@/pages/ComparePage'
export { AboutPage } from '@/pages/AboutPage'
export { NotFoundPage } from '@/pages/NotFoundPage'
