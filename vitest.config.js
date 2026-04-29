module.exports = {
  test: {
    include: ["tests/**/*.spec.js"],
    environment: "node",
    globals: false,
    testTimeout: 10000,
  },
};
