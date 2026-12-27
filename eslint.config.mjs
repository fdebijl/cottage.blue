import fdebijlConfig from '@fdebijl/eslint-config';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['**/dist/', 'previews/', 'proto/'] },
  ...fdebijlConfig,
  { files: ['apps/web/**/*.{ts,tsx}'], ...reactHooks.configs.flat.recommended }
];
