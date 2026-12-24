// Prüft das zusammengesetzte Spiel: Die Quelldateien teilen sich einen Geltungsbereich,
// deshalb lassen sich unbekannte und unbenutzte Namen nur am Ganzen feststellen.
import globals from 'globals';

export default [
  {
    files: ['game.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: { ...globals.browser, THREE: 'readonly' }
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', varsIgnorePattern: '^_' }],
      'no-redeclare': 'error',
      'no-dupe-keys': 'error',
      'no-unreachable': 'error',
      'no-const-assign': 'error'
    }
  }
];
