// These tools still load the JavaScript compiler API. Keep tsc on TypeScript 7.
module.exports = {
  hooks: {
    readPackage(pkg) {
      if (["@typescript-eslint/parser", "@typescript-eslint/eslint-plugin", "tsup", "vue-tsc"].includes(pkg.name)) {
        delete pkg.peerDependencies.typescript;
        pkg.dependencies.typescript = "^6.0.0";
      }
      return pkg;
    },
  },
};
