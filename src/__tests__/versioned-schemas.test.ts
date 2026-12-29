import { describe, it, expect } from "vitest";
import { withCustomFields } from "@common-grants/sdk/extensions";
import { OpportunityBaseSchema as V0_4 } from "@common-grants/sdk/experimental/schemas/v0.4";
import { OpportunityBaseSchema as V0_5 } from "@common-grants/sdk/experimental/schemas/v0.5";
import { OpportunityBaseSchema as V0_6 } from "@common-grants/sdk/experimental/schemas/v0.6";
import plugin from "../index.js";

// Needs SDK 0.10.0 or later. Exclude this file when testing older SDK versions.

const { commonSchema, customFields } = plugin.schemas.Opportunity;

// One value per registered field, in wire form.
const values = {
  legacySerialId: 12345,
  federalOpportunityNumber: "HHS-2025-001",
  assistanceListings: [{ identifier: "93.123", programTitle: "STEM Education" }],
  agency: { code: "HHS", name: "Health and Human Services", parentName: null, parentCode: null },
  attachments: [
    {
      downloadUrl: "https://example.com/nofo.pdf",
      name: "NOFO.pdf",
      description: "Notice of Funding Opportunity",
      sizeInBytes: 102400,
      mimeType: "application/pdf",
      createdAt: "2025-01-01T00:00:00Z",
      lastModifiedAt: "2025-01-10T00:00:00Z",
    },
  ],
  federalFundingSource: "discretionary",
  contactInfo: { name: "Jane Doe", email: "jane.doe@example.com", phone: "555-0100" },
  additionalInfo: { url: "https://example.com/info", description: "More details" },
  fiscalYear: 2025,
  costSharing: { isRequired: true },
  sourceCreatedAt: "2025-01-01T00:00:00.123456+00:00",
  sourceUpdatedAt: "2025-01-15T00:00:00.123456+00:00",
  summaryCreatedAt: "2025-01-01T00:00:00.123456+00:00",
  summaryUpdatedAt: "2025-01-15T00:00:00.123456+00:00",
  forecastedPostDate: "2025-01-01",
  forecastedCloseDate: "2025-06-01",
  fundingInstruments: ["grant"],
  fundingCategories: ["health"],
} satisfies Record<keyof typeof customFields, unknown>;

const opportunity = {
  id: "573525f2-8e15-4405-83fb-e6523511d893",
  title: "STEM Education Grant Program",
  description: "A grant program focused on STEM education",
  status: { value: "open" },
  createdAt: "2025-01-01T00:00:00Z",
  lastModifiedAt: "2025-01-15T00:00:00Z",
  customFields: Object.fromEntries(
    Object.entries(customFields).map(([name, { fieldType }]) => [
      name,
      { name, fieldType, value: values[name as keyof typeof values] },
    ])
  ),
};

// An API that serves several protocol versions applies the plugin's fields to
// each version's schema, and parses its own output a second time to do so.
describe.each([
  ["0.4.0", withCustomFields(V0_4, customFields)],
  ["0.5.0", withCustomFields(V0_5, customFields)],
  ["0.6.0", withCustomFields(V0_6, customFields)],
])("custom fields on the SDK's %s opportunity schema", (_version, schema) => {
  it("keeps every registered field when a parsed opportunity is parsed again", () => {
    const wire = JSON.parse(JSON.stringify(commonSchema.parse(opportunity)));
    const parsed = schema.parse(wire);

    expect(parsed.customFields).toMatchObject(opportunity.customFields);
  });

  it("rejects a registered field with the wrong value type", () => {
    const agency = { name: "agency", fieldType: "object", value: { code: 123 } };
    const result = schema.safeParse({ ...opportunity, customFields: { agency } });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["customFields", "agency", "value", "code"]);
  });
});
