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
  // Left out when we have no matching location: the page then searches by name.
  locationSlug?: string;
  updated: string; // ISO date
  highlights: { heading: string; text: string }[];
  schools: Place[];
  universities: Place[];
  // Optional one-line intro above the universities list.
  universitiesIntro?: string;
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
    universitiesIntro:
      "Several private universities are inside the area or a short ride away, which keeps demand for rented flats steady.",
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
  {
    slug: "aftabnagar",
    name: "Aftabnagar",
    tagline:
      "A growing residential area in east Dhaka, home to East West University and a mix of new flats and open plots.",
    locationSlug: "dhaka-aftab-nagar",
    updated: "2026-12-07",
    highlights: [
      {
        heading: "About the area",
        text: "Aftabnagar is in east Dhaka, beside Merul Badda and across from Rampura. Much of it is the Jahurul Islam City housing project, laid out in lettered blocks. It is still being built up, so finished buildings sit next to empty plots.",
      },
      {
        heading: "Types of homes",
        text: "Mostly apartments in new multi-storey buildings, many sold before or during construction, plus land plots in the blocks that are still filling up. Rents are often looked at by students and young families. Check the handover stage and the land papers before you pay.",
      },
      {
        heading: "Getting around",
        text: "The main way in is from the Rampura and Merul Badda side, which connects to Pragati Sarani and Hatirjheel. Rickshaws work inside the blocks. CNG auto-rickshaws, ride-share cars and buses are on the main roads outside.",
      },
      {
        heading: "Nearby areas",
        text: "Merul Badda and Badda to the north and west, Rampura to the south-west, and Banasree to the south. Gulshan and Hatirjheel are a short ride away.",
      },
      {
        heading: "Things to keep in mind",
        text: "Because building work is still going on, some roads and drains are unfinished and construction noise is common in places. Visit at different times of day and ask how the building gets water and power backup.",
      },
    ],
    schools: [],
    universities: [
      {
        name: "East West University",
        note: "Private university with its permanent campus at Jahurul Islam City, Aftabnagar.",
      },
      {
        name: "BRAC University",
        note: "Private university with a campus at Merul Badda, next to the area.",
      },
    ],
    universitiesIntro:
      "A large private university is inside the area, so demand for rented rooms and small flats from students is steady.",
    healthcare: [],
    daily: [
      {
        heading: "Shopping",
        text: "Local shops, pharmacies and kitchen markets are along the main roads. For bigger shopping, people go to Rampura, Badda or Jamuna Future Park at Kuril.",
      },
      {
        heading: "Outdoors",
        text: "Hatirjheel's lakeside roads and walkways are a short ride away and are popular in the evening.",
      },
    ],
  },
  {
    slug: "gulshan",
    name: "Gulshan",
    tagline:
      "One of Dhaka's best-known neighbourhoods, with embassies, offices, restaurants and some of the city's most expensive homes.",
    locationSlug: "dhaka-gulshan",
    updated: "2026-12-07",
    highlights: [
      {
        heading: "About the area",
        text: "Gulshan is in north-central Dhaka and is usually split into Gulshan 1 and Gulshan 2, each built around a busy circle. Many embassies, international offices and company headquarters are here, so the area mixes homes with business.",
      },
      {
        heading: "Types of homes",
        text: "Large apartments, many with lifts, generators, parking and security, plus some older houses on bigger plots. Furnished flats for rent are common because of the many foreign residents. Gulshan is one of the most expensive places in Dhaka to rent or buy.",
      },
      {
        heading: "Getting around",
        text: "Gulshan Avenue runs through the area and links the two circles. Roads connect to Banani, Mohakhali, Badda and Baridhara. Traffic around the circles is heavy at peak hours. Ride-share cars are widely used.",
      },
      {
        heading: "Nearby areas",
        text: "Banani to the west, Baridhara to the north, Badda across Gulshan Lake to the east, and Mohakhali and Tejgaon to the south-west.",
      },
      {
        heading: "Outdoors",
        text: "Gulshan Lake runs along the area's edge, and there are a few parks, such as Gulshan South Park and Gulshan North Park, used for walking.",
      },
    ],
    schools: [
      {
        name: "Manarat Dhaka International School and College",
        note: "English-medium school and college in Gulshan.",
      },
    ],
    universities: [],
    healthcare: [
      {
        name: "United Hospital",
        note: "Large private multi-specialty hospital in Gulshan, with an emergency department.",
      },
      {
        name: "Shahabuddin Medical College Hospital",
        note: "Private medical college hospital in Gulshan.",
      },
    ],
    daily: [
      {
        heading: "Food and cafés",
        text: "Gulshan has a wide range of restaurants and cafés, from local food to international cuisine, especially around Gulshan 1 and Gulshan 2.",
      },
      {
        heading: "Shopping",
        text: "Supermarkets, shopping centres and shops are around both circles, including well-known supermarket chains.",
      },
      {
        heading: "Banks and services",
        text: "Most major banks have branches here, along with many offices, salons, gyms and pharmacies.",
      },
    ],
  },
  {
    slug: "banani",
    name: "Banani",
    tagline:
      "A busy, central neighbourhood next to Gulshan, known for its restaurants, shops and offices along Road 11 and Kemal Ataturk Avenue.",
    locationSlug: "dhaka-banani",
    updated: "2026-12-07",
    highlights: [
      {
        heading: "About the area",
        text: "Banani sits between Gulshan and the airport road, north of Mohakhali. It is a mix of homes, offices, restaurants and shops. Road 11 and Kemal Ataturk Avenue are its busiest streets.",
      },
      {
        heading: "Types of homes",
        text: "Mostly apartments, from compact flats to large family units, plus serviced and furnished flats. Some older houses remain on the quieter inner roads. Prices are high, close to Gulshan.",
      },
      {
        heading: "Getting around",
        text: "Banani is close to the airport road and the Mohakhali flyover, which link it to the airport, Uttara and the city centre. Ride-share cars, CNG auto-rickshaws and buses on the main roads are common.",
      },
      {
        heading: "Nearby areas",
        text: "Gulshan to the east, Mohakhali to the south, the airport road and Cantonment to the west, and Baridhara to the north-east.",
      },
      {
        heading: "Outdoors",
        text: "Banani Lake runs along the area's eastern side, between Banani and Gulshan.",
      },
    ],
    schools: [
      {
        name: "Banani Bidyaniketan School and College",
        note: "National curriculum school and college in Banani.",
      },
    ],
    universities: [],
    healthcare: [
      {
        name: "United Hospital",
        note: "Large private hospital in nearby Gulshan 2, with an emergency department.",
      },
    ],
    daily: [
      {
        heading: "Food and cafés",
        text: "Banani is one of Dhaka's best-known places to eat out, with many restaurants and cafés on Road 11 and the roads around it.",
      },
      {
        heading: "Shopping",
        text: "Supermarkets, fashion shops and small shopping centres are spread along the main roads.",
      },
    ],
  },
  {
    slug: "dhanmondi",
    name: "Dhanmondi",
    tagline:
      "A long-established residential area built around Dhanmondi Lake, with schools, hospitals, restaurants and leafy streets.",
    locationSlug: "dhaka-dhanmondi",
    updated: "2026-12-07",
    highlights: [
      {
        heading: "About the area",
        text: "Dhanmondi is in central-west Dhaka and is one of the city's oldest planned residential areas. Its roads are numbered, and Dhanmondi Lake winds through the middle of it. Families have lived here for generations, and it is also full of schools, coaching centres and clinics.",
      },
      {
        heading: "Types of homes",
        text: "Mostly apartments in multi-storey buildings, many of them built where older houses once stood. A few older houses remain. Flats for families are the most common type for both sale and rent.",
      },
      {
        heading: "Getting around",
        text: "Mirpur Road runs along the western side and Satmasjid Road along the west and south. Traffic is heavy at school times. Rickshaws work well inside the area, and buses, CNG auto-rickshaws and ride-share cars are on the main roads.",
      },
      {
        heading: "Nearby areas",
        text: "Mohammadpur and Lalmatia to the north-west, Kalabagan and Panthapath to the east, New Market and Science Lab to the south-east, and Jigatola and Hazaribagh to the south-west.",
      },
      {
        heading: "Outdoors and culture",
        text: "The walkways around Dhanmondi Lake and Rabindra Sarobar are busy every morning and evening. The Bangabandhu Memorial Museum is on Road 32.",
      },
    ],
    schools: [
      {
        name: "Dhanmondi Government Boys' High School",
        note: "Government boys' school following the national curriculum.",
      },
      {
        name: "Mastermind School",
        note: "English-medium school in Dhanmondi.",
      },
    ],
    universities: [
      {
        name: "Dhaka College",
        note: "Well-known government college on Mirpur Road, near the area's south-east edge.",
      },
      {
        name: "University of Liberal Arts Bangladesh (ULAB)",
        note: "Private university. Check which campus offers your programme.",
      },
    ],
    healthcare: [
      {
        name: "Labaid Specialized Hospital",
        note: "Private multi-specialty hospital in Dhanmondi.",
      },
      {
        name: "Popular Medical College Hospital",
        note: "Private medical college hospital in Dhanmondi.",
      },
      {
        name: "Ibn Sina Hospital Dhanmondi",
        note: "Private hospital in Dhanmondi.",
      },
      {
        name: "Bangladesh Medical College Hospital",
        note: "Private medical college hospital in Dhanmondi.",
      },
    ],
    daily: [
      {
        heading: "Food and cafés",
        text: "Restaurants and cafés line Satmasjid Road and the roads around the lake.",
      },
      {
        heading: "Shopping",
        text: "Shopping centres, supermarkets and kitchen markets are spread across the area, and New Market is close by.",
      },
    ],
  },
  {
    slug: "mohakhali",
    name: "Mohakhali",
    tagline:
      "A central transport hub between Gulshan, Banani and Tejgaon, with a major bus terminal, offices and several hospitals.",
    locationSlug: "dhaka-mohakhali",
    updated: "2026-12-07",
    highlights: [
      {
        heading: "About the area",
        text: "Mohakhali sits in the middle of Dhaka, between Banani, Gulshan, Tejgaon and the Cantonment. It is best known for its intercity bus terminal and flyover, and for a cluster of hospitals and health institutes. Mohakhali DOHS, a separate planned residential area, is next to it.",
      },
      {
        heading: "Types of homes",
        text: "Apartments in multi-storey buildings, from compact flats to family units, plus flats in Mohakhali DOHS. Being central, it suits people who work in Gulshan, Banani or Tejgaon.",
      },
      {
        heading: "Getting around",
        text: "The Mohakhali flyover and the airport road connect it to the airport, Uttara, Tejgaon and the city centre. Buses leave the terminal for many districts. Traffic around the terminal is heavy.",
      },
      {
        heading: "Nearby areas",
        text: "Banani to the north, Gulshan to the north-east, Tejgaon to the south and south-east, and the Cantonment to the west.",
      },
    ],
    schools: [],
    universities: [],
    healthcare: [
      {
        name: "icddr,b Dhaka Hospital",
        note: "Hospital run by icddr,b, known for treating diarrhoeal disease.",
      },
      {
        name: "National Institute of Diseases of the Chest and Hospital",
        note: "Government specialist hospital for chest and lung diseases.",
      },
    ],
    daily: [
      {
        heading: "Shopping and food",
        text: "Shops, restaurants and kitchen markets are along the main roads. Gulshan and Banani are close for more choice.",
      },
    ],
  },
  {
    slug: "uttara",
    name: "Uttara",
    tagline:
      "A large planned town in north Dhaka, divided into sectors, close to the airport and served by the metro rail.",
    locationSlug: "dhaka-uttara",
    updated: "2026-12-07",
    highlights: [
      {
        heading: "About the area",
        text: "Uttara is in the far north of Dhaka, just north of the airport. It was planned as a model town and is divided into numbered sectors, each with its own roads, markets and parks. It is one of the largest residential areas in the city.",
      },
      {
        heading: "Types of homes",
        text: "Mostly apartments, from small flats to large family units, plus houses and plots in the older sectors. Both ready flats and flats under construction are common.",
      },
      {
        heading: "Getting around",
        text: "The airport road runs along Uttara's eastern side. The Dhaka metro rail (MRT Line 6) has its northern end here, with stations at Uttara North, Uttara Center and Uttara South, linking Uttara to Mirpur and the city centre.",
      },
      {
        heading: "Nearby areas",
        text: "The airport and Khilkhet to the south, Tongi to the north, and Diabari and the metro depot to the west.",
      },
    ],
    schools: [
      {
        name: "Milestone School and College",
        note: "Large national curriculum school and college in Uttara.",
      },
      {
        name: "Rajuk Uttara Model College",
        note: "Well-known national curriculum school and college in Uttara.",
      },
    ],
    universities: [
      {
        name: "International University of Business Agriculture and Technology (IUBAT)",
        note: "Private university in Uttara.",
      },
      {
        name: "Uttara University",
        note: "Private university in Uttara.",
      },
    ],
    healthcare: [
      {
        name: "Kuwait Bangladesh Friendship Government Hospital",
        note: "Government hospital in Uttara.",
      },
      {
        name: "Uttara Adhunik Medical College Hospital",
        note: "Private medical college hospital in Uttara.",
      },
    ],
    daily: [
      {
        heading: "Shopping and food",
        text: "Each sector has its own shops and kitchen market. Larger shopping centres, supermarkets and restaurants are along the main roads.",
      },
      {
        heading: "Outdoors",
        text: "Most sectors have a park or a lake, and the open land at Diabari is popular on weekends.",
      },
    ],
  },
  {
    slug: "mirpur",
    name: "Mirpur",
    tagline:
      "A large, busy area in north-west Dhaka with the national zoo, botanical garden and cricket stadium, linked to the city by metro rail.",
    locationSlug: "dhaka-mirpur",
    updated: "2026-12-07",
    highlights: [
      {
        heading: "About the area",
        text: "Mirpur covers a big part of north-west Dhaka and is divided into numbered sections, such as Mirpur 1, Mirpur 2, Mirpur 10 and Mirpur 11, plus Pallabi and Mirpur DOHS. It is densely populated and has homes for almost every budget.",
      },
      {
        heading: "Types of homes",
        text: "Apartments of every size, from small rented flats to new family units, plus flats in Mirpur DOHS. Mirpur is often seen as more affordable than central Dhaka.",
      },
      {
        heading: "Getting around",
        text: "The Dhaka metro rail (MRT Line 6) runs through Mirpur, with stations including Pallabi, Mirpur 11, Mirpur 10 and Kazipara, linking it to Uttara and the city centre. Mirpur Road and Rokeya Sarani connect it by road.",
      },
      {
        heading: "Nearby areas",
        text: "Kallyanpur and Shyamoli to the south, Agargaon to the south-east, the Cantonment to the east, and Gabtoli to the south-west.",
      },
      {
        heading: "Outdoors and leisure",
        text: "The National Zoo and the National Botanical Garden are in Mirpur, and the Sher-e-Bangla National Cricket Stadium is at Mirpur 2.",
      },
    ],
    schools: [
      {
        name: "Monipur High School and College",
        note: "Large national curriculum school and college in Mirpur.",
      },
    ],
    universities: [
      {
        name: "Bangladesh University of Professionals (BUP)",
        note: "Public university at Mirpur Cantonment.",
      },
      {
        name: "Military Institute of Science and Technology (MIST)",
        note: "Engineering university at Mirpur Cantonment.",
      },
      {
        name: "Government Bangla College",
        note: "Government college in Mirpur.",
      },
    ],
    healthcare: [
      {
        name: "Dhaka Dental College and Hospital",
        note: "Government dental college and hospital in Mirpur.",
      },
    ],
    daily: [
      {
        heading: "Shopping",
        text: "Mirpur 10 and Mirpur 1 have large markets and shopping centres. Kitchen markets and shops are found in every section.",
      },
      {
        heading: "Food",
        text: "Restaurants and street food are everywhere, especially around Mirpur 10 and Mirpur 1.",
      },
    ],
  },
  {
    slug: "mohammadpur",
    name: "Mohammadpur",
    tagline:
      "A large, well-connected residential area in west Dhaka, next to Dhanmondi and Sher-e-Bangla Nagar, with homes for most budgets.",
    locationSlug: "dhaka-mohammadpur",
    updated: "2026-12-07",
    highlights: [
      {
        heading: "About the area",
        text: "Mohammadpur is in west Dhaka, north-west of Dhanmondi. It has older planned blocks near Asad Gate and the Town Hall area, and newer housing further west towards the river embankment.",
      },
      {
        heading: "Types of homes",
        text: "Mostly apartments, from compact rented flats to family units, plus some older houses. It is usually more affordable than Dhanmondi next door.",
      },
      {
        heading: "Getting around",
        text: "Mirpur Road and Asad Avenue connect Mohammadpur to Dhanmondi, Farmgate and Mirpur. The Ring Road runs through the area. Buses, CNG auto-rickshaws, ride-share cars and rickshaws are all common.",
      },
      {
        heading: "Nearby areas",
        text: "Dhanmondi and Lalmatia to the south-east, Sher-e-Bangla Nagar and Agargaon to the north-east, Shyamoli and Adabor to the north, and Beribadh to the west.",
      },
    ],
    schools: [
      {
        name: "Mohammadpur Preparatory School and College",
        note: "National curriculum school and college in Mohammadpur.",
      },
      {
        name: "Mohammadpur Government High School",
        note: "Government school following the national curriculum.",
      },
      {
        name: "St. Joseph Higher Secondary School",
        note: "Well-known school on Asad Avenue, Mohammadpur.",
      },
    ],
    universities: [],
    healthcare: [
      {
        name: "Shaheed Suhrawardy Medical College Hospital",
        note: "Large government hospital in Sher-e-Bangla Nagar, next to the area.",
      },
      {
        name: "National Institute of Cardiovascular Diseases",
        note: "Government heart hospital in Sher-e-Bangla Nagar, next to the area.",
      },
    ],
    daily: [
      {
        heading: "Shopping",
        text: "Town Hall market and Krishi Market are well known for groceries and everyday shopping. Shops line the main roads.",
      },
      {
        heading: "Food",
        text: "Mohammadpur is known for its street food and local restaurants, especially around Town Hall and Salimullah Road.",
      },
    ],
  },
  {
    slug: "badda",
    name: "Badda (Middle & South)",
    tagline:
      "A busy, affordable area along Pragati Sarani in east Dhaka, close to Gulshan and to several private universities.",
    locationSlug: "dhaka-badda",
    updated: "2026-12-07",
    highlights: [
      {
        heading: "About the area",
        text: "Badda stretches along Pragati Sarani on the east side of Gulshan Lake. Middle Badda and Merul Badda are its southern parts, near Rampura and Aftabnagar. It is densely built and mixes homes, shops and small businesses.",
      },
      {
        heading: "Types of homes",
        text: "Mostly apartments, many of them compact flats for rent, popular with students and people working in Gulshan. Family flats are available too, often for less than across the lake.",
      },
      {
        heading: "Getting around",
        text: "Pragati Sarani is the main road, linking Badda north to Notun Bazar and Kuril and south to Rampura. Hatirjheel connects it to the city centre. Traffic on Pragati Sarani is heavy at peak hours.",
      },
      {
        heading: "Nearby areas",
        text: "Gulshan to the west across the lake, Notun Bazar to the north, Aftabnagar to the east, and Rampura to the south.",
      },
    ],
    schools: [],
    universities: [
      {
        name: "BRAC University",
        note: "Private university with a campus at Merul Badda.",
      },
      {
        name: "East West University",
        note: "Private university in Aftabnagar, next to Merul Badda.",
      },
      {
        name: "United International University (UIU)",
        note: "Private university at United City, Satarkul, north-east of Badda.",
      },
    ],
    universitiesIntro:
      "Several private universities are close by, so rooms and small flats for students are in demand.",
    healthcare: [],
    daily: [
      {
        heading: "Shopping and food",
        text: "Shops, restaurants and kitchen markets line Pragati Sarani and the roads off it.",
      },
    ],
  },
  {
    slug: "banasree",
    name: "Banasree",
    tagline:
      "A planned residential project in east Dhaka with lettered blocks, schools and local markets, south of Aftabnagar.",
    locationSlug: "dhaka-banasree",
    updated: "2026-12-07",
    highlights: [
      {
        heading: "About the area",
        text: "Banasree is a planned housing project in east Dhaka, east of Rampura, divided into lettered blocks. Most of it is residential, with schools and markets inside the area.",
      },
      {
        heading: "Types of homes",
        text: "Mostly apartments in multi-storey buildings, many suited to families, plus a few remaining plots and houses. It is generally more affordable than Gulshan or Dhanmondi.",
      },
      {
        heading: "Getting around",
        text: "The main road connects Banasree west to Rampura and on to Hatirjheel and the city centre. Rickshaws work inside the blocks. Traffic at the Rampura end is heavy at peak hours.",
      },
      {
        heading: "Nearby areas",
        text: "Rampura to the west, Aftabnagar to the north, and Meradia and Khilgaon to the south.",
      },
    ],
    schools: [
      {
        name: "Ideal School and College, Banasree",
        note: "Branch of a well-known national curriculum school. Check admission for your child's class.",
      },
    ],
    universities: [
      {
        name: "East West University",
        note: "Private university in Aftabnagar, just north of the area.",
      },
    ],
    healthcare: [
      {
        name: "Farazy Hospital",
        note: "Private hospital in Banasree.",
      },
    ],
    daily: [
      {
        heading: "Shopping and food",
        text: "Shops, restaurants and kitchen markets are on the main road and in the blocks.",
      },
    ],
  },
  {
    slug: "kallyanpur",
    name: "Kallyanpur",
    tagline:
      "A residential area on Mirpur Road between Shyamoli and Mirpur, with good bus links and homes for most budgets.",
    updated: "2026-12-07",
    highlights: [
      {
        heading: "About the area",
        text: "Kallyanpur lies along Mirpur Road in north-west Dhaka, between Shyamoli and Mirpur. It is a mostly residential area with shops and small businesses along the main road.",
      },
      {
        heading: "Types of homes",
        text: "Mostly apartments, from compact rented flats to family units. Prices and rents are usually lower than in Dhanmondi or Mohammadpur.",
      },
      {
        heading: "Getting around",
        text: "Mirpur Road runs through the area, with many bus routes to Mirpur, Farmgate and the city centre. Gabtoli, with its intercity bus terminal, is close by.",
      },
      {
        heading: "Nearby areas",
        text: "Mirpur to the north, Shyamoli and Mohammadpur to the south, Gabtoli to the west, and Agargaon to the east.",
      },
    ],
    schools: [],
    universities: [],
    healthcare: [
      {
        name: "National Institute of Traumatology and Orthopaedic Rehabilitation (NITOR)",
        note: "Government orthopaedic hospital, widely known as Pongu Hospital, a short ride away at Sher-e-Bangla Nagar.",
      },
    ],
    daily: [
      {
        heading: "Shopping and food",
        text: "Shops, kitchen markets and restaurants line Mirpur Road. Shyamoli and Mirpur have larger markets.",
      },
    ],
  },
];

// Areas we plan to write next. Shown on the index page, not linked.
export const COMING_SOON = ["Basabo", "Lalmatia", "Agargaon", "Motijheel", "Nikunja"];

// Guides shown in the site footer, most searched first.
export const FOOTER_GUIDES = ["gulshan", "banani", "dhanmondi", "bashundhara", "uttara", "mirpur"];

export function getAreaGuide(slug: string) {
  return AREA_GUIDES.find((g) => g.slug === slug);
}

export function mapsLink(place: string, area: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place}, ${area}, Dhaka`)}`;
}
