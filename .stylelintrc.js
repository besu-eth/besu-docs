module.exports = {
  extends: "stylelint-config-standard",
  ignoreFiles: [
    // Javadoc stylesheets fetched with the plugin API docs, not authored here.
    "static/plugins/reference/plugin-api/**/*.css",
  ],
  rules: {
    "selector-class-pattern": null,
    "comment-empty-line-before": null,
    "media-feature-range-notation": null,
    "selector-anb-no-unmatchable": null,
    "declaration-block-no-duplicate-properties": null,
  },
};
