export function registerReaderFields(app) {
  for (const [name, component, label, type] of [
    ["ai-disclosure", "AiField", "Kako je korišćen AI", "json"],
    ["editorial-emphasis", "EmphasisField", "Naglasci u tekstu", "json"],
    ["initial-style", "InitialField", "Žuti inicijal", "string"],
  ]) {
    app.customFields.register({
      name, type,
      intlLabel: { id: "avangarda."+name+".label", defaultMessage: label },
      intlDescription: { id: "avangarda."+name+".description", defaultMessage: label },
      components: { Input: async () => ({ default: (await import("../../admin/components/ReaderFields"))[component] }) }
    });
  }
}
