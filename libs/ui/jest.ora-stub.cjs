// Stands in for `ora` in the unit tests. The schematic test runner loads Angular's package-install
// task, which requires `ora`. It is an ES module only, which Jest cannot require, and the tests
// never run that task. See moduleNameMapper in jest.config.ts.
module.exports = { __esModule: true, default: () => ({}) };
