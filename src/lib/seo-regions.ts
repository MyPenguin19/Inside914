import type { REGIONS } from "./catalog/regions";

// Editorial planning guidance, not a definition of postal routes or confirmed delivery coverage.
export const REGION_CONTENT: Record<(typeof REGIONS)[number]["slug"], {
  title: string; description: string; intro: string; heading: string; audience: string; tips: readonly string[];
}> = {
  "central-westchester": {
    title: "Central Westchester Postcard Advertising",
    description: "Compare six communities in Central Westchester, from White Plains to Mount Kisco, and see how to reserve a spot on a shared postcard.",
    intro: "The Central postcard groups six communities from White Plains to Mount Kisco.",
    heading: "Where do your customers live?",
    audience: "A shop in White Plains might draw customers from a few nearby towns. A plumber based in Greenburgh might travel much farther.",
    tips: [
      "Compare the towns on this list with your recent bookings.",
      "If customers come to you, include your street address.",
      "If you travel to them, name the towns you serve.",
    ],
  },
  "southern-westchester": {
    title: "Southern Westchester Postcard Advertising",
    description: "See the six communities proposed for a Southern Westchester postcard, from Yonkers to Pelham, and check how to reserve an ad.",
    intro: "The Southern postcard groups six communities near New York City, from Yonkers to Pelham.",
    heading: "Make a first visit easy",
    audience: "For a restaurant in Yonkers or a salon in Pelham, a few practical details can help a new customer plan a visit.",
    tips: [
      "Include your address and opening hours.",
      "Give one way to book, such as a phone number or short link.",
      "Check the mailing date before setting an offer’s expiration date.",
    ],
  },
  "northern-westchester": {
    title: "Northern Westchester Postcard Advertising",
    description: "Review the seven communities proposed for a Northern Westchester postcard and plan an ad for customers from Peekskill to North Salem.",
    intro: "The Northern postcard groups seven communities from Peekskill to North Salem.",
    heading: "Plan for travel time",
    audience: "A landscaping crew based in Yorktown might take jobs in Bedford only on days when the crew is already nearby.",
    tips: [
      "List the towns where you can take new jobs.",
      "Check the mailing date against your seasonal schedule.",
      "Tell readers how to request an estimate or book a visit.",
    ],
  },
  "eastern-westchester": {
    title: "Eastern Westchester Postcard Advertising",
    description: "Explore the proposed Eastern Westchester postcard area, including both the town and city of Rye, and see how to reserve a spot.",
    intro: "The Eastern postcard groups six communities along Long Island Sound and inland toward Connecticut.",
    heading: "Help customers find you",
    audience: "The town of Rye and the city of Rye are separate municipalities. A street address or nearby landmark can help readers find the right location.",
    tips: [
      "Use the town, city or village in your mailing address.",
      "For multiple locations, say which ones honor the offer.",
      "If you make deliveries, list the places you deliver to.",
    ],
  },
};
