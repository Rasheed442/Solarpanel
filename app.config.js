const appJson = require("./app.json");

module.exports = () => {
  const plugins = [...(appJson.expo.plugins ?? [])];

  plugins.push("@rnmapbox/maps");

  return {
    expo: {
      ...appJson.expo,
      plugins
    }
  };
};
