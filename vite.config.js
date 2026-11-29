import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import {localStoragePlugin} from './scripts/local-storage.mjs';
export default defineConfig({plugins:[react(),localStoragePlugin()]});
