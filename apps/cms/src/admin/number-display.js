export function registerNumberDisplay(app) {
  app.customFields.register({
    name: "number-display",
    type: "json",
    intlLabel: { id: "avangarda.number-display.label", defaultMessage: "Prikaz podatka" },
    intlDescription: { id: "avangarda.number-display.description", defaultMessage: "Izaberi format za svaki jezik i proveri računicu pre objave." },
    components: { Input: async () => import("./components/NumberDisplayInput") },
  });
}
