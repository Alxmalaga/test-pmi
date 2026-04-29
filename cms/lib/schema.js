// Schema for the page editor form. Each entry describes a field
// that appears in the editor. The editor renders inputs based on
// the "kind" property; repeaters render the children schema per row.
//
// This schema is intentionally permissive — pages may have fields
// the schema doesn't mention. Extra fields are preserved round-trip
// (the editor shows them in a "raw JSON" panel).

const iconField = { key: "icon", label: "Icon (FontAwesome)", kind: "text" };
const labelField = { key: "label", label: "Label", kind: "text" };
const textField = (key = "text", label = "Text") => ({ key, label, kind: "textarea" });

const cardItem = {
  fields: [
    iconField,
    { key: "title", label: "Title", kind: "text" },
    textField(),
  ],
};

const proofItem = {
  fields: [
    { key: "value", label: "Value", kind: "text" },
    labelField,
    textField(),
  ],
};

const actionItem = {
  fields: [
    labelField,
    { key: "href", label: "Href", kind: "text" },
    { key: "secondary", label: "Secondary?", kind: "boolean" },
  ],
};

const sectionItem = {
  fields: [
    { key: "title", label: "Section title", kind: "text" },
    { key: "body", label: "Body", kind: "textarea", optional: true },
    { key: "cards", label: "Cards", kind: "repeater", item: cardItem, optional: true },
    { key: "proofs", label: "Proofs", kind: "repeater", item: proofItem, optional: true },
  ],
};

const defaultSchema = {
  fields: [
    { key: "theme", label: "Theme", kind: "text" },
    { key: "title", label: "Title", kind: "text" },
    { key: "heroBg", label: "Hero background image", kind: "image" },
    {
      key: "eyebrow",
      label: "Eyebrow",
      kind: "eyebrow",
      hint: "Either plain text, or an { icon, label } pair.",
    },
    { key: "intro", label: "Intro", kind: "textarea" },
    { key: "description", label: "Description", kind: "textarea" },
    { key: "glanceTitle", label: "Glance title", kind: "text" },
    {
      key: "glance",
      label: "Glance items",
      kind: "repeater",
      item: { fields: [textField("", "Item")] },
    },
    {
      key: "actions",
      label: "Actions",
      kind: "repeater",
      item: actionItem,
    },
    {
      key: "sections",
      label: "Sections",
      kind: "repeater",
      item: sectionItem,
    },
    {
      key: "cta",
      label: "Call-to-action",
      kind: "object",
      fields: [
        { key: "title", label: "Title", kind: "text" },
        textField(),
        { key: "actions", label: "Actions", kind: "repeater", item: actionItem },
      ],
    },
  ],
};

const archetypes = {
  content: defaultSchema,
  detail: defaultSchema,
  opportunity: defaultSchema,
  event: defaultSchema,
  "membership-tier": defaultSchema,
};

function newPageSeed(slug, archetype, seed = {}) {
  return Object.assign(
    {
      theme: seed.theme || slug.split("-")[0],
      title: seed.title || slug,
      heroBg: seed.heroBg || "/images/web/header/exploracion-mienra%20(1).jpeg",
      eyebrow: "",
      intro: seed.intro || "",
      description: seed.description || "",
      glance: [],
      sections: [],
    },
    seed
  );
}

module.exports = { defaultSchema, archetypes, newPageSeed };
