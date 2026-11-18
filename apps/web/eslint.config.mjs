import { createEslintConfig } from '@cpgmae/config/eslint'

export default createEslintConfig({ tsconfigRootDir: import.meta.dirname, next: true })
