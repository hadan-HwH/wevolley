module.exports = {
  root: true,
  extends: ['expo', 'plugin:@typescript-eslint/recommended', 'prettier'],
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  rules: {
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/no-require-imports': 'off',
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    'no-restricted-syntax': [
      'error',
      {
        selector:
          "CallExpression[callee.object.callee.property.name='toISOString'][callee.property.name=/^(split|slice|substring)$/]",
        message:
          'toISOString()은 UTC 기준이라 KST에서 날짜가 하루 밀린다. 날짜 문자열은 기기 타임존과 무관하게 KST 날짜를 내는 @/lib/utils/date의 kstToday(date?)를, y/m/d가 이미 있으면 toYmd(y, m, d)를 쓸 것.',
      },
      {
        selector:
          "JSXAttribute[name.name='style'] > JSXExpressionContainer > :matches(ArrowFunctionExpression, FunctionExpression)",
        message:
          '함수형 style={({pressed}) => …} 은 네이티브에서 NativeWind 가 통째로 버린다 (웹만 정상). style 은 객체·배열로 두고, 눌림 표현은 className "active:opacity-70" 같은 active: 변형이나 onPressIn/onPressOut 상태로 할 것.',
      },
      {
        selector: "MemberExpression[object.name='Alert'][property.name=/^(alert|prompt)$/]",
        message:
          '웹에서 Alert.alert 는 아무것도 안 해요. useToast 나 ConfirmModal(useConfirm)을 쓰세요.',
      },
    ],
  },
  overrides: [
    {
      files: ['__tests__/**/*.ts', '__tests__/**/*.tsx'],
      rules: { 'no-restricted-syntax': 'off' },
    },
  ],
  ignorePatterns: [
    'node_modules/',
    'dist/',
    '.expo/',
    'supabase/functions/',
    '_preview.ts',
    '/infra/',
    '/planning/',
  ],
};
