/**
 * Demo listing catalog — simulates two data sources (aggregator + public records style).
 * Unknown URLs still resolve via analysis.js fallback (never empty).
 */
window.RENTALIQ_DEMO = {
  sampleUrl:
    "https://www.zillow.com/homedetails/123-Main-St-Brooklyn-NY-11201/12345678_zpid/",
  listings: [
    {
      id: "zillow-bk-12345678",
      match: ["zillow.com/homedetails", "11201", "brooklyn"],
      sourceA: {
        label: "Listing feed (simulated)",
        rent: 3200,
        beds: 2,
        baths: 1,
        sqft: 920,
        listedDays: 12,
        petPolicy: "Cats ok; dogs case-by-case",
        neighborhood: "Brooklyn Heights",
      },
      sourceB: {
        label: "Public-style rollups (simulated)",
        medianRent1br: 2800,
        medianRent2br: 3400,
        yoyChangePct: 4.2,
        crimeIndex: "Lower than borough avg",
        transitScore: 92,
      },
    },
    {
      id: "generic-astoria",
      match: ["streeteasy.com", "astoria"],
      sourceA: {
        label: "Listing feed (simulated)",
        rent: 2650,
        beds: 1,
        baths: 1,
        sqft: 680,
        listedDays: 28,
        petPolicy: "No pets",
        neighborhood: "Astoria",
      },
      sourceB: {
        label: "Public-style rollups (simulated)",
        medianRent1br: 2400,
        medianRent2br: 3100,
        yoyChangePct: 2.1,
        crimeIndex: "Near borough avg",
        transitScore: 88,
      },
    },
  ],
};
