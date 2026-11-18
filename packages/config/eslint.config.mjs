import { createEslintConfig } from './eslint/base.mjs'

export default createEslintConfig({ tsconfigRootDir: import.meta.dirname })
