// Area guides written by Asset Index. Each guide is general information about
// living in an area. Place names were checked against public sources when the
// guide was written; readers are told to confirm details before deciding.
// No prices, distances or travel times: those change and we do not invent them.

export interface Place {
  name: string;
  note: string;
}

export interface AreaGuide {
  slug: string;
  name: string;
  tagline: string;
  // Location slug used by the listings API, for the "Properties here" section.
  locationSlug: string;
  updated: string; // ISO date
  highlights: { heading: string; text: string }[];
  schools: Place[];
  universities: Place[];
  healthcare: Place[];
  daily: { heading: string; text: string }[];
}

export const AREA_GUIDES: AreaGuide[] = [
  {
    slug: "bashundhara",
    name: "Bashundhara",
    tagline:
      "A planned residential area in north-east Dhaka with schools, universities and a large hospital close to home.",
    locationSlug: "dhaka-bashundhara-ra",
    updated: "2026-12-07",
    highlights: [
      {
        heading: "About the area",
        text: "Bashundhara Residential Area (often written Bashundhara R/A) sits in the north-east of Dhaka, east of Progoti Sarani and close to Kuril. It was laid out as a planned housing project, so the roads run in a grid and the area is divided into lettered blocks. Families, students and people working in Gulshan, Baridhara and the airport area all live here.",
      },
      {
        heading: "Living here",
        text: "Most streets inside the blocks are residential and quieter than the main roads around them. Many buildings have their own security and car parking. Because the area is still growing, some blocks are fully built while others still have empty plots and new construction.",
      },
      {
        heading: "Types of homes",
        text: "You will mostly find apartments in multi-storey buildings, from compact flats to large family units, plus some duplexes and independent houses. Land plots also come up for sale in the newer blocks. Ready flats and flats still under construction are both common, so check the handover stage before you pay.",
      },
      {
        heading: "Getting around",
        text: "The area connects to Progoti Sarani and the Kuril flyover, which lead on to Gulshan, Baridhara, Badda and the airport road. The 300 Feet road (Purbachal Expressway) runs along its eastern side towards Purbachal. Rickshaws work inside the blocks, and CNG auto-rickshaws, ride-share cars and buses are available on the main roads.",
      },
      {
        heading: "Nearby areas",
        text: "Baridhara and Gulshan to the south-west, Kuril and Khilkhet to the north, the airport further north, Badda and Notun Bazar to the south, and Purbachal to the east along the 300 Feet road.",
      },
      {
        heading: "Places of worship",
        text: "There are mosques in most blocks, within walking distance of homes. Ask the seller or landlord which is closest to the building you are looking at.",
      },
      {
        heading: "Shopping and leisure",
        text: "Jamuna Future Park, one of the largest shopping malls in the country, is on the area's northern edge at Kuril. The International Convention City Bashundhara (ICCB), used for fairs and large events, is nearby on the 300 Feet road side. Inside the area you will find supermarkets, cafés and restaurants along the main roads.",
      },
    ],
    schools: [
      {
        name: "International School Dhaka (ISD)",
        note: "English-medium international school offering the IB programmes.",
      },
      {
        name: "Aga Khan Academy Dhaka",
        note: "International school offering the IB programmes.",
      },
      {
        name: "HURDCO International School",
        note: "English-medium school inside the area.",
      },
      {
        name: "Playpen School",
        note: "English-medium school following a British curriculum.",
      },
      {
        name: "Viqarunnisa Noon School and College",
        note: "Well-known girls' school following the national curriculum. Check which campus serves your block.",
      },
      {
        name: "Bashundhara Public School and College",
        note: "National curriculum school and college inside the area.",
      },
    ],
    universities: [
      {
        name: "North South University (NSU)",
        note: "Private university inside Bashundhara R/A.",
      },
      {
        name: "Independent University, Bangladesh (IUB)",
        note: "Private university inside Bashundhara R/A.",
      },
      {
        name: "American International University-Bangladesh (AIUB)",
        note: "Private university at Kuratoli, next to the area.",
      },
      {
        name: "United International University (UIU)",
        note: "Private university at United City, a short ride from the area.",
      },
    ],
    healthcare: [
      {
        name: "Evercare Hospital Dhaka",
        note: "Large multi-specialty private hospital inside the area, with an emergency department.",
      },
      {
        name: "Bashundhara Eye Hospital and Research Institute",
        note: "Specialist eye hospital.",
      },
      {
        name: "Ibrahim General Hospital (BADAS)",
        note: "General hospital run by the Diabetic Association of Bangladesh.",
      },
    ],
    daily: [
      {
        heading: "Groceries",
        text: "Supermarket chains such as Shwapno and Meena Bazar have outlets in and around the area, alongside local shops and kitchen markets.",
      },
      {
        heading: "Food and cafés",
        text: "Restaurants, cafés and fast-food outlets line the main roads, especially near the universities. Jamuna Future Park also has a large food court.",
      },
      {
        heading: "Fitness and grooming",
        text: "Gyms, salons and parlours are spread across the blocks, and several buildings have their own gym or rooftop space.",
      },
      {
        heading: "Banks and pharmacies",
        text: "Most major banks have branches or ATMs in the area, and pharmacies are found on nearly every main road.",
      },
    ],
  },
];

export function getAreaGuide(slug: string) {
  return AREA_GUIDES.find((g) => g.slug === slug);
}

export function mapsLink(place: string, area: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place}, ${area}, Dhaka`)}`;
}
