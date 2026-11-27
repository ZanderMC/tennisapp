const config = {
  paths: ["Repositorio_QA/e2e/features/**/*.feature"],
  import: ["Repositorio_QA/e2e/support/**/*.ts", "Repositorio_QA/e2e/steps/**/*.ts"],
  format: ["progress"],
  parallel: 1,
};

export default config;
