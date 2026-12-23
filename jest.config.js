/** @type {import('ts-jest/dist/types').InitialOptionsTsJest} */
module.exports = {
  rootDir: ".",
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { diagnostics: false }],
  },
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testRegex: '(/__tests__/.*|(\\.|/)(test|spec))\\.(tsx|js|ts)?$',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  coverageReporters: [
    "lcov"
  ],
  moduleFileExtensions: ["js", 'ts', "jsx", "json", "node"],
  moduleDirectories: ["node_modules", "bower_components", "src"],
  // coverageThreshold: {
  //   global: {
  //     statements: 75,
  //     branches: 75,
  //     functions: 75,
  //     lines: 75
  //   }
  // },
  coverageDirectory: "coverage",
  snapshotFormat: { escapeString: true, printBasicPrototype: true },
  reporters: [
      'default',
      [ 
        '.',
        {
          relativePaths: true,
          outputName: 'jest-sonar.xml',
          outputDirectory: 'coverage/',
        }
      ]
  ]
};